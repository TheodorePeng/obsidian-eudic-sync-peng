import assert from "node:assert/strict";
import { parseYaml, TFile, type App, type MarkdownView } from "obsidian";
import { DEFAULT_SETTINGS } from "../src/constants";
import { buildManagedFileProtocolUrl, resolveManagedFileFromProtocol } from "../src/eudic-link";
import { ManagedFileRegistry } from "../src/managed-file-registry";
import { PathScope } from "../src/path-scope";
import { extractReferenceMarkdownByBlockId } from "../src/reference-embed-expander";
import { ReferenceGraphService } from "../src/reference-index-service";
import { ReferenceNoteService } from "../src/reference-note-service";
import { ensureReferenceProperties, getReferenceType } from "../src/reference-properties";
import { getWordNoteContext } from "../src/note-metadata";

const unspecified = { type: "study-note", eudic_link_id: "r-block" };
assert.equal(getReferenceType(unspecified), "block");
ensureReferenceProperties(unspecified);
assert.deepEqual(unspecified, { type: "study-note", eudic_link_id: "r-block" });
assert.equal(getReferenceType({ type: "root", reference_type: "affix" }), "affix");
const unknownType = { type: "root", reference_type: "custom", eudic_link_id: "r-custom" };
ensureReferenceProperties(unknownType);
assert.equal(getReferenceType(unknownType), null);
assert.equal(unknownType.reference_type, "custom");

const scope = new PathScope({ ...DEFAULT_SETTINGS, wordFolder: "Vocabulary/Words", referenceFolder: "Vocabulary/References" });
const files = new Map<string, TFile>();
const markdown = new Map<string, string>();
const properties = new Map<string, Record<string, unknown>>();

function addNote(path: string, content: string, frontmatter: Record<string, unknown> = {}): TFile {
  const file = new TFile();
  file.path = path;
  file.name = path.split("/").pop()!;
  file.basename = file.name.slice(0, -3);
  file.extension = "md";
  files.set(path, file);
  markdown.set(path, content);
  properties.set(path, frontmatter);
  return file;
}

const root = addNote("Vocabulary/References/Roots/-test-.md", "Root gloss ^root-main", {
  type: "root",
  aliases: ["-test-"],
  eudic_link_id: "r-root",
  ref_count: 1,
  referenced_by: ["Vocabulary/Words/fixture.md"],
  referenced_by_links: ["[[Vocabulary/Words/fixture.md|fixture]]"],
  usage_updated_at: "2026-12-24T00:00:00Z",
});
const affix = addNote("Vocabulary/References/Affixes/-testy.md", "Affix gloss ^affix-main", {
  type: "affix",
  affix_type: "suffix",
  eudic_link_id: "r-affix",
});
const block = addNote("Vocabulary/References/ref-old.md", "Old block ^ref-old-main", unspecified);
const outside = addNote("Vocabulary/Roots/-draft-.md", "", { type: "root" });
const word = addNote("Vocabulary/Words/fixture.md", [
  "![[References/ref-old#^ref-old-main]]",
  "![[References/Roots/-test-#^root-main]]",
  "![[References/Affixes/-testy#^affix-main]]",
].join("\n"), { lang: "en", eudic_link_id: "w-fixture", sync_eudic_enabled: true });
const originalWord = markdown.get(word.path);
const app = {
  vault: {
    getName: () => "Phase 1 fixture",
    getMarkdownFiles: () => [...files.values()],
    getFileByPath: (path: string) => files.get(path) ?? null,
    getAbstractFileByPath: (path: string) =>
      ["Vocabulary/References", "Vocabulary/References/Blocks"].includes(path) ? { path } : files.get(path) ?? null,
    cachedRead: async (file: TFile) => markdown.get(file.path),
    create: async (path: string, content: string) =>
      addNote(path, content, parseYaml(content.split("---")[1] ?? "") as Record<string, unknown>),
  },
  metadataCache: {
    getFileCache: (file: TFile) => ({ frontmatter: properties.get(file.path) }),
    getFirstLinkpathDest: () => null,
  },
} as unknown as App;

