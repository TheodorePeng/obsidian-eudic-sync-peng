import { parseYaml, type App, type TFile } from "obsidian";
import { MORPHOLOGY_BLOCK_KIND } from "./constants";
import { findEudicBlockMatches, isClosingEudicBlockFenceLine, type EudicBlockMatch } from "./eudic-block";
import { getConfiguredWord, getFrontmatter, getNormalizedAliases, isWordSyncExplicitlyDisabled } from "./note-metadata";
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
    for (const [key, term] of chainTerms(target, blockId)) words.set(key, term.word);
  }
  if (!words.size) throw new Error("The shared Cog. contains no derivation words.");
  return { cogId, words, morphStart };
}

function chainTerms(line: string, id: string): Map<string, { word: string; text: string }> {
  const terms = new Map<string, { word: string; text: string }>();
  for (const member of line.trim().replace(/^[-*+]\s+/, "").replace(/\s+\^[\w-]+$/, "").split("→")) {
    const text = member.trim();
    const word = text.replace(/^[*_]+/, "").replace(/([\p{L}\p{M}\p{N}])[*_]+(?=\s|$)/u, "$1").match(WORD)?.[0];
    if (!word) throw new Error(`Cannot read a word from ^${id}.`);
    const key = wordKey(word);
    if (terms.has(key)) throw new Error(`Duplicate word ${word} at ^${id}.`);
    terms.set(key, { word, text });
  }
  return terms;
}

export function getRootReconcileWordKeys(markdown: string): string[] {
  return [...readRootStructure(markdown).words.keys()];
}

function localTargets(markdown: string, cog: EudicBlockMatch) {
  return [...cog.body.matchAll(EMBED)].map((match) => parseReferenceEmbedTarget(match[1]!).blockId!);
}

function rootProfile(markdown: string, cog: EudicBlockMatch) {
  const ids = localTargets(markdown, cog).filter((id) => id.startsWith("profile-"));
  const definition = ids.length === 1 ? extractReferenceMarkdownByBlockId(markdown, ids[0]!) : null;
  const profile = definition?.trim().match(/^([^=\n]+)=([^\n]+)$/);
  if (!profile) throw new Error("The Root Entry needs one anchored Profile definition.");
  return JSON.stringify([
    profile[1]!.split(/[,，]/).map(wordKey).sort(),
    profile[2]!.trim().replace(/[;；]$/, "").trim().replace(/\s+/g, " "),
  ]);
}

interface RootFamily {
  id: string;
  line: number;
  heading: number;
  variant: string;
  terms: ReturnType<typeof chainTerms>;
}

function readFamilies(markdown: string, cog: EudicBlockMatch): RootFamily[] {
  const lines = splitLines(markdown);
  const eligible = standaloneLines(lines);
  let heading = -1;
  let variant = "";
  const familyIds = new Set(localTargets(markdown, cog).filter((id) => /^(family|deriv)-/.test(id)));
  const families: RootFamily[] = [];
  for (let i = cog.closingLine + 1; i < lines.length; i += 1) {
    if (!eligible[i]) continue;
    const line = lines[i]!;
    if (/^## /.test(line)) {
      variant = line.trim();
      heading = -1;
    } else if (/^### /.test(line)) {
      heading = i;
    } else {
      const id = line.match(/\s+\^([\w-]+)\s*$/)?.[1];
      if (id && familyIds.has(id)) {
        families.push({ id, line: i, heading, variant, terms: chainTerms(line, id) });
      }
    }
  }
  if (families.length !== familyIds.size) throw new Error("Root families need unique inline chain anchors.");
  return families;
}

