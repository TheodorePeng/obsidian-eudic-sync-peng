import type { App } from "obsidian";
import { getReferenceType } from "./reference-properties";
import { MORPHOLOGY_BLOCK_KIND } from "./constants";
import { findEudicBlockMatches, isClosingEudicBlockFenceLine, parseEudicBlockFenceLine } from "./eudic-block";
import { annotateAuthoredBlankLines } from "./authored-blank-lines";
import type { PathScope } from "./path-scope";
import { resolveManagedReferencePath } from "./reference-links";
import { stripYamlFrontmatter, trimBoundaryBlankLines } from "./word-body";

const EMBED_PATTERN = /!\[\[([^[\]\n]+)\]\]/g;
const MAX_REFERENCE_EMBED_DEPTH = 4;

export interface ParsedReferenceEmbedTarget {
  linkpath: string;
  blockId: string | null;
}

export interface ExpandedReferenceMarkdownSegment {
  markdown: string;
  sourcePath: string;
  embeddedFromPath?: string;
}

export interface RenderedReferenceDependency {
  sourcePath: string;
  target: string;
  path: string | null;
  markdown: string | null;
  structured: boolean;
  profile?: true;
}

export interface ReferenceRenderContext {
  dependencies?: RenderedReferenceDependency[];
  forSync?: boolean;
  insideSharedCog?: boolean;
  morphologyBody?: boolean;
  files?: Map<string, Promise<string>>;
}

function normalizeMarkdown(markdown: string): string {
  return markdown.replace(/\r\n?/g, "\n");
}

function escapeForRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripAlias(rawTarget: string): string {
  return rawTarget.split("|")[0]?.trim() ?? rawTarget.trim();
}

export function parseReferenceEmbedTarget(rawTarget: string): ParsedReferenceEmbedTarget {
  const targetWithoutAlias = stripAlias(rawTarget);
  const hashIndex = targetWithoutAlias.indexOf("#");
  const linkpath = (hashIndex >= 0 ? targetWithoutAlias.slice(0, hashIndex) : targetWithoutAlias).trim();
  const subpath = hashIndex >= 0 ? targetWithoutAlias.slice(hashIndex + 1).trim() : "";

  return {
    linkpath,
    blockId: subpath.startsWith("^") ? subpath.slice(1).trim() || null : null,
  };
}

function isStandaloneBlockAnchorLine(line: string, blockId: string): boolean {
  return new RegExp(`^\\s*\\^${escapeForRegex(blockId)}\\s*$`).test(line);
}

function stripInlineBlockAnchor(line: string, blockId: string): string | null {
  const pattern = new RegExp(`^(.*?)(?:\\s+)\\^${escapeForRegex(blockId)}\\s*$`);
  const match = line.match(pattern);
  if (!match) {
    return null;
  }

  return (match[1] ?? "").replace(/\s+$/, "");
}

function stripAnyInlineBlockAnchor(line: string): string {
  return line.replace(/\s+\^[A-Za-z0-9][A-Za-z0-9_-]*\s*$/, "");
}

export function stripReferenceBlockAnchors(markdown: string): string {
  const lines = normalizeMarkdown(markdown).split("\n");
  const output: string[] = [];

  for (const line of lines) {
    if (/^\s*\^[A-Za-z0-9][A-Za-z0-9_-]*\s*$/.test(line)) {
      continue;
    }

    output.push(stripAnyInlineBlockAnchor(line));
  }

  return trimBoundaryBlankLines(output.join("\n"));
}

