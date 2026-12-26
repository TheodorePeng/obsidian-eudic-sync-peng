import { parseYaml, type App, type TFile } from "obsidian";
import { MORPHOLOGY_BLOCK_KIND } from "./constants";
import { findEudicBlockMatches, isClosingEudicBlockFenceLine, type EudicBlockMatch } from "./eudic-block";
import { getConfiguredWord, getFrontmatter, getNormalizedAliases } from "./note-metadata";
import type { PathScope } from "./path-scope";
import { expandManagedReferenceEmbedsInMarkdownSegments, extractReferenceMarkdownByBlockId, parseReferenceEmbedTarget, type RenderedReferenceDependency } from "./reference-embed-expander";
import { resolveManagedReferencePath } from "./reference-links";
import { getReferenceType } from "./reference-properties";

const ANCHOR = /^\s*\^([A-Za-z0-9][A-Za-z0-9_-]*)\s*$/;
const EMBED = /!\[\[([^\[\]\n]+)\]\]/g;
const WORD = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}'’‐-]*(?=\s|$)/u;

interface NoteChange {
  file: TFile;
  path: string;
  before: string;
  after: string;
}

export interface RootReconcilePlan {
  root: NoteChange;
  words: NoteChange[];
  addedCog: number;
  migratedMorph: number;
  reusedMorph: number;
  deduplicatedCog: number;
  pending: string[];
  conflicts: string[];
}

export interface RootReconcileResult {
  changed: NoteChange[];
  error?: string;
}

interface ReconcileIO {
  assertCurrent: (note: NoteChange, expected: string) => Promise<void>;
  write: (note: NoteChange) => Promise<void>;
}

function splitLines(markdown: string): string[] {
  return markdown.split(/\r?\n/);
}

function joinLines(lines: string[], original: string): string {
  return lines.join(original.includes("\r\n") ? "\r\n" : "\n");
}

function anchorAfter(lines: string[], end: number): { id: string; line: number } | null {
  let line = end + 1;
  while (line < lines.length && !lines[line]?.trim()) line += 1;
  const match = lines[line]?.match(ANCHOR);
  return match ? { id: match[1]!, line } : null;
}

function embed(path: string, id: string): string {
  return `![[${path.replace(/\.md$/i, "")}#^${id}]]`;
}

function headword(body: string): string {
  return body.trim().split("\n", 1)[0]?.trim() ?? "";
}

function wordKey(word: string): string {
  return word.normalize("NFC").trim().toLowerCase();
}

function morphologyBlocks(markdown: string): EudicBlockMatch[] {
  return findEudicBlockMatches(markdown).filter((block) => block.kind === MORPHOLOGY_BLOCK_KIND);
}

function blockMarkdown(lines: string[], block: EudicBlockMatch): string {
  return lines.slice(block.openingLine, block.closingLine + 1).join("\n");
}