const registry = new ManagedFileRegistry(app, scope);
registry.rebuild();
assert.equal(scope.classifyPath(outside.path), "other");
assert.equal(getWordNoteContext(app, scope, root), null);
assert.equal(getWordNoteContext(app, scope, affix), null);

const writes: string[] = [];
const graph = new ReferenceGraphService({
  app, pathScope: scope, managedFiles: registry,
  writeFrontmatter: async (file, mutate) => {
    mutate(properties.get(file.path)!);
    writes.push(file.path);
  },
});
await graph.rebuildAll();
const before = graph.findReferencesForWord(word.path).sort();
assert.deepEqual(before, [affix.path, root.path, block.path].sort());
await graph.repairAllReferenceMetadata({ write: false });
assert.deepEqual(writes, []);
const originalUsageTime = properties.get(root.path)?.usage_updated_at;
await graph.repairAllReferenceMetadata({ write: true });
assert.equal(properties.get(root.path)?.usage_updated_at, originalUsageTime);
assert.equal(properties.get(root.path)?.reference_type, "root");
assert.equal(properties.get(affix.path)?.reference_type, "affix");
assert.equal(properties.get(affix.path)?.affix_type, "suffix");
assert.equal(properties.get(block.path)?.reference_type, undefined);
assert.equal(properties.get(outside.path)?.reference_type, undefined);
assert.deepEqual(properties.get(root.path)?.aliases, ["-test-"]);
assert.equal(properties.get(word.path)?.reference_type, undefined);
assert.equal(properties.get(word.path)?.eudic_link_id, "w-fixture");
assert.equal(markdown.get(word.path), originalWord);
assert.deepEqual(graph.findReferencesForWord(word.path).sort(), before);
for (const [file, id] of [[root, "r-root"], [affix, "r-affix"], [block, "r-block"]] as const) {
  assert.equal(properties.get(file.path)?.eudic_link_id, id);
  assert.deepEqual(graph.findWordsReferencing(file.path), [word.path]);
  assert.equal(resolveManagedFileFromProtocol(app, scope, { kind: "reference", id }).file, file);
}

writes.length = 0;
await graph.repairAllReferenceMetadata({ write: true });
assert.deepEqual(writes, []);

const link = new URL(buildManagedFileProtocolUrl(app, scope, root, "r-root"));
const oldPath = root.path;
root.path = "Vocabulary/References/Roots/-renamed-.md";
root.name = "-renamed-.md";
root.basename = "-renamed-";
files.delete(oldPath);
files.set(root.path, root);
properties.set(root.path, properties.get(oldPath)!);
properties.delete(oldPath);
markdown.set(root.path, markdown.get(oldPath)!);
markdown.delete(oldPath);
registry.rename(root, oldPath);
assert.equal(resolveManagedFileFromProtocol(app, scope, Object.fromEntries(link.searchParams)).file, root);

let inserted = "";
const view = {
  file: word,
  editor: {
    somethingSelected: () => true,
    getCursor: (side: string) => ({ line: 0, ch: side === "to" ? 12 : 0 }),
    getSelection: () => "New excerpt.",
    getValue: () => "New excerpt.",
    replaceRange: (text: string) => { inserted = text; },
    focus: () => {},
  },
} as unknown as MarkdownView;
const result = await new ReferenceNoteService(app, scope).createReferenceFromSelection(view);
const generatedPath = `Vocabulary/${result.createdRefs[0]}.md`;
assert.match(generatedPath, /^Vocabulary\/References\/Blocks\//);
const generated = properties.get(generatedPath);
assert.equal(generated?.reference_type, "block");
assert.match(String(generated?.eudic_link_id), /^r-/);
const anchor = inserted.match(/#\^([^\]]+)/)?.[1];
assert.ok(anchor);
assert.equal(extractReferenceMarkdownByBlockId(markdown.get(generatedPath)!, anchor), "New excerpt.");
