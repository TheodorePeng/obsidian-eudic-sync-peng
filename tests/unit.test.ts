import assert from "node:assert/strict";
import {
  EMPTY_EUDIC_BLOCK_OPENING_LINE,
  buildEmptyEudicBlockInsertion,
  extractLeadingPresetKindFromList,
  normalizeEudicBlockKindsFromBody,
  transformEudicBlocksToMarkdown,
} from "../src/eudic-block";
import { DEFAULT_NEW_WORD_STUDYLISTS, DEFAULT_SETTINGS, NOTE_OUTPUT_FORMAT_VERSION } from "../src/constants";
import {
  buildExportSettingsPayload,
  migrateLoadedSettings,
  readImportedSettingsPayload,
  refreshSelectedStudylistSnapshots,
} from "../src/settings-data";
import { ManagedFileRegistry } from "../src/managed-file-registry";
import { ManagedIndexCoordinator } from "../src/managed-index-coordinator";
import { protectLeadingThematicBreakFromFrontmatter } from "../src/render-markdown-frontmatter";
import { SemanticBlockAutomationResolver } from "../src/semantic-block-automation-resolver";
import { ReferenceGraphService } from "../src/reference-index-service";
import {
  buildReferenceSemanticBlockTransformOptions,
  buildSemanticBlockTransformOptions,
  mergeSemanticBlockLinkTargets,
} from "../src/semantic-block-transform";
import { serializeNoteOutputBlocks } from "../src/note-output/serializer";
import { buildNoteOutputBlocks, isAllowedNoteOutputImageSrc, resolveManagedInternalLinkHref } from "../src/note-output/dom-parser";
import { resolveManagedReferencePath } from "../src/reference-links";
import {
  collectReferenceUsageWordPaths,
  storedReferenceRefMatchesPath,
} from "../src/reference-usage-resolver";
import {
  LEGACY_STUDYLIST_DIRTY_KEY,
  isStudylistSyncStatusNormalized,
  normalizeStudylistSyncStatus,
  readStudylistSyncStatus,
} from "../src/studylist-sync-status";
import { getEffectiveWordStatus, WordStatusOverrideStore } from "../src/word-status";
import {
  buildAttachmentPreservingNotePayload,
  parseEudicMetaFilesEnvelope,
  serializeEudicMetaFilesEnvelope,
  unwrapEudicMetaFilesBody,
} from "../src/eudic-note-envelope";
import { resolveManagedFileFromProtocol } from "../src/eudic-link";
import { parseMcpSseJsonMessages, parseMcpToolJsonResult } from "../src/eudic-mcp-response";
import { StudylistCatalogResolver } from "../src/studylist-catalog-resolver";
import { StudylistService } from "../src/studylist-service";
import { analyzeStudylistWordModify } from "../src/studylist-word-modify-analysis";
import {
  applyStudylistFrontmatterPatchToEditor,
  buildStudylistFrontmatterPatch,
  setStudylistFrontmatterInMarkdown,
} from "../src/studylist-frontmatter-patch";
import { buildSyncStatusPatch, setSyncStatusInMarkdown } from "../src/sync-status-frontmatter-patch";
import {
  applyWordSyncFrontmatterPatchToEditor,
  buildWordSyncFrontmatterPatch,
  setWordSyncFrontmatterInMarkdown,
} from "../src/word-sync-frontmatter-patch";
import {
  buildEudicDictionaryUri,
  buildEudicQueryUrl,
  getExpectedEudicUri,
  shouldFillEudicUrlBeforeFirstSync,
} from "../src/eudic-url";
import { ensureManagedWordProperties, reconcileManagedWordMarkdown } from "../src/word-frontmatter";
import { SerialTaskQueue } from "../src/serial-task-queue";
import { waitForCachedFrontmatterString } from "../src/frontmatter-cache-settle";
import { transformMarkdownForEudicRender } from "../src/html-renderer";
import { withRetry } from "../src/retry";
import { resolveWordDirtySignatureDecision } from "../src/word-dirty-signature-state";
import { getWordSyncSignature } from "../src/word-sync-signature";
import { getSemanticSettingsSignature, SyncRenderCache } from "../src/sync-render-cache";
import { StartupCoordinator } from "../src/startup-coordinator";
import { classifySettingsImpact } from "../src/settings-impact";
import { DebouncedSettingsCommitter } from "../src/settings-update-queue";
import { forEachIsolated } from "../src/batch-file-runner";
import { SyncService } from "../src/sync-service";
import { EudicApiClient } from "../src/eudic-api";
import { EudicMcpClient, isEudicMcpReadTool } from "../src/eudic-mcp-client";
import { EudicSyncCommandController } from "../src/command-controller";
import { getReferenceSyncCompletionNotice, selectReferenceSyncTargets } from "../src/reference-sync";
import type { EudicStudylistCache, EudicSyncSettings } from "../src/types";
import type { NoteOutputBlock } from "../src/note-output/model";
import { TFile, type App, type Editor, type EditorPosition, type TAbstractFile } from "obsidian";

const presets = ["Syn.", "Syn./Cog.", "a.", "Cog."];

assert.equal(DEFAULT_SETTINGS.enableAutoBoldMarkersOnEdit, false);
assert.equal(DEFAULT_SETTINGS.enableSemanticBlockMarkerBold, false);
assert.equal(NOTE_OUTPUT_FORMAT_VERSION, 8);
assert.equal(DEFAULT_SETTINGS.referenceMetadataWriteMode, "auto");
assert.equal(isEudicMcpReadTool("get_note"), true);
assert.equal(isEudicMcpReadTool("get_words"), true);
assert.equal(isEudicMcpReadTool("add_note"), false);
assert.equal(isEudicMcpReadTool("delete_note"), false);
assert.equal(isEudicMcpReadTool("add_words"), false);
let mutationRequestAttempts = 0;
const mutationRetryClient = new EudicMcpClient(() => "test token", {
  request: (async () => {
    mutationRequestAttempts += 1;
    throw new Error("simulated timeout");
  }) as never,
  timeoutMs: 5,
  retryAttempts: 3,
  retryInitialDelayMs: 0,
  retryMaxDelayMs: 0,
  retryJitterRatio: 0,
});
await assert.rejects(
  mutationRetryClient.callTool("add_note", { word: "test", note: "test" }, "en"),
  /request failed/,
);
assert.equal(mutationRequestAttempts, 1);

let readRequestAttempts = 0;
const readRetryClient = new EudicMcpClient(() => "test token", {
  request: (async () => {
    readRequestAttempts += 1;
    throw new Error("simulated read timeout");
  }) as never,
  timeoutMs: 5,
  retryAttempts: 3,
  retryInitialDelayMs: 0,
  retryMaxDelayMs: 0,
  retryJitterRatio: 0,
});
await assert.rejects(
  readRetryClient.callTool("get_note", { word: "test" }, "en"),
  /request failed/,
);
assert.equal(readRequestAttempts, 3);

let resolveTimedOutMutation!: (value: never) => void;
const timedOutMutationRequest = new Promise<never>((resolve) => {
  resolveTimedOutMutation = resolve;
});
let serializedMutationAttempts = 0;
const serializedMutationClient = new EudicMcpClient(() => "test token", {
  request: (() => {
    serializedMutationAttempts += 1;
    if (serializedMutationAttempts === 1) {
      return timedOutMutationRequest;
    }
    return Promise.resolve({
      status: 200,
      headers: {},
      text: '{"result":{"content":[{"type":"text","text":"{\\"data\\":{}}"}]}}',
    }) as never;
  }) as never,
  timeoutMs: 1,
});
await assert.rejects(
  serializedMutationClient.callTool("add_note", { word: "first", note: "first" }, "en"),
  /timed out/,
);
const queuedMutation = serializedMutationClient.callTool("delete_note", { word: "second" }, "en");
await Promise.resolve();
assert.equal(serializedMutationAttempts, 1);
resolveTimedOutMutation({
  status: 200,
  headers: {},
  text: '{"result":{"content":[{"type":"text","text":"{\\"data\\":{}}"}]}}',
} as never);
await queuedMutation;
assert.equal(serializedMutationAttempts, 2);
assert.deepEqual(DEFAULT_SETTINGS.newWordDefaultStudylists, DEFAULT_NEW_WORD_STUDYLISTS);

const migratedDefaults = migrateLoadedSettings({
  ...DEFAULT_SETTINGS,
  newWordDefaultStudylists: undefined,
});
assert.equal(migratedDefaults.changed, true);
assert.deepEqual(migratedDefaults.settings.newWordDefaultStudylists, DEFAULT_NEW_WORD_STUDYLISTS);
const normalizedStudylistSettings = migrateLoadedSettings({
  ...DEFAULT_SETTINGS,
  newWordDefaultStudylists: [
    { id: " 0 ", language: " EN ", name: " 略｜我的生词本 " },
    { id: "0", language: "en", name: "duplicate" },
    { id: "", language: "en", name: "invalid" },
  ],
});
assert.equal(normalizedStudylistSettings.changed, true);
assert.deepEqual(normalizedStudylistSettings.settings.newWordDefaultStudylists, [
  { id: "0", language: "en", name: "略｜我的生词本" },
]);
assert.equal(migrateLoadedSettings(normalizedStudylistSettings.settings).changed, false);

const authorizationImpact = classifySettingsImpact(DEFAULT_SETTINGS, {
  ...DEFAULT_SETTINGS,
  authorizationToken: "NIS changed",
});
assert.deepEqual(authorizationImpact.changedKeys, ["authorizationToken"]);
assert.equal(authorizationImpact.rebuildManagedIndex, false);
assert.equal(authorizationImpact.invalidateRenderCache, false);

const scopeImpact = classifySettingsImpact(DEFAULT_SETTINGS, {
  ...DEFAULT_SETTINGS,
  wordFolder: "Words",
});
assert.equal(scopeImpact.rebuildManagedIndex, true);
assert.equal(scopeImpact.refreshStudylistSnapshots, true);

const semanticImpact = classifySettingsImpact(DEFAULT_SETTINGS, {
  ...DEFAULT_SETTINGS,
  enableSemanticBlockWordLinks: !DEFAULT_SETTINGS.enableSemanticBlockWordLinks,
});
assert.equal(semanticImpact.rebuildManagedIndex, false);
assert.equal(semanticImpact.invalidateRenderCache, true);

const noteOutputImpact = classifySettingsImpact(DEFAULT_SETTINGS, {
  ...DEFAULT_SETTINGS,
  noteOutputMode: DEFAULT_SETTINGS.noteOutputMode === "minimal" ? "compatible" : "minimal",
});
assert.equal(noteOutputImpact.invalidateRenderCache, true);
assert.equal(noteOutputImpact.markAllWordsDirty, true);

const uiImpact = classifySettingsImpact(DEFAULT_SETTINGS, {
  ...DEFAULT_SETTINGS,
  enableHeaderSyncButton: !DEFAULT_SETTINGS.enableHeaderSyncButton,
});
assert.equal(uiImpact.refreshUi, true);
assert.equal(uiImpact.rebuildManagedIndex, false);

const noSettingsImpact = classifySettingsImpact(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS });
assert.equal(noSettingsImpact.changedKeys.length, 0);

const isolatedBatchCompleted: number[] = [];
const isolatedBatchFailures: number[] = [];
await forEachIsolated([1, 2, 3], async (value) => {
  if (value === 2) {
    throw new Error("isolated failure");
  }
  isolatedBatchCompleted.push(value);
}, (value) => {
  isolatedBatchFailures.push(value);
});
assert.deepEqual(isolatedBatchCompleted, [1, 3]);
assert.deepEqual(isolatedBatchFailures, [2]);

const committedSettingsBatches: Array<Partial<EudicSyncSettings>> = [];
const settingsCommitter = new DebouncedSettingsCommitter<EudicSyncSettings>({
  delayMs: 400,
  commit: async (partial) => {
    committedSettingsBatches.push(partial);
  },
});
for (let index = 0; index < 20; index += 1) {
  settingsCommitter.schedule({ authorizationToken: `token-${index}` });
}
await settingsCommitter.flush();
assert.deepEqual(committedSettingsBatches, [{ authorizationToken: "token-19" }]);

const coordinatorEvents: string[] = [];
let releaseFirstCoordinatorBuild!: () => void;
const firstCoordinatorBuildGate = new Promise<void>((resolve) => {
  releaseFirstCoordinatorBuild = resolve;
});
let coordinatorBuildCount = 0;
const managedIndexCoordinator = new ManagedIndexCoordinator({
  rebuildRegistry: () => {
    coordinatorEvents.push("registry");
  },
  getRegistryCounts: () => ({ wordCount: 2, referenceCount: 1 }),
  getVaultCounts: () => ({ wordCount: 2, referenceCount: 1 }),
  rebuildGraph: async (shouldCommit) => {
    coordinatorBuildCount += 1;
    if (coordinatorBuildCount === 1) {
      await firstCoordinatorBuildGate;
    }
    coordinatorEvents.push(`graph:${coordinatorBuildCount}:${shouldCommit()}`);
    return shouldCommit();
  },
  updateWord: async (file, markdown) => {
    coordinatorEvents.push(`update:${file.path}:${markdown}`);
    return {
      wordPath: file.path,
      referencePaths: [],
      storedReferencePaths: [],
      affectedReferencePaths: [],
      disabled: false,
    };
  },
  removeWord: (path) => {
    coordinatorEvents.push(`remove:${path}`);
    return [];
  },
});
const firstCoordinatorBuild = managedIndexCoordinator.rebuild("layout-ready");
const queuedCoordinatorUpdate = managedIndexCoordinator.updateWord(
  mockFile("Eudic/Words/queued.md"),
  "queued markdown",
);
assert.equal(managedIndexCoordinator.getDiagnostics().state, "building");
releaseFirstCoordinatorBuild();
await firstCoordinatorBuild;
await queuedCoordinatorUpdate;
assert.equal(managedIndexCoordinator.getDiagnostics().state, "ready");
assert.deepEqual(coordinatorEvents, [
  "registry",
  "graph:1:true",
  "update:Eudic/Words/queued.md:queued markdown",
]);

let releaseStaleCoordinatorBuild!: () => void;
const staleCoordinatorBuildGate = new Promise<void>((resolve) => {
  releaseStaleCoordinatorBuild = resolve;
});
let generationBuildCount = 0;
const generationCoordinator = new ManagedIndexCoordinator({
  rebuildRegistry: () => undefined,
  getRegistryCounts: () => ({ wordCount: 1, referenceCount: 0 }),
  getVaultCounts: () => ({ wordCount: 1, referenceCount: 0 }),
  rebuildGraph: async (shouldCommit) => {
    generationBuildCount += 1;
    if (generationBuildCount === 1) {
      await staleCoordinatorBuildGate;
    }
    return shouldCommit();
  },
  updateWord: async (file) => ({
    wordPath: file.path,
    referencePaths: [],
    storedReferencePaths: [],
    affectedReferencePaths: [],
    disabled: false,
  }),
  removeWord: () => [],
});
const staleCoordinatorBuild = generationCoordinator.rebuild("layout-ready");
const latestCoordinatorBuild = generationCoordinator.rebuild("settings-scope-change");
await latestCoordinatorBuild;
releaseStaleCoordinatorBuild();
await staleCoordinatorBuild;
assert.equal(generationCoordinator.getDiagnostics().generation, 2);
assert.equal(generationCoordinator.getDiagnostics().state, "ready");
const refreshedDefaultSnapshots = refreshSelectedStudylistSnapshots(
  [
    { id: "0", language: "en", name: "Old name" },
    { id: "missing", language: "en", name: "Preserved snapshot" },
  ],
  {
    categories: [{ id: "0", language: "en", name: "Current cached name" }],
    refreshedAt: "2026-09-06T00:00:00Z",
  },
);
assert.deepEqual(refreshedDefaultSnapshots, [
  { id: "0", language: "en", name: "Current cached name" },
  { id: "missing", language: "en", name: "Preserved snapshot" },
]);
const settingsForBackup = {
  ...DEFAULT_SETTINGS,
  authorizationToken: "placeholder",
  newWordDefaultStudylists: [{ id: "custom", language: "en", name: "Custom" }],
} satisfies EudicSyncSettings;
const settingsBackup = buildExportSettingsPayload(settingsForBackup);
assert.deepEqual(settingsBackup.settings.newWordDefaultStudylists, settingsForBackup.newWordDefaultStudylists);
assert.deepEqual(
  readImportedSettingsPayload(settingsBackup).settings.newWordDefaultStudylists,
  settingsForBackup.newWordDefaultStudylists,
);
const legacySettingsBackup = {
  ...settingsBackup,
  settings: { ...settingsBackup.settings } as Partial<typeof settingsBackup.settings>,
};
delete legacySettingsBackup.settings.newWordDefaultStudylists;
assert.deepEqual(
  readImportedSettingsPayload(legacySettingsBackup).settings.newWordDefaultStudylists,
  DEFAULT_NEW_WORD_STUDYLISTS,
);

const syncedWordMarkdown = [
  "---",
  "word: absent",
  "lang: en",
  "aliases:",
  "  - absence",
  "eudic_link_id: word-123",
  "sync_eudic_enabled: true",
  "sync_status: synced",
  "last_synced_hash: abc",
  "reference_paths:",
  "  - References/ref-1",
  "---",
  "",
  "Main body line",
  '![[References/ref-1#^ref-1-main]]',
].join("\n");

assert.equal(
  getWordSyncSignature(syncedWordMarkdown),
  getWordSyncSignature(syncedWordMarkdown.replace("sync_status: synced", "sync_status: dirty")),
);
assert.equal(
  getWordSyncSignature(syncedWordMarkdown),
  getWordSyncSignature(syncedWordMarkdown.replace("lang: en", "lang: en\neudic_uri: eudic://dict/absent")),
);
assert.notEqual(
  getWordSyncSignature(syncedWordMarkdown),
  getWordSyncSignature(syncedWordMarkdown.replace("Main body line", "Updated body line")),
);
assert.notEqual(
  getWordSyncSignature(syncedWordMarkdown),
  getWordSyncSignature(syncedWordMarkdown.replace("#^ref-1-main", "#^ref-1-alt")),
);

assert.equal(
  setSyncStatusInMarkdown(syncedWordMarkdown, "dirty"),
  syncedWordMarkdown.replace("sync_status: synced", "sync_status: dirty"),
);
assert.equal(
  setSyncStatusInMarkdown(
    [
      "---",
      "word: absent",
      "studylist_sync_status: synced",
      "---",
      "",
      "Body",
    ].join("\n"),
    "dirty",
  ),
  [
    "---",
    "word: absent",
    "studylist_sync_status: synced",
    "sync_status: dirty",
    "---",
    "",
    "Body",
  ].join("\n"),
);
assert.equal(
  setSyncStatusInMarkdown(
    [
      "---",
      "word: absent",
      "sync_status: synced",
      "studylist_sync_status: synced",
      "---",
      "",
      "Body",
    ].join("\n"),
    "dirty",
  ).includes("studylist_sync_status: dirty"),
  false,
);
assert.equal(
  setSyncStatusInMarkdown("Body without properties", "dirty"),
  ["---", "sync_status: dirty", "---", "", "Body without properties"].join("\n"),
);
assert.deepEqual(buildSyncStatusPatch(syncedWordMarkdown.replace("sync_status: synced", "sync_status: dirty"), "dirty").changed, false);

const syncedWordWithStudylist = [
  "---",
  "word: absent",
  "eudic_link_id: word-123",
  "sync_status: dirty",
  "studylist_sync_status: dirty",
  "last_synced_hash: old-hash",
  "last_error: stale error",
  "---",
  "",
  "Main body line",
].join("\n");
assert.equal(
  setWordSyncFrontmatterInMarkdown(syncedWordWithStudylist, {
    syncStatus: "synced",
    syncedAt: "2026-05-08T12:00:00+08:00",
    lastSyncedHash: "new-hash",
    lastSyncedAliasesHash: null,
    lastError: null,
  }),
  [
    "---",
    "word: absent",
    "eudic_link_id: word-123",
    "sync_status: synced",
    "studylist_sync_status: dirty",
    "last_synced_hash: new-hash",
    "synced_at: 2026-05-08T12:00:00+08:00",
    "---",
    "",
    "Main body line",
  ].join("\n"),
);
assert.equal(
  setWordSyncFrontmatterInMarkdown(syncedWordWithStudylist, { syncStatus: "dirty" }).includes("eudic_link_id: word-123"),
  true,
);
assert.equal(
  setWordSyncFrontmatterInMarkdown(syncedWordWithStudylist, { syncStatus: "dirty" }).includes("last_synced_hash: old-hash"),
  true,
);
assert.equal(
  setWordSyncFrontmatterInMarkdown(
    [
      "---",
      "word: absent",
      "sync_status: synced",
      "studylist_sync_status: synced",
      "---",
      "",
      "Body",
    ].join("\n"),
    { eudicLinkId: "word-new" },
  ),
  [
    "---",
    "word: absent",
    "sync_status: synced",
    "studylist_sync_status: synced",
    "eudic_link_id: word-new",
    "---",
    "",
    "Body",
  ].join("\n"),
);
assert.equal(
  setWordSyncFrontmatterInMarkdown(
    [
      "---",
      "word: apple",
      "eudic_url: \"\"",
      "sync_status: dirty",
      "---",
      "",
      "Body",
    ].join("\n"),
    { eudicUrl: "https://dict.eudic.net/dicts/en/apple" },
  ),
  [
    "---",
    "word: apple",
    "eudic_url: https://dict.eudic.net/dicts/en/apple",
    "sync_status: dirty",
    "---",
    "",
    "Body",
  ].join("\n"),
);
assert.equal(
  setWordSyncFrontmatterInMarkdown("Body without properties", {
    eudicUrl: "https://dict.eudic.net/dicts/en/apple",
  }),
  [
    "---",
    "eudic_url: https://dict.eudic.net/dicts/en/apple",
    "---",
    "",
    "Body without properties",
  ].join("\n"),
);
assert.equal(
  setWordSyncFrontmatterInMarkdown(
    [
      "---",
      "word: apple",
      "eudic_uri: eudic://dict/stale",
      "sync_status: dirty",
      "---",
      "",
      "Body",
    ].join("\n"),
    { eudicUri: "eudic://dict/apple" },
  ),
  [
    "---",
    "word: apple",
    "eudic_uri: eudic://dict/apple",
    "sync_status: dirty",
    "---",
    "",
    "Body",
  ].join("\n"),
);
assert.deepEqual(buildWordSyncFrontmatterPatch(syncedWordWithStudylist, {}).changed, false);

