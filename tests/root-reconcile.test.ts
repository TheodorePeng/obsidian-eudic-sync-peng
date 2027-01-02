import assert from "node:assert/strict";
import type { App, TFile } from "obsidian";
import { DEFAULT_SETTINGS } from "../src/constants";
import { PathScope } from "../src/path-scope";
import { applyRootReconcile, planRootReconcile } from "../src/root-reconcile";
import { extractReferenceMarkdownByBlockId } from "../src/reference-embed-expander";

const scope = new PathScope({ ...DEFAULT_SETTINGS, wordFolder: "Vocabulary/Words", referenceFolder: "Vocabulary/References" });
const rootPath = "Vocabulary/References/Roots/-test-.md";
const aPath = "Vocabulary/Words/a.md";
const bPath = "Vocabulary/Words/b.md";
const cog = "![[Vocabulary/References/Roots/-test-#^cog-test]]";
const duplicate = " ![[References/Roots/-test-#^cog-test|same block]]";
const fence = "```";
const block = (kind: string, content: string) => [fence + " eudic-block kind=" + kind, content, fence].join("\n");
const manual = block("Cog.", "Author wrote this.");
const source = [
  "---", "type: root", "---", "", "# Profile", "", "Test ^profile-test", "", "# Cognates", "",
  block("Cog.", "![[#^profile-test]]\n\n![[#^deriv-a]]"), "", "^cog-test", "", "# Morphology", "",
  "- a v. A；→ b n. B；→ c n. C； ^deriv-a", "",
  block("Morph.", "a\nRoot: -test-"), "", block("Morph.", "b\nRoot: -test-"), "",
  block("Morph.", "c\nRoot: -test-"), "",
].join("\n");
const alreadyShared = [manual, "", "---", "", duplicate, "", "---", cog, ""].join("\n");
const files = new Map<string, TFile>();
const data = new Map<string, string>();
const properties = new Map<string, Record<string, unknown>>();
function add(path: string, markdown: string, frontmatter: Record<string, unknown> = {}): TFile {
  const file = { path, basename: path.split("/").pop()!.slice(0, -3), extension: "md" } as TFile;
  files.set(path, file);
  data.set(path, markdown);
  properties.set(path, frontmatter);
  return file;
}
const root = add(rootPath, source, { type: "root" });
const a = add(aPath, alreadyShared);
const b = add(bPath, "Short meaning.\n");
const alias = add("Vocabulary/Words/candidate.md", "An unrelated note.\n", { aliases: ["c"] });
const app = {
  metadataCache: {
    getFileCache: (file: TFile) => ({ frontmatter: properties.get(file.path) }),
    getFirstLinkpathDest: (target: string) => files.get(target + ".md") ?? files.get("Vocabulary/" + target + ".md"),
  },
  vault: {
    read: async (file: TFile) => data.get(file.path),
    cachedRead: async (file: TFile) => data.get(file.path),
    getFileByPath: (path: string) => files.get(path) ?? null,
    getMarkdownFiles: () => [...files.values()],
  },
} as unknown as App;
function preview() {
  return planRootReconcile(app, scope, root, [...files.values()].filter((file) => scope.isWordPath(file.path)));
}

let writes: string[] = [];
let failOn = "";
const io: Parameters<typeof applyRootReconcile>[1] = {
  assertCurrent: async (note, expected) => {
    if (data.get(note.path) !== expected) throw new Error(`stale · ${note.path}`);
  },
  write: async (note) => {
    if (note.path === failOn) throw new Error("simulated write failure");
    assert.equal(data.get(note.path), note.before);
    data.set(note.path, note.after);
    writes.push(note.path);
  },
};

const initial = await preview();
assert.equal(initial.addedCog, 1);
assert.equal(initial.deduplicatedCog, 1);
assert.equal(initial.migratedMorph, 2);
assert.equal(initial.conflicts.length, 1);
assert.match(initial.conflicts[0]!, /alias-only/);
assert.equal(data.get(aPath), alreadyShared);
assert.equal(data.get(rootPath), source);
assert.deepEqual(writes, []);

data.set(bPath, "Edited after preview.\n");
const stale = await applyRootReconcile(initial, io);
assert.match(stale.error ?? "", /stale/);
assert.deepEqual(writes, []);
data.set(bPath, "Short meaning.\n");