function readRootStructure(markdown: string): { cogId: string; words: Map<string, string>; morphStart: number } {
  const lines = splitLines(markdown);
  const cognates = lines.findIndex((line) => /^# Cognates\s*$/.test(line));
  const morphStart = lines.findIndex((line) => /^# Morphology\s*$/.test(line));
  const cogs = findEudicBlockMatches(markdown).filter((block) =>
    block.kind === "Cog." && block.openingLine > cognates && block.closingLine < morphStart,
  );
  if (cognates < 0 || cogs.length !== 1) {
    throw new Error("Expected one Cog. block in the Root Entry's Cognates chapter.");
  }
  const cog = cogs[0]!;
  const cogId = anchorAfter(lines, cog.closingLine)?.id;
  if (!cogId?.startsWith("cog-") || !extractReferenceMarkdownByBlockId(markdown, cogId)) {
    throw new Error("The shared Cog. needs a unique ^cog-… block ID.");
  }

  const words = new Map<string, string>();
  for (const match of cog.body.matchAll(EMBED)) {
    const { linkpath, blockId } = parseReferenceEmbedTarget(match[1]!);
    if (linkpath || !blockId) {
      throw new Error(`Expected a local block in Cog. Found ${match[0]}.`);
    }
    const target = extractReferenceMarkdownByBlockId(markdown, blockId);
    if (!target) throw new Error(`Missing or duplicate Cog. target ^${blockId}.`);
    if (blockId.startsWith("profile-")) continue;
    if (!/^(?:family|deriv)-/.test(blockId) || !/^\s*[-*+]\s+/.test(target)) {
      throw new Error(`Expected a derivation list item at ^${blockId}.`);
    }
    for (const term of target.trim().replace(/^[-*+]\s+/, "").split("→")) {
      const word = term.trim().replace(/^[*_]+/, "").replace(/([\p{L}\p{M}\p{N}])[*_]+(?=\s|$)/u, "$1").match(WORD)?.[0];
      if (!word) throw new Error(`Cannot read a word from ^${blockId}.`);
      words.set(wordKey(word), word);
    }
  }
  if (!words.size) throw new Error("The shared Cog. contains no derivation words.");
  return { cogId, words, morphStart };
}

function standaloneLines(lines: string[]): boolean[] {
  let fence: string | null = null;
  let frontmatter = /^\uFEFF?---\s*$/.test(lines[0] ?? "");
  return lines.map((line, index) => {
    if (frontmatter) {
      if (index > 0 && /^---\s*$/.test(line)) frontmatter = false;
      return false;
    }
    if (fence) {
      if (isClosingEudicBlockFenceLine(line, fence)) fence = null;
      return false;
    }
    fence = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1] ?? null;
    return fence === null;
  });
}

function arrangeSharedCog(
  markdown: string,
  rootPath: string,
  cogId: string,
  resolveCog: (linkpath: string) => string | null,
): { markdown: string; added: boolean; duplicates: number } {
  const lines = splitLines(markdown);
  const eligible = standaloneLines(lines);
  const removed = new Set<number>();
  const tail = new Map<string, string>();
  const key = `${rootPath}#${cogId}`;
  for (const block of morphologyBlocks(markdown)) {
    if (!anchorAfter(lines, block.closingLine)?.id.startsWith("morph-")) continue;
    let divider = block.openingLine - 1;
    while (divider >= 0 && !lines[divider]?.trim()) divider -= 1;
    if (divider >= 0 && eligible[divider] && /^ {0,3}---[ \t]*$/.test(lines[divider] ?? "") &&
        (divider === 0 || !lines[divider - 1]?.trim())) {
      for (let index = divider + 1; index < block.openingLine; index += 1) removed.add(index);
    }
  }
  let duplicates = 0;
  for (const [index, line] of lines.entries()) {
    if (!eligible[index]) continue;
    for (const match of line.matchAll(EMBED)) {
      const { linkpath, blockId } = parseReferenceEmbedTarget(match[1]!);
      if (!blockId?.startsWith("cog-")) continue;
      const path = resolveCog(linkpath);
      if (!path) continue;
      const target = `${path}#${blockId}`;
      if (line.trim() !== match[0]) {
        if (target === key) throw new Error("The shared Cog. embed is attached to other text.");
        continue;
      }
      let previous = index - 1;
      while (previous >= 0 && !lines[previous]?.trim()) previous -= 1;
      const hasDivider = previous >= 0 && eligible[previous] && /^ {0,3}---[ \t]*$/.test(lines[previous] ?? "") &&
        (previous === 0 || !lines[previous - 1]?.trim());
      const next = lines[index + 1]?.trim() ?? "";
      const previousIsEmbed = previous >= 0 && /^!\[\[[^\[\]]+\]\]$/.test(lines[previous]?.trim() ?? "");
      const nextIsEmbed = /^!\[\[[^\[\]]+\]\]$/.test(next);
      if ((!hasDivider && !previousIsEmbed && previous === index - 1) || (next && next !== "---" && !nextIsEmbed)) {
        if (target === key) throw new Error("The shared Cog. embed needs its own paragraph or divider.");
        continue;
      }
      if (hasDivider) {
        for (let i = previous; i < index; i += 1) removed.add(i);
      }
      removed.add(index);
      if (tail.has(target)) duplicates += 1;
      else tail.set(target, match[0]);
    }
  }
  const added = !tail.has(key);
  if (added) tail.set(key, embed(rootPath, cogId));
  const remaining = lines.filter((_, index) => !removed.has(index));
  while (remaining.length && !remaining[remaining.length - 1]?.trim()) remaining.pop();
  const planned = [...remaining];
  for (const reference of tail.values()) {
    if (planned.length) planned.push("");
    planned.push("---", reference);
  }
  if (/\n$/.test(markdown) || !markdown) planned.push("");
  return { markdown: joinLines(planned, markdown), added, duplicates };
}

async function compareMorphology(
  app: App, scope: PathScope, left: string, leftPath: string, right: string, rightPath: string,
): Promise<boolean> {
  const dependencies: RenderedReferenceDependency[] = [];
  for (const [body, path] of [[left, leftPath], [right, rightPath]] as const) {
    if (body.includes("#^profile-")) {
      await expandManagedReferenceEmbedsInMarkdownSegments(app, scope, body, path, undefined, 0, undefined, undefined,
        { forSync: true, morphologyBody: true, dependencies });
    }
  }
  if (left === right) return true;
  const profiles = dependencies.filter((dependency) => dependency.profile);
  if (!profiles.length) return false;
  const clean = (value: string) => value.trim().replace(/[;；]$/, "").trim();
  const canonical = (body: string) => body.replace(/^Root:[ \t]+(.+)$/gm, (_, field: string) => {
    // Keep semicolons in the wiki target intact. Match literal components only
    // when their gloss and variant agree with exactly one referenced Profile.
    const parts = field.match(/(?:!\[\[[^\]\n]+\]\]|[^;；])+|[;；]/g) ?? [];
    return "Root: " + parts.filter((part) => !/^[;；]$/.test(part) && part.trim()).map((part) => {
      const value = clean(part);
      const targets = new Set<string>();
      for (const profile of profiles) {
        const { blockId } = parseReferenceEmbedTarget(profile.target);
        const target = `${profile.path}#^${blockId}`;
        const definition = clean(profile.markdown ?? "");
        const match = definition.match(/^(.+?)\s*=\s*(.+)$/);
        const variant = value.match(/^(.+?)\s*=\s*(.+)$/);
        if (value === `![[${profile.target}]]` || value === definition || (match && variant
          && match[2] === variant[2] && match[1]!.split(/[,，]/).some((form) => form.trim() === variant[1]))) {
          targets.add(target);
        }
      }
      return targets.size === 1 ? [...targets][0] : value;
    }).join("；");
  });
  return canonical(left) === canonical(right);
}