function findOpeningFenceLine(lines: string[], closingLineIndex: number): number | null {
  const closingLine = lines[closingLineIndex] ?? "";
  const closingMatch = closingLine.match(/^\s*(`{3,}|~{3,})\s*$/);
  if (!closingMatch) {
    return null;
  }

  const fenceToken = closingMatch[1] ?? "";
  const fenceCharacter = fenceToken[0] ?? "`";
  const minimumLength = fenceToken.length;
  const fencePattern = new RegExp(`^\\s*${escapeForRegex(fenceCharacter)}{${minimumLength},}`);

  for (let lineIndex = closingLineIndex - 1; lineIndex >= 0; lineIndex -= 1) {
    if (fencePattern.test(lines[lineIndex] ?? "")) {
      return lineIndex;
    }
  }

  return null;
}

function findPreviousContentLine(lines: string[], anchorLineIndex: number): number | null {
  for (let lineIndex = anchorLineIndex - 1; lineIndex >= 0; lineIndex -= 1) {
    const line = lines[lineIndex] ?? "";
    if (line.trim().length > 0) {
      return lineIndex;
    }
  }

  return null;
}

function findContiguousBlockStart(lines: string[], endLineIndex: number): number {
  let startLineIndex = endLineIndex;

  while (startLineIndex > 0) {
    const previousLine = lines[startLineIndex - 1] ?? "";
    if (!previousLine.trim() || /^\s*\^[A-Za-z0-9][A-Za-z0-9_-]*\s*$/.test(previousLine)) {
      break;
    }

    startLineIndex -= 1;
  }

  return startLineIndex;
}

function findContiguousBlockEnd(lines: string[], startLineIndex: number): number {
  let endLineIndex = startLineIndex;

  while (endLineIndex < lines.length - 1) {
    const nextLine = lines[endLineIndex + 1] ?? "";
    if (!nextLine.trim() || /^\s*\^[A-Za-z0-9][A-Za-z0-9_-]*\s*$/.test(nextLine)) {
      break;
    }

    endLineIndex += 1;
  }

  return endLineIndex;
}

export function extractReferenceMarkdownByBlockId(markdown: string, blockId: string): string | null {
  const body = stripYamlFrontmatter(normalizeMarkdown(markdown));
  const lines = body.split("\n");

  const anchors = lines.filter((line) =>
    isStandaloneBlockAnchorLine(line, blockId) || stripInlineBlockAnchor(line, blockId) !== null,
  );
  if (anchors.length !== 1) {
    return null;
  }

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    if (!isStandaloneBlockAnchorLine(lines[lineIndex] ?? "", blockId)) {
      continue;
    }

    const contentLineIndex = findPreviousContentLine(lines, lineIndex);
    if (contentLineIndex === null) {
      return null;
    }

    const openingFenceLine = findOpeningFenceLine(lines, contentLineIndex);
    if (openingFenceLine !== null) {
      return trimBoundaryBlankLines(lines.slice(openingFenceLine, contentLineIndex + 1).join("\n"));
    }

    const blockStart = findContiguousBlockStart(lines, contentLineIndex);
    return trimBoundaryBlankLines(lines.slice(blockStart, contentLineIndex + 1).join("\n"));
  }

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const strippedLine = stripInlineBlockAnchor(lines[lineIndex] ?? "", blockId);
    if (strippedLine === null) {
      continue;
    }

    const blockStart = findContiguousBlockStart(lines, lineIndex);
    const blockEnd = findContiguousBlockEnd(lines, lineIndex);
    const blockLines = lines.slice(blockStart, blockEnd + 1);
    blockLines[lineIndex - blockStart] = strippedLine;
    return trimBoundaryBlankLines(blockLines.join("\n"));
  }

  return null;
}