let editorWordSyncMarkdown = syncedWordWithStudylist;
const wordSyncEditor = {
  getValue: () => editorWordSyncMarkdown,
  replaceRange: (replacement: string, from: EditorPosition, to?: EditorPosition) => {
    const lines = editorWordSyncMarkdown.split("\n");
    if (!to) {
      const before = lines.slice(0, from.line).join("\n");
      const after = lines.slice(from.line).join("\n");
      editorWordSyncMarkdown = `${before}${before ? "\n" : ""}${replacement}${after}`;
      return;
    }

    const replacementLines = replacement.endsWith("\n")
      ? replacement.slice(0, -1).split("\n")
      : replacement.split("\n");
    editorWordSyncMarkdown = [
      ...lines.slice(0, from.line),
      ...replacementLines,
      ...lines.slice(to.line),
    ].join("\n");
  },
} as unknown as Editor;
assert.equal(
  applyWordSyncFrontmatterPatchToEditor(wordSyncEditor, {
    syncStatus: "synced",
    lastSyncedHash: "editor-hash",
    lastError: null,
  }),
  true,
);
assert.equal(editorWordSyncMarkdown.includes("sync_status: synced"), true);
assert.equal(editorWordSyncMarkdown.includes("last_synced_hash: editor-hash"), true);
assert.equal(editorWordSyncMarkdown.includes("studylist_sync_status: dirty"), true);
assert.equal(editorWordSyncMarkdown.includes("last_error:"), false);

const cleanWordSignature = getWordSyncSignature(syncedWordMarkdown);
const editedWordSignature = getWordSyncSignature(syncedWordMarkdown.replace("Main body line", "Updated body line"));
assert.equal(
  resolveWordDirtySignatureDecision({
    cleanSignature: cleanWordSignature,
    previousSignature: editedWordSignature,
    nextSignature: cleanWordSignature,
  }),
  "clean",
);
assert.equal(
  resolveWordDirtySignatureDecision({
    cleanSignature: cleanWordSignature,
    previousSignature: cleanWordSignature,
    nextSignature: editedWordSignature,
  }),
  "dirty",
);
assert.equal(
  resolveWordDirtySignatureDecision({
    previousSignature: editedWordSignature,
    nextSignature: editedWordSignature,
  }),
  "unchanged",
);

assert.equal(
  protectLeadingThematicBreakFromFrontmatter(
    [
      "---",
      "**n./a.** be **ridiculous** or that it does not make sense 荒谬；",
      "**e.g.** Their request is **absurd**. 他们的要求是荒谬的。",
    ].join("\n"),
  ),
  [
    "<hr>",
    "",
    "**n./a.** be **ridiculous** or that it does not make sense 荒谬；",
    "**e.g.** Their request is **absurd**. 他们的要求是荒谬的。",
  ].join("\n"),
);

assert.equal(
  protectLeadingThematicBreakFromFrontmatter("**n.** ordinary first paragraph\n---\n**P.S.** keep separator"),
  "**n.** ordinary first paragraph\n---\n**P.S.** keep separator",
);

assert.equal(
  protectLeadingThematicBreakFromFrontmatter("**n.** first\n\n---\n\n**P.S.** middle separator"),
  "**n.** first\n\n---\n\n**P.S.** middle separator",
);

assert.deepEqual(
  extractLeadingPresetKindFromList("**Syn./Cog.** absent vs presence", presets),
  { kind: "Syn./Cog.", markdown: "absent vs presence" },
);

assert.deepEqual(
  extractLeadingPresetKindFromList("<b>a.</b> 心不在焉的；", presets),
  { kind: "a.", markdown: "心不在焉的；" },
);

const normalizedBlock = normalizeEudicBlockKindsFromBody(
  [
    "```eudic-block kind=v.",
    "**a.** 充满；大量存在；",
    "```",
  ].join("\n"),
  presets,
);
assert.equal(normalizedBlock.changed, true);
assert.equal(
  normalizedBlock.markdown,
  [
    "``` eudic-block kind=a.",
    "充满；大量存在；",
    "```",
  ].join("\n"),
);

const emptyBlockCursorCh = EMPTY_EUDIC_BLOCK_OPENING_LINE.length;
assert.deepEqual(
  buildEmptyEudicBlockInsertion({ line: 3, ch: 2 }, "   "),
  {
    insertText: ["``` eudic-block kind=", "```"].join("\n"),
    from: { line: 3, ch: 0 },
    to: { line: 3, ch: 3 },
    cursor: { line: 3, ch: emptyBlockCursorCh },
  },
);
assert.deepEqual(
  buildEmptyEudicBlockInsertion({ line: 1, ch: 5 }, "alpha beta"),
  {
    insertText: ["", "``` eudic-block kind=", "```", ""].join("\n"),
    from: { line: 1, ch: 5 },
    to: { line: 1, ch: 5 },
    cursor: { line: 2, ch: emptyBlockCursorCh },
  },
);
assert.deepEqual(
  buildEmptyEudicBlockInsertion({ line: 1, ch: 10 }, "alpha beta"),
  {
    insertText: ["", "``` eudic-block kind=", "```"].join("\n"),
    from: { line: 1, ch: 10 },
    to: { line: 1, ch: 10 },
    cursor: { line: 2, ch: emptyBlockCursorCh },
  },
);

const semanticMarkerOptions = buildSemanticBlockTransformOptions(
  {
    enableSemanticBlockWordBold: false,
    semanticBlockWordBoldKinds: [],
    enableSemanticBlockMarkerBold: true,
    boldMarkers: ["v.", "e.g.", "Syn.", "P.S."],
    enableSemanticBlockWordLinks: false,
    semanticBlockWordLinkKinds: [],
  },
  "",
  null,
);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Cog.",
      "access v. / e.g. demo / [Syn.](https://example.com) / `P.S.`",
      "```",
    ].join("\n"),
    semanticMarkerOptions,
  ),
  [
    "**Cog.** access **v.** / **e.g.** demo / [Syn.](https://example.com) / `P.S.`",
  ].join("\n"),
);

assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Phr.",
      "phrase v.",
      "```",
    ].join("\n"),
    semanticMarkerOptions,
  ),
  "**Phr.** phrase **v.**",
);

const semanticWordAutomationOptions = buildSemanticBlockTransformOptions(
  {
    enableSemanticBlockWordBold: true,
    semanticBlockWordBoldKinds: ["Syn."],
    enableSemanticBlockMarkerBold: true,
    boldMarkers: ["v."],
    enableSemanticBlockWordLinks: true,
    semanticBlockWordLinkKinds: ["Syn."],
  },
  "absent",
  "obsidian://eudic-sync?vault=Test&kind=word&id=w-absent&word=absent",
);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Syn.",
      "absent absently absence v. [absent](https://example.com) **absent** ab**sen**t `absent` [[absent]] <a href=\"https://example.com\">absent</a>",
      "```",
    ].join("\n"),
    semanticWordAutomationOptions,
  ),
  [
    '**Syn.** [**absent**](obsidian://eudic-sync?vault=Test&kind=word&id=w-absent&word=absent) **absently** absence **v.** [absent](https://example.com) [**absent**](obsidian://eudic-sync?vault=Test&kind=word&id=w-absent&word=absent) [ab**sen**t](obsidian://eudic-sync?vault=Test&kind=word&id=w-absent&word=absent) `absent` [[absent]] <a href="https://example.com">absent</a>',
  ].join("\n"),
);

const semanticAboundAutomationOptions = buildSemanticBlockTransformOptions(
  {
    enableSemanticBlockWordBold: true,
    semanticBlockWordBoldKinds: ["Cog."],
    enableSemanticBlockMarkerBold: true,
    boldMarkers: ["v.", "adv."],
    enableSemanticBlockWordLinks: true,
    semanticBlockWordLinkKinds: ["Cog."],
  },
  "abound",
  "obsidian://target/abound",
);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Cog.",
      "abound v. **→** abundantly **adv.** 大量的；丰富的；",
      "**abound** v.",
      "ab**oun**d v.",
      "- abound **v.** **→** abundantly **adv.** 大量的；丰富的；",
      "\t- ab**oun**d nested",
      "- abundantly abounds aboundness **abounds** ab**ound**s [abound](https://example.com) [[abound]] `abound` <a href=\"https://example.com\">abound</a>",
      "```",
    ].join("\n"),
    semanticAboundAutomationOptions,
  ),
  [
    "**Cog.** [**abound**](obsidian://target/abound) **v.** **→** abundantly **adv.** 大量的；丰富的；",
    "[**abound**](obsidian://target/abound) **v.**",
    "[ab**oun**d](obsidian://target/abound) **v.**",
    "",
    "- [**abound**](obsidian://target/abound) **v.** **→** abundantly **adv.** 大量的；丰富的；",
    "\t- [ab**oun**d](obsidian://target/abound) nested",
    "- abundantly **abounds** **aboundness** **abounds** ab**ound**s [abound](https://example.com) [[abound]] `abound` <a href=\"https://example.com\">abound</a>",
  ].join("\n"),
);

const semanticReferenceLinkOptions = buildSemanticBlockTransformOptions(
  {
    enableSemanticBlockWordBold: false,
    semanticBlockWordBoldKinds: [],
    enableSemanticBlockMarkerBold: false,
    boldMarkers: [],
    enableSemanticBlockWordLinks: true,
    semanticBlockWordLinkKinds: ["Cog."],
  },
  "",
  null,
  [
    { word: "access", linkUrl: "obsidian://target/access" },
    { word: "accessory", linkUrl: "obsidian://target/accessory" },
  ],
);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Cog.",
      "accessory access accessible",
      "```",
    ].join("\n"),
    semanticReferenceLinkOptions,
  ),
  "**Cog.** [accessory](obsidian://target/accessory) [access](obsidian://target/access) accessible",
);

const semanticReferenceCurrentWordOptions = buildReferenceSemanticBlockTransformOptions(
  {
    enableSemanticBlockWordBold: true,
    semanticBlockWordBoldKinds: ["Cog."],
    enableSemanticBlockMarkerBold: false,
    boldMarkers: [],
    enableSemanticBlockWordLinks: true,
    semanticBlockWordLinkKinds: ["Cog."],
  },
  "abound",
  mergeSemanticBlockLinkTargets({ word: "abound", linkUrl: "obsidian://target/abound" }, [
    { word: "abound", linkUrl: "obsidian://stale/abound" },
    { word: "access", linkUrl: "obsidian://target/access" },
  ]),
);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Cog.",
      "abound access abounds **abound** ab**oun**d",
      "```",
    ].join("\n"),
    semanticReferenceCurrentWordOptions,
  ),
  "**Cog.** [**abound**](obsidian://target/abound) [access](obsidian://target/access) **abounds** [**abound**](obsidian://target/abound) [ab**oun**d](obsidian://target/abound)",
);

const semanticReferenceFallbackCurrentWordOptions = buildReferenceSemanticBlockTransformOptions(
  {
    enableSemanticBlockWordBold: true,
    semanticBlockWordBoldKinds: ["Cog."],
    enableSemanticBlockMarkerBold: false,
    boldMarkers: [],
    enableSemanticBlockWordLinks: true,
    semanticBlockWordLinkKinds: ["Cog."],
  },
  "abound",
  mergeSemanticBlockLinkTargets({ word: "abound", linkUrl: "obsidian://target/abound" }, []),
);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Cog.",
      "abound abounds",
      "```",
    ].join("\n"),
    semanticReferenceFallbackCurrentWordOptions,
  ),
  "**Cog.** [**abound**](obsidian://target/abound) **abounds**",
);

const semanticReferenceStandaloneOptions = buildReferenceSemanticBlockTransformOptions(
  {
    enableSemanticBlockWordBold: true,
    semanticBlockWordBoldKinds: ["Cog."],
    enableSemanticBlockMarkerBold: false,
    boldMarkers: [],
    enableSemanticBlockWordLinks: true,
    semanticBlockWordLinkKinds: ["Cog."],
  },
  null,
  [{ word: "abound", linkUrl: "obsidian://target/abound" }],
);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Cog.",
      "abound abounds",
      "```",
    ].join("\n"),
    semanticReferenceStandaloneOptions,
  ),
  "**Cog.** [abound](obsidian://target/abound) abounds",
);

const semanticReferenceEmptyStandaloneOptions = buildReferenceSemanticBlockTransformOptions(
  {
    enableSemanticBlockWordBold: true,
    semanticBlockWordBoldKinds: ["Cog."],
    enableSemanticBlockMarkerBold: false,
    boldMarkers: [],
    enableSemanticBlockWordLinks: true,
    semanticBlockWordLinkKinds: ["Cog."],
  },
  null,
  [],
);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Cog.",
      "abound abounds",
      "```",
    ].join("\n"),
    semanticReferenceEmptyStandaloneOptions,
  ),
  "**Cog.** abound abounds",
);

const legacyDirtyFrontmatter: Record<string, unknown> = {
  [LEGACY_STUDYLIST_DIRTY_KEY]: true,
};
assert.equal(readStudylistSyncStatus(legacyDirtyFrontmatter), "dirty");
assert.equal(normalizeStudylistSyncStatus(legacyDirtyFrontmatter), "dirty");
assert.deepEqual(legacyDirtyFrontmatter, { studylist_sync_status: "dirty" });
assert.equal(isStudylistSyncStatusNormalized(legacyDirtyFrontmatter), true);

assert.equal(getEffectiveWordStatus("synced", "dirty"), "dirty");
assert.equal(getEffectiveWordStatus("dirty", "synced"), "dirty");
assert.equal(getEffectiveWordStatus("synced", "synced"), "synced");