async function mergeCapturedRoot(
  app: App, scope: PathScope, root: TFile, before: string, candidate: string, conflicts: string[], blocked: Set<string>,
): Promise<string> {
  const original = readRootStructure(before);
  const incoming = readRootStructure(candidate);
  const originalCog = findEudicBlockMatches(before).find((block) => block.kind === "Cog.")!;
  const incomingCog = findEudicBlockMatches(candidate).find((block) => block.kind === "Cog.")!;
  if (rootProfile(before, originalCog) !== rootProfile(candidate, incomingCog)) {
    throw new Error("The captured Profile differs from the existing Root Entry.");
  }
  const families = readFamilies(before, originalCog);
  const capturedFamilies = readFamilies(candidate, incomingCog);
  const lines = splitLines(before);
  const capturedLines = splitLines(candidate);
  const eligible = standaloneLines(lines);
  const existingMorph = new Map<string, EudicBlockMatch[]>();
  const remember = (block: EudicBlockMatch) => {
    const key = wordKey(headword(block.body));
    const blocks = existingMorph.get(key) ?? [];
    blocks.push(block);
    existingMorph.set(key, blocks);
  };
  for (const block of morphologyBlocks(before)) if (block.openingLine > original.morphStart) remember(block);
  let unresolved = false;
  for (let i = original.morphStart + 1; i < lines.length; i += 1) {
    if (!eligible[i]) continue;
    const wiki = lines[i]!.trim().match(/^!\[\[([^\[\]]+)\]\]$/);
    if (!wiki) continue;
    const { linkpath, blockId } = parseReferenceEmbedTarget(wiki[1]!);
    if (!linkpath || !blockId?.startsWith("morph-")) continue;
    const file = app.metadataCache.getFirstLinkpathDest(linkpath, root.path)
      ?? app.vault.getFileByPath(linkpath.endsWith(".md") ? linkpath : `${linkpath}.md`);
    const target = file && scope.isWordPath(file.path)
      ? extractReferenceMarkdownByBlockId(await app.vault.read(file), blockId) : null;
    const blocks = target ? morphologyBlocks(target) : [];
    if (blocks.length !== 1 || !file || wordKey(getConfiguredWord(getFrontmatter(app, file), file)) !== wordKey(headword(blocks[0]!.body))) {
      conflicts.push(`Unresolved or mismatched Morph. embed · ${lines[i]!.trim()}`);
      unresolved = true;
    } else remember(blocks[0]!);
  }
  const additions = new Map<number, string[]>();
  const newVariants = new Map<string, string[]>();
  const addAt = (index: number, ...text: string[]) => {
    const existing = additions.get(index) ?? [];
    existing.push(...text);
    additions.set(index, existing);
  };
  const capturedMorph = morphologyBlocks(candidate).filter((block) => block.openingLine > incoming.morphStart);
  const parentByWord = new Map<string, RootFamily>();
  for (const family of families) for (const key of family.terms.keys()) {
    if (parentByWord.has(key)) blocked.add(key);
    else parentByWord.set(key, family);
  }
  for (const family of capturedFamilies) {
    const base = [...family.terms.keys()][0]!;
    const existing = parentByWord.get(base);
    const alias = families.find((old) => old.id === family.id);
    if ((existing && [...existing.terms.keys()][0] !== base) || (alias && alias !== existing) ||
        (existing?.variant && existing.variant !== family.variant) || blocked.has(base) ||
        (!existing && (family.heading < 0 || !family.variant || extractReferenceMarkdownByBlockId(before, family.id)))) {
      conflicts.push(`Family identity differs · ^${family.id}`);
      for (const key of family.terms.keys()) blocked.add(key);
      continue;
    }
    const terms: string[] = [];
    const blocks: string[] = [];
    for (const [key, term] of family.terms) {
      const previous = existing?.terms.get(key);
      const owners = parentByWord.get(key);
      const oldMorph = existingMorph.get(key) ?? [];
      const newMorph = capturedMorph.filter((block) => wordKey(headword(block.body)) === key);
      let reason: string | undefined;
      if (blocked.has(key) || (owners && owners !== existing)) reason = "ambiguous family";
      else if (previous && previous.text !== term.text) reason = "different derivation entry";
      else if (oldMorph.length > 1 || newMorph.length > 1) reason = "multiple Morph. blocks";
      else if (oldMorph.length && newMorph.length && !await compareMorphology(app, scope, oldMorph[0]!.body, root.path, newMorph[0]!.body, root.path)) reason = "different Morph. content";
      else if (unresolved && !oldMorph.length && newMorph.length && original.words.has(key)) reason = "an existing Morph. embed could not be resolved";
      if (reason) {
        conflicts.push(`${term.word} · ${reason}`);
        blocked.add(key);
        if (!existing && key === base) break;
        continue;
      }
      if (!previous) terms.push(term.text);
      if (!oldMorph.length && newMorph.length) blocks.push("", blockMarkdown(capturedLines, newMorph[0]!));
    }
    if (existing) {
      const line = lines[existing.line]!;
      const anchorAt = line.lastIndexOf(` ^${existing.id}`);
      if (terms.length) lines[existing.line] = line.slice(0, anchorAt).trimEnd() + " " +
        `→ ${terms.join("→ ")}` + line.slice(anchorAt);
      if (blocks.length) addAt(existing.line + 1, ...blocks, "");
    } else if (terms.length && !blocked.has(base)) {
      const variantIndex = lines.findIndex((line, index) => index > original.morphStart && eligible[index] && line.trim() === family.variant);
      const nextVariant = variantIndex < 0 ? -1 : lines.findIndex((line, index) => index > variantIndex && eligible[index] && /^#{1,2} /.test(line));
      const insertAt = nextVariant < 0 ? lines.length : nextVariant;
      const section = ["", "---", "", capturedLines[family.heading]!, "", `- ${terms.join("→ ")} ^${family.id}`, ...blocks, ""];
      if (variantIndex < 0) {
        const previous = newVariants.get(family.variant) ?? ["", "---", "", family.variant, ""];
        previous.push(...section);
        newVariants.set(family.variant, previous);
      } else addAt(insertAt, ...section);
      addAt(originalCog.closingLine, `![[#^${family.id}]]`);
    }
  }
  for (const section of newVariants.values()) addAt(lines.length, ...section);
  for (const [index, text] of [...additions].sort(([a], [b]) => b - a)) lines.splice(index, 0, ...text);
  const merged = joinLines(lines, before);
  readRootStructure(merged);
  return merged;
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
  options: { candidate?: string; snapshots?: ReadonlyMap<string, string>; blockedPaths?: ReadonlySet<string> } = {},
): Promise<RootReconcilePlan> {
  const before = await app.vault.read(root);
  const mergeConflicts: string[] = [];
  const blocked = new Set<string>();
  const original = options.candidate ? await mergeCapturedRoot(app, scope, root, before, options.candidate, mergeConflicts, blocked) : before;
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
    root: noteChange(root, before, original), words: [], addedCog: 0, migratedMorph: 0,
    reusedMorph: 0, deduplicatedCog: 0, pending: [], conflicts: mergeConflicts,
  };
  const noteReads = new Map<TFile, Promise<string>>();
  const read = (file: TFile): Promise<string> => {
    let snapshot = noteReads.get(file);
    if (!snapshot) {
      const planned = options.snapshots?.get(file.path);
      snapshot = planned === undefined ? app.vault.read(file) : Promise.resolve(planned);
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
    if (blocked.has(key)) continue;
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
    if (options.blockedPaths?.has(file.path)) {
      result.conflicts.push(`${file.path} · incompatible Morph. proposals from multiple Root Entries`);
      continue;
    }
    if (isWordSyncExplicitlyDisabled(app, file)) {
      result.conflicts.push(`${file.path} · Word Entry is disabled`);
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

export async function planRootReconcileBatch(
  app: App, scope: PathScope, roots: readonly TFile[], wordFiles: readonly TFile[],
): Promise<{ plans: RootReconcilePlan[]; errors: string[] }> {
  const proposed = new Map<string, Set<string>>();
  const valid: TFile[] = [];
  const errors: string[] = [];
  for (const root of roots) {
    try {
      const plan = await planRootReconcile(app, scope, root, wordFiles);
      valid.push(root);
      for (const note of plan.words) {
        const body = morphologyBlocks(note.after)[0]?.body;
        if (!body || body === morphologyBlocks(note.before)[0]?.body) continue;
        const entries = proposed.get(note.path) ?? new Set<string>();
        entries.add(body);
        proposed.set(note.path, entries);
      }
    } catch (error) {
      errors.push(`Skipped · ${root.path} · ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  const blockedPaths = new Set([...proposed].filter(([, entries]) => entries.size > 1).map(([path]) => path));
  const snapshots = new Map<string, string>();
  const plans: RootReconcilePlan[] = [];
  for (const root of valid) {
    try {
      const plan = await planRootReconcile(app, scope, root, wordFiles, { snapshots, blockedPaths });
      for (const note of plan.words) snapshots.set(note.path, note.after);
      plans.push(plan);
    } catch (error) {
      errors.push(`Skipped · ${root.path} · ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return { plans, errors };
}

export async function applyRootReconcile(plan: RootReconcilePlan, io: ReconcileIO): Promise<RootReconcileResult> {
  return applyRootReconcileChanges(plan.words, [plan.root], io);
}

export async function applyRootReconcileChanges(
  words: readonly NoteChange[], roots: readonly NoteChange[], io: ReconcileIO,
): Promise<RootReconcileResult> {
  const changed: NoteChange[] = [];
  try {
    const targets = [...words, ...roots];
    if (!targets.some((note) => note.before !== note.after)) return { changed };
    for (const note of targets) await io.assertCurrent(note, note.before);

    for (const note of words) {
      if (note.before === note.after) continue;
      await io.write(note);
      changed.push(note);
    }

    // Verify word targets, including reused blocks, before replacing any source text.
    const changedRoots = roots.filter((note) => note.before !== note.after);
    if (changedRoots.length) {
      for (const note of words) await io.assertCurrent(note, note.after);
      for (const root of changedRoots) {
        await io.write(root);
        changed.push(root);
      }
    }
    return { changed };
  } catch (error) {
    return { changed, error: error instanceof Error ? error.message : String(error) };
  }
}
