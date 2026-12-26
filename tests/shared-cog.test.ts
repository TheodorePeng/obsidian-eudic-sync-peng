import assert from "node:assert/strict";
import { Component, MarkdownRenderer, type App, type TFile } from "obsidian";
import { parseHTML } from "linkedom";
import { EudicApiClient } from "../src/eudic-api";
import { DEFAULT_SETTINGS } from "../src/constants";
import { sha256Hex } from "../src/hash";
import { transformMarkdownForEudicRender } from "../src/html-renderer";
import { PathScope } from "../src/path-scope";
import { renderedReferencesAreCurrent, type ReferenceRenderContext } from "../src/reference-embed-expander";
import { buildSemanticBlockTransformOptions } from "../src/semantic-block-transform";
import { migrateLoadedSettings } from "../src/settings-data";
import { SyncService } from "../src/sync-service";
import { prepareWordOutputMarkdown } from "../src/word-output";

const settings = { ...DEFAULT_SETTINGS, wordFolder: "Vocabulary/Words", referenceFolder: "Vocabulary/References" };
const scope = new PathScope(settings);
const root = "Vocabulary/References/Roots/-merg-, -mers-.md";
const word = "Vocabulary/Words/emerge.md";
const legacy = "Vocabulary/References/ref-legacy.md";
const fence = "```";
const block = (kind: string, body: string, id?: string) =>
  [fence + " eudic-block kind=" + kind, body, fence, ...(id ? ["", "^" + id] : [])].join("\n");
const cogEmbed = "![[Vocabulary/References/Roots/-merg-, -mers-#^cog-merg-mers]]";
const morphEmbed = "![[Vocabulary/Words/emerge#^morph-emerge]]";
const rootMarkdown = [
  "# Profile", "", "-merg-, -mers- = to dip ^profile-merg-mers", "", "# Cognates", "",
  block("Cog.", "![[#^profile-merg-mers]]\n\n![[#^family-emerge]]\n\n![[#^deriv-immerse]]", "cog-merg-mers"),
  "", "# Morphology", "", "- emerge v. 出现；→ emergence n. 出现； ^family-emerge",
  "", morphEmbed, "", "- immerse v. 沉浸； ^deriv-immerse",
  "", block("Morph.", "immerse\nRoot: -mers-"),
].join("\n");
const wordMarkdown = [
  "出现。", "", block("Cog.", "Original handwritten content."), "", "![[References/ref-legacy#^ref-main]]",
  "", "---", block("Morph.", "emerge\nRoot: -merg-\nMnemonic: 浮出水面。", "morph-emerge"),
  "", "---", cogEmbed,
].join("\n");
const data = new Map([[root, rootMarkdown], [word, wordMarkdown], [legacy, "Old reference ^ref-main"]]);
const files = new Map<string, TFile>();
function addFile(path: string): TFile {
  const basename = path.split("/").pop()!.slice(0, -3);
  const file = { path, basename, extension: "md" } as TFile;
  files.set(path, file);
  return file;
}
for (const path of data.keys()) addFile(path);
let reads = 0;
const app = {
  vault: {
    getName: () => "Isolated Phase 3",
    getFileByPath: (path: string) => files.get(path) ?? null,
    getMarkdownFiles: () => Array.from(files.values()),
    cachedRead: async (file: TFile) => {
      reads += 1;
      return data.get(file.path);
    },
  },
  metadataCache: {
    getFileCache: (file: TFile) => ({
      frontmatter: file.path === word
        ? { lang: "en", eudic_link_id: "w-emerge", eudic_url: "https://dict.eudic.net/dicts/en/emerge" }
        : file.path === legacy ? {} : { reference_type: "root" },
    }),
    getFirstLinkpathDest: (target: string) => files.get(target + ".md") ?? files.get("Vocabulary/" + target + ".md")
      ?? Array.from(files.values()).find((file) => file.basename === target),
  },
} as unknown as App;
function render(body: string, sourcePath: string, context: ReferenceRenderContext) {
  const formatting = buildSemanticBlockTransformOptions({
    ...settings, enableSemanticBlockWordBold: true, enableSemanticBlockWordLinks: true,
    semanticBlockWordBoldKinds: ["Cog."],
  }, "emerge", "https://example.com/emerge");
  return transformMarkdownForEudicRender(app, scope, body, sourcePath, formatting, undefined, {
    files: new Map(), ...context,
  });
}