const listBlocks: NoteOutputBlock[] = [
  {
    type: "unorderedList",
    items: [
      {
        blocks: [
          {
            type: "paragraph",
            inlines: [{ type: "text", text: "A" }],
          },
          {
            type: "unorderedList",
            items: [
              {
                blocks: [
                  {
                    type: "paragraph",
                    inlines: [{ type: "text", text: "B" }],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

assert.equal(
  serializeNoteOutputBlocks(listBlocks, "minimal"),
  '<ul type="disc" style="margin:0;padding-left:1.1em;list-style-type:disc;list-style-position:outside"><li style="margin:0;display:list-item;list-style-type:inherit;list-style-position:outside">A\n<ul type="circle" style="margin:0;padding-left:1em;list-style-type:circle;list-style-position:outside"><li style="margin:0;display:list-item;list-style-type:inherit;list-style-position:outside">B</li></ul></li></ul>',
);

assert.equal(
  serializeNoteOutputBlocks(
    [
      {
        type: "paragraph",
        inlines: [
          {
            type: "bold",
            children: [{ type: "text", text: "1." }],
          },
        ],
      },
      {
        type: "paragraph",
        inlines: [
          {
            type: "bold",
            children: [{ type: "text", text: "aged" }],
          },
          { type: "text", text: " a. 年迈的；" },
        ],
      },
      {
        type: "paragraph",
        inlines: [
          {
            type: "bold",
            children: [{ type: "text", text: "2." }],
          },
          { type: "text", text: " " },
        ],
      },
      {
        type: "paragraph",
        inlines: [{ type: "text", text: "aging a. 老化的；" }],
      },
    ],
    "minimal",
  ),
  "<b>1.</b> <b>aged</b> a. 年迈的；\n<b>2.</b> aging a. 老化的；",
);

const managedLinkWordFile = mockFile("Words/whisper.md");
const managedLinkDynamicFile = mockFile("Words/dynamic.md");
const managedLinkPeerFile = mockFile("Words/peer.md");
const managedLinkDisabledFile = mockFile("Words/disabled.md");
const managedLinkMissingIdFile = mockFile("Words/missing-id.md");
const managedLinkReferenceFile = mockFile("References/ref-render.md");
const managedLinkMaterialFile = mockFile("Material/2012 Text 1.md");
const managedLinkFiles = [
  managedLinkWordFile,
  managedLinkDynamicFile,
  managedLinkPeerFile,
  managedLinkDisabledFile,
  managedLinkMissingIdFile,
  managedLinkReferenceFile,
  managedLinkMaterialFile,
];
const managedLinkFrontmatterByPath = new Map<string, Record<string, unknown>>([
  [
    managedLinkWordFile.path,
    {
      sync_eudic_enabled: true,
      eudic_link_id: "w-whisper",
    },
  ],
  [
    managedLinkDynamicFile.path,
    {
      sync_eudic_enabled: true,
      eudic_link_id: "w-dynamic",
    },
  ],
  [
    managedLinkPeerFile.path,
    {
      sync_eudic_enabled: true,
      eudic_link_id: "w-peer",
    },
  ],
  [
    managedLinkDisabledFile.path,
    {
      sync_eudic_enabled: false,
      eudic_link_id: "w-disabled",
    },
  ],
  [
    managedLinkMissingIdFile.path,
    {
      sync_eudic_enabled: true,
    },
  ],
  [
    managedLinkReferenceFile.path,
    {
      eudic_link_id: "r-render",
    },
  ],
  [
    managedLinkMaterialFile.path,
    {
      eudic_link_id: "r-material",
    },
  ],
]);
const managedLinkApp = {
  vault: {
    getName: () => "English Peng",
    getMarkdownFiles: () => managedLinkFiles,
    getFileByPath: (path: string) => managedLinkFiles.find((file) => file.path === path) ?? null,
  },
  metadataCache: {
    getFileCache: (file: TFile) => ({ frontmatter: managedLinkFrontmatterByPath.get(file.path) ?? {} }),
    getFirstLinkpathDest: (linkpath: string) => {
      const normalized = linkpath.replace(/\.md$/i, "").replace(/^\/+/, "");
      if (normalized === "whisper" || normalized === "Words/whisper") {
        return managedLinkWordFile;
      }
      if (normalized === "dynamic" || normalized === "Words/dynamic") {
        return managedLinkDynamicFile;
      }
      if (normalized === "peer" || normalized === "Words/peer") {
        return managedLinkPeerFile;
      }
      if (normalized === "disabled") {
        return managedLinkDisabledFile;
      }
      if (normalized === "missing-id") {
        return managedLinkMissingIdFile;
      }
      if (normalized === "ref-render" || normalized === "References/ref-render") {
        return managedLinkReferenceFile;
      }
      if (normalized === "2012 Text 1" || normalized === "Material/2012 Text 1") {
        return managedLinkMaterialFile;
      }
      return null;
    },
  },
} as unknown as App;
const managedLinkPathScope = {
  isWordPath: (path: string) => path.startsWith("Words/"),
  isReferencePath: (path: string) => path.startsWith("References/"),
} as never;
const managedLinkResolver = {
  app: managedLinkApp,
  pathScope: managedLinkPathScope,
  sourcePath: managedLinkWordFile.path,
};
assert.equal(
  resolveManagedInternalLinkHref("whisper", managedLinkResolver),
  "obsidian://eudic-sync?vault=English%20Peng&kind=word&id=w-whisper&word=whisper",
);
assert.equal(
  resolveManagedInternalLinkHref("peer", managedLinkResolver),
  "obsidian://eudic-sync?vault=English%20Peng&kind=word&id=w-peer&word=peer",
);
assert.equal(
  resolveManagedInternalLinkHref("Words/peer.md#meaning", managedLinkResolver),
  "obsidian://eudic-sync?vault=English%20Peng&kind=word&id=w-peer&word=peer",
);
assert.equal(
  resolveManagedInternalLinkHref("References/ref-render", managedLinkResolver),
  "obsidian://eudic-sync?vault=English%20Peng&kind=reference&id=r-render&name=ref-render",
);
assert.equal(
  resolveManagedInternalLinkHref("peer", managedLinkResolver) && serializeNoteOutputBlocks(
    [
      {
        type: "paragraph",
        inlines: [
          {
            type: "link",
            href: resolveManagedInternalLinkHref("peer", managedLinkResolver) ?? "",
            children: [{ type: "text", text: "classmate" }],
          },
        ],
      },
    ],
    "minimal",
  ),
  '<a href="obsidian://eudic-sync?vault=English%20Peng&amp;kind=word&amp;id=w-peer&amp;word=peer">classmate</a>',
);
assert.equal(resolveManagedInternalLinkHref("missing", managedLinkResolver), null);
assert.equal(resolveManagedInternalLinkHref("disabled", managedLinkResolver), null);
assert.equal(resolveManagedInternalLinkHref("missing-id", managedLinkResolver), null);
assert.equal(resolveManagedInternalLinkHref("Material/2012 Text 1", managedLinkResolver), null);
assert.equal(resolveManagedInternalLinkHref("https://example.com", managedLinkResolver), null);
assert.equal(resolveManagedInternalLinkHref("%E0%A4%A", managedLinkResolver), null);

const eudicWebUrl = "https://cn.eudic.net/ting/openArticle?id=b8e3892d-353d-11eb-9e86-00505686c5e6&timestamp=00:58.06";
const embedExternalLinkHtml = [
  '<p dir="auto">',
  '<span alt="2020-Text2-KY2 > ^3uck1t" src="2020-Text2-KY2#^3uck1t" class="internal-embed markdown-embed inline-embed is-loaded"></span>',
  '<div class="embed-title markdown-embed-title"></div>',
  '<div class="markdown-embed-content">',
  '<div class="markdown-preview-view markdown-rendered show-indentation-guide">',
  '<p dir="auto">',
  "e.g. The efforts of America's highest-earning 1% have been one of the more ",
  '<a data-href="dynamic" href="dynamic" class="internal-link" target="_blank" rel="noopener nofollow">dynamic</a>',
  '<div class="snw-link-preview"><div class="snw-reference snw-link snw-liveupdate" data-snw-type="link">2</div></div>',
  " elements of the global economy. 美国收入最高的 1% 的人的努力一直是全球经济中比较活跃的因素之一。 @",
  `<a data-tooltip-position="top" aria-label="${eudicWebUrl.replace(/&/g, "&amp;")}" rel="noopener nofollow" class="external-link" href="${eudicWebUrl.replace(/&/g, "&amp;")}" target="_blank">2020-Text2-KY2</a>`,
  "</p>",
  "</div>",
  "</div>",
  '<div class="snw-embed-preview"><div class="snw-reference snw-embed snw-liveupdate" data-snw-type="embed">1</div></div>',
  "</p>",
].join("");
assert.equal(
  serializeNoteOutputBlocks(buildNoteOutputBlocks(embedExternalLinkHtml, managedLinkResolver), "minimal").includes(
    `<a href="${eudicWebUrl.replace(/&/g, "&amp;")}">2020-Text2-KY2</a>`,
  ),
  true,
);
assert.equal(
  serializeNoteOutputBlocks(buildNoteOutputBlocks(embedExternalLinkHtml, managedLinkResolver), "minimal").includes("snw-link-preview"),
  false,
);
assert.equal(
  serializeNoteOutputBlocks(buildNoteOutputBlocks(embedExternalLinkHtml, managedLinkResolver), "minimal").includes(
    '<a href="obsidian://eudic-sync?vault=English%20Peng&amp;kind=word&amp;id=w-dynamic&amp;word=dynamic">dynamic</a>\n elements',
  ),
  false,
);
assert.equal(
  serializeNoteOutputBlocks(
    buildNoteOutputBlocks(
      '<div><a class="external-link" href="https://example.com/path?x=1&amp;y=2">Example</a><p>tail</p></div>',
    ),
    "minimal",
  ),
  '<a href="https://example.com/path?x=1&amp;y=2">Example</a>\ntail',
);
assert.equal(
  serializeNoteOutputBlocks(
    buildNoteOutputBlocks('<div><a class="external-link" href="javascript:alert(1)">Unsafe</a></div>'),
    "minimal",
  ),
  "Unsafe",
);

const goldenDynamicSyncedHtml = serializeNoteOutputBlocks(
  buildNoteOutputBlocks(embedExternalLinkHtml, managedLinkResolver),
  "minimal",
);
assert.equal(goldenDynamicSyncedHtml.includes(`<a href="${eudicWebUrl.replace(/&/g, "&amp;")}">2020-Text2-KY2</a>`), true);
assert.equal(goldenDynamicSyncedHtml.includes("snw-link-preview"), false);

const whisperEmbedHtml = [
  '<p><a data-href="whisper" href="whisper" class="internal-link">whisper</a>',
  ' and <a data-href="peer" href="peer" class="internal-link">classmate</a>',
  ' plus <a href="https://example.com/source" class="external-link">source</a></p>',
].join("");
assert.equal(
  serializeNoteOutputBlocks(buildNoteOutputBlocks(whisperEmbedHtml, managedLinkResolver), "minimal"),
  '<a href="obsidian://eudic-sync?vault=English%20Peng&amp;kind=word&amp;id=w-whisper&amp;word=whisper">whisper</a> and <a href="obsidian://eudic-sync?vault=English%20Peng&amp;kind=word&amp;id=w-peer&amp;word=peer">classmate</a> plus <a href="https://example.com/source">source</a>',
);

const dynamicSuffixHtml = [
  '<p dir="auto">',
  'group ',
  '<a data-href="dynamic" href="dynamic" class="internal-link">dynamic</a>',
  '<div class="snw-link-preview"><div class="snw-reference snw-link snw-liveupdate" data-snw-type="link">2</div></div>',
  's help people',
  '</p>',
].join("");
assert.equal(
  serializeNoteOutputBlocks(buildNoteOutputBlocks(dynamicSuffixHtml, managedLinkResolver), "minimal"),
  'group <a href="obsidian://eudic-sync?vault=English%20Peng&amp;kind=word&amp;id=w-dynamic&amp;word=dynamic">dynamic</a>s help people',
);

const dynamicSpaceHtml = [
  '<p dir="auto">',
  '<a data-href="dynamic" href="dynamic" class="internal-link">dynamic</a>',
  '<div class="snw-link-preview"><div class="snw-reference snw-link snw-liveupdate" data-snw-type="link">2</div></div>',
  ' elements',
  '</p>',
].join("");
assert.equal(
  serializeNoteOutputBlocks(buildNoteOutputBlocks(dynamicSpaceHtml, managedLinkResolver), "minimal"),
  '<a href="obsidian://eudic-sync?vault=English%20Peng&amp;kind=word&amp;id=w-dynamic&amp;word=dynamic">dynamic</a> elements',
);

const officialSpacedSuffixHtml = [
  '<p dir="auto">',
  '<a data-href="peer" href="peer" class="internal-link">official</a>',
  '<div class="snw-link-preview"><div class="snw-reference snw-link snw-liveupdate" data-snw-type="link">2</div></div>',
  ' s use the power',
  '</p>',
].join("");
assert.equal(
  serializeNoteOutputBlocks(buildNoteOutputBlocks(officialSpacedSuffixHtml, managedLinkResolver), "minimal"),
  '<a href="obsidian://eudic-sync?vault=English%20Peng&amp;kind=word&amp;id=w-peer&amp;word=peer">official</a> s use the power',
);

assert.equal(
  serializeNoteOutputBlocks(
    buildNoteOutputBlocks(
      '<div><a data-href="dynamic" href="dynamic" class="internal-link">dynamic</a><div class="real-block">tail</div></div>',
      managedLinkResolver,
    ),
    "minimal",
  ),
  '<a href="obsidian://eudic-sync?vault=English%20Peng&amp;kind=word&amp;id=w-dynamic&amp;word=dynamic">dynamic</a>\ntail',
);

assert.equal(
  serializeNoteOutputBlocks(
    [
      {
        type: "paragraph",
        inlines: [
          {
            type: "image",
            src: "https://cdn.jsdelivr.net/gh/TheodorePeng/myimage@main/img/20260504112642050.PNG",
            href: "https://cdn.jsdelivr.net/gh/TheodorePeng/myimage@main/img/20260504112642050.PNG",
            alt: "",
          },
        ],
      },
    ],
    "minimal",
  ),
  '<a href="https://cdn.jsdelivr.net/gh/TheodorePeng/myimage@main/img/20260504112642050.PNG" target="_blank" style="float:right;margin:0 0 2px 2px;"><img src="https://cdn.jsdelivr.net/gh/TheodorePeng/myimage@main/img/20260504112642050.PNG" width="100"></a>',
);

assert.equal(
  serializeNoteOutputBlocks(
    [
      {
        type: "paragraph",
        inlines: [
          {
            type: "image",
            src: "https://example.com/thumb.png",
            href: "https://example.com/original.png",
            alt: "示意图",
          },
        ],
      },
    ],
    "minimal",
  ),
  '<a href="https://example.com/original.png" target="_blank" style="float:right;margin:0 0 2px 2px;"><img src="https://example.com/thumb.png" width="100" alt="示意图"></a>',
);

assert.equal(isAllowedNoteOutputImageSrc("https://example.com/image.png"), true);
assert.equal(isAllowedNoteOutputImageSrc("http://example.com/image.png"), true);
assert.equal(isAllowedNoteOutputImageSrc("data:image/png;base64,abc"), false);
assert.equal(isAllowedNoteOutputImageSrc("javascript:alert(1)"), false);
assert.equal(isAllowedNoteOutputImageSrc("Pasted image 20260504112642050.png"), false);

function mockFile(path: string): TFile {
  return {
    path,
    name: path.split("/").pop() ?? path,
    basename: (path.split("/").pop() ?? path).replace(/\.md$/i, ""),
    extension: "md",
  } as TFile;
}

assert.equal(buildEudicQueryUrl("apple", "en"), "https://dict.eudic.net/dicts/en/apple");
assert.equal(buildEudicDictionaryUri("apple"), "eudic://dict/apple");
assert.equal(buildEudicDictionaryUri("ice cream/a?b"), "eudic://dict/ice%20cream%2Fa%3Fb");
assert.equal(
  getExpectedEudicUri({ word: "pear" }, mockFile("Eudic/Words/apple.md")),
  "eudic://dict/pear",
);
assert.equal(
  getExpectedEudicUri({}, mockFile("Eudic/Words/ice cream.md")),
  "eudic://dict/ice%20cream",
);
assert.equal(shouldFillEudicUrlBeforeFirstSync({}), true);
assert.equal(shouldFillEudicUrlBeforeFirstSync({ eudic_url: "" }), true);
assert.equal(
  shouldFillEudicUrlBeforeFirstSync({ eudic_url: "https://dict.eudic.net/dicts/en/Untitled" }),
  true,
);
assert.equal(
  shouldFillEudicUrlBeforeFirstSync({
    eudic_url: "https://dict.eudic.net/dicts/en/Untitled",
    last_synced_hash: "already-synced",
  }),
  false,
);
assert.equal(
  shouldFillEudicUrlBeforeFirstSync({ eudic_url: "https://dict.eudic.net/dicts/en/custom" }),
  false,
);

const cacheSettleFile = mockFile("Eudic/Words/cache-settle.md");
const cacheSettleFrontmatter: Record<string, unknown> = { eudic_url: "" };
let cacheSettleChangedHandler:
  | ((file: TFile, data: string, cache: { frontmatter: Record<string, unknown> }) => void)
  | null = null;
let cacheSettleOffrefCalls = 0;
const cacheSettleEventRef = {};
const cacheSettleApp = {
  metadataCache: {
    getFileCache: () => ({ frontmatter: cacheSettleFrontmatter }),
    on: (
      name: string,
      callback: (file: TFile, data: string, cache: { frontmatter: Record<string, unknown> }) => void,
    ) => {
      assert.equal(name, "changed");
      cacheSettleChangedHandler = callback;
      return cacheSettleEventRef;
    },
    offref: (ref: unknown) => {
      assert.equal(ref, cacheSettleEventRef);
      cacheSettleChangedHandler = null;
      cacheSettleOffrefCalls += 1;
    },
  },
} as unknown as App;
const cacheSettleExpectedUrl = "https://dict.eudic.net/dicts/en/cache-settle";
let cacheSettleTimeoutNow = 0;
let cacheSettleTimeoutSleeps = 0;
assert.equal(
  await waitForCachedFrontmatterString(
    cacheSettleApp,
    cacheSettleFile,
    "eudic_url",
    cacheSettleExpectedUrl,
    {
      timeoutMs: 100,
      intervalMs: 40,
      now: () => cacheSettleTimeoutNow,
      sleep: async (ms) => {
        cacheSettleTimeoutSleeps += 1;
        cacheSettleTimeoutNow += ms;
      },
    },
  ),
  false,
);
assert.equal(cacheSettleTimeoutSleeps, 3);
assert.equal(cacheSettleOffrefCalls, 1);
assert.equal(cacheSettleChangedHandler, null);
cacheSettleFrontmatter.eudic_url = cacheSettleExpectedUrl;
assert.equal(
  await waitForCachedFrontmatterString(
    cacheSettleApp,
    cacheSettleFile,
    "eudic_url",
    cacheSettleExpectedUrl,
    {
      timeoutMs: 100,
      intervalMs: 20,
      now: () => 0,
      sleep: async () => {
        throw new Error("Already-settled cache must not sleep.");
      },
    },
  ),
  true,
);
assert.equal(cacheSettleOffrefCalls, 1);

let cacheSettleEventNow = 0;
let cacheSettleEventSleeps = 0;
cacheSettleFrontmatter.eudic_url = "";
assert.equal(
  await waitForCachedFrontmatterString(
    cacheSettleApp,
    cacheSettleFile,
    "eudic_url",
    cacheSettleExpectedUrl,
    {
      timeoutMs: 200,
      intervalMs: 50,
      now: () => cacheSettleEventNow,
      sleep: async (ms) => {
        cacheSettleEventSleeps += 1;
        cacheSettleFrontmatter.eudic_url = cacheSettleExpectedUrl;
        cacheSettleChangedHandler?.(cacheSettleFile, "", {
          frontmatter: { eudic_url: cacheSettleExpectedUrl },
        });
        cacheSettleEventNow += ms;
      },
    },
  ),
  true,
);
assert.equal(cacheSettleEventSleeps, 1);
assert.equal(cacheSettleOffrefCalls, 2);
assert.equal(cacheSettleChangedHandler, null);

let cacheSettleNow = 0;
let cacheSettleSleeps = 0;
cacheSettleFrontmatter.eudic_url = "";
assert.equal(
  await waitForCachedFrontmatterString(
    cacheSettleApp,
    cacheSettleFile,
    "eudic_url",
    cacheSettleExpectedUrl,
    {
      timeoutMs: 200,
      intervalMs: 50,
      now: () => cacheSettleNow,
      sleep: async (ms) => {
        cacheSettleSleeps += 1;
        cacheSettleNow += ms;
        if (cacheSettleSleeps === 2) {
          cacheSettleFrontmatter.eudic_url = cacheSettleExpectedUrl;
        }
      },
    },
  ),
  true,
);
assert.equal(cacheSettleSleeps, 2);
assert.equal(cacheSettleOffrefCalls, 3);
assert.equal(cacheSettleChangedHandler, null);

const ensureUntitledFile = mockFile("Eudic/Words/Untitled.md");
const ensureFrontmatterByPath = new Map<string, Record<string, unknown>>();
const ensureMarkdownByPath = new Map<string, string>([
  [ensureUntitledFile.path, "Body"],
]);
const ensureApp = {
  vault: {
    cachedRead: async (file: TFile) => ensureMarkdownByPath.get(file.path) ?? "",
  },
  metadataCache: {
    getFileCache: (file: TFile) => ({ frontmatter: ensureFrontmatterByPath.get(file.path) ?? {} }),
  },
} as unknown as App;
const ensureUntitledResult = await ensureManagedWordProperties({
  app: ensureApp,
  file: ensureUntitledFile,
  writeFrontmatter: async (file, mutate) => {
    const nextFrontmatter = { ...(ensureFrontmatterByPath.get(file.path) ?? {}) };
    mutate(nextFrontmatter);
    ensureFrontmatterByPath.set(file.path, nextFrontmatter);
    ensureMarkdownByPath.set(file.path, [
      "---",
      ...Object.entries(nextFrontmatter).map(([key, value]) => `${key}: ${JSON.stringify(value)}`),
      "---",
      "",
      "Body",
    ].join("\n"));
  },
});
assert.equal(ensureUntitledResult.changed, true);
assert.equal(ensureFrontmatterByPath.get(ensureUntitledFile.path)?.eudic_url, "");
assert.notEqual(
  ensureFrontmatterByPath.get(ensureUntitledFile.path)?.eudic_url,
  "https://dict.eudic.net/dicts/en/Untitled",
);
assert.equal(ensureFrontmatterByPath.get(ensureUntitledFile.path)?.eudic_uri, "eudic://dict/Untitled");

const ensureAppleFile = mockFile("Eudic/Words/apple.md");
ensureFrontmatterByPath.set(ensureAppleFile.path, {
  sync_eudic_enabled: true,
  lang: "en",
  aliases: [],
  eudic_link_id: "word-apple",
  eudic_url: "",
  sync_status: "dirty",
  eudic_studylist_ids: [],
  eudic_studylist_names: [],
  studylist_sync_status: "synced",
});
ensureMarkdownByPath.set(ensureAppleFile.path, [
  "---",
  "sync_eudic_enabled: true",
  "lang: en",
  "aliases: []",
  "eudic_link_id: word-apple",
  "eudic_url: \"\"",
  "sync_status: dirty",
  "eudic_studylist_ids: []",
  "eudic_studylist_names: []",
  "studylist_sync_status: synced",
  "---",
  "",
  "Body",
].join("\n"));
const ensureAppleResult = await ensureManagedWordProperties({
  app: ensureApp,
  file: ensureAppleFile,
  writeFrontmatter: async (file, mutate) => {
    const nextFrontmatter = { ...(ensureFrontmatterByPath.get(file.path) ?? {}) };
    mutate(nextFrontmatter);
    ensureFrontmatterByPath.set(file.path, nextFrontmatter);
  },
});
assert.equal(ensureAppleResult.changed, true);
assert.equal(ensureFrontmatterByPath.get(ensureAppleFile.path)?.eudic_url, "");
assert.equal(ensureFrontmatterByPath.get(ensureAppleFile.path)?.eudic_uri, "eudic://dict/apple");

ensureFrontmatterByPath.set(ensureAppleFile.path, {
  ...(ensureFrontmatterByPath.get(ensureAppleFile.path) ?? {}),
  word: "pear",
  eudic_uri: "eudic://dict/apple",
});
ensureMarkdownByPath.set(ensureAppleFile.path, [
  "---",
  "sync_eudic_enabled: true",
  "lang: en",
  "word: pear",
  "aliases: []",
  "eudic_link_id: word-apple",
  "eudic_url: \"\"",
  "eudic_uri: eudic://dict/apple",
  "sync_status: dirty",
  "reference_paths: []",
  "eudic_studylist_ids: []",
  "eudic_studylist_names: []",
  "studylist_sync_status: synced",
  "---",
  "",
  "Body",
].join("\n"));
const ensureRenamedWordResult = await ensureManagedWordProperties({
  app: ensureApp,
  file: ensureAppleFile,
  writeFrontmatter: async (file, mutate) => {
    const nextFrontmatter = { ...(ensureFrontmatterByPath.get(file.path) ?? {}) };
    mutate(nextFrontmatter);
    ensureFrontmatterByPath.set(file.path, nextFrontmatter);
  },
});
assert.equal(ensureRenamedWordResult.changed, true);
assert.equal(ensureFrontmatterByPath.get(ensureAppleFile.path)?.eudic_uri, "eudic://dict/pear");

const ensureDeferredUriFile = mockFile("Eudic/Words/deferred.md");
ensureFrontmatterByPath.set(ensureDeferredUriFile.path, {
  sync_eudic_enabled: true,
  lang: "en",
  aliases: [],
  eudic_link_id: "word-deferred",
  eudic_url: "",
  sync_status: "dirty",
  eudic_studylist_ids: [],
  eudic_studylist_names: [],
  studylist_sync_status: "synced",
});
ensureMarkdownByPath.set(ensureDeferredUriFile.path, [
  "---",
  "sync_eudic_enabled: true",
  "lang: en",
  "aliases: []",
  "eudic_link_id: word-deferred",
  "eudic_url: \"\"",
  "sync_status: dirty",
  "reference_paths: []",
  "eudic_studylist_ids: []",
  "eudic_studylist_names: []",
  "studylist_sync_status: synced",
  "---",
  "",
  "Body",
].join("\n"));
const ensureDeferredUriResult = await ensureManagedWordProperties({
  app: ensureApp,
  file: ensureDeferredUriFile,
  ensureEudicUri: false,
  writeFrontmatter: async (file, mutate) => {
    const nextFrontmatter = { ...(ensureFrontmatterByPath.get(file.path) ?? {}) };
    mutate(nextFrontmatter);
    ensureFrontmatterByPath.set(file.path, nextFrontmatter);
  },
});
assert.equal(ensureDeferredUriResult.changed, false);
assert.equal(ensureFrontmatterByPath.get(ensureDeferredUriFile.path)?.eudic_uri, undefined);
let startupSnapshotFallbackReads = 0;
const startupSnapshotMarkdown = ensureMarkdownByPath.get(ensureDeferredUriFile.path) ?? "";
const startupSnapshotResult = await ensureManagedWordProperties({
  app: {
    vault: {
      cachedRead: async () => {
        startupSnapshotFallbackReads += 1;
        return startupSnapshotMarkdown;
      },
    },
  } as unknown as App,
  file: ensureDeferredUriFile,
  ensureEudicUri: false,
  trigger: "startup",
  markdown: startupSnapshotMarkdown,
  writeFrontmatter: async () => {
    throw new Error("An unchanged startup snapshot must not write frontmatter.");
  },
});
assert.equal(startupSnapshotResult.changed, false);
assert.equal(startupSnapshotFallbackReads, 0);

const renamedBeforeSyncMarkdown = [
  "---",
  "sync_eudic_enabled: true",
  "lang: en",
  "aliases: []",
  "eudic_link_id: w-renamed-before-sync",
  "eudic_url: \"\"",
  "eudic_uri: eudic://dict/Untitled",
  "sync_status: dirty",
  "reference_paths: []",
  "eudic_studylist_ids: []",
  "eudic_studylist_names: []",
  "studylist_sync_status: synced",
  "---",
  "Body",
].join("\n");
const renamedOpenResult = reconcileManagedWordMarkdown({
  file: mockFile("Words/renamed.md"),
  markdown: renamedBeforeSyncMarkdown,
  trigger: "touch",
  ensureEudicUri: false,
});
assert.equal(renamedOpenResult.changed, false);
assert.equal(renamedOpenResult.markdown.includes("eudic_uri: eudic://dict/Untitled"), true);
const renamedSyncPreflightResult = reconcileManagedWordMarkdown({
  file: mockFile("Words/renamed.md"),
  markdown: renamedOpenResult.markdown,
  trigger: "touch",
  ensureEudicUri: true,
});
assert.equal(renamedSyncPreflightResult.changed, true);
assert.equal(renamedSyncPreflightResult.markdown.includes("eudic_uri: eudic://dict/renamed"), true);

const defaultNewWordLists = DEFAULT_NEW_WORD_STUDYLISTS.map((category) => ({ ...category }));
const newWordBody = "Unique body marker\nSecond line.";
const reconciledNewWord = reconcileManagedWordMarkdown({
  file: mockFile("Eudic/Words/rapid.md"),
  markdown: newWordBody,
  trigger: "create",
  defaultStudylists: defaultNewWordLists,
});
assert.equal(reconciledNewWord.changed, true);
assert.equal(reconciledNewWord.markdown.endsWith(newWordBody), true);
for (const expectedLine of [
  "sync_eudic_enabled: true",
  "lang: en",
  "aliases: []",
  "eudic_url: \"\"",
  "eudic_uri: eudic://dict/rapid",
  "sync_status: dirty",
  "reference_paths: []",
  '  - "0"',
  '  - "134223429171042864"',
  '  - "略｜我的生词本"',
  '  - "Obsidian Sync"',
  "studylist_sync_status: dirty",
]) {
  assert.equal(reconciledNewWord.markdown.includes(expectedLine), true, expectedLine);
}
assert.match(reconciledNewWord.markdown, /eudic_link_id: w-[A-Za-z0-9-]+/);
let openNewWordMarkdown = newWordBody;
let openNewWordTransactions = 0;
const openNewWordEditor = {
  getValue: () => openNewWordMarkdown,
  replaceRange: (replacement: string, from: EditorPosition, to?: EditorPosition) => {
    openNewWordTransactions += 1;
    assert.equal(to, undefined);
    assert.deepEqual(from, { line: 0, ch: 0 });
    openNewWordMarkdown = `${replacement}${openNewWordMarkdown}`;
  },
} as unknown as Editor;
assert.equal(applyWordSyncFrontmatterPatchToEditor(openNewWordEditor, reconciledNewWord.patchData), true);
assert.equal(openNewWordTransactions, 1);
assert.equal(openNewWordMarkdown, reconciledNewWord.markdown);
assert.equal(openNewWordMarkdown.endsWith(newWordBody), true);
assert.equal(
  reconcileManagedWordMarkdown({
    file: mockFile("Eudic/Words/rapid.md"),
    markdown: reconciledNewWord.markdown,
    trigger: "touch",
    defaultStudylists: defaultNewWordLists,
  }).changed,
  false,
);

const newWordWithoutDefaultLists = reconcileManagedWordMarkdown({
  file: mockFile("Eudic/Words/empty-defaults.md"),
  markdown: "Body",
  trigger: "create",
  defaultStudylists: [],
});
assert.equal(newWordWithoutDefaultLists.markdown.includes("eudic_studylist_ids: []"), true);
assert.equal(newWordWithoutDefaultLists.markdown.includes("eudic_studylist_names: []"), true);
assert.equal(newWordWithoutDefaultLists.markdown.includes("studylist_sync_status: synced"), true);

const explicitlyDisabledWord = reconcileManagedWordMarkdown({
  file: mockFile("Eudic/Words/disabled.md"),
  markdown: ["---", "sync_eudic_enabled: false", "custom: keep", "---", "", "Disabled body"].join("\n"),
  trigger: "create",
  defaultStudylists: defaultNewWordLists,
});
assert.equal(explicitlyDisabledWord.skipped, true);
assert.equal(explicitlyDisabledWord.markdown.includes("sync_eudic_enabled: false"), true);
assert.equal(explicitlyDisabledWord.markdown.includes("custom: keep"), true);
assert.equal(explicitlyDisabledWord.markdown.includes("略｜我的生词本"), false);
assert.equal(explicitlyDisabledWord.markdown.includes("lang: en"), false);

const customWordMarkdown = [
  "---",
  "sync_eudic_enabled: true",
  "lang: fr",
  "word: déjà vu",
  "aliases:",
  '  - "deja vu"',
  "eudic_link_id: w-stable-custom",
  "eudic_url: https://example.test/custom",
  "eudic_uri: eudic://dict/stale",
  "sync_status: synced",
  "reference_paths:",
  '  - "References/custom.md"',
  "eudic_studylist_ids:",
  '  - "custom-id"',
  "eudic_studylist_names:",
  '  - "Custom list"',
  "studylist_sync_status: synced",
  "custom_property: keep-me",
  "---",
  "",
  "Custom body",
].join("\n");
const reconciledCustomWord = reconcileManagedWordMarkdown({
  file: mockFile("Eudic/Words/filename.md"),
  markdown: customWordMarkdown,
  trigger: "touch",
  defaultStudylists: defaultNewWordLists,
});
assert.equal(reconciledCustomWord.markdown.includes("lang: fr"), true);
assert.equal(reconciledCustomWord.markdown.includes("eudic_link_id: w-stable-custom"), true);
assert.equal(reconciledCustomWord.markdown.includes("eudic_url: https://example.test/custom"), true);
assert.match(reconciledCustomWord.markdown, /eudic_uri: "?eudic:\/\/dict\/d%C3%A9j%C3%A0%20vu"?/);
assert.equal(reconciledCustomWord.markdown.includes('  - "custom-id"'), true);
assert.equal(reconciledCustomWord.markdown.includes("custom_property: keep-me"), true);

const laterBefore = [
  "---",
  "eudic_link_id: w-existing-later",
  "eudic_uri: eudic://dict/Untitled",
  "sync_status: dirty",
  "last_error: \"Missing 'lang' in Words/later.md.\"",
  "---",
  "",
  "Later body must stay unchanged.",
].join("\n");
const reconciledLater = reconcileManagedWordMarkdown({
  file: mockFile("Words/later.md"),
  markdown: laterBefore,
  trigger: "touch",
  defaultStudylists: defaultNewWordLists,
});
assert.equal(reconciledLater.markdown.includes("lang: en"), true);
assert.equal(reconciledLater.markdown.includes("eudic_link_id: w-existing-later"), true);
assert.equal(reconciledLater.markdown.includes("eudic_uri: eudic://dict/later"), true);
assert.equal(reconciledLater.markdown.includes("last_error:"), false);
assert.equal(reconciledLater.markdown.endsWith("Later body must stay unchanged."), true);
assert.equal(reconciledLater.markdown.includes('  - "0"'), true);
const unrelatedErrorWord = reconcileManagedWordMarkdown({
  file: mockFile("Words/unrelated-error.md"),
  markdown: ["---", "last_error: Network timeout", "---", "Body"].join("\n"),
  trigger: "touch",
  defaultStudylists: defaultNewWordLists,
});
assert.equal(unrelatedErrorWord.markdown.includes("last_error: Network timeout"), true);

const normalExistingEmptyLists = [
  "---",
  "sync_eudic_enabled: true",
  "lang: en",
  "aliases: []",
  "eudic_link_id: w-normal",
  "eudic_url: \"\"",
  "eudic_uri: eudic://dict/normal",
  "sync_status: dirty",
  "reference_paths: []",
  "eudic_studylist_ids: []",
  "eudic_studylist_names: []",
  "studylist_sync_status: synced",
  "---",
  "",
  "Normal body",
].join("\n");
assert.equal(
  reconcileManagedWordMarkdown({
    file: mockFile("Words/normal.md"),
    markdown: normalExistingEmptyLists,
    trigger: "touch",
    defaultStudylists: defaultNewWordLists,
  }).changed,
  false,
);
assert.equal(
  reconcileManagedWordMarkdown({
    file: mockFile("Words/startup-incomplete.md"),
    markdown: "Body that startup must not rewrite",
    trigger: "startup",
    ensureEudicUri: false,
    defaultStudylists: defaultNewWordLists,
  }).changed,
  false,
);

const mismatchedStudylist = reconcileManagedWordMarkdown({
  file: mockFile("Words/paired.md"),
  markdown: [
    "---",
    "sync_eudic_enabled: true",
    "lang: en",
    "aliases: []",
    "eudic_link_id: w-paired",
    "eudic_url: \"\"",
    "eudic_uri: eudic://dict/paired",
    "sync_status: dirty",
    "reference_paths: []",
    "eudic_studylist_ids:",
    '  - "0"',
    "eudic_studylist_names: []",
    "studylist_sync_status: synced",
    "---",
    "",
    "Paired body",
  ].join("\n"),
  trigger: "touch",
  defaultStudylists: defaultNewWordLists,
  studylistCatalog: defaultNewWordLists,
});
assert.equal(mismatchedStudylist.markdown.includes('  - "略｜我的生词本"'), true);
assert.equal(mismatchedStudylist.markdown.includes("studylist_sync_status: dirty"), true);
assert.equal(mismatchedStudylist.markdown.includes("Obsidian Sync"), false);

const crlfBody = "First body line\r\nSecond body line\r\n";
const reconciledCrlf = reconcileManagedWordMarkdown({
  file: mockFile("Words/crlf.md"),
  markdown: crlfBody,
  trigger: "create",
  defaultStudylists: defaultNewWordLists,
});
assert.equal(reconciledCrlf.markdown.endsWith(crlfBody), true);
assert.equal(reconciledCrlf.markdown.slice(0, -crlfBody.length).includes("\r\n"), true);
const reconciledEmptyFile = reconcileManagedWordMarkdown({
  file: mockFile("Words/empty.md"),
  markdown: "",
  trigger: "create",
  defaultStudylists: defaultNewWordLists,
});
assert.equal(reconciledEmptyFile.markdown.endsWith("---\n\n"), true);

const malformedMarkdown = "---\nlang: en\nBody without closing fence";
assert.throws(
  () => reconcileManagedWordMarkdown({
    file: mockFile("Words/malformed.md"),
    markdown: malformedMarkdown,
    trigger: "touch",
    defaultStudylists: defaultNewWordLists,
  }),
  /missing closing fence/,
);
const invalidYamlMarkdown = "---\n  invalid-indented: value\n---\nBody";
assert.throws(
  () => reconcileManagedWordMarkdown({
    file: mockFile("Words/invalid-yaml.md"),
    markdown: invalidYamlMarkdown,
    trigger: "touch",
  }),
  /Malformed YAML frontmatter/,
);
const duplicateManagedKey = reconcileManagedWordMarkdown({
  file: mockFile("Words/duplicate.md"),
  markdown: [
    "---",
    "eudic_uri: eudic://dict/duplicate",
    "eudic_uri: eudic://dict/stale",
    "---",
    "Body",
  ].join("\n"),
  trigger: "touch",
});
assert.equal((duplicateManagedKey.markdown.match(/^eudic_uri:/gm) ?? []).length, 1);
assert.equal(duplicateManagedKey.markdown.includes("eudic_uri: eudic://dict/duplicate"), true);

const lifecycleQueue = new SerialTaskQueue<object>();
const racedFile = { path: "Words/Untitled.md", basename: "Untitled" };
let releaseCreate: (() => void) | undefined;
const createGate = new Promise<void>((resolve) => {
  releaseCreate = resolve;
});
const raceWrites: string[] = [];
const createTask = lifecycleQueue.enqueue(racedFile, async () => {
  await createGate;
  raceWrites.push(`create:${racedFile.basename}`);
});
racedFile.path = "Words/final-name.md";
racedFile.basename = "final-name";
const renameTask = lifecycleQueue.enqueue(racedFile, async () => {
  raceWrites.push(`rename:${racedFile.basename}`);
});
releaseCreate?.();
await Promise.all([createTask, renameTask]);
assert.deepEqual(raceWrites, ["create:final-name", "rename:final-name"]);

const failureQueue = new SerialTaskQueue<object>();
const failureKey = {};
await assert.rejects(failureQueue.enqueue(failureKey, async () => {
  throw new Error("intentional queue failure");
}), /intentional queue failure/);
let ranAfterFailure = false;
await failureQueue.enqueue(failureKey, async () => {
  ranAfterFailure = true;
});
assert.equal(ranAfterFailure, true);

const pathLifecycleQueue = new SerialTaskQueue<string>();
const pathQueueEvents: string[] = [];
let releasePathTask: (() => void) | undefined;
const pathTaskGate = new Promise<void>((resolve) => {
  releasePathTask = resolve;
});
const firstPathTask = pathLifecycleQueue.enqueue("Words/path-key.md", async () => {
  await pathTaskGate;
  pathQueueEvents.push("first");
});
const secondPathTask = pathLifecycleQueue.enqueue("Words/path-key.md", async () => {
  pathQueueEvents.push("second");
});
releasePathTask?.();
await Promise.all([firstPathTask, secondPathTask]);
assert.deepEqual(pathQueueEvents, ["first", "second"]);

const originalOverwriteNotePreservingAttachments = EudicApiClient.prototype.overwriteNotePreservingAttachments;
try {
  const syncUrlFile = mockFile("Eudic/Words/apple.md");
  const syncUrlFrontmatterByPath = new Map<string, Record<string, unknown>>([
    [
      syncUrlFile.path,
      {
        word: "apple",
        lang: "en",
        aliases: [],
        eudic_link_id: "word-apple",
        eudic_url: "",
        sync_eudic_enabled: true,
        sync_status: "dirty",
      },
    ],
  ]);
  const syncUrlMarkdownByPath = new Map<string, string>([
    [
      syncUrlFile.path,
      [
        "---",
        "word: apple",
        "lang: en",
        "aliases: []",
        "eudic_link_id: word-apple",
        "eudic_url: \"\"",
        "sync_eudic_enabled: true",
        "sync_status: dirty",
        "---",
        "",
        "A fruit.",
      ].join("\n"),
    ],
  ]);
  const syncUrlApp = {
    vault: {
      getName: () => "Test Vault",
      getMarkdownFiles: () => [syncUrlFile],
      cachedRead: async (file: TFile) => syncUrlMarkdownByPath.get(file.path) ?? "",
    },
    metadataCache: {
      getFileCache: (file: TFile) => ({ frontmatter: syncUrlFrontmatterByPath.get(file.path) ?? {} }),
    },
  } as unknown as App;
  let uploadedWord: string | null = null;
  EudicApiClient.prototype.overwriteNotePreservingAttachments = async function (payload): Promise<void> {
    uploadedWord = payload.word;
  };
  const syncUrlService = new SyncService({
    app: syncUrlApp,
    pathScope: { isWordPath: (path: string) => path === syncUrlFile.path, isReferencePath: () => false } as never,
    managedFiles: { getWordFiles: () => [syncUrlFile], getReferencePaths: () => [] } as never,
    getSettings: () => DEFAULT_SETTINGS,
    ensureWordLinkId: async () => "word-apple",
    writeSyncFrontmatter: async (file, data) => {
      const currentFrontmatter = { ...(syncUrlFrontmatterByPath.get(file.path) ?? {}) };
      if (data.eudicUrl !== undefined) {
        if (data.eudicUrl === null) {
          delete currentFrontmatter.eudic_url;
        } else {
          currentFrontmatter.eudic_url = data.eudicUrl;
        }
      }
      if (data.syncStatus !== undefined) currentFrontmatter.sync_status = data.syncStatus;
      if (data.syncedAt !== undefined) currentFrontmatter.synced_at = data.syncedAt;
      if (data.lastSyncedHash !== undefined) currentFrontmatter.last_synced_hash = data.lastSyncedHash;
      if (data.lastSyncedAliasesHash !== undefined) currentFrontmatter.last_synced_aliases_hash = data.lastSyncedAliasesHash;
      if (data.lastError !== undefined) {
        if (data.lastError === null) {
          delete currentFrontmatter.last_error;
        } else {
          currentFrontmatter.last_error = data.lastError;
        }
      }
      syncUrlFrontmatterByPath.set(file.path, currentFrontmatter);
    },
  });
  (syncUrlService as unknown as {
    renderFinalWordNoteHtml: () => Promise<{ finalNoteHtml: string; dependencies: [] }>;
  }).renderFinalWordNoteHtml = async () => ({ finalNoteHtml: "<p>A fruit.</p>", dependencies: [] });
  const syncUrlResult = await syncUrlService.syncWord(syncUrlFile);
  assert.equal(uploadedWord, "apple");
  assert.equal(syncUrlResult.status, "synced");
  assert.equal(syncUrlFrontmatterByPath.get(syncUrlFile.path)?.eudic_url, "https://dict.eudic.net/dicts/en/apple");

  syncUrlFrontmatterByPath.set(syncUrlFile.path, {
    ...(syncUrlFrontmatterByPath.get(syncUrlFile.path) ?? {}),
    eudic_url: "https://dict.eudic.net/dicts/en/custom",
    sync_status: "dirty",
    last_synced_hash: undefined,
  });
  await syncUrlService.syncWord(syncUrlFile, { force: true });
  assert.equal(syncUrlFrontmatterByPath.get(syncUrlFile.path)?.eudic_url, "https://dict.eudic.net/dicts/en/custom");

  uploadedWord = null;
  syncUrlMarkdownByPath.set(syncUrlFile.path, "original local body");
  (syncUrlService as unknown as {
    renderFinalWordNoteHtml: () => Promise<{ finalNoteHtml: string; dependencies: [] }>;
  }).renderFinalWordNoteHtml = async () => {
    syncUrlMarkdownByPath.set(syncUrlFile.path, "edited after prepare");
    return { finalNoteHtml: "<p>original local body</p>", dependencies: [] };
  };
  const changedDuringPrepareResult = await syncUrlService.syncWord(syncUrlFile, { force: true });
  assert.equal(uploadedWord, null);
  assert.equal(changedDuringPrepareResult.status, "dirty");
  assert.match(changedDuringPrepareResult.error ?? "", /changed during sync preparation/i);
} finally {
  EudicApiClient.prototype.overwriteNotePreservingAttachments = originalOverwriteNotePreservingAttachments;
}

const renderWordFile = mockFile("Eudic/Words/affair.md");
const renderReferenceFile = mockFile("Eudic/References/ref-render.md");
const renderFiles = [renderWordFile, renderReferenceFile];
const renderFrontmatterByPath = new Map<string, Record<string, unknown>>([
  [
    renderWordFile.path,
    {
      word: "affair",
      eudic_link_id: "w-affair",
      sync_eudic_enabled: true,
      reference_paths: ["References/ref-render"],
    },
  ],
  [
    renderReferenceFile.path,
    {
      referenced_by: [renderWordFile.path],
    },
  ],
]);
const renderMarkdownByPath = new Map<string, string>([
  [
    renderReferenceFile.path,
    [
      "---",
      "eudic_link_id: r-render",
      "---",
      "",
      "e.g. His affair with a slave **stained** his **prestige**. 他与奴隶的婚外情玷污了他的声望。@2008-Text 4-KY #题目",
      "^ref-render-main",
    ].join("\n"),
  ],
]);
const renderApp = {
  vault: {
    getName: () => "English Peng",
    getMarkdownFiles: () => renderFiles,
    getFileByPath: (path: string) => renderFiles.find((file) => file.path === path) ?? null,
    cachedRead: async (file: TFile) => renderMarkdownByPath.get(file.path) ?? "",
  },
  metadataCache: {
    getFileCache: (file: TFile) => ({ frontmatter: renderFrontmatterByPath.get(file.path) ?? {} }),
    getFirstLinkpathDest: (linkpath: string) => (linkpath.includes("ref-render") ? renderReferenceFile : null),
  },
} as unknown as App;
const renderPathScope = {
  isWordPath: (path: string) => path.startsWith("Eudic/Words/"),
  isReferencePath: (path: string) => path.startsWith("Eudic/References/"),
  getPrimaryReferenceFolderPath: () => "Eudic/References",
  resolveStoredReferenceStemToVaultPath: (storedRef: string) => {
    const normalized = storedRef.replace(/\.md$/i, "");
    if (normalized.startsWith("References/")) {
      return `Eudic/${normalized}`;
    }
    if (normalized.startsWith("Eudic/References/")) {
      return normalized;
    }
    return null;
  },
} as never;
const renderManagedFiles = new ManagedFileRegistry(renderApp, renderPathScope);
renderManagedFiles.rebuild();
const renderSemanticSettings = {
  ...DEFAULT_SETTINGS,
  enableSemanticBlockWordBold: true,
  semanticBlockWordBoldKinds: ["n."],
  enableSemanticBlockMarkerBold: false,
  enableSemanticBlockWordLinks: false,
};
const renderSemanticResolver = new SemanticBlockAutomationResolver({
  app: renderApp,
  pathScope: renderPathScope,
  managedFiles: renderManagedFiles,
  getSettings: () => renderSemanticSettings,
});
const renderResolverCalls: Array<{ sourcePath: string; embeddedFromPath?: string }> = [];
const eudicBlockWithReferenceEmbed = await transformMarkdownForEudicRender(
  renderApp,
  renderPathScope,
  [
    "``` eudic-block kind=n.",
    "婚外情；",
    "![[References/ref-render#^ref-render-main]]",
    "```",
  ].join("\n"),
  renderWordFile.path,
  (sourcePath, embeddedFromPath) => {
    renderResolverCalls.push({ sourcePath, embeddedFromPath });
    return renderSemanticResolver.getTransformOptionsForSourcePath({
      sourcePath,
      embeddedFromPath,
      currentWordFile: renderWordFile,
      currentWord: "affair",
      currentWordLinkId: "w-affair",
    });
  },
);
assert.equal(
  eudicBlockWithReferenceEmbed,
  [
    "**n.** 婚外情；",
    "e.g. His **affair** with a slave **stained** his **prestige**. 他与奴隶的婚外情玷污了他的声望。@2008-Text 4-KY #题目",
  ].join("\n"),
);
assert.equal(eudicBlockWithReferenceEmbed.includes("![[References/ref-render"), false);
assert.equal(eudicBlockWithReferenceEmbed.includes("```"), false);
assert.equal(eudicBlockWithReferenceEmbed.includes("^ref-render-main"), false);
assert.equal(
  renderResolverCalls.some(
    (call) => call.sourcePath === renderReferenceFile.path && call.embeddedFromPath === renderWordFile.path,
  ),
  true,
);

renderSemanticSettings.enableSemanticBlockWordBold = false;
assert.equal(
  await transformMarkdownForEudicRender(
    renderApp,
    renderPathScope,
    [
      "``` eudic-block kind=n.",
      "婚外情；",
      "![[References/ref-render#^ref-render-main]]",
      "```",
    ].join("\n"),
    renderWordFile.path,
    (sourcePath, embeddedFromPath) =>
      renderSemanticResolver.getTransformOptionsForSourcePath({
        sourcePath,
        embeddedFromPath,
        currentWordFile: renderWordFile,
        currentWord: "affair",
        currentWordLinkId: "w-affair",
      }),
  ),
  [
    "**n.** 婚外情；",
    "e.g. His affair with a slave **stained** his **prestige**. 他与奴隶的婚外情玷污了他的声望。@2008-Text 4-KY #题目",
  ].join("\n"),
);
renderSemanticSettings.enableSemanticBlockWordBold = true;

assert.equal(
  await transformMarkdownForEudicRender(
    renderApp,
    renderPathScope,
    ["``` eudic-block kind=n.", "事情/事件；事务；", "```"].join("\n"),
    renderWordFile.path,
  ),
  "**n.** 事情/事件；事务；",
);
assert.equal(
  await transformMarkdownForEudicRender(
    renderApp,
    renderPathScope,
    ["Before", "![[References/ref-render#^ref-render-main]]", "After"].join("\n"),
    renderWordFile.path,
  ),
  [
    "Before",
    "e.g. His affair with a slave **stained** his **prestige**. 他与奴隶的婚外情玷污了他的声望。@2008-Text 4-KY #题目",
    "After",
  ].join("\n"),
);
assert.equal(
  await transformMarkdownForEudicRender(
    renderApp,
    renderPathScope,
    ["``` eudic-block kind=n.", "![[References/missing#^missing-main]]", "```"].join("\n"),
    renderWordFile.path,
  ),
  "**n.** ![[References/missing#^missing-main]]",
);

const overrideFile = mockFile("Eudic/Words/assemble.md");
const overrideStore = new WordStatusOverrideStore();
const fullySyncedContext = {
  file: overrideFile,
  word: "assemble",
  lang: "en",
  storedStatus: "synced",
  bodyStatus: "synced",
  studylistStatus: "synced",
  effectiveStatus: "synced",
  lastSyncedHash: "hash",
  syncedAt: "2026-05-03T00:00:00+08:00",
  lastError: null,
} as const;
const syncedContext = {
  file: overrideFile,
  word: "assemble",
  lang: "en",
  storedStatus: "synced",
  bodyStatus: "synced",
  studylistStatus: "dirty",
  effectiveStatus: "dirty",
  lastSyncedHash: "hash",
  syncedAt: "2026-05-03T00:00:00+08:00",
  lastError: null,
} as const;

overrideStore.setBody(overrideFile, "dirty", null);
const immediateDirtyContext = overrideStore.getDisplayContext(overrideFile, fullySyncedContext);
assert.equal(immediateDirtyContext?.bodyStatus, "dirty");
assert.equal(immediateDirtyContext?.studylistStatus, "synced");
assert.equal(immediateDirtyContext?.effectiveStatus, "dirty");

overrideStore.clear(overrideFile.path);
overrideStore.setBody(overrideFile, "synced", null);
const dirtyDisplayContext = overrideStore.getDisplayContext(overrideFile, syncedContext);
assert.equal(dirtyDisplayContext?.bodyStatus, "synced");
assert.equal(dirtyDisplayContext?.studylistStatus, "dirty");
assert.equal(dirtyDisplayContext?.effectiveStatus, "dirty");

overrideStore.setStudylist(overrideFile, "synced", null);
const syncedDisplayContext = overrideStore.getDisplayContext(overrideFile, {
  ...syncedContext,
  bodyStatus: "dirty",
  studylistStatus: "dirty",
  effectiveStatus: "dirty",
  storedStatus: "dirty",
});
assert.equal(syncedDisplayContext?.bodyStatus, "synced");
assert.equal(syncedDisplayContext?.studylistStatus, "synced");
assert.equal(syncedDisplayContext?.effectiveStatus, "synced");

overrideStore.setBody(overrideFile, "dirty", null);
overrideStore.setStudylist(overrideFile, "dirty", "studylist error");
overrideStore.clearBody(overrideFile.path);
const studylistOnlyDirtyContext = overrideStore.getDisplayContext(overrideFile, fullySyncedContext);
assert.equal(studylistOnlyDirtyContext?.bodyStatus, "synced");
assert.equal(studylistOnlyDirtyContext?.studylistStatus, "dirty");
assert.equal(studylistOnlyDirtyContext?.effectiveStatus, "dirty");
assert.equal(studylistOnlyDirtyContext?.lastError, "studylist error");

overrideStore.clearStudylist(overrideFile.path);
const clearedOverrideContext = overrideStore.getDisplayContext(overrideFile, fullySyncedContext);
assert.equal(clearedOverrideContext?.bodyStatus, "synced");
assert.equal(clearedOverrideContext?.studylistStatus, "synced");
assert.equal(clearedOverrideContext?.effectiveStatus, "synced");

const studylistNamesById = new Map([
  ["0", "略｜我的生词本"],
  ["1", "Alpha"],
  ["2", "Beta"],
  ["134223429171042864", "Obsidian Sync"],
]);
const analyzeStudylist = (
  markdown: string,
  stateOverrides: Partial<Parameters<typeof analyzeStudylistWordModify>[0]["state"]> = {},
  previousSnapshot = { ids: ["1"], names: ["Alpha"] },
) =>
  analyzeStudylistWordModify({
    state: {
      language: "en",
      ids: ["1"],
      names: ["Alpha"],
      status: "synced",
      disabled: false,
      lastError: null,
      ...stateOverrides,
    },
    previousSnapshot,
    markdown,
    resolveAssignment: async (_language, assignment) => {
      const idsByName = new Map(Array.from(studylistNamesById.entries()).map(([id, name]) => [name, id]));
      if (assignment.preferredSource === "names") {
        const ids = assignment.names.map((name) => idsByName.get(name) ?? "").filter(Boolean);
        const unknownNames = assignment.names.filter((name) => !idsByName.has(name));
        const names = unknownNames.length > 0 ? assignment.names : ids.map((id) => studylistNamesById.get(id) ?? id);
        return {
          ids: unknownNames.length > 0 ? assignment.ids : ids,
          names,
          unknownNames,
          unknownIds: [],
        };
      }

      const unknownIds = assignment.ids.filter((id) => !studylistNamesById.has(id));
      return {
        ids: assignment.ids,
        names: unknownIds.length > 0 ? assignment.names : assignment.ids.map((id) => studylistNamesById.get(id) ?? id),
        unknownNames: [],
        unknownIds,
      };
    },
  });

const bodyOnlyStudylistAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 1",
    "eudic_studylist_names:",
    "  - Alpha",
    "---",
    "",
    "Only the body changed.",
  ].join("\n"),
);
assert.equal(bodyOnlyStudylistAnalysis.shouldDirty, false);
assert.equal(bodyOnlyStudylistAnalysis.shouldWrite, false);

const dirtyStudylistAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 2",
    "eudic_studylist_names:",
    "  - Beta",
    "---",
    "",
    "Only studylist changed.",
  ].join("\n"),
);
assert.equal(dirtyStudylistAnalysis.shouldDirty, true);
assert.equal(dirtyStudylistAnalysis.nextStatus, "dirty");
assert.equal(dirtyStudylistAnalysis.shouldWrite, true);

const revertedStudylistAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 1",
    "eudic_studylist_names:",
    "  - Alpha",
    "---",
    "",
    "Studylist reverted.",
  ].join("\n"),
  {
    ids: ["2"],
    names: ["Beta"],
    status: "dirty",
  },
);
assert.equal(revertedStudylistAnalysis.shouldDirty, true);
assert.equal(revertedStudylistAnalysis.nextStatus, "dirty");
assert.equal(revertedStudylistAnalysis.shouldWrite, true);

const namesPrimaryStudylistAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids: []",
    "eudic_studylist_names:",
    "  - Obsidian Sync",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Names are the human-editable source.",
  ].join("\n"),
  {
    ids: [],
    names: ["Obsidian Sync"],
    status: "dirty",
  },
);
assert.deepEqual(namesPrimaryStudylistAnalysis.ids, ["134223429171042864"]);
assert.deepEqual(namesPrimaryStudylistAnalysis.names, ["Obsidian Sync"]);
assert.equal(namesPrimaryStudylistAnalysis.nextStatus, "dirty");
assert.equal(namesPrimaryStudylistAnalysis.nextLastError, null);

const defaultNameStudylistAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids: []",
    "eudic_studylist_names:",
    "  - 略｜我的生词本",
    "---",
    "",
    "Default list should map to id 0.",
  ].join("\n"),
);
assert.deepEqual(defaultNameStudylistAnalysis.ids, ["0"]);
assert.deepEqual(defaultNameStudylistAnalysis.names, ["略｜我的生词本"]);

const conflictingStudylistAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 2",
    "eudic_studylist_names:",
    "  - Alpha",
    "---",
    "",
    "Names win over stale ids.",
  ].join("\n"),
  {},
  { ids: ["2"], names: ["Beta"] },
);
assert.deepEqual(conflictingStudylistAnalysis.ids, ["1"]);
assert.deepEqual(conflictingStudylistAnalysis.names, ["Alpha"]);
assert.equal(conflictingStudylistAnalysis.nextStatus, "dirty");
assert.equal(conflictingStudylistAnalysis.shouldWrite, true);

const idsOnlyStudylistAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 2",
    "eudic_studylist_names:",
    "  - Alpha",
    "---",
    "",
    "Ids can repair names when ids changed and names stayed the same.",
  ].join("\n"),
);
assert.deepEqual(idsOnlyStudylistAnalysis.ids, ["2"]);
assert.deepEqual(idsOnlyStudylistAnalysis.names, ["Beta"]);

const removedNameStudylistAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 1",
    "  - 2",
    "eudic_studylist_names:",
    "  - Alpha",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Removing a name removes the derived id.",
  ].join("\n"),
  {
    ids: ["1", "2"],
    names: ["Alpha"],
    status: "dirty",
  },
  { ids: ["1", "2"], names: ["Alpha", "Beta"] },
);
assert.deepEqual(removedNameStudylistAnalysis.ids, ["1"]);
assert.deepEqual(removedNameStudylistAnalysis.names, ["Alpha"]);
assert.equal(removedNameStudylistAnalysis.nextStatus, "dirty");

const removedIdStudylistAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 1",
    "eudic_studylist_names:",
    "  - Alpha",
    "  - Beta",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Removing an id removes the derived name when names did not change.",
  ].join("\n"),
  {
    ids: ["1"],
    names: ["Alpha", "Beta"],
    status: "dirty",
  },
  { ids: ["1", "2"], names: ["Alpha", "Beta"] },
);
assert.deepEqual(removedIdStudylistAnalysis.ids, ["1"]);
assert.deepEqual(removedIdStudylistAnalysis.names, ["Alpha"]);
assert.equal(removedIdStudylistAnalysis.nextStatus, "dirty");

const removedIdAfterNameIntentAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 134223429171042864",
    "eudic_studylist_names:",
    "  - 略｜我的生词本",
    "  - Obsidian Sync",
    "studylist_sync_status: dirty",
    "---",
    "",
    "A later id deletion should supersede an earlier names intent.",
  ].join("\n"),
  {
    ids: ["134223429171042864"],
    names: ["略｜我的生词本", "Obsidian Sync"],
    status: "dirty",
  },
  { ids: ["0", "134223429171042864"], names: ["略｜我的生词本", "Obsidian Sync"] },
);
assert.equal(removedIdAfterNameIntentAnalysis.preferredSource, "ids");
assert.deepEqual(removedIdAfterNameIntentAnalysis.ids, ["134223429171042864"]);
assert.deepEqual(removedIdAfterNameIntentAnalysis.names, ["Obsidian Sync"]);

const removedIdFromNamesPatchEchoAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 0",
    "eudic_studylist_names:",
    "  - 略｜我的生词本",
    "  - Obsidian Sync",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Deleting an id must override a stale names-side echo intent.",
  ].join("\n"),
  {
    ids: ["0"],
    names: ["略｜我的生词本", "Obsidian Sync"],
    status: "dirty",
  },
  { ids: ["0", "134223429171042864"], names: ["略｜我的生词本", "Obsidian Sync"] },
);
assert.equal(removedIdFromNamesPatchEchoAnalysis.preferredSource, "ids");
assert.deepEqual(removedIdFromNamesPatchEchoAnalysis.ids, ["0"]);
assert.deepEqual(removedIdFromNamesPatchEchoAnalysis.names, ["略｜我的生词本"]);

const removedNameFromIdsPatchEchoAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 0",
    "  - 134223429171042864",
    "eudic_studylist_names:",
    "  - 略｜我的生词本",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Deleting a name must override a stale ids-side echo intent.",
  ].join("\n"),
  {
    ids: ["0", "134223429171042864"],
    names: ["略｜我的生词本"],
    status: "dirty",
  },
  { ids: ["0", "134223429171042864"], names: ["略｜我的生词本", "Obsidian Sync"] },
);
assert.equal(removedNameFromIdsPatchEchoAnalysis.preferredSource, "names");
assert.deepEqual(removedNameFromIdsPatchEchoAnalysis.ids, ["0"]);
assert.deepEqual(removedNameFromIdsPatchEchoAnalysis.names, ["略｜我的生词本"]);

const removedDefaultIdAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 134223429171042864",
    "eudic_studylist_names:",
    "  - 略｜我的生词本",
    "  - Obsidian Sync",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Deleting default id removes the default name.",
  ].join("\n"),
  {
    ids: ["134223429171042864"],
    names: ["略｜我的生词本", "Obsidian Sync"],
    status: "dirty",
  },
  { ids: ["0", "134223429171042864"], names: ["略｜我的生词本", "Obsidian Sync"] },
);
assert.equal(removedDefaultIdAnalysis.preferredSource, "ids");
assert.deepEqual(removedDefaultIdAnalysis.ids, ["134223429171042864"]);
assert.deepEqual(removedDefaultIdAnalysis.names, ["Obsidian Sync"]);

const removedDefaultNameAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 0",
    "  - 134223429171042864",
    "eudic_studylist_names:",
    "  - Obsidian Sync",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Deleting default name removes the default id.",
  ].join("\n"),
  {
    ids: ["0", "134223429171042864"],
    names: ["Obsidian Sync"],
    status: "dirty",
  },
  { ids: ["0", "134223429171042864"], names: ["略｜我的生词本", "Obsidian Sync"] },
);
assert.equal(removedDefaultNameAnalysis.preferredSource, "names");
assert.deepEqual(removedDefaultNameAnalysis.ids, ["134223429171042864"]);
assert.deepEqual(removedDefaultNameAnalysis.names, ["Obsidian Sync"]);

const removedOnlyObsidianIdFromRawPairAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids: []",
    "eudic_studylist_names:",
    "  - Obsidian Sync",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Deleting the only id must remove the mirrored name.",
  ].join("\n"),
  {
    ids: ["134223429171042864"],
    names: ["Obsidian Sync"],
    status: "dirty",
  },
  { ids: ["134223429171042864"], names: ["Obsidian Sync"] },
);
assert.equal(removedOnlyObsidianIdFromRawPairAnalysis.preferredSource, "ids");
assert.deepEqual(removedOnlyObsidianIdFromRawPairAnalysis.ids, []);
assert.deepEqual(removedOnlyObsidianIdFromRawPairAnalysis.names, []);

const removedOnlyObsidianNameFromRawPairAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 134223429171042864",
    "eudic_studylist_names: []",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Deleting the only name must remove the mirrored id.",
  ].join("\n"),
  {
    ids: ["134223429171042864"],
    names: ["Obsidian Sync"],
    status: "dirty",
  },
  { ids: ["134223429171042864"], names: ["Obsidian Sync"] },
);
assert.equal(removedOnlyObsidianNameFromRawPairAnalysis.preferredSource, "names");
assert.deepEqual(removedOnlyObsidianNameFromRawPairAnalysis.ids, []);
assert.deepEqual(removedOnlyObsidianNameFromRawPairAnalysis.names, []);

const abdicateInconsistentDeleteIdAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids: []",
    "eudic_studylist_names:",
    "  - Obsidian Sync",
    "  - 略｜我的生词本",
    "studylist_sync_status: dirty",
    "---",
    "",
    "The raw id deletion should discard stale names.",
  ].join("\n"),
  {
    ids: ["134223429171042864"],
    names: ["Obsidian Sync", "略｜我的生词本"],
    status: "dirty",
  },
  { ids: ["134223429171042864"], names: ["Obsidian Sync", "略｜我的生词本"] },
);
assert.equal(abdicateInconsistentDeleteIdAnalysis.preferredSource, "ids");
assert.deepEqual(abdicateInconsistentDeleteIdAnalysis.ids, []);
assert.deepEqual(abdicateInconsistentDeleteIdAnalysis.names, []);

const abdicateInconsistentDeleteNameAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 134223429171042864",
    "eudic_studylist_names:",
    "  - 略｜我的生词本",
    "studylist_sync_status: dirty",
    "---",
    "",
    "The raw name deletion should discard the stale id.",
  ].join("\n"),
  {
    ids: ["134223429171042864"],
    names: ["Obsidian Sync", "略｜我的生词本"],
    status: "dirty",
  },
  { ids: ["134223429171042864"], names: ["Obsidian Sync", "略｜我的生词本"] },
);
assert.equal(abdicateInconsistentDeleteNameAnalysis.preferredSource, "names");
assert.deepEqual(abdicateInconsistentDeleteNameAnalysis.ids, ["0"]);
assert.deepEqual(abdicateInconsistentDeleteNameAnalysis.names, ["略｜我的生词本"]);

const rapidNextNameEditAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - 134223429171042864",
    "eudic_studylist_names:",
    "  - 略｜我的生词本",
    "  - Obsidian Sync",
    "studylist_sync_status: dirty",
    "---",
    "",
    "A later names edit should supersede the previous active intent.",
  ].join("\n"),
  {
    ids: ["134223429171042864"],
    names: ["略｜我的生词本", "Obsidian Sync"],
    status: "dirty",
  },
  { ids: ["134223429171042864"], names: ["Obsidian Sync"] },
);
assert.equal(rapidNextNameEditAnalysis.preferredSource, "names");
assert.deepEqual(rapidNextNameEditAnalysis.ids, ["0", "134223429171042864"]);
assert.deepEqual(rapidNextNameEditAnalysis.names, ["略｜我的生词本", "Obsidian Sync"]);

const unknownNameStudylistAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids: []",
    "eudic_studylist_names:",
    "  - Missing List",
    "---",
    "",
    "Unknown list names should not become new remote categories.",
  ].join("\n"),
);
assert.equal(unknownNameStudylistAnalysis.nextStatus, "dirty");
assert.match(unknownNameStudylistAnalysis.nextLastError ?? "", /Unknown Eudic studylist name\(s\): Missing List/);

const unknownIdStudylistAnalysis = await analyzeStudylist(
  [
    "---",
    "eudic_studylist_ids:",
    "  - missing-id",
    "eudic_studylist_names:",
    "  - Alpha",
    "---",
    "",
    "Unknown ids should block push when ids are the edited side.",
  ].join("\n"),
);
assert.equal(unknownIdStudylistAnalysis.nextStatus, "dirty");
assert.match(unknownIdStudylistAnalysis.nextLastError ?? "", /Unknown Eudic studylist id\(s\): missing-id/);

const patchedStudylistMarkdown = setStudylistFrontmatterInMarkdown(
  [
    "---",
    "lang: en",
    "eudic_studylist_ids:",
    "  - stale",
    "eudic_studylist_names:",
    "  - Old",
    "studylist_sync_status: synced",
    "eudic_studylist_last_error: old error",
    "sync_status: synced",
    "---",
    "",
    "Body stays here.",
  ].join("\n"),
  {
    ids: ["0"],
    names: ["略｜我的生词本"],
    status: "dirty",
    lastError: null,
  },
);
assert.equal(
  patchedStudylistMarkdown,
  [
    "---",
    "lang: en",
    "eudic_studylist_ids:",
    '  - "0"',
    "eudic_studylist_names:",
    '  - "略｜我的生词本"',
    "studylist_sync_status: dirty",
    "sync_status: synced",
    "---",
    "",
    "Body stays here.",
  ].join("\n"),
);
assert.equal(
  buildStudylistFrontmatterPatch(patchedStudylistMarkdown, {
    ids: ["0"],
    names: ["略｜我的生词本"],
    status: "dirty",
    lastError: null,
  }).changed,
  false,
);