function putMorphology(
  markdown: string,
  word: string,
  source: string,
  equivalent: boolean,
): { markdown: string; id: string; reused: boolean } {
  const lines = splitLines(markdown);
  const blocks = morphologyBlocks(markdown);
  const matches = blocks.filter((block) => wordKey(headword(block.body)) === wordKey(word));
  if (blocks.length > 1 || (blocks.length === 1 &&
      (matches.length !== 1 || !equivalent))) {
    throw new Error("The Word Entry already has a different or ambiguous Morph. block.");
  }
  const existing = matches[0];
  const anchor = existing ? anchorAfter(lines, existing.closingLine) : null;
  const id = anchor?.id ?? `morph-${wordKey(word).replace(/[^a-z0-9_-]+/g, "-").replace(/-+$/, "") || "word"}`;
  if (anchor) {
    if (extractReferenceMarkdownByBlockId(markdown, id) !== blockMarkdown(lines, existing!)) {
      throw new Error(`Ambiguous target block ID ^${id}.`);
    }
  } else {
    if (lines.some((line) => line.trim() === `^${id}` || line.trimEnd().endsWith(` ^${id}`))) {
      throw new Error(`Target block ID ^${id} already exists.`);
    }
    if (existing) lines.splice(existing.closingLine + 1, 0, "", `^${id}`);
    else {
      while (lines.length && !lines[lines.length - 1]?.trim()) lines.pop();
      if (lines.length) lines.push("");
      lines.push("---", ...source.split("\n"), "", `^${id}`);
      if (/\n$/.test(markdown) || !markdown) lines.push("");
    }
  }
  return { markdown: joinLines(lines, markdown), id, reused: !!existing };
}

function noteChange(file: TFile, before: string, after = before): NoteChange {
  return { file, path: file.path, before, after };
}