assert.equal(migrateLoadedSettings({}).settings.includeMorphologyInEudicNotes, true);
assert.equal(migrateLoadedSettings({ includeMorphologyInEudicNotes: false }).settings.includeMorphologyInEudicNotes, false);
const dependencies: NonNullable<ReferenceRenderContext["dependencies"]> = [];
const enabled = await render(prepareWordOutputMarkdown(wordMarkdown, true), word, { forSync: true, dependencies });
assert.equal(reads, 2, "each source document is read once per render");
assert.equal((enabled.match(/\*\*Cog\.\*\*/g) ?? []).length, 2);
assert.match(enabled, /\[\*\*emerge\*\*\]\(https:\/\/example.com\/emerge\)/);
assert.ok(enabled.includes("Old reference"));
assert.ok(enabled.indexOf("-merg-, -mers- = to dip") < enabled.indexOf("emergence"), enabled);
assert.ok(enabled.indexOf("emergence") < enabled.indexOf("immerse v."));
assert.ok(enabled.indexOf("**Morph.**") < enabled.lastIndexOf("**Cog.**"));
assert.doesNotMatch(enabled, /!\[\[|\^morph-|# Morphology/);

const reverse = await render(morphEmbed, root, {});
assert.match(reverse, /\*\*Morph\.\*\* \*\*emerge\*\*/);
assert.doesNotMatch(reverse, /Cog\.|Original handwritten/);
assert.ok((await render("![[Vocabulary/Words/emerge]]", root, {})).includes("![["));
const disabled = await render(prepareWordOutputMarkdown(wordMarkdown, false), word, { forSync: true });
assert.doesNotMatch(disabled, /\*\*Morph\.\*\*|\^morph-fixture|浮出水面/);
assert.equal((disabled.match(/^---$/gm) ?? []).length, 1);
assert.equal(await sha256Hex(disabled), await sha256Hex(await render(
  prepareWordOutputMarkdown(wordMarkdown.replace("浮出水面", "changed only locally"), false), word, { forSync: true },
)));
assert.equal(await renderedReferencesAreCurrent(app, scope, dependencies), true);
data.set(root, rootMarkdown.replace("Root: -mers-", "Root: -mers- new description"));
assert.equal(await renderedReferencesAreCurrent(app, scope, dependencies), true);
data.set(root, rootMarkdown.replace("to dip", "changed definition"));
assert.equal(await renderedReferencesAreCurrent(app, scope, dependencies), false);
data.set(root, rootMarkdown.replace("^profile-merg-mers", "^other"));
await assert.rejects(render(cogEmbed, word, { forSync: true }), /profile-merg-mers/);
data.set(root, rootMarkdown.replace("![[#^family-emerge]]", "![[#^cog-merg-mers]]"));
await assert.rejects(render(cogEmbed, word, { forSync: true }), /cycle/);
data.set(root, rootMarkdown + "\n\nDuplicate ^family-emerge");
await assert.rejects(render(cogEmbed, word, { forSync: true }), /family-emerge/);
data.set(root, rootMarkdown);

const alternate = "Vocabulary/References/Other/-merg-, -mers-.md";
addFile(alternate);
data.set(alternate, rootMarkdown.replace("to dip", "alternate"));
await assert.rejects(render("![[-merg-, -mers-#^cog-merg-mers]]", word, { forSync: true }), /Cannot expand/);
assert.ok((await render(cogEmbed, word, { forSync: true })).includes("to dip"));
await assert.rejects(render("![[Vocabulary/References/Roots/-merg-, -mers-]]", word, { forSync: true }), /Embed a shared Cog/);
assert.ok((await render("`![[unavailable#^cog-example]]`", word, { forSync: true })).includes("unavailable"));

const service = new SyncService({
  app, pathScope: scope, managedFiles: { getFile: () => null } as never,
  getSettings: () => settings,
  ensureWordLinkId: async () => "w-emerge",
  writeSyncFrontmatter: async () => {},
});
const originalRenderer = MarkdownRenderer.render;
const originalLoad = Component.prototype.load;
const originalUnload = Component.prototype.unload;
const originalUpload = EudicApiClient.prototype.overwriteNotePreservingAttachments;
const oldDocument = globalThis.document;
const oldWindow = globalThis.window;
const dom = parseHTML("<html></html>");
let uploads = 0;
let renders = 0;
try {
  globalThis.document = dom.document as unknown as Document;
  globalThis.window = { requestAnimationFrame: (callback: FrameRequestCallback) => { callback(0); return 0; } } as Window & typeof globalThis;
  Component.prototype.load = () => {};
  Component.prototype.unload = () => {};
  EudicApiClient.prototype.overwriteNotePreservingAttachments = async () => { uploads += 1; };
  // The desktop renderer is unavailable here. Turn fixture lines into DOM and exercise the real final HTML serializer.
  MarkdownRenderer.render = async (_app, source, element) => {
    renders += 1;
    for (const line of source.split("\n").filter((line) => !!line.trim())) {
      const node = globalThis.document.createElement(line === "---" ? "hr" : "p");
      if (line !== "---") node.textContent = line;
      element.appendChild(node);
    }
  };

  const getPrepared = () => service.prepareWordSync(files.get(word)!);
  const prepared = await getPrepared();
  assert.match(prepared.finalNoteHtml, /to dip/);
  assert.match(prepared.finalNoteHtml, /浮出水面/);
  assert.doesNotMatch(prepared.finalNoteHtml, /#\^cog-|#\^profile-|\^morph-/);
  assert.equal((await getPrepared()).currentHash, prepared.currentHash);
  assert.equal(renders, 1);

  settings.includeMorphologyInEudicNotes = false;
  await assert.rejects(service.commitPreparedWordSync(prepared), /setting changed/);
  const withoutMorph = await getPrepared();
  assert.doesNotMatch(withoutMorph.finalNoteHtml, /浮出水面/);
  data.set(word, wordMarkdown.replace("浮出水面", "hidden edit"));
  assert.equal((await getPrepared()).currentHash, withoutMorph.currentHash);
  assert.equal(renders, 2, "hidden Morph. edits keep the final render cached");

  settings.includeMorphologyInEudicNotes = true;
  const changedMorph = await getPrepared();
  assert.match(changedMorph.finalNoteHtml, /hidden edit/);
  data.set(root, rootMarkdown.replace("Root: -mers-", "Root: -mers- new description"));
  assert.deepEqual(await service.invalidateChangedReferenceBlocks(root), { changed: [], unchanged: [word] });
  assert.equal((await getPrepared()).currentHash, changedMorph.currentHash);

  data.set(root, rootMarkdown.replace("to dip", "different text before upload"));
  await assert.rejects(service.commitPreparedWordSync(changedMorph), /Reference content changed/);
  assert.deepEqual(await service.invalidateChangedReferenceBlocks(root), { changed: [word], unchanged: [] });
  assert.notEqual((await getPrepared()).currentHash, changedMorph.currentHash);
  data.set(root, rootMarkdown.replace("^profile-merg-mers", "^other"));
  const result = await service.syncWord(files.get(word)!);
  assert.equal(result.uploaded, false);
  assert.match(result.error ?? "", /profile-merg-mers/);
  // Isolate Morph. dependencies from shared Cog. dependencies.
  const mit = "Vocabulary/References/Roots/-mit-, -miss-.md";
  addFile(mit);
  const mitProfile = "# Profile\n\n-mit-, -miss- = to send 发送； ^profile-mit-miss\n\n# Cognates\n\nUnrelated material.\n";
  const target = "![[Vocabulary/References/Roots/-mit-, -miss-#^profile-mit-miss]]";
  const linked = block("Morph.", "emerge\nRoot: -manu- = hand 手；" + target + "；" + target + "\nMnemonic: fixture", "morph-emerge");
  data.set(mit, mitProfile);
  data.set(word, "Short meaning.\n\n" + linked);
  const profileSync = await getPrepared();
  assert.match(profileSync.finalNoteHtml, /-manu- = hand 手；-mit-, -miss- = to send 发送；-mit-, -miss- = to send 发送；/);
  assert.doesNotMatch(profileSync.finalNoteHtml, /Unrelated|profile-mit|！|；；/);
  data.set(mit, mitProfile.replace("Unrelated material.", "Only Cognates changed"));
  assert.deepEqual(await service.invalidateChangedReferenceBlocks(mit), { changed: [], unchanged: [word] });
  data.set(mit, mitProfile.replace("to send", "to dispatch"));
  await assert.rejects(service.commitPreparedWordSync(profileSync), /Reference content changed/);
  assert.deepEqual(await service.invalidateChangedReferenceBlocks(mit), { changed: [word], unchanged: [] });
  assert.match((await getPrepared()).finalNoteHtml, /to dispatch/);
  for (const invalid of [
    mitProfile.replace("^profile-mit-miss", "^other"),
    mitProfile + "\nDuplicate ^profile-mit-miss",
    mitProfile.replace("to send 发送；", target),
    mitProfile.replace("# Profile", "# Other"),
  ]) {
    data.set(mit, invalid);
    await assert.rejects(getPrepared(), /Cannot expand Morph. Profile/);
    assert.match(await render(linked, word, {}), /Unavailable Profile/);
    settings.includeMorphologyInEudicNotes = false;
    assert.doesNotMatch((await getPrepared()).finalNoteHtml, /fixture|profile-mit/);
    settings.includeMorphologyInEudicNotes = true;
  }
  data.set(mit, mitProfile);
  await assert.rejects(render(target, word, { forSync: true }), /Embed a shared Cog/);
  await assert.rejects(render(block("Morph.", "emerge\nMnemonic: " + target), word, { forSync: true }), /Embed a shared Cog/);
  assert.match(await render(morphEmbed, root, {}), /to send/);
  assert.equal(uploads, 0);
} finally {
  MarkdownRenderer.render = originalRenderer;
  Component.prototype.load = originalLoad;
  Component.prototype.unload = originalUnload;
  EudicApiClient.prototype.overwriteNotePreservingAttachments = originalUpload;
  globalThis.document = oldDocument;
  globalThis.window = oldWindow;
}