function extractProfileLine(markdown: string, blockId: string): string | null {
  const paragraph = extractReferenceMarkdownByBlockId(markdown, blockId);
  if (!paragraph || /\n|!\[\[|^\s*(?:[#>`~]|[-*+]\s)/.test(paragraph)) return null;
  const lines = stripYamlFrontmatter(normalizeMarkdown(markdown)).split("\n");
  let inProfile = false;
  for (const line of lines) {
    if (/^#\s/.test(line)) inProfile = /^#\s+Profile\s*$/.test(line);
    if (inProfile && stripInlineBlockAnchor(line, blockId) === paragraph) return paragraph;
  }
  return null;
}

async function resolveMorphologyProfile(
  app: App, scope: PathScope, sourcePath: string, target: string, context: ReferenceRenderContext,
): Promise<RenderedReferenceDependency> {
  const { linkpath, blockId } = parseReferenceEmbedTarget(target);
  const expectedPath = linkpath.endsWith(".md") ? linkpath : linkpath + ".md";
  const file = blockId?.startsWith("profile-") && linkpath && scope.isReferencePath(expectedPath)
    ? app.vault.getFileByPath(expectedPath)
    : null;
  const root = !!file && getReferenceType(app.metadataCache.getFileCache(file)?.frontmatter ?? {}) === "root";
  let markdown: string | null = null;
  if (root && blockId) {
    const read = context.files?.get(file.path) ?? app.vault.cachedRead(file);
    context.files?.set(file.path, read);
    markdown = extractProfileLine(await read, blockId);
  }
  return { sourcePath, target, path: file?.path ?? null, markdown, structured: root, profile: true };
}

async function resolveRenderedReference(
  app: App,
  pathScope: PathScope,
  sourcePath: string,
  rawTarget: string,
  context: ReferenceRenderContext,
): Promise<RenderedReferenceDependency> {
  const { linkpath, blockId } = parseReferenceEmbedTarget(rawTarget);
  let path = linkpath
    ? resolveManagedReferencePath(app, pathScope, sourcePath, linkpath)
    : blockId && pathScope.isReferencePath(sourcePath) ? sourcePath : null;
  const allowWordBlock = !context.forSync && !!blockId && pathScope.isReferencePath(sourcePath);
  let wordTarget = false;
  if (linkpath && blockId && (blockId.startsWith("cog-") || (!path && allowWordBlock)) && !/[\/\\]/.test(linkpath)) {
    const basename = linkpath.replace(/\.md$/i, "");
    const matches = app.vault.getMarkdownFiles().filter((candidate) =>
      candidate.basename === basename && (pathScope.isReferencePath(candidate.path)
        || (allowWordBlock && pathScope.isWordPath(candidate.path))),
    );
    if (matches.length > 1) {
      return { sourcePath, target: rawTarget, path: null, markdown: null, structured: false };
    }
  }
  if (!path && linkpath && allowWordBlock) {
    const destination = app.metadataCache.getFirstLinkpathDest(linkpath, sourcePath)
      ?? app.vault.getFileByPath(linkpath.endsWith(".md") ? linkpath : `${linkpath}.md`);
    if (destination?.extension === "md" && pathScope.isWordPath(destination.path)) {
      path = destination.path;
      wordTarget = true;
    }
  }

  const file = path ? app.vault.getFileByPath(path) : null;
  if (!file) {
    return { sourcePath, target: rawTarget, path: null, markdown: null, structured: false };
  }

  const read = context.files?.get(file.path) ?? app.vault.cachedRead(file);
  context.files?.set(file.path, read);
  const rawMarkdown = await read;
  const markdown = blockId
    ? extractReferenceMarkdownByBlockId(rawMarkdown, blockId)
    : stripReferenceBlockAnchors(stripYamlFrontmatter(rawMarkdown));
  const kind = parseEudicBlockFenceLine(markdown?.split("\n", 1)[0] ?? "")?.kind;
  const type = pathScope.isReferencePath(file.path) ? getReferenceType(app.metadataCache.getFileCache?.(file)?.frontmatter ?? {}) : null;
  return {
    sourcePath,
    target: rawTarget,
    structured: type === "root" || type === "affix",
    path: file.path,
    markdown: wordTarget && kind !== MORPHOLOGY_BLOCK_KIND ? null : markdown,
  };
}

export async function renderedReferencesAreCurrent(
  app: App,
  pathScope: PathScope,
  dependencies: readonly RenderedReferenceDependency[],
): Promise<boolean> {
  const context: ReferenceRenderContext = { forSync: true, files: new Map() };
  for (const dependency of dependencies) {
    const resolve = dependency.profile ? resolveMorphologyProfile : resolveRenderedReference;
    const current = await resolve(app, pathScope, dependency.sourcePath, dependency.target, context);
    if (current.path !== dependency.path || current.markdown !== dependency.markdown || current.structured !== dependency.structured) {
      return false;
    }
  }
  return true;
}

function findLiteralEmbedRanges(markdown: string): Array<{ start: number; end: number }> {
  const ranges: Array<{ start: number; end: number }> = [];
  let fence: { token: string; start: number; literal: boolean } | null = null;
  let offset = 0;
  for (const line of markdown.split("\n")) {
    if (fence) {
      if (isClosingEudicBlockFenceLine(line, fence.token)) {
        if (fence.literal) ranges.push({ start: fence.start, end: offset + line.length });
        fence = null;
      }
    } else {
      const opening = line.match(/^\s*(`{3,}|~{3,})/);
      if (opening) {
        fence = { token: opening[1]!, start: offset, literal: !parseEudicBlockFenceLine(line) };
      }
    }
    if (!fence?.literal) {
      for (const inline of line.matchAll(/(`+)[^`]+\1/g)) {
        const start = offset + (inline.index ?? 0);
        ranges.push({ start, end: start + inline[0].length });
      }
    }
    offset += line.length + 1;
  }
  if (fence?.literal) ranges.push({ start: fence.start, end: markdown.length });
  return ranges;
}

function pushSegment(segments: ExpandedReferenceMarkdownSegment[], segment: ExpandedReferenceMarkdownSegment): void {
  if (!segment.markdown) {
    return;
  }

  const previous = segments[segments.length - 1];
  if (previous && previous.sourcePath === segment.sourcePath && previous.embeddedFromPath === segment.embeddedFromPath) {
    previous.markdown += segment.markdown;
    return;
  }

  segments.push({ ...segment });
}

export async function expandManagedReferenceEmbedsInMarkdownSegments(
  app: App,
  pathScope: PathScope,
  markdown: string,
  sourcePath: string,
  visited = new Set<string>(),
  depth = 0,
  embeddedFromPath?: string,
  authoredGapMarkerId?: string,
  context: ReferenceRenderContext = {},
): Promise<ExpandedReferenceMarkdownSegment[]> {
  if (!markdown.includes("![[") || !markdown.includes("]]")) {
    return [{ markdown, sourcePath, embeddedFromPath }];
  }

  const normalizedMarkdown = normalizeMarkdown(markdown);
  const output: ExpandedReferenceMarkdownSegment[] = [];
  const literals = findLiteralEmbedRanges(normalizedMarkdown);
  const morphologyRanges = context.morphologyBody ? [] : findEudicBlockMatches(normalizedMarkdown)
    .filter((block) => block.kind === MORPHOLOGY_BLOCK_KIND);
  const rootFieldOffsets = new Set<number>();
  let lineOffset = 0;
  normalizedMarkdown.split("\n").forEach((line, lineIndex) => {
    if (/^Root:[ \t]+/.test(line) && (context.morphologyBody || morphologyRanges.some(
      (block) => lineIndex > block.openingLine && lineIndex < block.closingLine,
    ))) rootFieldOffsets.add(lineOffset);
    lineOffset += line.length + 1;
  });
  let cursor = 0;

  for (const match of normalizedMarkdown.matchAll(EMBED_PATTERN)) {
    const index = match.index ?? 0;
    if (literals.some((range) => index >= range.start && index < range.end)) continue;
    const rawTarget = match[1] ?? "";
    const { blockId } = parseReferenceEmbedTarget(rawTarget);
    const atRootField = rootFieldOffsets.has(normalizedMarkdown.lastIndexOf("\n", index - 1) + 1);
    if (atRootField && blockId?.startsWith("profile-")) {
      const dependency = await resolveMorphologyProfile(app, pathScope, sourcePath, rawTarget, context);
      context.dependencies?.push(dependency);
      if (!dependency.markdown && context.forSync) {
        throw new Error(`Cannot expand Morph. Profile ![[${rawTarget}]] in ${sourcePath}. Check the Root Entry path and unique Profile anchor.`);
      }
      let value = dependency.markdown ?? `[Unavailable Profile: ${rawTarget}]`;
      if (/^[ \t]*[;；]/.test(normalizedMarkdown.slice(index + match[0].length))) {
        value = value.replace(/[;；]\s*$/, "");
      }
      pushSegment(output, { markdown: normalizedMarkdown.slice(cursor, index) + value, sourcePath, embeddedFromPath });
      cursor = index + match[0].length;
      continue;
    }
    const namedCog = blockId?.startsWith("cog-") === true;
    const dependency = await resolveRenderedReference(app, pathScope, sourcePath, rawTarget, context);
    context.dependencies?.push(dependency);
    const visitKey = `${dependency.path}#${blockId ?? ""}`;
    const targetKind = parseEudicBlockFenceLine(dependency.markdown?.split("\n", 1)[0] ?? "")?.kind;
    const sharedCog = namedCog || (dependency.structured && !!blockId && targetKind === "Cog.");
    const required = context.forSync && (sharedCog || context.insideSharedCog);
    if (context.forSync && dependency.structured && dependency.path !== sourcePath && !sharedCog) {
      throw new Error(`Embed a shared Cog. block instead of ![[${rawTarget}]] in ${sourcePath}.`);
    }

    pushSegment(output, {
      markdown: normalizedMarkdown.slice(cursor, index),
      sourcePath,
      embeddedFromPath,
    });
    cursor = index + match[0].length;

    if (!dependency.path || !dependency.markdown || visited.has(visitKey) ||
        depth >= MAX_REFERENCE_EMBED_DEPTH || (sharedCog && targetKind !== "Cog.")) {
      if (required) {
        throw new Error(`Cannot expand shared Cog. reference ![[${rawTarget}]] in ${sourcePath}. Check the target file, block ID and reference cycle.`);
      }
      pushSegment(output, { markdown: match[0], sourcePath, embeddedFromPath });
      continue;
    }

    const nextVisited = new Set(visited);
    nextVisited.add(visitKey);
    const nextEmbeddedFrom = dependency.path === sourcePath ? embeddedFromPath : sourcePath;
    const referenceMarkdown = authoredGapMarkerId
      ? annotateAuthoredBlankLines(dependency.markdown, authoredGapMarkerId)
      : dependency.markdown;
    const expandedSegments = await expandManagedReferenceEmbedsInMarkdownSegments(
      app, pathScope, referenceMarkdown, dependency.path, nextVisited, depth + 1, nextEmbeddedFrom,
      authoredGapMarkerId, { ...context, insideSharedCog: context.insideSharedCog || sharedCog },
    );

    if (sharedCog) {
      pushSegment(output, {
        markdown: expandedSegments.map((segment) => segment.markdown).join(""),
        sourcePath: dependency.path,
        embeddedFromPath: nextEmbeddedFrom,
      });
    } else {
      for (const segment of expandedSegments) {
        pushSegment(output, segment);
      }
    }
  }

  pushSegment(output, {
    markdown: normalizedMarkdown.slice(cursor),
    sourcePath,
    embeddedFromPath,
  });
  return output.length > 0 ? output : [{ markdown, sourcePath, embeddedFromPath }];
}

export async function expandManagedReferenceEmbedsInMarkdown(
  app: App,
  pathScope: PathScope,
  markdown: string,
  sourcePath: string,
  visited = new Set<string>(),
  depth = 0,
): Promise<string> {
  const segments = await expandManagedReferenceEmbedsInMarkdownSegments(
    app, pathScope, markdown, sourcePath, visited, depth,
  );
  return segments.map((segment) => segment.markdown).join("");
}