export async function planRootReconcile(
  app: App,
  scope: PathScope,
  root: TFile,
  wordFiles: readonly TFile[],
): Promise<RootReconcilePlan> {
  const original = await app.vault.read(root);
  const properties = original.match(/^\uFEFF?---[^\S\r\n]*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  const frontmatter = properties ? parseYaml(properties[1]!) : {};
  if (!scope.isReferencePath(root.path) || getReferenceType(frontmatter ?? {}) !== "root") {
    throw new Error("Open a Root Entry within the configured Reference folder.");
  }
  const { cogId, words, morphStart } = readRootStructure(original);
  const lines = splitLines(original);
  const rootMorphology = new Map<string, EudicBlockMatch[]>();
  for (const block of morphologyBlocks(original).filter((block) => block.openingLine > morphStart)) {
    const key = wordKey(headword(block.body));
    const matches = rootMorphology.get(key) ?? [];
    matches.push(block);
    rootMorphology.set(key, matches);
  }

  const identities = new Map<string, Set<TFile>>();
  const aliases = new Set<string>();
  for (const file of wordFiles) {
    if (!scope.isWordPath(file.path)) continue;
    const metadata = getFrontmatter(app, file);
    const key = wordKey(getConfiguredWord(metadata, file));
    const candidates = identities.get(key) ?? new Set<TFile>();
    candidates.add(file);
    identities.set(key, candidates);
    for (const alias of getNormalizedAliases(metadata, file)) aliases.add(wordKey(alias));
  }

  const result: RootReconcilePlan = {
    root: noteChange(root, original), words: [], addedCog: 0, migratedMorph: 0,
    reusedMorph: 0, deduplicatedCog: 0, pending: [], conflicts: [],
  };
  const noteReads = new Map<TFile, Promise<string>>();
  const read = (file: TFile): Promise<string> => {
    let snapshot = noteReads.get(file);
    if (!snapshot) {
      snapshot = app.vault.read(file);
      noteReads.set(file, snapshot);
    }
    return snapshot;
  };

  const eligible = standaloneLines(lines);
  for (let index = morphStart + 1; index < lines.length; index += 1) {
    if (!eligible[index]) continue;
    const line = lines[index]?.trim() ?? "";
    const wiki = line.match(/^!\[\[([^\[\]]+)\]\]$/);
    if (!wiki) continue;
    const { linkpath, blockId } = parseReferenceEmbedTarget(wiki[1]!);
    if (!linkpath || !blockId) continue;
    const file = app.metadataCache.getFirstLinkpathDest(linkpath, root.path)
      ?? app.vault.getFileByPath(linkpath.endsWith(".md") ? linkpath : `${linkpath}.md`);
    if (!blockId.startsWith("morph-") && (!file || !scope.isWordPath(file.path))) continue;
    const target = file && scope.isWordPath(file.path) ? extractReferenceMarkdownByBlockId(await read(file), blockId) : null;
    if (!target || morphologyBlocks(target).length !== 1) {
      result.conflicts.push(`${root.path} · Unresolved Morph. embed ${line}`);
    }
  }

  const replacements: Array<{ block: EudicBlockMatch; text: string }> = [];
  for (const [key, word] of words) {
    const candidates = identities.get(key);
    const file = candidates?.values().next().value;
    if (!file && !aliases.has(key)) {
      result.pending.push(word);
      continue;
    }
    if (!file || candidates!.size !== 1) {
      result.conflicts.push(`${word} · Ambiguous or alias-only Word Entry`);
      continue;
    }
    const sources = rootMorphology.get(key) ?? [];
    if (sources.length > 1) {
      result.conflicts.push(`${file.path} · Multiple Morph. blocks in the Root Entry`);
      continue;
    }

    try {
      const before = await read(file);
      let after = before;
      const source = sources[0];
      let migration: ReturnType<typeof putMorphology> | undefined;
      if (source) {
        const existing = morphologyBlocks(before)[0];
        const equivalent = await compareMorphology(app, scope, source.body, root.path, existing?.body ?? source.body, file.path);
        migration = putMorphology(before, word, blockMarkdown(lines, source), equivalent);
        after = migration.markdown;
      }

      const arranged = arrangeSharedCog(after, root.path, cogId, (linkpath) => {
        const target = resolveManagedReferencePath(app, scope, file.path, linkpath);
        if (!target || target === root.path) return target;
        const reference = app.vault.getFileByPath(target);
        return reference && getReferenceType(getFrontmatter(app, reference)) === "root" ? target : null;
      });

      if (source && migration) {
        const expected = extractReferenceMarkdownByBlockId(arranged.markdown, migration.id);
        if (!expected || morphologyBlocks(expected)[0]?.body !== (migration.reused ? morphologyBlocks(before)[0]?.body : source.body)) {
          throw new Error(`The planned Morph. could not be verified at ^${migration.id}.`);
        }
        replacements.push({ block: source, text: embed(file.path, migration.id) });
        if (migration.reused) result.reusedMorph += 1;
        else result.migratedMorph += 1;
      }
      result.addedCog += Number(arranged.added);
      result.deduplicatedCog += arranged.duplicates;
      result.words.push(noteChange(file, before, arranged.markdown));
    } catch (error) {
      result.conflicts.push(`${file.path} · ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  for (const { block, text } of replacements.sort((left, right) => right.block.openingLine - left.block.openingLine)) {
    lines.splice(block.openingLine, block.closingLine - block.openingLine + 1, text);
  }
  result.root.after = joinLines(lines, original);
  return result;
}

export async function applyRootReconcile(plan: RootReconcilePlan, io: ReconcileIO): Promise<RootReconcileResult> {
  const changed: NoteChange[] = [];
  try {
    const targets = [...plan.words, plan.root];
    if (!targets.some((note) => note.before !== note.after)) return { changed };
    for (const note of targets) await io.assertCurrent(note, note.before);

    for (const note of plan.words) {
      if (note.before === note.after) continue;
      await io.write(note);
      changed.push(note);
    }

    // Verify word targets, including reused blocks, before replacing any source text.
    if (plan.root.before !== plan.root.after) {
      for (const note of plan.words) await io.assertCurrent(note, note.after);
      await io.write(plan.root);
      changed.push(plan.root);
    }
    return { changed };
  } catch (error) {
    return { changed, error: error instanceof Error ? error.message : String(error) };
  }
}
