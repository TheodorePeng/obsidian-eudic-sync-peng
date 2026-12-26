import { App, Component, MarkdownRenderer, TFile } from "obsidian";
import { MORPHOLOGY_BLOCK_KIND } from "./constants";
import { annotateAuthoredBlankLines } from "./authored-blank-lines";
import {
  isClosingEudicBlockFenceLine,
  parseEudicBlockFenceLine,
  renderEudicBlockToMarkdown,
  transformEudicBlocksToMarkdown,
} from "./eudic-block";
import type { PathScope } from "./path-scope";
import {
  expandManagedReferenceEmbedsInMarkdownSegments,
  type ExpandedReferenceMarkdownSegment,
  type ReferenceRenderContext,
  type RenderedReferenceDependency,
} from "./reference-embed-expander";
import { protectLeadingThematicBreakFromFrontmatter } from "./render-markdown-frontmatter";
import {
  transformSemanticBlockBody,
  type SemanticBlockTransformOptions,
} from "./semantic-block-transform";
import { stripYamlFrontmatter } from "./word-body";

export type SemanticBlockTransformOptionsResolver = (
  sourcePath: string,
  embeddedFromPath?: string,
) => SemanticBlockTransformOptions | null | Promise<SemanticBlockTransformOptions | null>;
export type SemanticBlockTransformOptionsSource =
  | SemanticBlockTransformOptions
  | SemanticBlockTransformOptionsResolver
  | null;

export interface RenderedMarkdownHtml {
  html: string;
  authoredGapMarkerId: string;
  dependencies?: RenderedReferenceDependency[];
}

function waitForFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function normalizeMarkdown(markdown: string): string {
  return markdown.replace(/\r\n?/g, "\n");
}

function resolveSemanticOptions(
  source: SemanticBlockTransformOptionsSource | undefined,
  sourcePath: string,
  embeddedFromPath?: string,
): SemanticBlockTransformOptions | null | Promise<SemanticBlockTransformOptions | null> {
  if (!source) {
    return null;
  }

  return typeof source === "function" ? source(sourcePath, embeddedFromPath) : source;
}

async function expandReferenceSegments(
  app: App,
  pathScope: PathScope | undefined,
  markdown: string,
  sourcePath: string,
  embeddedFromPath?: string,
  authoredGapMarkerId?: string,
  context?: ReferenceRenderContext,
): Promise<ExpandedReferenceMarkdownSegment[]> {
  return pathScope
    ? expandManagedReferenceEmbedsInMarkdownSegments(
        app,
        pathScope,
        markdown,
        sourcePath,
        new Set<string>(),
        0,
        embeddedFromPath,
        authoredGapMarkerId,
        context,
      )
    : [{ markdown, sourcePath, embeddedFromPath }];
}

async function transformRegularMarkdownForEudicRender(
  app: App,
  pathScope: PathScope | undefined,
  markdown: string,
  sourcePath: string,
  semanticOptions?: SemanticBlockTransformOptionsSource,
  embeddedFromPath?: string,
  authoredGapMarkerId?: string,
  context?: ReferenceRenderContext,
): Promise<string> {
  const segments = await expandReferenceSegments(
    app,
    pathScope,
    markdown,
    sourcePath,
    embeddedFromPath,
    authoredGapMarkerId,
    context,
  );
  const transformedMarkdownSegments: string[] = [];

  for (const segment of segments) {
    transformedMarkdownSegments.push(
      transformEudicBlocksToMarkdown(
        segment.markdown,
        await resolveSemanticOptions(semanticOptions, segment.sourcePath, segment.embeddedFromPath),
      ),
    );
  }

  return transformedMarkdownSegments.join("");
}

