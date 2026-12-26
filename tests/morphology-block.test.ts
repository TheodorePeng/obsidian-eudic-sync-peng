import assert from "node:assert/strict";
import { MarkdownView, TFile, type App } from "obsidian";
import { DEFAULT_SETTINGS } from "../src/constants";
import { normalizeEudicBlockKindsFromBody, renderEudicBlockToMarkdown } from "../src/eudic-block";
import { transformMarkdownForEudicRender } from "../src/html-renderer";
import { findAutoBoldMarkerEdit, formatBoldMarkersInMarkdown } from "../src/markdown-bold-markers";
import { PathScope } from "../src/path-scope";
import { extractReferenceMarkdownByBlockId } from "../src/reference-embed-expander";
import { hasPendingReferenceBlocks, ReferenceNoteService } from "../src/reference-note-service";
import { EudicSyncSaveHookController } from "../src/save-hook-controller";
import { buildSemanticBlockTransformOptions } from "../src/semantic-block-transform";

const fence = "```";
const body = [
  "fixture",
  "Root: -fig- = shape；",
  "Mnemonic: shape → take shape；",
  "e.g. An example.",
  "",
  "Additional *author notes*.",
].join("\n");
const morph = [fence + " eudic-block kind=Morph.", body, fence, "", "^morph-fixture"].join("\n");
const olderCog = [fence + " eudic-block kind=Cog.", "Syn. related", fence].join("\n");
const raw = [olderCog, "", "---", morph, "", "---", "![[References/Roots/-fig-#^cog-fig]]", ""].join("\n");
const preserved = extractReferenceMarkdownByBlockId(raw, "morph-fixture");

const presetLikeHeadword = morph.replace("\nfixture\n", "\nSyn. fixture\n");
const ordinaryBlockWithMorphMarker = [fence + " eudic-block kind=Cog.", "Morph. is discussed here.", fence].join("\n");
const presets = [...DEFAULT_SETTINGS.semanticBlockKindPresets];
const normalization = normalizeEudicBlockKindsFromBody(
  [presetLikeHeadword, ordinaryBlockWithMorphMarker, olderCog].join("\n\n"), presets,
);
assert.equal(normalization.normalizedCount, 1);
assert.ok(normalization.markdown.includes(presetLikeHeadword));
assert.ok(normalization.markdown.includes(ordinaryBlockWithMorphMarker));
assert.ok(normalization.markdown.includes(fence + " eudic-block kind=Syn.\nrelated"));

const renderingOptions = buildSemanticBlockTransformOptions(
  { ...DEFAULT_SETTINGS, enableSemanticBlockMarkerBold: true, boldMarkers: ["→", "="] },
  "fixture",
  null,
);
const rendered = renderEudicBlockToMarkdown("Morph.", body, renderingOptions);
assert.equal(rendered, [
  "**Morph.** **fixture**", "",
  "**Root:** -fig- = shape；", "",
  "**Mnemonic:** shape → take shape；", "",
  "**e.g.** An example.", "", "Additional *author notes*.",
].join("\n"));
assert.equal(renderEudicBlockToMarkdown("Morph.", "\n\ne-mail\n"), "**Morph.** **e-mail**");
assert.equal(renderEudicBlockToMarkdown("Morph.", "Root: -fig-"), "**Morph.**\n\n**Root:** -fig-");
assert.equal(renderEudicBlockToMarkdown("Morph.", ""), "**Morph.**");
const output = await transformMarkdownForEudicRender({} as App, undefined, morph, "Words/fixture.md");
assert.ok(output.includes(rendered));

const withMarker = raw + "Root: ordinary note.\n";
const formatted = formatBoldMarkersInMarkdown(withMarker, ["Root:", "→", "=", "morph-fixture"]);
assert.ok(formatted.markdown.includes(morph));
assert.ok(formatted.markdown.endsWith("**Root:** ordinary note.\n"));
const pasteAt = morph.indexOf("Root:");
assert.equal(findAutoBoldMarkerEdit({
  markdown: morph, from: pasteAt, to: pasteAt, insertedText: "→ ", markers: ["→"],
}), null);

let text = raw;
let saves = 0;
const file = new TFile();
file.path = "Words/fixture.md";
file.extension = "md";
let cursor = { line: 0, ch: 0 };
let selectionEnd = { line: 0, ch: 0 };
let created = 0;
const view = new MarkdownView(Object.create(null));
Object.assign(view, {
  file,
  save: async () => { saves += 1; },
  editor: {
    getValue: () => text,
    setValue: (next: string) => { text = next; },
    getCursor: (side?: string) => side === "to" ? selectionEnd : cursor,
    getLine: (line: number) => text.split("\n")[line],
    somethingSelected: () => true,
    getSelection: () => text.split("\n")[cursor.line],
  },
});
const app = {
  workspace: { getLeavesOfType: () => [{ view }] },
  vault: { create: async () => { created += 1; throw new Error("unexpected write"); } },
} as unknown as App;
const hook = new EudicSyncSaveHookController({
  app,
  getSettings: () => DEFAULT_SETTINGS,
  canSyncFile: (candidate): candidate is TFile => candidate === file,
  canFormatBoldMarkers: (candidate): candidate is TFile => candidate === file,
  getSemanticBlockKindPresets: () => presets,
  extractPendingReferences: async () => {},
  toErrorMessage: String,
});
hook.refresh();
await view.save();
assert.equal(saves, 1);
assert.equal(extractReferenceMarkdownByBlockId(text, "morph-fixture"), preserved);
assert.ok(text.includes("---\n" + morph));
assert.ok(text.endsWith("---\n![[References/Roots/-fig-#^cog-fig]]\n"));
assert.ok(text.startsWith(fence + " eudic-block kind=Syn."));
hook.restore();

const service = new ReferenceNoteService(app, new PathScope(DEFAULT_SETTINGS));
cursor = { line: text.split("\n").indexOf("fixture"), ch: 0 };
selectionEnd = { line: cursor.line, ch: "fixture".length };
const beforeExtraction = text;
await assert.rejects(service.extractCurrentEudicBlockToReference(view), /Keep Morph\./);
await assert.rejects(service.createReferenceFromSelection(view), /Keep Morph\./);
await assert.rejects(service.createReferenceFromCurrentParagraph(view), /Keep Morph\./);
cursor = { line: text.split("\n").indexOf("^morph-fixture"), ch: 0 };
selectionEnd = { line: cursor.line, ch: "^morph-fixture".length };
await assert.rejects(service.createReferenceFromSelection(view), /Keep Morph\./);
await assert.rejects(service.createReferenceFromCurrentParagraph(view), /Keep Morph\./);
assert.equal(created, 0);
assert.equal(text, beforeExtraction);

const pending = [fence + "eudic-reference", "A pending reference.", fence].join("\n");
const morphologyWithExample = [fence + fence + " eudic-block kind=Morph.", "fixture", pending, fence + fence].join("\n");
assert.equal(hasPendingReferenceBlocks(morphologyWithExample), false);
assert.equal(hasPendingReferenceBlocks(morphologyWithExample + "\n\n" + pending), true);