assert.equal(
  setStudylistFrontmatterInMarkdown(
    [
      "---",
      "word: abdicate",
      "eudic_studylist_ids:",
      "  - stale",
      "sync_status: synced",
      "eudic_studylist_names:",
      "  - Old",
      "studylist_sync_status: synced",
      "---",
      "",
      "Body stays here.",
    ].join("\n"),
    {
      ids: ["0"],
      names: ["略｜我的生词本"],
      status: "dirty",
      lastError: null,
    },
  ),
  [
    "---",
    "word: abdicate",
    "eudic_studylist_ids:",
    '  - "0"',
    "eudic_studylist_names:",
    '  - "略｜我的生词本"',
    "studylist_sync_status: dirty",
    "sync_status: synced",
    "---",
    "",
    "Body stays here.",
  ].join("\n"),
);

assert.equal(
  setStudylistFrontmatterInMarkdown(
    [
      "---",
      "word: abdicate",
      "sync_status: synced",
      "---",
      "",
      "Body stays here.",
    ].join("\n"),
    {
      ids: ["134223429171042864"],
      names: ["Obsidian Sync"],
      status: "dirty",
      lastError: null,
    },
  ),
  [
    "---",
    "word: abdicate",
    "sync_status: synced",
    "eudic_studylist_ids:",
    '  - "134223429171042864"',
    "eudic_studylist_names:",
    '  - "Obsidian Sync"',
    "studylist_sync_status: dirty",
    "---",
    "",
    "Body stays here.",
  ].join("\n"),
);

assert.equal(
  setStudylistFrontmatterInMarkdown("Body without properties.", {
    ids: ["0"],
    names: ["略｜我的生词本"],
    status: "dirty",
    lastError: null,
  }),
  [
    "---",
    "eudic_studylist_ids:",
    '  - "0"',
    "eudic_studylist_names:",
    '  - "略｜我的生词本"',
    "studylist_sync_status: dirty",
    "---",
    "",
    "Body without properties.",
  ].join("\n"),
);

let editorStudylistMarkdown = [
  "---",
  "word: abdicate",
  "eudic_studylist_ids:",
  "  - 134223429171042864",
  "sync_status: dirty",
  "eudic_studylist_names:",
  "  - Obsidian Sync",
  "  - 略｜我的生词本",
  "studylist_sync_status: dirty",
  "---",
  "",
  "Body stays here.",
].join("\n");
const studylistEditor = {
  getValue: () => editorStudylistMarkdown,
  replaceRange: (replacement: string, from: EditorPosition, to?: EditorPosition) => {
    const lines = editorStudylistMarkdown.split("\n");
    if (!to) {
      const before = lines.slice(0, from.line).join("\n");
      const after = lines.slice(from.line).join("\n");
      editorStudylistMarkdown = `${before}${before ? "\n" : ""}${replacement}${after}`;
      return;
    }

    const replacementLines = replacement.endsWith("\n")
      ? replacement.slice(0, -1).split("\n")
      : replacement.split("\n");
    editorStudylistMarkdown = [
      ...lines.slice(0, from.line),
      ...replacementLines,
      ...lines.slice(to.line),
    ].join("\n");
  },
} as unknown as Editor;
assert.equal(
  applyStudylistFrontmatterPatchToEditor(studylistEditor, {
    ids: [],
    names: [],
    status: "dirty",
    lastError: null,
  }),
  true,
);
assert.equal(
  editorStudylistMarkdown,
  [
    "---",
    "word: abdicate",
    "eudic_studylist_ids: []",
    "eudic_studylist_names: []",
    "studylist_sync_status: dirty",
    "sync_status: dirty",
    "---",
    "",
    "Body stays here.",
  ].join("\n"),
);

const studylistServiceFile = mockFile("Eudic/Words/abdicate.md");
const studylistServiceFrontmatterByPath = new Map<string, Record<string, unknown>>([
  [
    studylistServiceFile.path,
    {
      word: "abdicate",
      lang: "en",
      eudic_studylist_ids: [],
      eudic_studylist_names: ["Obsidian Sync"],
      studylist_sync_status: "dirty",
    },
  ],
]);
const studylistServiceMarkdownByPath = new Map<string, string>([
  [
    studylistServiceFile.path,
    [
      "---",
      "word: abdicate",
      "lang: en",
      "eudic_studylist_ids: []",
      "eudic_studylist_names:",
      "  - Obsidian Sync",
      "studylist_sync_status: dirty",
      "---",
      "",
      "Body.",
    ].join("\n"),
  ],
]);
const studylistServiceApp = {
  vault: {
    getMarkdownFiles: () => [studylistServiceFile],
    cachedRead: async (file: TFile) => studylistServiceMarkdownByPath.get(file.path) ?? "",
  },
  metadataCache: {
    getFileCache: (file: TFile) => ({ frontmatter: studylistServiceFrontmatterByPath.get(file.path) ?? {} }),
  },
} as unknown as App;
const studylistServiceManagedFiles = { getWordFiles: () => [studylistServiceFile] } as never;
const studylistServicePathScope = { isWordPath: (path: string) => path === studylistServiceFile.path } as never;
let studylistServiceCache: EudicStudylistCache = {
  categories: [
    { id: "0", language: "en", name: "略｜我的生词本" },
    { id: "134223429171042864", language: "en", name: "Obsidian Sync" },
  ],
  refreshedAt: "2026-05-08T00:00:00+08:00",
};
let studylistServiceWriteCount = 0;
const studylistService = new StudylistService({
  app: studylistServiceApp,
  pathScope: studylistServicePathScope,
  managedFiles: studylistServiceManagedFiles,
  getAuthorizationToken: () => "token",
  getStudylistCache: () => studylistServiceCache,
  setStudylistCache: async (cache) => {
    studylistServiceCache = cache;
  },
  writeFrontmatter: async (file, mutate) => {
    const nextFrontmatter = {
      ...(studylistServiceFrontmatterByPath.get(file.path) ?? {}),
    };
    mutate(nextFrontmatter);
    studylistServiceFrontmatterByPath.set(file.path, nextFrontmatter);
    studylistServiceWriteCount += 1;
  },
});
const propertyPanelNameReconcile = await studylistService.reconcileWordAssignment(
  studylistServiceFile,
  studylistServiceMarkdownByPath.get(studylistServiceFile.path) ?? "",
);
assert.deepEqual(propertyPanelNameReconcile?.ids, ["134223429171042864"]);
assert.equal(studylistServiceWriteCount, 1);
assert.deepEqual(studylistServiceFrontmatterByPath.get(studylistServiceFile.path)?.eudic_studylist_ids, [
  "134223429171042864",
]);
assert.equal(studylistServiceFrontmatterByPath.get(studylistServiceFile.path)?.studylist_sync_status, "dirty");

studylistServiceFrontmatterByPath.set(studylistServiceFile.path, {
  ...(studylistServiceFrontmatterByPath.get(studylistServiceFile.path) ?? {}),
  eudic_studylist_ids: ["0", "134223429171042864"],
  eudic_studylist_names: ["Obsidian Sync"],
  studylist_sync_status: "dirty",
});
studylistServiceMarkdownByPath.set(
  studylistServiceFile.path,
  [
    "---",
    "word: abdicate",
    "lang: en",
    "eudic_studylist_ids:",
    "  - 0",
    "  - 134223429171042864",
    "eudic_studylist_names:",
    "  - Obsidian Sync",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Body.",
  ].join("\n"),
);
const directIdServiceReconcile = await studylistService.reconcileWordAssignment(
  studylistServiceFile,
  studylistServiceMarkdownByPath.get(studylistServiceFile.path) ?? "",
);
assert.equal(directIdServiceReconcile?.preferredSource, "ids");
assert.deepEqual(studylistServiceFrontmatterByPath.get(studylistServiceFile.path)?.eudic_studylist_ids, [
  "0",
  "134223429171042864",
]);
assert.deepEqual(studylistServiceFrontmatterByPath.get(studylistServiceFile.path)?.eudic_studylist_names, [
  "略｜我的生词本",
  "Obsidian Sync",
]);

studylistServiceFrontmatterByPath.set(studylistServiceFile.path, {
  ...(studylistServiceFrontmatterByPath.get(studylistServiceFile.path) ?? {}),
  eudic_studylist_ids: ["134223429171042864"],
  eudic_studylist_names: ["Obsidian Sync"],
  studylist_sync_status: "dirty",
});
studylistService.captureAllLocalSnapshots();
studylistServiceFrontmatterByPath.set(studylistServiceFile.path, {
  ...(studylistServiceFrontmatterByPath.get(studylistServiceFile.path) ?? {}),
  eudic_studylist_ids: ["0"],
  eudic_studylist_names: ["Obsidian Sync"],
  studylist_sync_status: "dirty",
});
studylistServiceMarkdownByPath.set(
  studylistServiceFile.path,
  [
    "---",
    "word: abdicate",
    "lang: en",
    "eudic_studylist_ids:",
    "  - 0",
    "eudic_studylist_names:",
    "  - Obsidian Sync",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Body.",
  ].join("\n"),
);
await studylistService.reconcileWordAssignment(
  studylistServiceFile,
  studylistServiceMarkdownByPath.get(studylistServiceFile.path) ?? "",
);
assert.deepEqual(studylistServiceFrontmatterByPath.get(studylistServiceFile.path)?.eudic_studylist_ids, ["0"]);
assert.deepEqual(studylistServiceFrontmatterByPath.get(studylistServiceFile.path)?.eudic_studylist_names, [
  "略｜我的生词本",
]);

studylistServiceFrontmatterByPath.set(studylistServiceFile.path, {
  word: "abdicate",
  lang: "en",
  eudic_studylist_ids: ["0", "134223429171042864"],
  eudic_studylist_names: ["略｜我的生词本", "Obsidian Sync"],
  studylist_sync_status: "dirty",
});
studylistService.captureAllLocalSnapshots();
studylistServiceMarkdownByPath.set(
  studylistServiceFile.path,
  [
    "---",
    "word: abdicate",
    "lang: en",
    "eudic_studylist_ids:",
    "  - 0",
    "eudic_studylist_names:",
    "  - 略｜我的生词本",
    "  - Obsidian Sync",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Body.",
  ].join("\n"),
);
const propertyPanelIdDeleteReconcile = await studylistService.reconcileWordAssignment(
  studylistServiceFile,
  studylistServiceMarkdownByPath.get(studylistServiceFile.path) ?? "",
);
assert.equal(propertyPanelIdDeleteReconcile?.preferredSource, "ids");
assert.deepEqual(studylistServiceFrontmatterByPath.get(studylistServiceFile.path)?.eudic_studylist_ids, ["0"]);
assert.deepEqual(studylistServiceFrontmatterByPath.get(studylistServiceFile.path)?.eudic_studylist_names, [
  "略｜我的生词本",
]);

studylistServiceFrontmatterByPath.set(studylistServiceFile.path, {
  word: "abdicate",
  lang: "en",
  eudic_studylist_ids: ["0", "134223429171042864"],
  eudic_studylist_names: ["略｜我的生词本", "Obsidian Sync"],
  studylist_sync_status: "dirty",
});
studylistService.captureAllLocalSnapshots();
studylistServiceMarkdownByPath.set(
  studylistServiceFile.path,
  [
    "---",
    "word: abdicate",
    "lang: en",
    "eudic_studylist_ids:",
    "  - 0",
    "  - 134223429171042864",
    "eudic_studylist_names:",
    "  - 略｜我的生词本",
    "studylist_sync_status: dirty",
    "---",
    "",
    "Body.",
  ].join("\n"),
);
const propertyPanelNameDeleteReconcile = await studylistService.reconcileWordAssignment(
  studylistServiceFile,
  studylistServiceMarkdownByPath.get(studylistServiceFile.path) ?? "",
);
assert.equal(propertyPanelNameDeleteReconcile?.preferredSource, "names");
assert.deepEqual(studylistServiceFrontmatterByPath.get(studylistServiceFile.path)?.eudic_studylist_ids, ["0"]);
assert.deepEqual(studylistServiceFrontmatterByPath.get(studylistServiceFile.path)?.eudic_studylist_names, [
  "略｜我的生词本",
]);

const registryFiles = [
  mockFile("Eudic/Words/abound.md"),
  mockFile("Eudic/References/ref-1.md"),
  mockFile("Other/ignored.md"),
];
const registry = new ManagedFileRegistry(
  {
    vault: {
      getMarkdownFiles: () => registryFiles,
    },
  } as unknown as App,
  {
    isWordPath: (path: string) => path.startsWith("Eudic/Words/"),
    isReferencePath: (path: string) => path.startsWith("Eudic/References/"),
  } as never,
);

registry.rebuild();
assert.deepEqual(registry.getWordFiles().map((file) => file.path), ["Eudic/Words/abound.md"]);
assert.deepEqual(registry.getReferencePaths(), ["Eudic/References/ref-1.md"]);

registry.rename(mockFile("Eudic/Words/absence.md") as unknown as TAbstractFile, "Eudic/Words/abound.md");
assert.deepEqual(registry.getWordFiles().map((file) => file.path), ["Eudic/Words/absence.md"]);

registry.remove("Eudic/References/ref-1.md");
assert.deepEqual(registry.getReferenceFiles(), []);

const protocolIdFile = mockFile("Words/abandon.md");
const protocolFallbackFile = mockFile("Words/abdicate.md");
const protocolDuplicateFile = mockFile("Words/abdicate duplicate.md");
const protocolFrontmatterByPath = new Map<string, Record<string, unknown>>([
  [protocolIdFile.path, { eudic_link_id: "w-abandon", word: "abandon" }],
  [protocolFallbackFile.path, {}],
  [protocolDuplicateFile.path, { word: "abdicate" }],
]);
const protocolFiles = [protocolIdFile, protocolFallbackFile];
const protocolPathScope = {
  isWordPath: (path: string) => path.startsWith("Words/"),
  isReferencePath: (path: string) => path.startsWith("References/"),
  getWordFolderPath: () => "Words",
} as never;
const protocolApp = {
  vault: {
    getName: () => "English Peng",
    getMarkdownFiles: () => protocolFiles,
    getFileByPath: (path: string) => protocolFiles.find((file) => file.path === path) ?? null,
  },
  metadataCache: {
    getFileCache: (file: TFile) => ({ frontmatter: protocolFrontmatterByPath.get(file.path) ?? {} }),
  },
} as unknown as App;

assert.equal(
  resolveManagedFileFromProtocol(
    protocolApp,
    protocolPathScope,
    { vault: "English Peng", kind: "word", id: "w-abandon", word: "abdicate" },
    () => [],
  ).file,
  protocolIdFile,
);

assert.equal(
  resolveManagedFileFromProtocol(
    protocolApp,
    protocolPathScope,
    { vault: "English Peng", kind: "word", id: "w-missing", word: "abdicate" },
    () => [],
  ).file,
  protocolFallbackFile,
);

const directPathProtocolApp = {
  vault: {
    getName: () => "English Peng",
    getMarkdownFiles: () => [],
    getFileByPath: (path: string) => (path === protocolFallbackFile.path ? protocolFallbackFile : null),
  },
  metadataCache: {
    getFileCache: () => null,
  },
} as unknown as App;
assert.equal(
  resolveManagedFileFromProtocol(
    directPathProtocolApp,
    protocolPathScope,
    { vault: "English Peng", kind: "word", id: "w-missing", word: "abdicate" },
    () => [],
  ).file,
  protocolFallbackFile,
);

const duplicateProtocolApp = {
  vault: {
    getName: () => "English Peng",
    getMarkdownFiles: () => [protocolFallbackFile, protocolDuplicateFile],
    getFileByPath: (path: string) => [protocolFallbackFile, protocolDuplicateFile].find((file) => file.path === path) ?? null,
  },
  metadataCache: {
    getFileCache: (file: TFile) => ({ frontmatter: protocolFrontmatterByPath.get(file.path) ?? {} }),
  },
} as unknown as App;
assert.match(
  resolveManagedFileFromProtocol(
    duplicateProtocolApp,
    protocolPathScope,
    { vault: "English Peng", kind: "word", id: "w-missing", word: "abdicate" },
    () => [protocolFallbackFile],
  ).error ?? "",
  /matched multiple word notes/,
);

assert.match(
  resolveManagedFileFromProtocol(
    protocolApp,
    protocolPathScope,
    { vault: "Other Vault", kind: "word", id: "w-abandon", word: "abdicate" },
  ).error ?? "",
  /Vault mismatch/,
);
assert.equal(
  resolveManagedFileFromProtocol(protocolApp, protocolPathScope, { vault: "English Peng", kind: "book", id: "w-abandon" })
    .error,
  "Invalid or missing managed link kind.",
);
assert.equal(
  resolveManagedFileFromProtocol(protocolApp, protocolPathScope, { vault: "English Peng", kind: "word" }).error,
  "Missing managed link id.",
);