failOn = bPath;
const partial = await applyRootReconcile(initial, io);
assert.deepEqual(partial.changed.map((note) => note.path), [aPath]);
assert.equal(data.get(rootPath), source);
assert.ok(data.get(aPath)?.startsWith(manual));
assert.match(data.get(aPath)!, /\n---\n`{3} eudic-block kind=Morph\./);

failOn = "";
writes = [];
const retry = await preview();
assert.equal(retry.reusedMorph, 1);
assert.equal(retry.migratedMorph, 1);
const applied = await applyRootReconcile(retry, io);
assert.equal(applied.error, undefined);
assert.deepEqual(writes, [bPath, rootPath]);
assert.ok(data.get(rootPath)?.includes("![[Vocabulary/Words/a#^morph-a]]"));
assert.ok(data.get(rootPath)?.includes("![[Vocabulary/Words/b#^morph-b]]"));
assert.ok(data.get(rootPath)?.includes("c\nRoot: -test-"));
assert.equal(extractReferenceMarkdownByBlockId(data.get(aPath)!, "morph-a"), block("Morph.", "a\nRoot: -test-"));
assert.equal(data.get(aPath)?.match(/#\^cog-test/g)?.length, 1);
assert.match(data.get(aPath)!, /\n---\n!\[\[[^\]]+#\^cog-test(?:\|[^\]]+)?\]\]\n?$/);
assert.ok(data.get(aPath)?.startsWith(manual));
assert.equal(data.get(alias.path), "An unrelated note.\n");

writes = [];
const repeated = await preview();
assert.deepEqual(await applyRootReconcile(repeated, io), { changed: [] });
assert.deepEqual(writes, []);

const c = add("Vocabulary/Words/c.md", block("Morph.", "c\nRoot: different"));
const conflict = await preview();
assert.match(conflict.conflicts.join("\n"), /different or ambiguous Morph/);
assert.deepEqual(await applyRootReconcile(conflict, io), { changed: [] });
assert.deepEqual(writes, []);

data.set(c.path, "New word.\n");
const created = await preview();
assert.equal(created.migratedMorph, 1);
assert.equal(created.addedCog, 1);
assert.equal((await applyRootReconcile(created, io)).error, undefined);
assert.deepEqual(writes, [c.path, rootPath]);
assert.equal(extractReferenceMarkdownByBlockId(data.get(c.path)!, "morph-c"), block("Morph.", "c\nRoot: -test-"));

const duplicateHead = add("Vocabulary/Words/another-a.md", "Another note.\n", { word: "a" });
const ambiguous = await preview();
assert.match(ambiguous.conflicts.join("\n"), /a · Ambiguous/);
assert.equal(data.get(duplicateHead.path), "Another note.\n");

files.delete(duplicateHead.path);

const profileLink = "![[Vocabulary/References/Roots/-test-#^profile-test]]";
const literalA = block("Morph.", "a\nRoot: -other- = hand；-test- = example；\nMnemonic: kept");
data.set(rootPath, source.replace("Test ^profile-test", "-test-, -tist- = example； ^profile-test")
  .replace("a\nRoot: -test-", "a\nRoot: -other- = hand；" + profileLink + "；\nMnemonic: kept"));
data.set(aPath, literalA + "\n\n^morph-a\n");
const equivalent = await preview();
assert.equal(equivalent.reusedMorph, 3);
assert.match(equivalent.words.find((note) => note.path === aPath)!.after, /Root: -other- = hand；-test- = example；/);
assert.match(equivalent.root.after, /!\[\[Vocabulary\/Words\/a#\^morph-a\]\]/);
data.set(aPath, literalA.replace("Mnemonic: kept", "Mnemonic: different") + "\n\n^morph-a\n");
assert.match((await preview()).conflicts.join("\n"), /different or ambiguous Morph/);

// Capture merge plans use disk snapshots and preserve previous anchors.
const mergeSource = source.replace("Test ^profile-test", "-test- = Test； ^profile-test");
const mergeRoot = add("Vocabulary/References/Roots/merge-test.md", mergeSource, { type: "root" });
const d = add("Vocabulary/Words/d.md", "Existing note for d.\n");
let capture = mergeSource.replace("→ c n. C；", "→ c n. C；→ d n. D；") +
  "\n" + block("Morph.", "d\nRoot: -test-") + "\n";
const merged = await planRootReconcile(app, scope, mergeRoot, [a, b, d], { candidate: capture });
assert.equal(data.get(mergeRoot.path), mergeSource);
assert.equal(merged.root.before, mergeSource);
assert.match(merged.root.after, /→ d n\. D；/);
assert.match(merged.root.after, /!\[\[Vocabulary\/Words\/d#\^morph-d\]\]/);
assert.equal(merged.words.find((word) => word.file === d)?.before, "Existing note for d.\n");
await applyRootReconcile(merged, io);
const mergedAgain = await planRootReconcile(app, scope, mergeRoot, [a, b, d], { candidate: capture });
assert.equal(mergedAgain.root.before, mergedAgain.root.after);
assert.ok(mergedAgain.words.every((note) => note.before === note.after));

capture = capture.replace("b n. B；", "b n. Changed；").replace("d n. D；", "d n. D；→ e n. E；");
const mixed = await planRootReconcile(app, scope, mergeRoot, [a, b, d], { candidate: capture });
assert.ok(mixed.conflicts.some((line) => line.includes("b · different derivation entry")));
assert.match(mixed.root.after, /b n\. B；/);
assert.match(mixed.root.after, /e n\. E；/);
assert.ok(mixed.pending.includes("e"));

const { planRootReconcileBatch } = await import("../src/root-reconcile");
const batch1 = add("Vocabulary/References/Roots/batch-1.md", source, { type: "root" });
const batch2 = add("Vocabulary/References/Roots/batch-2.md",
  source.replaceAll("cog-test", "cog-other").replace("c\nRoot: -test-", "c\nRoot: -other-"),
  { type: "root" });
const cWord = add("Vocabulary/Words/c.md", "Word without Morph.\n");
const competing = await planRootReconcileBatch(app, scope, [batch1, batch2], [cWord]);
assert.equal(competing.plans.length, 2);
assert.ok(competing.plans.every((plan) => plan.root.before === plan.root.after &&
  plan.conflicts.some((message) => message.includes("incompatible Morph."))));

const { RootOpportunityIndex } = await import("../src/root-opportunity-index");
const opportunityIndex = new RootOpportunityIndex();
opportunityIndex.update(batch1, source);
opportunityIndex.update(batch2, source);
assert.deepEqual(opportunityIndex.find(" C "), [batch1, batch2]);
opportunityIndex.remove(batch1.path);
opportunityIndex.update(batch2, "Invalid Root Entry");
assert.deepEqual(opportunityIndex.find("c"), []);