export async function transformEudicBlockForRender(
  app: App,
  pathScope: PathScope | undefined,
  kind: string,
  body: string,
  sourcePath: string,
  semanticOptions?: SemanticBlockTransformOptionsSource,
  authoredGapMarkerId?: string,
  context?: ReferenceRenderContext,
): Promise<string> {
  const bodySegments = await expandReferenceSegments(app, pathScope, body, sourcePath, undefined, authoredGapMarkerId,
    kind === MORPHOLOGY_BLOCK_KIND ? { ...context, morphologyBody: true } : context);
  const transformedBodySegments: string[] = [];

  for (const segment of bodySegments) {
    const resolvedOptions = await resolveSemanticOptions(semanticOptions, segment.sourcePath, segment.embeddedFromPath);
    transformedBodySegments.push(
      resolvedOptions ? transformSemanticBlockBody(kind, segment.markdown, resolvedOptions) : segment.markdown,
    );
  }

  return renderEudicBlockToMarkdown(kind, transformedBodySegments.join(""), null);
}

export async function transformMarkdownForEudicRender(
  app: App,
  pathScope: PathScope | undefined,
  markdown: string,
  sourcePath: string,
  semanticOptions?: SemanticBlockTransformOptionsSource,
  authoredGapMarkerId?: string,
  context?: ReferenceRenderContext,
): Promise<string> {
  const normalizedMarkdown = authoredGapMarkerId
    ? annotateAuthoredBlankLines(normalizeMarkdown(markdown), authoredGapMarkerId)
    : normalizeMarkdown(markdown);
  const lines = normalizedMarkdown.split("\n");
  const output: string[] = [];
  let regularLines: string[] = [];

  const flushRegularLines = async (): Promise<void> => {
    if (regularLines.length === 0) {
      return;
    }

    output.push(
      await transformRegularMarkdownForEudicRender(
        app,
        pathScope,
        regularLines.join("\n"),
        sourcePath,
        semanticOptions,
        undefined,
        authoredGapMarkerId,
        context,
      ),
    );
    regularLines = [];
  };

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const currentLine = lines[lineIndex] ?? "";
    const openingFence = parseEudicBlockFenceLine(currentLine);
    if (!openingFence) {
      regularLines.push(currentLine);
      continue;
    }

    let closingLineIndex: number | null = null;
    for (let candidateIndex = lineIndex + 1; candidateIndex < lines.length; candidateIndex += 1) {
      if (isClosingEudicBlockFenceLine(lines[candidateIndex] ?? "", openingFence.fenceToken)) {
        closingLineIndex = candidateIndex;
        break;
      }
    }

    if (closingLineIndex === null) {
      regularLines.push(currentLine);
      continue;
    }

    await flushRegularLines();
    output.push(
      await transformEudicBlockForRender(
        app,
        pathScope,
        openingFence.kind,
        lines.slice(lineIndex + 1, closingLineIndex).join("\n"),
        sourcePath,
        semanticOptions,
        authoredGapMarkerId,
        context,
      ),
    );
    lineIndex = closingLineIndex;
  }

  await flushRegularLines();
  return output.join("\n");
}

export class HtmlRenderer {
  constructor(
    private readonly app: App,
    private readonly pathScope?: PathScope,
  ) {}

  async renderFile(file: TFile): Promise<RenderedMarkdownHtml> {
    const rawMarkdown = await this.app.vault.cachedRead(file);
    const markdown = stripYamlFrontmatter(rawMarkdown);
    return this.renderMarkdown(markdown, file.path);
  }

  async renderMarkdown(
    markdown: string,
    sourcePath: string,
    semanticOptions?: SemanticBlockTransformOptionsSource,
    forSync = false,
  ): Promise<RenderedMarkdownHtml> {
    const container = document.createElement("div");
    const component = new Component();
    const authoredGapMarkerId = globalThis.crypto.randomUUID();
    component.load();
    const dependencies: RenderedReferenceDependency[] = [];

    try {
      const transformedMarkdown = await transformMarkdownForEudicRender(
        this.app, this.pathScope, markdown, sourcePath, semanticOptions, authoredGapMarkerId,
        { forSync, dependencies, files: new Map() },
      );
      const renderableMarkdown = protectLeadingThematicBreakFromFrontmatter(transformedMarkdown);
      await MarkdownRenderer.render(this.app, renderableMarkdown, container, sourcePath, component);
      await waitForFrame();
      return {
        html: container.innerHTML,
        authoredGapMarkerId,
        dependencies,
      };
    } finally {
      component.unload();
    }
  }
}