const semanticResolverSettings = {
  ...DEFAULT_SETTINGS,
  wordFolder: "Eudic/Words",
  referenceFolder: "Eudic/References",
  enableSemanticBlockWordBold: true,
  semanticBlockWordBoldKinds: ["Cog.", "Syn."],
  enableSemanticBlockMarkerBold: true,
  boldMarkers: ["v.", "adv.", "a.", "=", "→"],
  enableSemanticBlockWordLinks: true,
  semanticBlockWordLinkKinds: ["Cog.", "Syn."],
};
const semanticReferenceFile = mockFile("Eudic/References/ref-20260425171733-0f.md");
const semanticLateReferenceFile = mockFile("Eudic/References/ref-late.md");
const semanticAboundFile = mockFile("Eudic/Words/abound.md");
const semanticAbundantlyFile = mockFile("Eudic/Words/abundantly.md");
const semanticDisabledFile = mockFile("Eudic/Words/disabled.md");
const semanticFiles = [semanticReferenceFile, semanticAboundFile, semanticAbundantlyFile, semanticDisabledFile];
const semanticFrontmatterByPath = new Map<string, Record<string, unknown>>([
  [
    semanticReferenceFile.path,
    {
      referenced_by: [semanticAboundFile.path],
    },
  ],
  [
    semanticAboundFile.path,
    {
      sync_eudic_enabled: true,
      eudic_link_id: "w-abound",
      reference_paths: ["References/ref-20260425171733-0f"],
    },
  ],
  [
    semanticAbundantlyFile.path,
    {
      sync_eudic_enabled: true,
      eudic_link_id: "w-abundantly",
      reference_paths: [],
    },
  ],
  [
    semanticDisabledFile.path,
    {
      sync_eudic_enabled: false,
      eudic_link_id: "w-disabled",
      reference_paths: ["References/ref-20260425171733-0f"],
    },
  ],
]);
const semanticMarkdownByPath = new Map<string, string>([
  [semanticReferenceFile.path, ""],
  [semanticAboundFile.path, "![[References/ref-20260425171733-0f#^ref-20260425171733-0f-main]]"],
  [semanticAbundantlyFile.path, "![[References/ref-20260425171733-0f#^ref-20260425171733-0f-main]]"],
  [semanticDisabledFile.path, "![[References/ref-20260425171733-0f#^ref-20260425171733-0f-main]]"],
]);
const semanticApp = {
  vault: {
    getName: () => "Test Vault",
    getMarkdownFiles: () => semanticFiles,
    getFileByPath: (path: string) => semanticFiles.find((file) => file.path === path) ?? null,
    cachedRead: async (file: TFile) => semanticMarkdownByPath.get(file.path) ?? "",
  },
  metadataCache: {
    getFileCache: (file: TFile) => ({ frontmatter: semanticFrontmatterByPath.get(file.path) ?? {} }),
    getFirstLinkpathDest: (linkpath: string) => {
      const normalized = linkpath.replace(/\.md$/i, "");
      if (normalized.endsWith("ref-20260425171733-0f")) {
        return semanticReferenceFile;
      }
      if (normalized.endsWith("ref-late") && semanticFiles.includes(semanticLateReferenceFile)) {
        return semanticLateReferenceFile;
      }
      return null;
    },
  },
} as unknown as App;
const semanticPathScope = {
  isWordPath: (path: string) => path.startsWith("Eudic/Words/"),
  isReferencePath: (path: string) => path.startsWith("Eudic/References/"),
  getPrimaryReferenceFolderPath: () => "Eudic/References",
  toStoredReferenceMarkdownStem: (path: string) => path.replace(/^Eudic\//, "").replace(/\.md$/i, ""),
  resolveStoredReferenceStemToVaultPath: (storedRef: string) => {
    const normalized = storedRef.replace(/\.md$/i, "");
    if (normalized.startsWith("References/")) {
      return `Eudic/${normalized}`;
    }
    if (normalized.startsWith("Eudic/References/")) {
      return normalized;
    }
    return null;
  },
} as never;
assert.equal(
  storedReferenceRefMatchesPath(
    semanticPathScope,
    "ref-20260425171733-0f",
    "Eudic/References/ref-20260425171733-0f.md",
  ),
  true,
);
assert.equal(
  storedReferenceRefMatchesPath(
    semanticPathScope,
    "References/ref-20260425171733-0f",
    "Eudic/References/ref-20260425171733-0f.md",
  ),
  true,
);
assert.equal(
  storedReferenceRefMatchesPath(
    semanticPathScope,
    "Eudic/References/ref-20260425171733-0f.md",
    "Eudic/References/ref-20260425171733-0f",
  ),
  true,
);
assert.deepEqual(
  collectReferenceUsageWordPaths(semanticPathScope, semanticReferenceFile.path, {
    indexedWordPaths: [semanticAboundFile.path],
    referencedByPaths: [semanticAbundantlyFile.path],
    wordReferenceRefs: [
      {
        wordPath: semanticAboundFile.path,
        storedRefs: ["References/ref-20260425171733-0f"],
      },
      {
        wordPath: semanticAbundantlyFile.path,
        storedRefs: ["References/ref-20260425171733-0f"],
      },
      {
        wordPath: "Eudic/Words/disabled.md",
        storedRefs: ["References/ref-20260425171733-0f"],
        syncDisabled: true,
      },
    ],
  }),
  [semanticAboundFile.path, semanticAbundantlyFile.path],
);
assert.deepEqual(
  collectReferenceUsageWordPaths(semanticPathScope, semanticReferenceFile.path, {
    referencedByPaths: ["Eudic/Words/stale.md"],
    wordReferenceRefs: [],
  }),
  [],
);
assert.deepEqual(
  collectReferenceUsageWordPaths(semanticPathScope, semanticReferenceFile.path, {
    mode: "render",
    referencedByPaths: [semanticAbundantlyFile.path],
    wordReferenceRefs: [],
  }),
  [semanticAbundantlyFile.path],
);
assert.deepEqual(
  collectReferenceUsageWordPaths(semanticPathScope, semanticReferenceFile.path, {
    wordReferenceRefs: [
      {
        wordPath: semanticAboundFile.path,
        storedRefs: [],
        textRefs: ["ref-20260425171733-0f"],
      },
    ],
  }),
  [semanticAboundFile.path],
);
const bareReferenceScope = {
  isReferencePath: (path: string) => path.startsWith("Eudic/References/"),
  getPrimaryReferenceFolderPath: () => "Eudic/References",
  resolveStoredReferenceStemToVaultPath: () => null,
} as never;
const bareReferenceFile = mockFile("Eudic/References/ref-bare.md");
const bareReferenceApp = {
  vault: {
    getFileByPath: (path: string) => (path === bareReferenceFile.path ? bareReferenceFile : null),
    getMarkdownFiles: () => [bareReferenceFile],
  },
  metadataCache: {
    getFirstLinkpathDest: () => null,
  },
} as unknown as App;
assert.equal(
  resolveManagedReferencePath(bareReferenceApp, bareReferenceScope, "Eudic/Words/abound.md", "ref-bare"),
  bareReferenceFile.path,
);
const semanticRegistry = new ManagedFileRegistry(semanticApp, semanticPathScope);
semanticRegistry.rebuild();
const semanticReferenceGraph = new ReferenceGraphService({
  app: semanticApp,
  pathScope: semanticPathScope,
  managedFiles: semanticRegistry,
  writeFrontmatter: async () => {
    throw new Error("Reference graph rebuild must not write legacy metadata.");
  },
});
const semanticColdResolver = new SemanticBlockAutomationResolver({
  app: semanticApp,
  pathScope: semanticPathScope,
  managedFiles: semanticRegistry,
  referenceIndex: semanticReferenceGraph,
  getSettings: () => semanticResolverSettings,
});
const semanticColdReferenceOptions = await semanticColdResolver.getTransformOptionsForSourcePath({
  sourcePath: semanticReferenceFile.path,
});
assert.ok(semanticColdReferenceOptions);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Cog.",
      "abound abundantly",
      "```",
    ].join("\n"),
    semanticColdReferenceOptions,
  ),
  "**Cog.** [abound](obsidian://eudic-sync?vault=Test%20Vault&kind=word&id=w-abound&word=abound) [abundantly](obsidian://eudic-sync?vault=Test%20Vault&kind=word&id=w-abundantly&word=abundantly)",
);
await semanticReferenceGraph.rebuildAll();
assert.deepEqual(
  semanticReferenceGraph.findWordsReferencing(semanticReferenceFile.path),
  [semanticAboundFile.path, semanticAbundantlyFile.path],
);
const semanticResolver = new SemanticBlockAutomationResolver({
  app: semanticApp,
  pathScope: semanticPathScope,
  managedFiles: semanticRegistry,
  referenceIndex: semanticReferenceGraph,
  getSettings: () => semanticResolverSettings,
});
const semanticResolvedReferenceOptions = await semanticResolver.getTransformOptionsForSourcePath({
  sourcePath: semanticReferenceFile.path,
  currentWordFile: semanticAboundFile,
});
assert.ok(semanticResolvedReferenceOptions);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Cog.",
      "abound v. **→** abundantly **adv.** 大量的；丰富的；",
      "- **abo**und **v.** **→** abundantly **adv.**",
      "\t- 大厦款斗篷看破开ab**ound**",
      "```",
    ].join("\n"),
    semanticResolvedReferenceOptions,
  ),
  [
    "**Cog.** [**abound**](obsidian://eudic-sync?vault=Test%20Vault&kind=word&id=w-abound&word=abound) **v.** **→** [abundantly](obsidian://eudic-sync?vault=Test%20Vault&kind=word&id=w-abundantly&word=abundantly) **adv.** 大量的；丰富的；",
    "",
    "- [**abo**und](obsidian://eudic-sync?vault=Test%20Vault&kind=word&id=w-abound&word=abound) **v.** **→** [abundantly](obsidian://eudic-sync?vault=Test%20Vault&kind=word&id=w-abundantly&word=abundantly) **adv.**",
    "\t- 大厦款斗篷看破开[ab**ound**](obsidian://eudic-sync?vault=Test%20Vault&kind=word&id=w-abound&word=abound)",
  ].join("\n"),
);
const semanticStandaloneReferenceOptions = await semanticResolver.getTransformOptionsForSourcePath({
  sourcePath: semanticReferenceFile.path,
});
assert.ok(semanticStandaloneReferenceOptions);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Cog.",
      "abound abundantly",
      "```",
    ].join("\n"),
    semanticStandaloneReferenceOptions,
  ),
  "**Cog.** [abound](obsidian://eudic-sync?vault=Test%20Vault&kind=word&id=w-abound&word=abound) [abundantly](obsidian://eudic-sync?vault=Test%20Vault&kind=word&id=w-abundantly&word=abundantly)",
);

const semanticCachedReferenceOptions = await semanticResolver.getTransformOptionsForSourcePath({
  sourcePath: semanticReferenceFile.path,
});
assert.deepEqual(semanticCachedReferenceOptions, semanticStandaloneReferenceOptions);
semanticResolver.invalidateReferenceLinkTargets([semanticReferenceFile.path]);
const semanticInvalidatedReferenceOptions = await semanticResolver.getTransformOptionsForSourcePath({
  sourcePath: semanticReferenceFile.path,
});
assert.deepEqual(semanticInvalidatedReferenceOptions, semanticStandaloneReferenceOptions);

const semanticUnrelatedWordFile = mockFile("Eudic/Words/unrelated.md");
semanticFiles.push(semanticUnrelatedWordFile);
semanticFrontmatterByPath.set(semanticUnrelatedWordFile.path, {
  sync_eudic_enabled: true,
  eudic_link_id: "w-unrelated",
  reference_paths: [],
});
semanticMarkdownByPath.set(semanticUnrelatedWordFile.path, "");
semanticRegistry.update(semanticUnrelatedWordFile);
await semanticReferenceGraph.updateWord(semanticUnrelatedWordFile);
const semanticUnrelatedReferenceOptions = await semanticResolver.getTransformOptionsForSourcePath({
  sourcePath: semanticReferenceFile.path,
  currentWordFile: semanticUnrelatedWordFile,
});
assert.ok(semanticUnrelatedReferenceOptions);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Cog.",
      "unrelated abound abundantly",
      "```",
    ].join("\n"),
    semanticUnrelatedReferenceOptions,
  ),
  "**Cog.** **unrelated** [abound](obsidian://eudic-sync?vault=Test%20Vault&kind=word&id=w-abound&word=abound) [abundantly](obsidian://eudic-sync?vault=Test%20Vault&kind=word&id=w-abundantly&word=abundantly)",
);

semanticFiles.push(semanticLateReferenceFile);
semanticFrontmatterByPath.set(semanticLateReferenceFile.path, {});
semanticMarkdownByPath.set(semanticUnrelatedWordFile.path, "![[References/ref-late#^ref-late-main]]");
semanticRegistry.update(semanticLateReferenceFile);
const semanticLateLookup = await semanticReferenceGraph.findWordsReferencingWithFallback(
  semanticLateReferenceFile.path,
  { forceScan: true },
);
assert.deepEqual(semanticLateLookup.wordPaths, [semanticUnrelatedWordFile.path]);
assert.deepEqual(
  semanticReferenceGraph.findWordsReferencing(semanticLateReferenceFile.path),
  [semanticUnrelatedWordFile.path],
);

const absurdReferenceFile = mockFile("Eudic/References/ref-20260506172233-zz.md");
const absurdWordFile = mockFile("Eudic/Words/absurd.md");
const ridiculousWordFile = mockFile("Eudic/Words/ridiculous.md");
const ludicrousWordFile = mockFile("Eudic/Words/ludicrous.md");
const absurdFiles = [absurdReferenceFile, absurdWordFile, ridiculousWordFile, ludicrousWordFile];
const absurdFrontmatterByPath = new Map<string, Record<string, unknown>>([
  [
    absurdReferenceFile.path,
    {
      ref_count: 0,
      referenced_by: [],
      referenced_by_links: [],
    },
  ],
  [
    absurdWordFile.path,
    {
      sync_eudic_enabled: true,
      eudic_link_id: "w-absurd",
      reference_paths: ["References/stale-ref"],
    },
  ],
  [
    ridiculousWordFile.path,
    {
      sync_eudic_enabled: true,
      eudic_link_id: "w-ridiculous",
    },
  ],
  [
    ludicrousWordFile.path,
    {
      sync_eudic_enabled: true,
      eudic_link_id: "w-ludicrous",
    },
  ],
]);
const absurdMarkdownByPath = new Map<string, string>([
  [absurdWordFile.path, "![[References/ref-20260506172233-zz#^ref-20260506172233-zz-main]]"],
  [ridiculousWordFile.path, "![[References/ref-20260506172233-zz#^ref-20260506172233-zz-main]]"],
  [ludicrousWordFile.path, "![[References/ref-20260506172233-zz#^ref-20260506172233-zz-main]]"],
]);
const absurdApp = {
  vault: {
    getName: () => "English Peng",
    getMarkdownFiles: () => absurdFiles,
    getFileByPath: (path: string) => absurdFiles.find((file) => file.path === path) ?? null,
    cachedRead: async (file: TFile) => absurdMarkdownByPath.get(file.path) ?? "",
  },
  metadataCache: {
    getFileCache: (file: TFile) => ({ frontmatter: absurdFrontmatterByPath.get(file.path) ?? {} }),
    getFirstLinkpathDest: (linkpath: string) =>
      linkpath.includes("ref-20260506172233-zz") ? absurdReferenceFile : null,
  },
} as unknown as App;
const absurdPathScope = {
  isWordPath: (path: string) => path.startsWith("Eudic/Words/"),
  isReferencePath: (path: string) => path.startsWith("Eudic/References/"),
  getPrimaryReferenceFolderPath: () => "Eudic/References",
  toStoredReferenceMarkdownStem: (path: string) => path.replace(/^Eudic\//, "").replace(/\.md$/i, ""),
  resolveStoredReferenceStemToVaultPath: (storedRef: string) => {
    const normalized = storedRef.replace(/\.md$/i, "");
    if (normalized.startsWith("References/")) {
      return `Eudic/${normalized}`;
    }
    if (normalized.startsWith("Eudic/References/")) {
      return normalized;
    }
    return null;
  },
} as never;
const absurdRegistry = new ManagedFileRegistry(absurdApp, absurdPathScope);
absurdRegistry.rebuild();
const expectedAbsurdSynMarkdown =
  "**Syn.** [**absurd**](obsidian://eudic-sync?vault=English%20Peng&kind=word&id=w-absurd&word=absurd) **=** [ridiculous](obsidian://eudic-sync?vault=English%20Peng&kind=word&id=w-ridiculous&word=ridiculous) **=** [ludicrous](obsidian://eudic-sync?vault=English%20Peng&kind=word&id=w-ludicrous&word=ludicrous) **a.** 荒谬的";
const absurdPartialReferenceGraph = new ReferenceGraphService({
  app: absurdApp,
  pathScope: absurdPathScope,
  managedFiles: absurdRegistry,
  writeFrontmatter: async () => {
    throw new Error("Reference graph render fallback must not write legacy metadata.");
  },
});
await absurdPartialReferenceGraph.updateWord(absurdWordFile);
assert.deepEqual(
  absurdPartialReferenceGraph.findWordsReferencing(absurdReferenceFile.path),
  [absurdWordFile.path],
);
const absurdPartialResolver = new SemanticBlockAutomationResolver({
  app: absurdApp,
  pathScope: absurdPathScope,
  managedFiles: absurdRegistry,
  referenceIndex: absurdPartialReferenceGraph,
  getSettings: () => semanticResolverSettings,
});
const absurdPartialReferenceOptions = await absurdPartialResolver.getTransformOptionsForSourcePath({
  sourcePath: absurdReferenceFile.path,
  currentWordFile: absurdWordFile,
  currentWord: "absurd",
  currentWordLinkId: "w-absurd",
});
assert.ok(absurdPartialReferenceOptions);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Syn.",
      "absurd = ridiculous = ludicrous a. 荒谬的",
      "```",
    ].join("\n"),
    absurdPartialReferenceOptions,
  ),
  expectedAbsurdSynMarkdown,
);
assert.deepEqual(
  absurdPartialReferenceGraph.findWordsReferencing(absurdReferenceFile.path),
  [absurdWordFile.path, ludicrousWordFile.path, ridiculousWordFile.path],
);
absurdFrontmatterByPath.set(absurdReferenceFile.path, {
  ref_count: 1,
  referenced_by: [absurdWordFile.path],
  referenced_by_links: ["[[Eudic/Words/absurd.md|absurd]]"],
});
const absurdRepairReferenceGraph = new ReferenceGraphService({
  app: absurdApp,
  pathScope: absurdPathScope,
  managedFiles: absurdRegistry,
  writeFrontmatter: async (file, mutate) => {
    const frontmatter = {
      ...(absurdFrontmatterByPath.get(file.path) ?? {}),
    };
    mutate(frontmatter);
    absurdFrontmatterByPath.set(file.path, frontmatter);
  },
  getReferenceMetadataWriteMode: () => "auto",
});
const absurdRepairResult = await absurdRepairReferenceGraph.repairReferenceMetadataForReference(absurdReferenceFile.path);
assert.equal(absurdRepairResult.scannedWordCount, 3);
assert.deepEqual(absurdRepairResult.wordPaths, [
  absurdWordFile.path,
  ludicrousWordFile.path,
  ridiculousWordFile.path,
]);
assert.deepEqual(absurdRepairResult.affectedWordPaths, [
  absurdWordFile.path,
  ludicrousWordFile.path,
  ridiculousWordFile.path,
]);
assert.equal(absurdRepairResult.wordMetadataUpdated, 3);
assert.equal(absurdRepairResult.referenceMetadataUpdated, 1);
assert.deepEqual(absurdFrontmatterByPath.get(absurdReferenceFile.path)?.referenced_by, [
  absurdWordFile.path,
  ludicrousWordFile.path,
  ridiculousWordFile.path,
]);
assert.deepEqual(absurdFrontmatterByPath.get(absurdReferenceFile.path)?.referenced_by_links, [
  "[[Eudic/Words/absurd.md|absurd]]",
  "[[Eudic/Words/ludicrous.md|ludicrous]]",
  "[[Eudic/Words/ridiculous.md|ridiculous]]",
]);
assert.equal(absurdFrontmatterByPath.get(absurdReferenceFile.path)?.ref_count, 3);
assert.deepEqual(absurdFrontmatterByPath.get(absurdWordFile.path)?.reference_paths, [
  "References/ref-20260506172233-zz",
]);
assert.deepEqual(absurdFrontmatterByPath.get(ridiculousWordFile.path)?.reference_paths, [
  "References/ref-20260506172233-zz",
]);
assert.deepEqual(absurdFrontmatterByPath.get(ludicrousWordFile.path)?.reference_paths, [
  "References/ref-20260506172233-zz",
]);
let unexpectedReferenceRefreshWrites = 0;
const absurdNoopRefreshGraph = new ReferenceGraphService({
  app: absurdApp,
  pathScope: absurdPathScope,
  managedFiles: absurdRegistry,
  writeFrontmatter: async () => {
    unexpectedReferenceRefreshWrites += 1;
  },
  getReferenceMetadataWriteMode: () => "auto",
});
const absurdNoopRefreshResult = await absurdNoopRefreshGraph.refreshReferenceUsage();
assert.equal(unexpectedReferenceRefreshWrites, 0);
assert.equal(absurdNoopRefreshResult.scannedWordCount, 0);
assert.equal(absurdNoopRefreshResult.referenceMetadataUpdated, 0);
const absurdAdapterFrontmatterByPath = new Map<string, Record<string, unknown>>(
  Array.from(absurdFrontmatterByPath.entries()).map(([path, frontmatter]) => [path, { ...frontmatter }]),
);
absurdAdapterFrontmatterByPath.set(absurdReferenceFile.path, {
  ref_count: 0,
  referenced_by: [],
  referenced_by_links: [],
});
const absurdAdapterLimitedApp = {
  vault: {
    getName: () => "English Peng",
    getMarkdownFiles: () => [absurdReferenceFile, absurdWordFile],
    getFileByPath: (path: string) => absurdFiles.find((file) => file.path === path) ?? null,
    getAbstractFileByPath: (path: string) => absurdFiles.find((file) => file.path === path) ?? null,
    cachedRead: async (file: TFile) => absurdMarkdownByPath.get(file.path) ?? "",
    adapter: {
      list: async (folder: string) => {
        if (folder === "Eudic/Words") {
          return {
            files: [absurdWordFile.path, ridiculousWordFile.path, ludicrousWordFile.path],
            folders: [],
          };
        }
        return { files: [], folders: [] };
      },
    },
  },
  metadataCache: {
    getFileCache: (file: TFile) => ({ frontmatter: absurdAdapterFrontmatterByPath.get(file.path) ?? {} }),
    getFirstLinkpathDest: (linkpath: string) =>
      linkpath.includes("ref-20260506172233-zz") ? absurdReferenceFile : null,
  },
} as unknown as App;
const absurdAdapterPathScope = {
  ...absurdPathScope,
  getWordFolderPath: () => "Eudic/Words",
  getReferenceFolderPath: () => "Eudic/References",
} as never;
const absurdAdapterLimitedRegistry = new ManagedFileRegistry(absurdAdapterLimitedApp, absurdAdapterPathScope);
absurdAdapterLimitedRegistry.rebuild();
assert.equal(absurdAdapterLimitedRegistry.getWordFiles().length, 1);
const absurdAdapterRepairGraph = new ReferenceGraphService({
  app: absurdAdapterLimitedApp,
  pathScope: absurdAdapterPathScope,
  managedFiles: absurdAdapterLimitedRegistry,
  writeFrontmatter: async (file, mutate) => {
    const frontmatter = {
      ...(absurdAdapterFrontmatterByPath.get(file.path) ?? {}),
    };
    mutate(frontmatter);
    absurdAdapterFrontmatterByPath.set(file.path, frontmatter);
  },
  getReferenceMetadataWriteMode: () => "auto",
});
const absurdAdapterRepairResult = await absurdAdapterRepairGraph.repairReferenceMetadataForReference(
  absurdReferenceFile.path,
);
assert.equal(absurdAdapterRepairResult.scannedWordCount, 1);
assert.deepEqual(absurdAdapterRepairResult.wordPaths, [
  absurdWordFile.path,
]);
assert.equal(absurdAdapterRepairResult.referenceMetadataUpdated, 1);
assert.deepEqual(absurdAdapterFrontmatterByPath.get(absurdReferenceFile.path)?.referenced_by, [
  absurdWordFile.path,
]);
const absurdReferenceGraph = new ReferenceGraphService({
  app: absurdApp,
  pathScope: absurdPathScope,
  managedFiles: absurdRegistry,
  writeFrontmatter: async () => {
    throw new Error("Reference graph rebuild must not write legacy metadata.");
  },
});
await absurdReferenceGraph.rebuildAll();
assert.deepEqual(
  absurdReferenceGraph.findWordsReferencing(absurdReferenceFile.path),
  [absurdWordFile.path, ludicrousWordFile.path, ridiculousWordFile.path],
);

let optimizedReferenceReadCount = 0;
let optimizedReferenceReadShouldFail = false;
const optimizedReferenceFiles = [
  mockFile("Eudic/References/ref-a.md"),
  mockFile("Eudic/References/ref-b.md"),
  mockFile("Eudic/Words/one.md"),
  mockFile("Eudic/Words/two.md"),
  mockFile("Eudic/Words/three.md"),
];
const optimizedReferenceMarkdownByPath = new Map<string, string>([
  [optimizedReferenceFiles[2].path, "![[References/ref-a]] ![[References/ref-b]]"],
  [optimizedReferenceFiles[3].path, "![[References/ref-a]]"],
  [optimizedReferenceFiles[4].path, "![[References/ref-b]]"],
]);
const optimizedReferenceApp = {
  vault: {
    getMarkdownFiles: () => optimizedReferenceFiles,
    getFileByPath: (path: string) => optimizedReferenceFiles.find((file) => file.path === path) ?? null,
    cachedRead: async (file: TFile) => {
      optimizedReferenceReadCount += 1;
      if (optimizedReferenceReadShouldFail && file.path.endsWith("two.md")) {
        throw new Error("simulated graph rebuild failure");
      }
      return optimizedReferenceMarkdownByPath.get(file.path) ?? "";
    },
  },
  metadataCache: {
    getFileCache: () => ({ frontmatter: { sync_eudic_enabled: true } }),
    getFirstLinkpathDest: (linkpath: string) =>
      optimizedReferenceFiles.find((file) => file.path.endsWith(`${linkpath.replace(/^References\//, "")}.md`)) ?? null,
  },
} as unknown as App;
const optimizedReferenceRegistry = new ManagedFileRegistry(optimizedReferenceApp, absurdPathScope);
optimizedReferenceRegistry.rebuild();
const optimizedReferenceGraph = new ReferenceGraphService({
  app: optimizedReferenceApp,
  pathScope: absurdPathScope,
  managedFiles: optimizedReferenceRegistry,
  writeFrontmatter: async () => undefined,
  getReferenceMetadataWriteMode: () => "auto",
});
const optimizedBatchRepair = await optimizedReferenceGraph.repairReferenceMetadata(
  [optimizedReferenceFiles[0].path, optimizedReferenceFiles[1].path],
  { forceFreshScan: true, write: false },
);
assert.equal(optimizedBatchRepair.scannedWordCount, 3);
assert.equal(optimizedReferenceReadCount, 3);

optimizedReferenceReadCount = 0;
await optimizedReferenceGraph.updateWord(
  optimizedReferenceFiles[2],
  optimizedReferenceMarkdownByPath.get(optimizedReferenceFiles[2].path),
);
await optimizedReferenceGraph.refreshReferenceUsage([
  optimizedReferenceFiles[0].path,
  optimizedReferenceFiles[1].path,
]);
assert.equal(optimizedReferenceReadCount, 0);

optimizedReferenceReadShouldFail = true;
await assert.rejects(() => optimizedReferenceGraph.rebuildAll(), /simulated graph rebuild failure/);
assert.deepEqual(optimizedReferenceGraph.findWordsReferencing(optimizedReferenceFiles[0].path), [
  optimizedReferenceFiles[2].path,
  optimizedReferenceFiles[3].path,
]);
optimizedReferenceReadShouldFail = false;
const absurdResolver = new SemanticBlockAutomationResolver({
  app: absurdApp,
  pathScope: absurdPathScope,
  managedFiles: absurdRegistry,
  referenceIndex: absurdReferenceGraph,
  getSettings: () => semanticResolverSettings,
});
const absurdReferenceOptions = await absurdResolver.getTransformOptionsForSourcePath({
  sourcePath: absurdReferenceFile.path,
  currentWordFile: absurdWordFile,
  currentWord: "absurd",
  currentWordLinkId: "w-absurd",
});
assert.ok(absurdReferenceOptions);
assert.equal(
  transformEudicBlocksToMarkdown(
    [
      "```eudic-block kind=Syn.",
      "absurd = ridiculous = ludicrous a. 荒谬的",
      "```",
    ].join("\n"),
    absurdReferenceOptions,
  ),
  expectedAbsurdSynMarkdown,
);

const remoteMetaNote = serializeEudicMetaFilesEnvelope(
  {
    text: "",
    comment: "<b>old</b>",
    image_list: [{ id: "img-1", type: "image" }],
    voice_list: [{ id: "voice-1", type: "voice" }],
    custom_field: { keep: true },
  },
  "<b>old</b>",
);
const nextHtml = "<b>new -- body</b>";
const parsedRemoteMeta = parseEudicMetaFilesEnvelope(remoteMetaNote);
assert.ok(parsedRemoteMeta);
assert.throws(
  () => buildAttachmentPreservingNotePayload(remoteMetaNote, nextHtml),
  /contains image\/audio\/file attachments/,
);
assert.deepEqual(parsedRemoteMeta?.meta.image_list, [{ id: "img-1", type: "image" }]);
assert.deepEqual(parsedRemoteMeta?.meta.voice_list, [{ id: "voice-1", type: "voice" }]);
assert.deepEqual(parsedRemoteMeta?.meta.custom_field, { keep: true });
const serializedRemoteMeta = serializeEudicMetaFilesEnvelope(parsedRemoteMeta.meta, parsedRemoteMeta.body);
assert.ok(!serializedRemoteMeta.slice("<!--meta files ".length, serializedRemoteMeta.indexOf(" -->")).includes("--"));

assert.equal(buildAttachmentPreservingNotePayload(null, nextHtml), nextHtml);
assert.equal(buildAttachmentPreservingNotePayload("<b>plain</b>", nextHtml), nextHtml);
const remoteMetaNoteWithoutAttachments = serializeEudicMetaFilesEnvelope(
  {
    text: "",
    comment: "<b>old</b>",
    font_style: "normal",
    public_status: 0,
  },
  "<b>old</b>",
);
assert.equal(buildAttachmentPreservingNotePayload(remoteMetaNoteWithoutAttachments, nextHtml), nextHtml);
assert.throws(
  () => buildAttachmentPreservingNotePayload('<!--meta files {"comment":"oops"} <b>broken</b>', nextHtml),
  /Malformed Eudic note metadata envelope/,
);

const nestedRemoteMetaNote = serializeEudicMetaFilesEnvelope(
  {
    text: "",
    comment: remoteMetaNote,
    font_style: "normal",
    public_status: 0,
  },
  remoteMetaNote,
);
const parsedNestedRemoteMeta = parseEudicMetaFilesEnvelope(nestedRemoteMetaNote);
assert.ok(parsedNestedRemoteMeta);
assert.equal(parsedNestedRemoteMeta?.body, remoteMetaNote);
assert.throws(
  () => buildAttachmentPreservingNotePayload(nestedRemoteMetaNote, nextHtml),
  /contains image\/audio\/file attachments/,
);
assert.equal(unwrapEudicMetaFilesBody(nestedRemoteMetaNote), "<b>old</b>");

const accidentalEnvelopeHtml = serializeEudicMetaFilesEnvelope({ comment: "old" }, nextHtml);
assert.equal(buildAttachmentPreservingNotePayload(remoteMetaNoteWithoutAttachments, accidentalEnvelopeHtml), nextHtml);

const mcpMessages = parseMcpSseJsonMessages(
  [
    "event: message",
    'data: {"result":{"content":[{"type":"text","text":"{\\"category_ids\\":[0,\\"1649216757\\"],\\"word\\":\\"abound\\"}"}]},"id":1,"jsonrpc":"2.0"}',
    "",
  ].join("\n"),
);
assert.equal(mcpMessages.length, 1);
assert.deepEqual(parseMcpToolJsonResult(mcpMessages[0]), {
  category_ids: [0, "1649216757"],
  word: "abound",
});

const unsafeIntegerMcpMessages = parseMcpSseJsonMessages(
  [
    "event: message",
    'data: {"result":{"content":[{"type":"text","text":"{\\"category_ids\\":[0,134223429171042864],\\"word\\":\\"abide\\"}"}]},"id":1,"jsonrpc":"2.0"}',
    "",
  ].join("\n"),
);
assert.deepEqual(parseMcpToolJsonResult(unsafeIntegerMcpMessages[0]), {
  category_ids: [0, "134223429171042864"],
  word: "abide",
});

assert.deepEqual(
  parseMcpSseJsonMessages('{"result":{"content":[{"type":"text","text":"{\\"data\\":[]}"}]}}'),
  [
    {
      result: {
        content: [
          {
            type: "text",
            text: '{"data":[]}',
          },
        ],
      },
    },
  ],
);

assert.throws(
  () => parseMcpToolJsonResult({ error: { code: -32602, message: "bad arguments" } }),
  /Eudic MCP error \(-32602\): bad arguments/,
);

let studylistCache: EudicStudylistCache = {
  categories: [
    {
      id: "0",
      language: "en",
      name: "略｜我的生词本",
    },
  ],
  refreshedAt: "2026-04-27T01:06:44+08:00",
};
let categoryFetchCount = 0;
const catalogResolver = new StudylistCatalogResolver({
  getCache: () => studylistCache,
  setCache: async (cache) => {
    studylistCache = cache;
  },
  fetchCategories: async (language) => {
    categoryFetchCount += 1;
    return [
      {
        id: "0",
        language,
        name: "略｜我的生词本",
      },
      {
        id: "134223429171042864",
        language,
        name: "Obsidian Sync",
      },
    ];
  },
});

const resolvedObsidianSync = await catalogResolver.resolveIdsFromNames("en", [
  "Obsidian Sync",
  "略｜我的生词本",
]);
assert.equal(categoryFetchCount, 1);
assert.deepEqual(resolvedObsidianSync.ids, ["134223429171042864", "0"]);
assert.deepEqual(resolvedObsidianSync.names, ["Obsidian Sync", "略｜我的生词本"]);
assert.deepEqual(resolvedObsidianSync.unknownNames, []);
assert.equal(resolvedObsidianSync.refreshed, true);

const resolvedAssignmentFromNames = await catalogResolver.resolveAssignment("en", {
  ids: [],
  names: ["Obsidian Sync"],
});
assert.deepEqual(resolvedAssignmentFromNames.ids, ["134223429171042864"]);
assert.deepEqual(resolvedAssignmentFromNames.names, ["Obsidian Sync"]);
assert.deepEqual(resolvedAssignmentFromNames.unknownNames, []);
assert.deepEqual(resolvedAssignmentFromNames.unknownIds, []);

const resolvedConflictingAssignment = await catalogResolver.resolveAssignment("en", {
  ids: ["0"],
  names: ["Obsidian Sync"],
});
assert.deepEqual(resolvedConflictingAssignment.ids, ["134223429171042864"]);
assert.deepEqual(resolvedConflictingAssignment.names, ["Obsidian Sync"]);

const resolvedUnknownStudylist = await catalogResolver.resolveIdsFromNames("en", ["Missing List"]);
assert.deepEqual(resolvedUnknownStudylist.ids, []);
assert.deepEqual(resolvedUnknownStudylist.names, ["Missing List"]);
assert.deepEqual(resolvedUnknownStudylist.unknownNames, ["Missing List"]);

studylistCache = {
  categories: [
    {
      id: "0",
      language: "en",
      name: "略｜我的生词本",
    },
  ],
  refreshedAt: "2026-04-27T01:06:44+08:00",
};
const namesAfterRefresh = await catalogResolver.getNamesForIds("en", ["0", "134223429171042864"], true);
assert.deepEqual(namesAfterRefresh, ["略｜我的生词本", "Obsidian Sync"]);

const resolvedAssignmentFromIds = await catalogResolver.resolveAssignment("en", {
  ids: ["134223429171042864"],
  names: [],
});
assert.deepEqual(resolvedAssignmentFromIds.ids, ["134223429171042864"]);
assert.deepEqual(resolvedAssignmentFromIds.names, ["Obsidian Sync"]);
assert.deepEqual(resolvedAssignmentFromIds.unknownIds, []);

const resolvedUnknownIdAssignment = await catalogResolver.resolveAssignment("en", {
  ids: ["999999"],
  names: [],
});
assert.deepEqual(resolvedUnknownIdAssignment.ids, ["999999"]);
assert.deepEqual(resolvedUnknownIdAssignment.names, ["999999"]);
assert.deepEqual(resolvedUnknownIdAssignment.unknownIds, ["999999"]);

const syncRenderCache = new SyncRenderCache();
const syncRenderSettingsSignature = getSemanticSettingsSignature({
  ...DEFAULT_SETTINGS,
  enableSemanticBlockWordLinks: true,
});
const syncRenderCacheKey = {
  wordPath: "Words/cache.md",
  wordSignature: "body-a",
  noteOutputMode: "minimal",
  noteOutputFormatVersion: NOTE_OUTPUT_FORMAT_VERSION,
  semanticSettingsSignature: syncRenderSettingsSignature,
  referenceDependencySignature: "References/ref-a.md",
};
syncRenderCache.set(syncRenderCacheKey, "<p>cached</p>");
assert.equal(syncRenderCache.get(syncRenderCacheKey), "<p>cached</p>");
assert.equal(syncRenderCache.get({ ...syncRenderCacheKey, noteOutputFormatVersion: NOTE_OUTPUT_FORMAT_VERSION - 1 }), null);
assert.equal(syncRenderCache.get({ ...syncRenderCacheKey, referenceDependencySignature: "References/ref-b.md" }), null);
syncRenderCache.invalidateWord("Words/cache.md");
assert.equal(syncRenderCache.get(syncRenderCacheKey), null);

const makeCacheKey = (wordPath: string) => ({ ...syncRenderCacheKey, wordPath });
const boundedRenderCache = new SyncRenderCache({ maxEntries: 2, maxCharacters: 10 });
boundedRenderCache.set(makeCacheKey("Words/a.md"), "aaaa");
boundedRenderCache.set(makeCacheKey("Words/b.md"), "bbbb");
assert.equal(boundedRenderCache.get(makeCacheKey("Words/a.md")), "aaaa");
boundedRenderCache.set(makeCacheKey("Words/c.md"), "cc");
assert.equal(boundedRenderCache.get(makeCacheKey("Words/b.md")), null);
assert.equal(boundedRenderCache.get(makeCacheKey("Words/a.md")), "aaaa");
boundedRenderCache.set(makeCacheKey("Words/d.md"), "ddddddd");
assert.equal(boundedRenderCache.get(makeCacheKey("Words/a.md")), null);
assert.equal(boundedRenderCache.get(makeCacheKey("Words/c.md")), null);
assert.equal(boundedRenderCache.get(makeCacheKey("Words/d.md")), "ddddddd");
boundedRenderCache.set(makeCacheKey("Words/d.md"), "dd");
boundedRenderCache.set(makeCacheKey("Words/e.md"), "eeeeeeee");
assert.equal(boundedRenderCache.get(makeCacheKey("Words/d.md")), "dd");
assert.equal(boundedRenderCache.get(makeCacheKey("Words/e.md")), "eeeeeeee");
boundedRenderCache.set(makeCacheKey("Words/oversized.md"), "x".repeat(11));
assert.equal(boundedRenderCache.get(makeCacheKey("Words/oversized.md")), null);

let retryAttempts = 0;
const retryResult = await withRetry(
  async () => {
    retryAttempts += 1;
    if (retryAttempts < 3) {
      throw new Error("temporary");
    }
    return "ok";
  },
  {
    attempts: 3,
    initialDelayMs: 0,
    maxDelayMs: 0,
    shouldRetry: () => true,
  },
);
assert.equal(retryResult, "ok");
assert.equal(retryAttempts, 3);

let noRetryAttempts = 0;
await assert.rejects(
  withRetry(
    async () => {
      noRetryAttempts += 1;
      throw new Error("permanent");
    },
    {
      attempts: 3,
      initialDelayMs: 0,
      maxDelayMs: 0,
      shouldRetry: () => false,
    },
  ),
  /permanent/,
);
assert.equal(noRetryAttempts, 1);

const startupEvents: string[] = [];
const startupCoordinator = new StartupCoordinator({
  isUnloaded: () => false,
  measure: (_label, callback) => callback(),
  onError: (label) => startupEvents.push(`error:${label}`),
  afterTask: () => startupEvents.push("after"),
});
await startupCoordinator.run([
  {
    label: "first",
    run: () => {
      startupEvents.push("first");
    },
  },
  {
    label: "second",
    run: () => {
      startupEvents.push("second");
      throw new Error("boom");
    },
  },
  {
    label: "third",
    run: () => {
      startupEvents.push("third");
    },
  },
]);
assert.deepEqual(startupEvents, ["first", "after", "second", "error:second", "after", "third", "after"]);

const referenceSelectionFiles = new Map<string, TFile>([
  ["Words/a.md", new TFile("Words/a.md")],
  ["Words/b.md", new TFile("Words/b.md")],
  ["Words/disabled.md", new TFile("Words/disabled.md")],
  ["Words/unrelated-dirty.md", new TFile("Words/unrelated-dirty.md")],
  ["Words/syncing.md", new TFile("Words/syncing.md")],
]);
const referenceSelection = selectReferenceSyncTargets(
  ["Words/syncing.md", "Words/b.md", "Words/missing.md", "Words/a.md", "Words/a.md", "Words/disabled.md"],
  {
    resolveFile: (path) => referenceSelectionFiles.get(path) ?? null,
    canSyncFile: (file) => file.path !== "Words/disabled.md",
    isSyncInFlight: (file) => file.path === "Words/syncing.md",
  },
);
assert.equal(referenceSelection.referenced, 5);
assert.deepEqual(referenceSelection.runnableFiles.map((file) => file.path), ["Words/a.md", "Words/b.md"]);
assert.equal(referenceSelection.unavailable, 2);
assert.equal(referenceSelection.alreadySyncing, 1);
assert.equal(referenceSelection.runnableFiles.some((file) => file.path === "Words/unrelated-dirty.md"), false);
assert.equal(
  getReferenceSyncCompletionNotice({
    checked: 2,
    uploaded: 1,
    unchanged: 1,
    failed: 0,
    unavailable: 2,
    alreadySyncing: 1,
  }),
  "Eudic Sync: checked 2, uploaded 1, unchanged 1, failed 0, unavailable 2, already syncing 1.",
);

const registeredCommands: Array<Record<string, unknown>> = [];
let activeCommandFile: TFile | null = new TFile("References/ref-test.md");
let referenceCommandRuns = 0;
let reconciledRoot: TFile | null = null;
let referenceMenuFile: TFile | null = null;
let wordMenuFile: TFile | null = null;
let fileMenuHandler: ((menu: unknown, file: TFile) => void) | null = null;
const commandActions = new Proxy({}, {
  get: (_target, property) => {
    if (property === "reconcileRootEntry") {
      return async (file: TFile) => { reconciledRoot = file; };
    }
    if (property === "syncCurrentReferenceWords") {
      return async () => {
        referenceCommandRuns += 1;
      };
    }
    if (property === "syncWordsReferencingReference") {
      return async (file: TFile) => {
        referenceMenuFile = file;
      };
    }
    if (property === "syncFile") {
      return async (file: TFile) => {
        wordMenuFile = file;
      };
    }
    return async () => undefined;
  },
});
const commandController = new EudicSyncCommandController({
  plugin: {
    addCommand: (command: Record<string, unknown>) => registeredCommands.push(command),
    registerEvent: () => undefined,
  },
  app: {
    workspace: {
      getActiveFile: () => activeCommandFile,
      on: (name: string, handler: (menu: unknown, file: TFile) => void) => {
        if (name === "file-menu") {
          fileMenuHandler = handler;
        }
        return {};
      },
    },
  },
  syncService: {
    canSyncFile: (file: TFile) => file.path.startsWith("Words/"),
  },
  getActiveMarkdownFile: () => activeCommandFile,
  getDisplayWordContext: () => null,
  isManagedReferenceFile: (file: TFile) => file.path.startsWith("References/"),
  isManagedRootEntry: (file: TFile) => file.path.startsWith("References/Roots/"),
  actions: commandActions,
} as never);
commandController.registerCommands();
const reconcileRootCommand = registeredCommands.find((command) => command.id === "reconcile-root-entry");
assert.ok(reconcileRootCommand);
const reconcileCheckCallback = reconcileRootCommand.checkCallback as (checking: boolean) => boolean;
const initialCommandFile = activeCommandFile;
assert.equal(reconcileCheckCallback(false), false);
const commandRoot = new TFile("References/Roots/-test-.md");
activeCommandFile = commandRoot;
assert.equal(reconcileCheckCallback(true), true);
assert.equal(reconciledRoot, null);
assert.equal(reconcileCheckCallback(false), true);
assert.equal(reconciledRoot, commandRoot);
activeCommandFile = initialCommandFile;
const referenceCommand = registeredCommands.find((command) => command.id === "sync-current-reference-words");
assert.ok(referenceCommand);
assert.equal(referenceCommand.name, "Sync words referencing current Reference");
assert.equal("hotkeys" in referenceCommand, false);
const referenceCheckCallback = referenceCommand.checkCallback as (checking: boolean) => boolean;
assert.equal(referenceCheckCallback(true), true);
assert.equal(referenceCommandRuns, 0);
assert.equal(referenceCheckCallback(false), true);
await Promise.resolve();
assert.equal(referenceCommandRuns, 1);
activeCommandFile = new TFile("Words/not-a-reference.md");
assert.equal(referenceCheckCallback(true), false);
assert.equal(referenceCheckCallback(false), false);
assert.equal(referenceCommandRuns, 1);

commandController.registerFileMenuAction();
assert.ok(fileMenuHandler);
const referenceMenuItems: Array<{ title?: string; icon?: string; onClick?: () => void }> = [];
const referenceMenu = {
  addItem: (configure: (item: unknown) => void) => {
    const state: { title?: string; icon?: string; onClick?: () => void } = {};
    const item = {
      setTitle: (title: string) => {
        state.title = title;
        return item;
      },
      setIcon: (icon: string) => {
        state.icon = icon;
        return item;
      },
      onClick: (onClick: () => void) => {
        state.onClick = onClick;
        return item;
      },
    };
    configure(item);
    referenceMenuItems.push(state);
  },
};
const referenceMenuTarget = new TFile("References/ref-menu.md");
fileMenuHandler(referenceMenu, referenceMenuTarget);
assert.deepEqual(
  referenceMenuItems.map(({ title, icon }) => ({ title, icon })),
  [{ title: "Sync words referencing this Reference", icon: "refresh-cw" }],
);
referenceMenuItems[0]?.onClick?.();
await Promise.resolve();
assert.equal(referenceMenuFile, referenceMenuTarget);
referenceMenuItems.length = 0;
const wordMenuTarget = new TFile("Words/word-menu.md");
fileMenuHandler(referenceMenu, wordMenuTarget);
assert.deepEqual(referenceMenuItems.map(({ title }) => title), ["Sync current word"]);
referenceMenuItems[0]?.onClick?.();
await Promise.resolve();
assert.equal(wordMenuFile, wordMenuTarget);
