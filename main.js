"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => EudicSyncPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian19 = require("obsidian");

// src/auto-bold-markers-extension.ts
var import_view = require("@codemirror/view");
var import_obsidian = require("obsidian");

// src/constants.ts
var PLUGIN_ID = "eudic-sync";
var PLUGIN_NAME = "Eudic Sync";
var SUPPRESSED_WRITE_TTL_MS = 1500;
var NOTE_OUTPUT_FORMAT_VERSION = 8;
var DEFAULT_NEW_WORD_STUDYLISTS = [
  { id: "0", language: "en", name: "\u7565\uFF5C\u6211\u7684\u751F\u8BCD\u672C" },
  { id: "134223429171042864", language: "en", name: "Obsidian Sync" }
];
var DEFAULT_SEMANTIC_BLOCK_WORD_BOLD_KINDS = ["n.", "v.", "a.", "adj.", "adv.", "vt.", "vi."];
var DEFAULT_SEMANTIC_BLOCK_WORD_LINK_KINDS = ["Cog.", "Syn.", "Syn./Cog.", "Ant."];
var MORPHOLOGY_BLOCK_KIND = "Morph.";
var DEFAULT_SEMANTIC_BLOCK_KIND_PRESETS = [
  "n.",
  "v.",
  "a.",
  "adj.",
  "adv.",
  "vt.",
  "vi.",
  "Cog.",
  "Syn.",
  "Syn./Cog.",
  "Ant.",
  "P.S.",
  MORPHOLOGY_BLOCK_KIND
];
var SYNC_STATUSES = /* @__PURE__ */ new Set([
  "dirty",
  "synced"
]);
var DEFAULT_SETTINGS = {
  wordFolder: "Eudic/Words",
  referenceFolder: "Eudic/References",
  authorizationToken: "",
  studylistCache: {
    categories: [],
    refreshedAt: null
  },
  newWordDefaultStudylists: DEFAULT_NEW_WORD_STUDYLISTS.map((category) => ({ ...category })),
  noteOutputMode: "minimal",
  includeMorphologyInEudicNotes: true,
  noteOutputFormatVersion: NOTE_OUTPUT_FORMAT_VERSION,
  enableAutoBoldMarkersOnEdit: false,
  boldMarkers: ["n.", "e.g.", "Syn.", "Cog.", "P.S."],
  enableSemanticBlockWordBold: false,
  semanticBlockWordBoldKinds: [...DEFAULT_SEMANTIC_BLOCK_WORD_BOLD_KINDS],
  enableSemanticBlockMarkerBold: false,
  enableSemanticBlockWordLinks: false,
  semanticBlockWordLinkKinds: [...DEFAULT_SEMANTIC_BLOCK_WORD_LINK_KINDS],
  semanticBlockKindPresets: [...DEFAULT_SEMANTIC_BLOCK_KIND_PRESETS],
  enableAutoExtractPendingReferencesOnSave: false,
  enableAutoSyncWordOnLeave: false,
  notifyNewWordRootMatches: true,
  referenceMetadataWriteMode: "auto",
  enableHeaderSyncButton: true,
  enableStatusBarSyncButton: true
};
var FRONTMATTER_KEYS = {
  word: "word",
  lang: "lang",
  aliases: "aliases",
  eudicUrl: "eudic_url",
  eudicUri: "eudic_uri",
  eudicLinkId: "eudic_link_id",
  syncEudicEnabled: "sync_eudic_enabled",
  eudicSync: "eudic_sync",
  syncStatus: "sync_status",
  syncedAt: "synced_at",
  lastSyncedHash: "last_synced_hash",
  lastSyncedAliasesHash: "last_synced_aliases_hash",
  lastError: "last_error",
  studylistIds: "eudic_studylist_ids",
  studylistNames: "eudic_studylist_names",
  studylistSyncStatus: "studylist_sync_status",
  studylistSyncedAt: "eudic_studylist_synced_at",
  studylistLastError: "eudic_studylist_last_error",
  referencePaths: "reference_paths",
  legacyReferenceRefs: "example_refs",
  referenceType: "reference_type",
  refCount: "ref_count",
  referencedBy: "referenced_by",
  referencedByLinks: "referenced_by_links",
  usageUpdatedAt: "usage_updated_at"
};

// src/markdown-marker-formatting.ts
var URL_PATTERN = /\b[A-Za-z][A-Za-z0-9+.-]*:\/\/[^\s<>()]+/g;
var EUDIC_BLOCK_OPENING_FENCE_PATTERN = /^(\s*)(`{3,}|~{3,})\s*eudic-block(?:\s+(.*?))?\s*$/;
function escapeForRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function parseEudicBlockFenceToken(line) {
  const match = line.match(EUDIC_BLOCK_OPENING_FENCE_PATTERN);
  if (!match) {
    return null;
  }
  const args = (match[3] ?? "").trim();
  if (!/\bkind=/.test(args)) {
    return null;
  }
  return match[2] ?? null;
}
function isClosingEudicBlockFenceLine(line, fenceToken) {
  const escapedMarker = escapeForRegex(fenceToken[0] ?? "`");
  return new RegExp(`^\\s*${escapedMarker}{${fenceToken.length},}\\s*$`).test(line);
}
function normalizeBoldMarkers(markers) {
  const seen = /* @__PURE__ */ new Set();
  const normalized = [];
  for (const marker of markers) {
    const trimmed = marker.trim();
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    normalized.push(trimmed);
  }
  return normalized.sort((left, right) => right.length - left.length);
}
function isWordCharacter(value) {
  return /[A-Za-z0-9_]/.test(value);
}
function rangeOverlaps(ranges, from, to) {
  return ranges.some((range) => from < range.to && to > range.from);
}
function findContainingRange(ranges, index) {
  return ranges.find((range) => index >= range.from && index < range.to) ?? null;
}
function collectYamlFrontmatterRange(markdown, ranges) {
  const match = markdown.match(/^---\s*\n[\s\S]*?\n---(?:\s*\n|$)/);
  if (!match) {
    return;
  }
  ranges.push({ from: 0, to: match[0].length });
}
function collectInlineRegexRanges(markdown, pattern, ranges) {
  pattern.lastIndex = 0;
  for (let match = pattern.exec(markdown); match; match = pattern.exec(markdown)) {
    ranges.push({
      from: match.index,
      to: match.index + match[0].length
    });
  }
}
function collectFencedCodeRanges(markdown, ranges, options) {
  const lines = markdown.split(/(\n)/);
  let offset = 0;
  let genericFenceStart = null;
  let genericFenceMarker = null;
  let eudicBlockFenceToken = null;
  let morphologyStart = null;
  for (let index = 0; index < lines.length; index += 2) {
    const line = lines[index] ?? "";
    const newline = lines[index + 1] ?? "";
    const lineWithNewline = `${line}${newline}`;
    const fenceMatch = line.match(/^\s*(```+|~~~+)/);
    if (genericFenceStart !== null) {
      if (fenceMatch && genericFenceMarker === fenceMatch[1][0]) {
        ranges.push({ from: genericFenceStart, to: offset + lineWithNewline.length });
        genericFenceStart = null;
        genericFenceMarker = null;
      }
      offset += lineWithNewline.length;
      continue;
    }
    if (eudicBlockFenceToken !== null) {
      if (isClosingEudicBlockFenceLine(line, eudicBlockFenceToken)) {
        ranges.push({ from: morphologyStart ?? offset, to: offset + lineWithNewline.length });
        eudicBlockFenceToken = null;
        morphologyStart = null;
      }
      offset += lineWithNewline.length;
      continue;
    }
    if (options.protectEudicBlockFences) {
      const eudicFenceToken = parseEudicBlockFenceToken(line);
      if (eudicFenceToken) {
        ranges.push({ from: offset, to: offset + lineWithNewline.length });
        eudicBlockFenceToken = eudicFenceToken;
        const kind = line.match(EUDIC_BLOCK_OPENING_FENCE_PATTERN)?.[3]?.split("kind=")[1]?.trim().replace(/^["']|["']$/g, "");
        if (kind === MORPHOLOGY_BLOCK_KIND) {
          morphologyStart = offset;
        }
        offset += lineWithNewline.length;
        continue;
      }
    }
    if (fenceMatch) {
      genericFenceStart = offset;
      genericFenceMarker = fenceMatch[1][0];
    }
    offset += lineWithNewline.length;
  }
  if (genericFenceStart !== null) {
    ranges.push({ from: genericFenceStart, to: markdown.length });
  }
  if (morphologyStart !== null) {
    ranges.push({ from: morphologyStart, to: markdown.length });
  }
}
function mergeRanges(ranges) {
  const sorted = ranges.filter((range) => range.to > range.from).sort((left, right) => left.from - right.from || left.to - right.to);
  const merged = [];
  for (const range of sorted) {
    const previous = merged[merged.length - 1];
    if (!previous || range.from > previous.to) {
      merged.push({ ...range });
      continue;
    }
    previous.to = Math.max(previous.to, range.to);
  }
  return merged;
}
function getProtectedRanges(markdown, options = {}) {
  const resolved = {
    protectYamlFrontmatter: options.protectYamlFrontmatter ?? true,
    protectEudicBlockFences: options.protectEudicBlockFences ?? true,
    protectMarkdownEmphasis: options.protectMarkdownEmphasis ?? true
  };
  const ranges = [];
  if (resolved.protectYamlFrontmatter) {
    collectYamlFrontmatterRange(markdown, ranges);
  }
  collectFencedCodeRanges(markdown, ranges, resolved);
  collectInlineRegexRanges(markdown, /`[^`\n]+`/g, ranges);
  if (resolved.protectMarkdownEmphasis) {
    collectInlineRegexRanges(markdown, /\*\*[\s\S]*?\*\*/g, ranges);
    collectInlineRegexRanges(markdown, /__[\s\S]*?__/g, ranges);
  }
  collectInlineRegexRanges(markdown, /<\s*(?:b|strong)\b[^>]*>[\s\S]*?<\s*\/\s*(?:b|strong)\s*>/gi, ranges);
  collectInlineRegexRanges(markdown, /<\s*a\b[^>]*>[\s\S]*?<\s*\/\s*a\s*>/gi, ranges);
  collectInlineRegexRanges(markdown, /!?\[[^\]\n]*\]\([^) \n]*(?: [^)\n]*)?\)/g, ranges);
  collectInlineRegexRanges(markdown, /\[\[[^\]\n]+\]\]/g, ranges);
  collectInlineRegexRanges(markdown, /<\/?[A-Za-z][^>\n]*>/g, ranges);
  collectInlineRegexRanges(markdown, URL_PATTERN, ranges);
  if (resolved.protectEudicBlockFences) {
    collectInlineRegexRanges(markdown, /(?:^|[ \t])\^[A-Za-z0-9][A-Za-z0-9_-]*[ \t]*\r?$/gm, ranges);
  }
  return mergeRanges(ranges);
}
function isMarkerMatch(markdown, index, marker, protectedRanges) {
  const end = index + marker.length;
  if (!markdown.startsWith(marker, index)) {
    return false;
  }
  if (rangeOverlaps(protectedRanges, index, end)) {
    return false;
  }
  const previous = index > 0 ? markdown[index - 1] ?? "" : "";
  const next = end < markdown.length ? markdown[end] ?? "" : "";
  if (isWordCharacter(previous) || isWordCharacter(next)) {
    return false;
  }
  return true;
}
function formatBoldMarkersInMarkdownWithOptions(markdown, markers, options = {}) {
  const normalizedMarkers = normalizeBoldMarkers(markers);
  if (normalizedMarkers.length === 0 || markdown.length === 0) {
    return {
      markdown,
      changed: false,
      replacements: 0
    };
  }
  const protectedRanges = getProtectedRanges(markdown, options);
  let output = "";
  let replacements = 0;
  let index = 0;
  while (index < markdown.length) {
    const protectedRange = findContainingRange(protectedRanges, index);
    if (protectedRange) {
      output += markdown.slice(index, protectedRange.to);
      index = protectedRange.to;
      continue;
    }
    const marker = normalizedMarkers.find(
      (candidate) => isMarkerMatch(markdown, index, candidate, protectedRanges)
    );
    if (marker) {
      output += `**${marker}**`;
      index += marker.length;
      replacements += 1;
      continue;
    }
    output += markdown[index] ?? "";
    index += 1;
  }
  return {
    markdown: output,
    changed: replacements > 0,
    replacements
  };
}

// src/markdown-bold-markers.ts
function formatBoldMarkersInMarkdown(markdown, markers) {
  return formatBoldMarkersInMarkdownWithOptions(markdown, markers, {
    protectYamlFrontmatter: true,
    protectEudicBlockFences: true
  });
}
function findAutoBoldMarkerEdit(input) {
  const { markdown, from, to, insertedText } = input;
  const markers = normalizeBoldMarkers(input.markers);
  if (markers.length === 0 || insertedText.length === 0) {
    return null;
  }
  if (from === to && insertedText.length === 1 && !/\r|\n/.test(insertedText)) {
    const singleCharacterEdit = findSingleCharacterAutoBoldEdit(markdown, from, to, insertedText, markers);
    if (singleCharacterEdit) {
      return singleCharacterEdit;
    }
  }
  return findInsertedRangeAutoBoldEdit(markdown, from, to, insertedText, markers);
}
function findSingleCharacterAutoBoldEdit(markdown, from, to, insertedText, markers) {
  const nextMarkdown = `${markdown.slice(0, from)}${insertedText}${markdown.slice(to)}`;
  const cursor = from + insertedText.length;
  const protectedRanges = getProtectedRanges(nextMarkdown, {
    protectYamlFrontmatter: true,
    protectEudicBlockFences: true
  });
  for (const marker of markers) {
    const markerStart = cursor - marker.length;
    if (markerStart < 0 || markerStart > from) {
      continue;
    }
    const candidate = `${markdown.slice(markerStart, from)}${insertedText}`;
    if (candidate !== marker) {
      continue;
    }
    if (!isMarkerMatch(nextMarkdown, markerStart, marker, protectedRanges)) {
      continue;
    }
    return {
      from: markerStart,
      to,
      text: `**${marker}**`,
      replacements: 1
    };
  }
  return null;
}
function findInsertedRangeAutoBoldEdit(markdown, from, to, insertedText, markers) {
  const nextMarkdown = `${markdown.slice(0, from)}${insertedText}${markdown.slice(to)}`;
  const insertedFrom = from;
  const insertedTo = from + insertedText.length;
  const maxMarkerLength = markers[0]?.length ?? 0;
  const replaceFrom = Math.max(0, insertedFrom - Math.max(0, maxMarkerLength - 1));
  const replaceTo = Math.min(nextMarkdown.length, insertedTo + Math.max(0, maxMarkerLength - 1));
  const protectedRanges = getProtectedRanges(nextMarkdown, {
    protectYamlFrontmatter: true,
    protectEudicBlockFences: true
  });
  let output = "";
  let replacements = 0;
  let index = replaceFrom;
  while (index < replaceTo) {
    const protectedRange = findContainingRange(protectedRanges, index);
    if (protectedRange) {
      const protectedTo = Math.min(protectedRange.to, replaceTo);
      output += nextMarkdown.slice(index, protectedTo);
      index = protectedTo;
      continue;
    }
    const marker = markers.find(
      (candidate) => isMarkerMatch(nextMarkdown, index, candidate, protectedRanges) && rangesIntersect(index, index + candidate.length, insertedFrom, insertedTo)
    );
    if (marker) {
      output += `**${marker}**`;
      index += marker.length;
      replacements += 1;
      continue;
    }
    output += nextMarkdown[index] ?? "";
    index += 1;
  }
  if (replacements === 0) {
    return null;
  }
  const finalMarkdown = `${nextMarkdown.slice(0, replaceFrom)}${output}${nextMarkdown.slice(replaceTo)}`;
  return createMinimalDocumentEdit(markdown, finalMarkdown, replacements);
}
function createMinimalDocumentEdit(originalMarkdown, nextMarkdown, replacements) {
  if (originalMarkdown === nextMarkdown) {
    return null;
  }
  let prefixLength = 0;
  const maxPrefixLength = Math.min(originalMarkdown.length, nextMarkdown.length);
  while (prefixLength < maxPrefixLength && originalMarkdown[prefixLength] === nextMarkdown[prefixLength]) {
    prefixLength += 1;
  }
  let suffixLength = 0;
  const maxSuffixLength = Math.min(originalMarkdown.length - prefixLength, nextMarkdown.length - prefixLength);
  while (suffixLength < maxSuffixLength && originalMarkdown[originalMarkdown.length - 1 - suffixLength] === nextMarkdown[nextMarkdown.length - 1 - suffixLength]) {
    suffixLength += 1;
  }
  return {
    from: prefixLength,
    to: originalMarkdown.length - suffixLength,
    text: nextMarkdown.slice(prefixLength, nextMarkdown.length - suffixLength),
    replacements
  };
}
function rangesIntersect(leftFrom, leftTo, rightFrom, rightTo) {
  return leftFrom < rightTo && leftTo > rightFrom;
}

// src/auto-bold-markers-extension.ts
function createAutoBoldMarkersExtension(options) {
  return import_view.EditorView.inputHandler.of((view, from, to, text) => {
    const settings = options.getSettings();
    if (!settings.enableAutoBoldMarkersOnEdit || settings.boldMarkers.length === 0) {
      return false;
    }
    const info = view.state.field(import_obsidian.editorInfoField, false);
    const file = info?.file;
    if (!file || file.extension !== "md") {
      return false;
    }
    if (!options.pathScope.isWordPath(file.path) && !options.pathScope.isReferencePath(file.path)) {
      return false;
    }
    const edit = findAutoBoldMarkerEdit({
      markdown: view.state.doc.toString(),
      from,
      to,
      insertedText: text,
      markers: settings.boldMarkers
    });
    if (!edit) {
      return false;
    }
    const userEvent = text.length > 1 || /\r|\n/.test(text) || from !== to ? "input.paste" : "input.type";
    view.dispatch({
      changes: {
        from: edit.from,
        to: edit.to,
        insert: edit.text
      },
      selection: {
        anchor: edit.from + edit.text.length
      },
      userEvent
    });
    return true;
  });
}

// src/batch-file-runner.ts
async function forEachIsolated(items, run, onError, isCancelled = () => false) {
  let sliceStartedAt = globalThis.performance?.now?.() ?? Date.now();
  for (let index = 0; index < items.length; index += 1) {
    if (isCancelled()) {
      return;
    }
    const now2 = globalThis.performance?.now?.() ?? Date.now();
    if (index > 0 && (index % 50 === 0 || now2 - sliceStartedAt >= 8)) {
      await new Promise((resolve) => globalThis.setTimeout(resolve, 0));
      sliceStartedAt = globalThis.performance?.now?.() ?? Date.now();
      if (isCancelled()) {
        return;
      }
    }
    const item = items[index];
    try {
      await run(item, index);
    } catch (error) {
      await onError(item, error, index);
    }
  }
}

// src/command-controller.ts
var import_obsidian2 = require("obsidian");

// src/word-status.ts
function getEffectiveWordStatus(bodyStatus, studylistStatus) {
  return bodyStatus === "dirty" || studylistStatus === "dirty" ? "dirty" : "synced";
}
function getStatusIcon(status) {
  switch (status) {
    case "dirty":
      return "cloud-alert";
    case "synced":
      return "cloud-check";
  }
}
function normalizeOverridePath(path) {
  return path.trim().replace(/\\/g, "/").replace(/\/+/g, "/");
}
function applyWordStatusOverride(context, override) {
  const bodyStatus = override.bodyStatus ?? context.bodyStatus;
  const studylistStatus = override.studylistStatus ?? context.studylistStatus;
  return {
    ...context,
    bodyStatus,
    studylistStatus,
    effectiveStatus: getEffectiveWordStatus(bodyStatus, studylistStatus),
    lastError: override.bodyError ?? override.studylistError ?? context.lastError
  };
}
function hasOverrideValue(override) {
  return override.bodyStatus !== void 0 || override.studylistStatus !== void 0 || override.bodyError !== void 0 || override.studylistError !== void 0;
}
var WordStatusOverrideStore = class {
  constructor() {
    this.overrides = /* @__PURE__ */ new Map();
  }
  setBody(file, status, lastError) {
    const path = normalizeOverridePath(file.path);
    const override = this.overrides.get(path) ?? {};
    override.bodyStatus = status;
    override.bodyError = lastError;
    this.overrides.set(path, override);
  }
  setStudylist(file, status, lastError) {
    const path = normalizeOverridePath(file.path);
    const override = this.overrides.get(path) ?? {};
    override.studylistStatus = status;
    override.studylistError = lastError;
    this.overrides.set(path, override);
  }
  get(path) {
    return this.overrides.get(normalizeOverridePath(path)) ?? null;
  }
  clearBody(path) {
    const normalizedPath = normalizeOverridePath(path);
    const override = this.overrides.get(normalizedPath);
    if (!override) {
      return;
    }
    delete override.bodyStatus;
    delete override.bodyError;
    if (hasOverrideValue(override)) {
      this.overrides.set(normalizedPath, override);
    } else {
      this.overrides.delete(normalizedPath);
    }
  }
  clearStudylist(path) {
    const normalizedPath = normalizeOverridePath(path);
    const override = this.overrides.get(normalizedPath);
    if (!override) {
      return;
    }
    delete override.studylistStatus;
    delete override.studylistError;
    if (hasOverrideValue(override)) {
      this.overrides.set(normalizedPath, override);
    } else {
      this.overrides.delete(normalizedPath);
    }
  }
  clear(path) {
    this.overrides.delete(normalizeOverridePath(path));
  }
  getDisplayContext(file, context) {
    if (!context) {
      return null;
    }
    const override = this.overrides.get(normalizeOverridePath(file.path));
    return override ? applyWordStatusOverride(context, override) : context;
  }
};

// src/command-controller.ts
function isMarkdownFile(file) {
  return file instanceof import_obsidian2.TFile && file.extension === "md";
}
var EudicSyncCommandController = class {
  constructor(options) {
    this.options = options;
  }
  registerCommands() {
    this.options.plugin.addCommand({
      id: "sync-current-word",
      name: "Sync current word",
      callback: () => {
        void this.options.actions.syncCurrentWord();
      }
    });
    this.options.plugin.addCommand({
      id: "sync-all-dirty-words",
      name: "Sync all dirty words",
      callback: () => {
        void this.options.actions.syncAllDirtyWords();
      }
    });
    this.options.plugin.addCommand({
      id: "reconcile-root-entry",
      name: "Reconcile Root Entry",
      checkCallback: (checking) => {
        const file = this.options.getActiveMarkdownFile();
        if (!file || !this.options.isManagedRootEntry?.(file)) return false;
        if (!checking) void this.options.actions.reconcileRootEntry(file);
        return true;
      }
    });
    this.options.plugin.addCommand({
      id: "sync-current-reference-words",
      name: "Sync words referencing current Reference",
      checkCallback: (checking) => {
        const file = this.options.getActiveMarkdownFile();
        const canRun = !!file && this.options.isManagedReferenceFile(file);
        if (canRun && !checking) {
          void this.options.actions.syncCurrentReferenceWords();
        }
        return canRun;
      }
    });
    this.options.plugin.addCommand({
      id: "resync-aliases-for-current-word",
      name: "Resync aliases for current word",
      callback: () => {
        void this.options.actions.resyncAliasesForCurrentWord();
      }
    });
    this.options.plugin.addCommand({
      id: "delete-current-word-note-in-eudic",
      name: "Delete current word note in Eudic",
      callback: () => {
        void this.options.actions.deleteCurrentWordNoteInEudic();
      }
    });
    this.options.plugin.addCommand({
      id: "delete-typed-word-note-in-eudic",
      name: "Delete typed word note in Eudic",
      callback: () => {
        void this.options.actions.deleteTypedWordNoteInEudic();
      }
    });
    this.options.plugin.addCommand({
      id: "rebuild-reference-index",
      name: "Rebuild reference graph",
      callback: () => {
        void this.options.actions.rebuildReferenceIndexManually();
      }
    });
    this.options.plugin.addCommand({
      id: "repair-reference-metadata",
      name: "Repair All reference metadata",
      callback: () => {
        void this.options.actions.rebuildLegacyReferenceMetadata();
      }
    });
    this.options.plugin.addCommand({
      id: "repair-current-reference-metadata",
      name: "Repair current reference metadata",
      callback: () => {
        void this.options.actions.repairCurrentReferenceMetadata();
      }
    });
    this.options.plugin.addCommand({
      id: "refresh-eudic-studylists",
      name: "Refresh Eudic studylists",
      callback: () => {
        void this.options.actions.refreshEudicStudylists();
      }
    });
    this.options.plugin.addCommand({
      id: "pull-studylist-assignments-from-eudic",
      name: "Pull studylist assignments from Eudic",
      callback: () => {
        void this.options.actions.pullStudylistAssignmentsFromEudic();
      }
    });
    this.options.plugin.addCommand({
      id: "pull-current-word-studylist-assignment-from-eudic",
      name: "Pull current word studylist assignment from Eudic",
      callback: () => {
        void this.options.actions.pullCurrentWordStudylistAssignmentFromEudic();
      }
    });
    this.options.plugin.addCommand({
      id: "push-all-dirty-studylist-assignments-to-eudic",
      name: "Push all dirty studylist assignments to Eudic",
      callback: () => {
        void this.options.actions.pushAllDirtyStudylistAssignmentsToEudic();
      }
    });
    this.options.plugin.addCommand({
      id: "push-current-word-studylist-assignment-to-eudic",
      name: "Push current word studylist assignment to Eudic",
      callback: () => {
        void this.options.actions.pushCurrentWordStudylistAssignmentToEudic();
      }
    });
    this.options.plugin.addCommand({
      id: "rebuild-local-studylist-metadata",
      name: "Rebuild local studylist metadata",
      callback: () => {
        void this.options.actions.rebuildLocalStudylistMetadata();
      }
    });
    this.options.plugin.addCommand({
      id: "repair-studylist-names-ids-for-all-word-notes",
      name: "Repair studylist names/ids for all word notes",
      callback: () => {
        void this.options.actions.repairStudylistNamesIdsForAllWordNotes();
      }
    });
    this.options.plugin.addCommand({
      id: "copy-managed-url-for-current-note",
      name: "Copy managed URL for current note",
      callback: () => {
        void this.options.actions.copyManagedUrlForCurrentNote();
      }
    });
    this.options.plugin.addCommand({
      id: "format-current-eudic-note-bold-markers",
      name: "Format current Eudic note bold markers",
      callback: () => {
        void this.options.actions.formatCurrentEudicNoteBoldMarkers();
      }
    });
    this.options.plugin.addCommand({
      id: "format-all-eudic-note-bold-markers",
      name: "Format all Eudic word and reference notes bold markers",
      callback: () => {
        void this.options.actions.formatAllEudicNoteBoldMarkers();
      }
    });
    this.options.plugin.addCommand({
      id: "create-reference-from-selection",
      name: "Create reference from selection",
      callback: () => {
        void this.options.actions.createReferenceFromSelection();
      }
    });
    this.options.plugin.addCommand({
      id: "create-reference-from-current-paragraph",
      name: "Create reference from current paragraph",
      callback: () => {
        void this.options.actions.createReferenceFromCurrentParagraph();
      }
    });
    this.options.plugin.addCommand({
      id: "extract-pending-references-in-current-word",
      name: "Extract pending references in current word",
      callback: () => {
        void this.options.actions.extractPendingReferencesInCurrentWord();
      }
    });
    this.options.plugin.addCommand({
      id: "extract-current-eudic-block-to-reference",
      name: "Extract current Eudic block to reference",
      callback: () => {
        void this.options.actions.extractCurrentEudicBlockToReference();
      }
    });
    this.options.plugin.addCommand({
      id: "wrap-selection-as-eudic-block",
      name: "Wrap selection as Eudic block",
      callback: () => {
        void this.options.actions.wrapSelectionAsEudicBlock();
      }
    });
    this.options.plugin.addCommand({
      id: "insert-eudic-block",
      name: "Insert Eudic block",
      callback: () => {
        void this.options.actions.insertEudicBlock();
      }
    });
  }
  registerFileMenuAction() {
    this.options.plugin.registerEvent(
      this.options.app.workspace.on("file-menu", (menu, file) => {
        if (!isMarkdownFile(file)) {
          return;
        }
        if (this.options.syncService.canSyncFile(file)) {
          menu.addItem((item) => {
            const context = this.options.getDisplayWordContext(file);
            item.setTitle("Sync current word").setIcon(getStatusIcon(context?.effectiveStatus ?? "dirty")).onClick(() => {
              void this.options.actions.syncFile(file, { force: true, source: "manual" });
            });
          });
          return;
        }
        if (this.options.isManagedReferenceFile(file)) {
          menu.addItem((item) => {
            item.setTitle("Sync words referencing this Reference").setIcon("refresh-cw").onClick(() => {
              void this.options.actions.syncWordsReferencingReference(file);
            });
          });
        }
      })
    );
  }
};

// src/delete-note-modal.ts
var import_obsidian3 = require("obsidian");
var ConfirmDeleteEudicNoteModal = class extends import_obsidian3.Modal {
  constructor(app, title, messageLines, onResolve, confirmLabel, renderDetails) {
    super(app);
    this.title = title;
    this.messageLines = messageLines;
    this.onResolve = onResolve;
    this.confirmLabel = confirmLabel;
    this.renderDetails = renderDetails;
    this.resolved = false;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: this.title });
    for (const line of this.messageLines) {
      contentEl.createEl("p", { text: line });
    }
    this.renderDetails?.(contentEl);
    new import_obsidian3.Setting(contentEl).addButton(
      (button) => button.setButtonText("Cancel").onClick(() => {
        this.resolve(false);
        this.close();
      })
    ).addButton(
      (button) => button.setButtonText(this.confirmLabel).setWarning().onClick(() => {
        this.resolve(true);
        this.close();
      })
    );
  }
  onClose() {
    this.contentEl.empty();
    if (!this.resolved) {
      this.resolve(false);
    }
  }
  resolve(confirmed) {
    if (this.resolved) {
      return;
    }
    this.resolved = true;
    this.onResolve(confirmed);
  }
};
var DeleteTypedWordNoteModal = class extends import_obsidian3.Modal {
  constructor(app, languages, onResolve) {
    super(app);
    this.languages = languages;
    this.onResolve = onResolve;
    this.resolved = false;
    this.word = "";
    this.language = languages[0] ?? "en";
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: "Delete typed word note in Eudic" });
    new import_obsidian3.Setting(contentEl).setName("Word").setDesc("Delete the Eudic note for this word.").addText((text) => {
      text.setPlaceholder("played").onChange((value) => {
        this.word = value;
        submitButton.disabled = !this.canSubmit();
      });
      window.setTimeout(() => text.inputEl.focus(), 0);
    });
    new import_obsidian3.Setting(contentEl).setName("Language").setDesc("Choose the language used for the Eudic note lookup.").addDropdown((dropdown) => {
      for (const language of this.languages) {
        dropdown.addOption(language, language);
      }
      dropdown.setValue(this.language);
      dropdown.onChange((value) => {
        this.language = value;
      });
    });
    let submitButton;
    new import_obsidian3.Setting(contentEl).addButton(
      (button) => button.setButtonText("Cancel").onClick(() => {
        this.resolve(null);
        this.close();
      })
    ).addButton((button) => {
      button.setButtonText("Continue").setCta().onClick(() => {
        if (!this.canSubmit()) {
          return;
        }
        this.resolve({
          word: this.word.trim(),
          language: this.language
        });
        this.close();
      });
      submitButton = button.buttonEl;
      submitButton.disabled = true;
    });
  }
  onClose() {
    this.contentEl.empty();
    if (!this.resolved) {
      this.resolve(null);
    }
  }
  canSubmit() {
    return this.word.trim().length > 0;
  }
  resolve(result) {
    if (this.resolved) {
      return;
    }
    this.resolved = true;
    this.onResolve(result);
  }
};
function confirmDeleteEudicNote(app, title, messageLines, confirmLabel = "Delete") {
  return new Promise((resolve) => {
    const modal = new ConfirmDeleteEudicNoteModal(app, title, messageLines, resolve, confirmLabel);
    modal.open();
  });
}
function confirmEudicAction(app, title, messageLines, confirmLabel = "Continue", renderDetails) {
  return new Promise((resolve) => {
    const modal = new ConfirmDeleteEudicNoteModal(app, title, messageLines, resolve, confirmLabel, renderDetails);
    modal.open();
  });
}
function promptDeleteTypedWordNote(app, languages) {
  return new Promise((resolve) => {
    const modal = new DeleteTypedWordNoteModal(app, languages, resolve);
    modal.open();
  });
}

// src/studylist-sync-status.ts
var LEGACY_STUDYLIST_DIRTY_KEY = "eudic_studylist_dirty";
function readSyncStatusValue(value, fallback) {
  return value === "dirty" || value === "synced" ? value : fallback;
}
function readStudylistSyncStatus(frontmatter) {
  const explicitStatus = readSyncStatusValue(frontmatter[FRONTMATTER_KEYS.studylistSyncStatus], "synced");
  if (frontmatter[FRONTMATTER_KEYS.studylistSyncStatus] === "dirty" || frontmatter[FRONTMATTER_KEYS.studylistSyncStatus] === "synced") {
    return explicitStatus;
  }
  return frontmatter[LEGACY_STUDYLIST_DIRTY_KEY] === true ? "dirty" : "synced";
}
function normalizeStudylistSyncStatus(frontmatter) {
  const status = readStudylistSyncStatus(frontmatter);
  frontmatter[FRONTMATTER_KEYS.studylistSyncStatus] = status;
  delete frontmatter[LEGACY_STUDYLIST_DIRTY_KEY];
  return status;
}
function isStudylistSyncStatusNormalized(frontmatter) {
  const status = frontmatter[FRONTMATTER_KEYS.studylistSyncStatus];
  return (status === "dirty" || status === "synced") && !(LEGACY_STUDYLIST_DIRTY_KEY in frontmatter);
}
function shouldSkipEmptySyncedStudylistAssignment(ids, names, status) {
  return status === "synced" && ids.length === 0 && names.length === 0;
}

// src/word-body.ts
var EMPTY_WORD_BODY_SYNC_ERROR = "Word body is empty; skipped sync to avoid overwriting the Eudic note.";
function stripYamlFrontmatter(markdown) {
  const body = markdown.replace(/^\uFEFF/, "");
  if (!body.startsWith("---")) {
    return body;
  }
  return body.replace(/^---\s*\n[\s\S]*?\n---\s*\n?/, "");
}
function splitLines(markdown) {
  return markdown.replace(/\r\n?/g, "\n").split("\n");
}
function isVisualBlankLine(line) {
  return line.trim().length === 0;
}
function trimBoundaryBlankLines(markdownBody) {
  const lines = splitLines(markdownBody);
  let startIndex = 0;
  let endIndex = lines.length - 1;
  while (startIndex <= endIndex && isVisualBlankLine(lines[startIndex] ?? "")) {
    startIndex += 1;
  }
  while (endIndex >= startIndex && isVisualBlankLine(lines[endIndex] ?? "")) {
    endIndex -= 1;
  }
  if (startIndex > endIndex) {
    return "";
  }
  return lines.slice(startIndex, endIndex + 1).join("\n");
}
function prepareSyncBodyMarkdown(rawMarkdown) {
  return trimBoundaryBlankLines(stripYamlFrontmatter(rawMarkdown));
}

// src/note-metadata.ts
function getFrontmatter(app, file) {
  const frontmatter = app.metadataCache.getFileCache(file)?.frontmatter;
  if (!frontmatter || typeof frontmatter !== "object") {
    return {};
  }
  return frontmatter;
}
function isWordSyncExplicitlyDisabled(app, file) {
  const frontmatter = getFrontmatter(app, file);
  return isWordSyncDisabledFrontmatter(frontmatter);
}
function isWordSyncDisabledFrontmatter(frontmatter) {
  const syncEnabled = frontmatter[FRONTMATTER_KEYS.syncEudicEnabled];
  if (typeof syncEnabled === "boolean") {
    return !syncEnabled;
  }
  return frontmatter[FRONTMATTER_KEYS.eudicSync] === false;
}
function readNullableString(value) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
function readStringArray(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => typeof entry === "string").map((entry) => entry.trim()).filter(Boolean);
}
function getConfiguredWord(frontmatter, file) {
  return readNullableString(frontmatter[FRONTMATTER_KEYS.word]) ?? file.basename;
}
function normalizeAliasesValue(value, mainWord) {
  const rawAliases = typeof value === "string" ? [value] : readStringArray(value);
  const normalizedAliases = [];
  const seen = /* @__PURE__ */ new Set();
  const normalizedMainWord = mainWord.trim().toLocaleLowerCase();
  for (const alias of rawAliases) {
    const trimmedAlias = alias.trim();
    if (!trimmedAlias) {
      continue;
    }
    const dedupeKey = trimmedAlias.toLocaleLowerCase();
    if (!dedupeKey || dedupeKey === normalizedMainWord || seen.has(dedupeKey)) {
      continue;
    }
    seen.add(dedupeKey);
    normalizedAliases.push(trimmedAlias);
  }
  return normalizedAliases;
}
function getNormalizedAliases(frontmatter, file) {
  return normalizeAliasesValue(frontmatter[FRONTMATTER_KEYS.aliases], getConfiguredWord(frontmatter, file));
}
function readBodyStatus(frontmatter) {
  const rawStatus = readNullableString(frontmatter[FRONTMATTER_KEYS.syncStatus]);
  if (rawStatus === "synced") {
    return "synced";
  }
  if (rawStatus === "dirty" || rawStatus === "draft" || rawStatus === "syncing" || rawStatus === "error") {
    return "dirty";
  }
  if (rawStatus && SYNC_STATUSES.has(rawStatus)) {
    return rawStatus;
  }
  if (readNullableString(frontmatter[FRONTMATTER_KEYS.lastSyncedHash])) {
    return "synced";
  }
  return "dirty";
}
function readEffectiveStatus(frontmatter) {
  return readBodyStatus(frontmatter) === "dirty" || readStudylistSyncStatus(frontmatter) === "dirty" ? "dirty" : "synced";
}
function getWordNoteContext(app, pathScope, file) {
  if (!pathScope.isWordPath(file.path)) {
    return null;
  }
  const frontmatter = getFrontmatter(app, file);
  if (isWordSyncDisabledFrontmatter(frontmatter)) {
    return null;
  }
  const explicitLang = readNullableString(frontmatter[FRONTMATTER_KEYS.lang]);
  const storedStatus = readNullableString(frontmatter[FRONTMATTER_KEYS.syncStatus]);
  return {
    file,
    word: getConfiguredWord(frontmatter, file),
    lang: explicitLang,
    storedStatus,
    bodyStatus: readBodyStatus(frontmatter),
    studylistStatus: readStudylistSyncStatus(frontmatter),
    effectiveStatus: readEffectiveStatus(frontmatter),
    lastSyncedHash: readNullableString(frontmatter[FRONTMATTER_KEYS.lastSyncedHash]),
    syncedAt: readNullableString(frontmatter[FRONTMATTER_KEYS.syncedAt]),
    lastError: readNullableString(frontmatter[FRONTMATTER_KEYS.lastError])
  };
}

// src/eudic-link.ts
var EUDIC_PROTOCOL_ACTION = "eudic-sync";
function normalizeLookupKey(value) {
  return value.trim().toLocaleLowerCase();
}
function normalizePath(path) {
  return path.trim().replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/+/, "");
}
function fallbackRandomUuid() {
  const randomHex = () => Math.floor(Math.random() * 65536).toString(16).padStart(4, "0");
  return [
    `${randomHex()}${randomHex()}`,
    randomHex(),
    randomHex(),
    randomHex(),
    `${randomHex()}${randomHex()}${randomHex()}`
  ].join("-");
}
function encodeQuery(params) {
  return Object.entries(params).map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join("&");
}
function dedupeFilesByPath(files) {
  const filesByPath = /* @__PURE__ */ new Map();
  for (const file of files) {
    const normalizedPath = normalizePath(file.path);
    if (!filesByPath.has(normalizedPath)) {
      filesByPath.set(normalizedPath, file);
    }
  }
  return Array.from(filesByPath.values());
}
function getVaultScopedFiles(app, pathScope, kind) {
  return app.vault.getMarkdownFiles().filter((file) => kind === "word" ? pathScope.isWordPath(file.path) : pathScope.isReferencePath(file.path));
}
function getScopedFiles(app, pathScope, kind, scopedFiles) {
  if (scopedFiles) {
    return dedupeFilesByPath([...scopedFiles(kind), ...getVaultScopedFiles(app, pathScope, kind)]);
  }
  return getVaultScopedFiles(app, pathScope, kind);
}
function resolveWordFileByDirectPath(app, pathScope, word) {
  const trimmedWord = word.trim().replace(/\.md$/i, "");
  if (!trimmedWord || /[\\/]/.test(trimmedWord)) {
    return null;
  }
  const wordFolderPath = pathScope.getWordFolderPath();
  if (!wordFolderPath) {
    return null;
  }
  const candidatePath = normalizePath(`${wordFolderPath}/${trimmedWord}.md`);
  if (!pathScope.isWordPath(candidatePath)) {
    return null;
  }
  const file = app.vault.getFileByPath(candidatePath);
  if (!file || file.extension !== "md") {
    return null;
  }
  return file;
}
function createEudicLinkId(kind) {
  const prefix = kind === "word" ? "w" : "r";
  const uuid = globalThis.crypto?.randomUUID?.() ?? fallbackRandomUuid();
  return `${prefix}-${uuid}`;
}
function readEudicLinkId(frontmatter) {
  return readNullableString(frontmatter[FRONTMATTER_KEYS.eudicLinkId]);
}
function getScopedLinkKind(pathScope, path) {
  if (pathScope.isWordPath(path)) {
    return "word";
  }
  if (pathScope.isReferencePath(path)) {
    return "reference";
  }
  return null;
}
function buildEudicProtocolUrl(app, kind, id, fallbackName) {
  const params = {
    vault: app.vault.getName(),
    kind,
    id
  };
  if (fallbackName) {
    params[kind === "word" ? "word" : "name"] = fallbackName;
  }
  return `obsidian://${EUDIC_PROTOCOL_ACTION}?${encodeQuery(params)}`;
}
function findScopedFilesByLinkId(app, pathScope, kind, id, scopedFiles) {
  return getScopedFiles(app, pathScope, kind, scopedFiles).filter((file) => {
    const frontmatter = getFrontmatter(app, file);
    return readEudicLinkId(frontmatter) === id;
  });
}
function findScopedFilesByFallbackName(app, pathScope, kind, name, scopedFiles) {
  const targetKey = normalizeLookupKey(name);
  if (!targetKey) {
    return [];
  }
  return getScopedFiles(app, pathScope, kind, scopedFiles).filter((file) => {
    const frontmatter = getFrontmatter(app, file);
    const candidate = kind === "word" ? getConfiguredWord(frontmatter, file) : normalizePath(file.path).split("/").pop() ?? file.basename;
    const candidateName = kind === "reference" ? candidate.replace(/\.md$/i, "") : candidate;
    return normalizeLookupKey(candidateName) === targetKey;
  });
}
function assertUniqueScopedLinkId(app, pathScope, file, id, scopedFiles) {
  const kind = getScopedLinkKind(pathScope, file.path);
  if (!kind) {
    throw new Error(`File is outside the managed Word/Reference folders: ${file.path}`);
  }
  const matches = findScopedFilesByLinkId(app, pathScope, kind, id, scopedFiles);
  if (matches.length > 1) {
    throw new Error(`Duplicate eudic_link_id "${id}" found in ${kind} folder.`);
  }
  if (matches.length === 1 && normalizePath(matches[0].path) !== normalizePath(file.path)) {
    throw new Error(`eudic_link_id "${id}" in ${file.path} points to a different ${kind} note.`);
  }
  return kind;
}
function buildManagedFileProtocolUrl(app, pathScope, file, linkId, scopedFiles) {
  const kind = assertUniqueScopedLinkId(app, pathScope, file, linkId, scopedFiles);
  const frontmatter = getFrontmatter(app, file);
  const fallbackName = kind === "word" ? getConfiguredWord(frontmatter, file) : file.basename;
  return buildEudicProtocolUrl(app, kind, linkId, fallbackName);
}
function resolveManagedFileFromProtocol(app, pathScope, params, scopedFiles) {
  const requestedVault = readNullableString(params.vault);
  if (requestedVault && requestedVault !== app.vault.getName()) {
    return {
      file: null,
      error: `Vault mismatch: expected "${app.vault.getName()}", got "${requestedVault}".`
    };
  }
  const kindParam = readNullableString(params.kind);
  if (kindParam !== "word" && kindParam !== "reference") {
    return {
      file: null,
      error: "Invalid or missing managed link kind."
    };
  }
  const id = readNullableString(params.id);
  if (!id) {
    return {
      file: null,
      error: "Missing managed link id."
    };
  }
  const matches = findScopedFilesByLinkId(app, pathScope, kindParam, id, scopedFiles);
  if (matches.length === 1) {
    return { file: matches[0], error: null };
  }
  if (matches.length > 1) {
    return {
      file: null,
      error: `Duplicate eudic_link_id "${id}" found in ${kindParam} folder.`
    };
  }
  const fallbackName = kindParam === "word" ? readNullableString(params.word) : readNullableString(params.name);
  if (fallbackName) {
    const fallbackMatches = findScopedFilesByFallbackName(app, pathScope, kindParam, fallbackName, scopedFiles);
    if (fallbackMatches.length === 1) {
      return { file: fallbackMatches[0], error: null };
    }
    if (fallbackMatches.length > 1) {
      return {
        file: null,
        error: `Fallback lookup for "${fallbackName}" matched multiple ${kindParam} notes.`
      };
    }
    if (kindParam === "word") {
      const directFile = resolveWordFileByDirectPath(app, pathScope, fallbackName);
      if (directFile) {
        return { file: directFile, error: null };
      }
    }
  }
  return {
    file: null,
    error: fallbackName ? `No ${kindParam} note found for eudic_link_id "${id}" or fallback name "${fallbackName}".` : `No ${kindParam} note found for eudic_link_id "${id}".`
  };
}

// src/semantic-block-transform.ts
function normalizeLiteralStrings(values) {
  const seen = /* @__PURE__ */ new Set();
  const normalized = [];
  for (const value of values) {
    const trimmed = value.trim();
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    normalized.push(trimmed);
  }
  return normalized;
}
function normalizeWordKey(value) {
  return value.trim().toLocaleLowerCase();
}
function normalizeLinkTargets(targets) {
  const seen = /* @__PURE__ */ new Set();
  const normalized = [];
  for (const target of targets) {
    const normalizedWord = normalizeWordKey(target.word);
    const linkUrl = target.linkUrl.trim();
    if (!normalizedWord || !linkUrl || seen.has(normalizedWord)) {
      continue;
    }
    seen.add(normalizedWord);
    normalized.push({
      word: target.word,
      linkUrl,
      normalizedWord
    });
  }
  return normalized.sort((left, right) => right.normalizedWord.length - left.normalizedWord.length);
}
function matchesWordAt(markdown, index, normalizedWord) {
  const end = index + normalizedWord.length;
  return markdown.slice(index, end).toLocaleLowerCase() === normalizedWord;
}
function isPrefixWordMatch(markdown, index, normalizedWord, protectedRanges) {
  const end = index + normalizedWord.length;
  if (!matchesWordAt(markdown, index, normalizedWord)) {
    return false;
  }
  if (rangeOverlaps(protectedRanges, index, end)) {
    return false;
  }
  const previous = index > 0 ? markdown[index - 1] ?? "" : "";
  return !isWordCharacter(previous);
}
function findWordEnd(markdown, start) {
  let end = start;
  while (end < markdown.length && isWordCharacter(markdown[end] ?? "")) {
    end += 1;
  }
  return end;
}
function readMarkdownEmphasisMarker(markdown, index) {
  if (markdown.startsWith("**", index) || markdown.startsWith("__", index)) {
    return markdown.slice(index, index + 2);
  }
  return null;
}
function findPreviousRenderedCharacter(markdown, beforeIndex) {
  let cursor = beforeIndex - 1;
  while (cursor >= 0) {
    if (cursor > 0 && readMarkdownEmphasisMarker(markdown, cursor - 1)) {
      cursor -= 2;
      continue;
    }
    return markdown[cursor] ?? "";
  }
  return "";
}
function findNextRenderedCharacter(markdown, fromIndex) {
  let cursor = fromIndex;
  while (cursor < markdown.length) {
    const marker = readMarkdownEmphasisMarker(markdown, cursor);
    if (marker) {
      cursor += marker.length;
      continue;
    }
    return markdown[cursor] ?? "";
  }
  return "";
}
function hasMarkdownEmphasisMarker(markdown) {
  return markdown.includes("**") || markdown.includes("__");
}
function findTextAwareWholeWordMatch(markdown, index, normalizedWord, protectedRanges) {
  let cursor = index;
  let wordIndex = 0;
  let firstWordCharacterIndex = null;
  while (wordIndex < normalizedWord.length) {
    if (findContainingRange(protectedRanges, cursor)) {
      return null;
    }
    const marker = readMarkdownEmphasisMarker(markdown, cursor);
    if (marker) {
      cursor += marker.length;
      continue;
    }
    const current = markdown[cursor] ?? "";
    if (!current || current.toLocaleLowerCase() !== normalizedWord[wordIndex]) {
      return null;
    }
    firstWordCharacterIndex ??= cursor;
    cursor += 1;
    wordIndex += 1;
  }
  if (firstWordCharacterIndex === null) {
    return null;
  }
  while (cursor < markdown.length) {
    if (findContainingRange(protectedRanges, cursor)) {
      return null;
    }
    const marker = readMarkdownEmphasisMarker(markdown, cursor);
    if (!marker) {
      break;
    }
    cursor += marker.length;
  }
  const previous = findPreviousRenderedCharacter(markdown, index);
  const next = findNextRenderedCharacter(markdown, cursor);
  if (isWordCharacter(previous) || isWordCharacter(next)) {
    return null;
  }
  return {
    to: cursor,
    label: markdown.slice(index, cursor)
  };
}
function transformWordAutomation(markdown, linkTargets, normalizedWord, shouldLink, shouldBold) {
  if (!shouldLink && !shouldBold) {
    return markdown;
  }
  const protectedRanges = getProtectedRanges(markdown, {
    protectYamlFrontmatter: false,
    protectEudicBlockFences: false,
    protectMarkdownEmphasis: false
  });
  const boldProtectedRanges = getProtectedRanges(markdown, {
    protectYamlFrontmatter: false,
    protectEudicBlockFences: false,
    protectMarkdownEmphasis: true
  });
  let output = "";
  let index = 0;
  while (index < markdown.length) {
    const protectedRange = findContainingRange(protectedRanges, index);
    if (protectedRange) {
      output += markdown.slice(index, protectedRange.to);
      index = protectedRange.to;
      continue;
    }
    const matchedTarget = shouldLink ? linkTargets.map((target) => ({
      target,
      match: findTextAwareWholeWordMatch(markdown, index, target.normalizedWord, protectedRanges)
    })).find((candidate) => candidate.match) : void 0;
    if (matchedTarget) {
      const match = matchedTarget.match;
      const shouldBoldLabel = shouldBold && matchedTarget.target.normalizedWord === normalizedWord && !hasMarkdownEmphasisMarker(match.label);
      const label = shouldBoldLabel ? `**${match.label}**` : match.label;
      output += `[${label}](${matchedTarget.target.linkUrl})`;
      index = match.to;
      continue;
    }
    if (shouldBold && isPrefixWordMatch(markdown, index, normalizedWord, boldProtectedRanges)) {
      const wordEnd = findWordEnd(markdown, index + normalizedWord.length);
      const matchedText = markdown.slice(index, wordEnd);
      output += `**${matchedText}**`;
      index = wordEnd;
      continue;
    }
    output += markdown[index] ?? "";
    index += 1;
  }
  return output;
}
function transformMarkerBold(markdown, markers) {
  return formatBoldMarkersInMarkdownWithOptions(markdown, markers, {
    protectYamlFrontmatter: false,
    protectEudicBlockFences: false
  }).markdown;
}
function buildSemanticBlockTransformOptions(settings, boldWord, linkUrl, linkTargets) {
  const trimmedLinkUrl = linkUrl?.trim() ?? "";
  const normalizedLinkTargets = linkTargets ? normalizeLinkTargets(linkTargets) : trimmedLinkUrl ? normalizeLinkTargets([{ word: boldWord, linkUrl: trimmedLinkUrl }]) : [];
  return {
    boldWord,
    linkTargets: normalizedLinkTargets.map((target) => ({
      word: target.word,
      linkUrl: target.linkUrl
    })),
    enableWordBold: settings.enableSemanticBlockWordBold,
    wordBoldKinds: settings.semanticBlockWordBoldKinds,
    enableMarkerBold: settings.enableSemanticBlockMarkerBold,
    boldMarkers: settings.boldMarkers,
    enableWordLinks: settings.enableSemanticBlockWordLinks,
    wordLinkKinds: settings.semanticBlockWordLinkKinds
  };
}
function mergeSemanticBlockLinkTargets(primaryTarget, linkTargets) {
  const merged = [];
  if (primaryTarget?.linkUrl) {
    merged.push({
      word: primaryTarget.word,
      linkUrl: primaryTarget.linkUrl
    });
  }
  merged.push(...linkTargets);
  return normalizeLinkTargets(merged).map((target) => ({
    word: target.word,
    linkUrl: target.linkUrl
  }));
}
function buildWordSemanticBlockTransformOptions(settings, currentWordTarget) {
  return buildSemanticBlockTransformOptions(
    settings,
    currentWordTarget?.word ?? "",
    currentWordTarget?.linkUrl ?? null
  );
}
function buildReferenceSemanticBlockTransformOptions(settings, boldWord, linkTargets) {
  return buildSemanticBlockTransformOptions(settings, boldWord ?? "", null, linkTargets);
}
function transformSemanticBlockBody(kind, rawBody, options) {
  if (!options || kind === MORPHOLOGY_BLOCK_KIND) {
    return rawBody;
  }
  const normalizedWord = normalizeWordKey(options.boldWord);
  const linkTargets = normalizeLinkTargets(options.linkTargets);
  const normalizedKind = kind.trim();
  const linkKinds = normalizeLiteralStrings(options.wordLinkKinds);
  const boldKinds = normalizeLiteralStrings(options.wordBoldKinds);
  const shouldLink = options.enableWordLinks && linkTargets.length > 0 && linkKinds.includes(normalizedKind);
  const shouldBold = options.enableWordBold && !!normalizedWord && boldKinds.includes(normalizedKind);
  let transformedBody = transformWordAutomation(rawBody, linkTargets, normalizedWord, shouldLink, shouldBold);
  if (options.enableMarkerBold && options.boldMarkers.length > 0) {
    transformedBody = transformMarkerBold(transformedBody, options.boldMarkers);
  }
  return transformedBody;
}

// src/morphology-block.ts
var FIELD_LINE = /^(Prefix:|Root:|Base:|Suffix:|Mnemonic:|e\.g\.(?:[：:])?)(?=\s|$)/;
var PLAIN_HEADWORD = /^[\p{L}\p{M}][\p{L}\p{M}'’ -]*$/u;
function renderMorphologyBlockToMarkdown(rawBody) {
  const body = trimBoundaryBlankLines(rawBody);
  const lines = body.split("\n");
  const headword2 = lines[0]?.trim() ?? "";
  const title = `**${MORPHOLOGY_BLOCK_KIND}**`;
  if (!headword2) {
    return title;
  }
  const plainHeadword = PLAIN_HEADWORD.test(headword2);
  const output = [plainHeadword ? `${title} **${headword2}**` : title];
  for (const line of plainHeadword ? lines.slice(1) : lines) {
    const field = line.match(FIELD_LINE);
    if (field && output[output.length - 1] !== "") {
      output.push("");
    }
    output.push(field ? `**${field[0]}**${line.slice(field[0].length)}` : line);
  }
  return output.join("\n");
}

// src/eudic-block.ts
var EUDIC_BLOCK_LANGUAGE = "eudic-block";
var DEFAULT_EUDIC_BLOCK_KIND = "Cog.";
var EUDIC_BLOCK_KIND_PRESETS = [...DEFAULT_SEMANTIC_BLOCK_KIND_PRESETS];
var EMPTY_EUDIC_BLOCK_OPENING_LINE = `\`\`\` ${EUDIC_BLOCK_LANGUAGE} kind=`;
var EMPTY_EUDIC_BLOCK_MARKDOWN = `${EMPTY_EUDIC_BLOCK_OPENING_LINE}
\`\`\``;
function normalizeMarkdown(markdown) {
  return markdown.replace(/\r\n?/g, "\n");
}
function hasLeadingBlankLine(markdown) {
  const normalized = normalizeMarkdown(markdown);
  const firstLine = normalized.split("\n")[0] ?? "";
  return firstLine.trim().length === 0;
}
function escapeForRegex2(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function stripOptionalQuotes(value) {
  if (value.length >= 2) {
    const first = value[0];
    const last = value[value.length - 1];
    if (first === '"' && last === '"' || first === "'" && last === "'") {
      return value.slice(1, -1).trim();
    }
  }
  return value;
}
function getLineKindRemainder(line, kind) {
  const trimmed = line.trimStart();
  const markdownPrefix = `**${kind}**`;
  if (trimmed.toLowerCase().startsWith(markdownPrefix.toLowerCase())) {
    return trimmed.slice(markdownPrefix.length).replace(/^\s+/, "");
  }
  const htmlMatch = trimmed.match(
    new RegExp(`^<(?:b|strong)\\b[^>]*>${escapeForRegex2(kind)}<\\/(?:b|strong)>(?:\\s+|$)`, "i")
  );
  if (htmlMatch) {
    return trimmed.slice(htmlMatch[0].length);
  }
  if (trimmed.toLowerCase() === kind.toLowerCase()) {
    return "";
  }
  const plainMatch = trimmed.match(new RegExp(`^${escapeForRegex2(kind)}(?:\\s+|$)`, "i"));
  if (plainMatch) {
    return trimmed.slice(plainMatch[0].length);
  }
  return null;
}
function isListLine(line) {
  return /^\s*(?:[-*+]\s+|\d+\.\s+)/.test(line);
}
function separateListBlocksFromParagraphs(markdown) {
  const lines = normalizeMarkdown(markdown).split("\n");
  const output = [];
  for (const line of lines) {
    const previousLine = output[output.length - 1] ?? "";
    if (isListLine(line) && previousLine.trim() && !isListLine(previousLine)) {
      output.push("");
    }
    output.push(line);
  }
  return output.join("\n");
}
function buildOpeningFenceLine(fence) {
  return `${fence.indent}${fence.fenceToken} ${EUDIC_BLOCK_LANGUAGE} kind=${fence.kind}`;
}
function parseEudicBlockFenceLine(line) {
  const match = line.match(/^(\s*)(`{3,}|~{3,})\s*eudic-block(?:\s+(.*?))?\s*$/);
  if (!match) {
    return null;
  }
  const args = (match[3] ?? "").trim();
  const kindIndex = args.indexOf("kind=");
  if (kindIndex < 0) {
    return null;
  }
  const rawKind = stripOptionalQuotes(args.slice(kindIndex + 5).trim());
  if (!rawKind) {
    return null;
  }
  return {
    indent: match[1] ?? "",
    fenceToken: match[2] ?? "```",
    kind: rawKind
  };
}
function isClosingEudicBlockFenceLine2(line, fenceToken) {
  const escapedMarker = escapeForRegex2(fenceToken[0] ?? "`");
  const minimumLength = fenceToken.length;
  return new RegExp(`^\\s*${escapedMarker}{${minimumLength},}\\s*$`).test(line);
}
function renderEudicBlockToMarkdown(kind, rawBody, semanticOptions) {
  if (kind === MORPHOLOGY_BLOCK_KIND) {
    return renderMorphologyBlockToMarkdown(rawBody);
  }
  const transformedBody = semanticOptions ? transformSemanticBlockBody(kind, rawBody, semanticOptions) : rawBody;
  const stackedLayout = hasLeadingBlankLine(transformedBody);
  const normalizedBody = trimBoundaryBlankLines(normalizeMarkdown(transformedBody));
  if (!normalizedBody) {
    return `**${kind}**`;
  }
  const lines = normalizedBody.split("\n");
  const firstLine = lines[0] ?? "";
  const remainder = getLineKindRemainder(firstLine, kind);
  if (remainder !== null) {
    if (remainder.length === 0) {
      lines.shift();
    } else {
      lines[0] = remainder;
    }
  }
  const body = trimBoundaryBlankLines(lines.join("\n"));
  if (!body) {
    return `**${kind}**`;
  }
  const bodyLines = body.split("\n");
  if (stackedLayout || isListLine(bodyLines[0] ?? "")) {
    return separateListBlocksFromParagraphs(`**${kind}**
${body}`);
  }
  bodyLines[0] = `**${kind}** ${bodyLines[0] ?? ""}`;
  return separateListBlocksFromParagraphs(bodyLines.join("\n"));
}
function transformEudicBlocksToMarkdown(markdown, semanticOptions) {
  const normalizedMarkdown = normalizeMarkdown(markdown);
  if (!normalizedMarkdown.includes(EUDIC_BLOCK_LANGUAGE)) {
    return normalizedMarkdown;
  }
  const lines = normalizedMarkdown.split("\n");
  const output = [];
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const currentLine = lines[lineIndex] ?? "";
    const openingFence = parseEudicBlockFenceLine(currentLine);
    if (!openingFence) {
      output.push(currentLine);
      continue;
    }
    let closingLineIndex = null;
    for (let candidateIndex = lineIndex + 1; candidateIndex < lines.length; candidateIndex += 1) {
      if (isClosingEudicBlockFenceLine2(lines[candidateIndex] ?? "", openingFence.fenceToken)) {
        closingLineIndex = candidateIndex;
        break;
      }
    }
    if (closingLineIndex === null) {
      output.push(currentLine);
      continue;
    }
    const body = lines.slice(lineIndex + 1, closingLineIndex).join("\n");
    output.push(renderEudicBlockToMarkdown(openingFence.kind, body, semanticOptions));
    lineIndex = closingLineIndex;
  }
  return output.join("\n");
}
function findEudicBlockFenceForBody(markdown, rawBody) {
  const normalizedTargetBody = normalizeMarkdown(rawBody);
  const targetBody = trimBoundaryBlankLines(normalizeMarkdown(rawBody));
  const blocks = findEudicBlockMatches(markdown);
  for (const block of blocks) {
    if (normalizeMarkdown(block.body) === normalizedTargetBody) {
      return block;
    }
  }
  for (const block of blocks) {
    if (trimBoundaryBlankLines(block.body) === targetBody) {
      return block;
    }
  }
  return blocks.length === 1 ? blocks[0] : null;
}
function buildEudicBlock(kind, body, fenceToken = "```") {
  const normalizedBody = normalizeMarkdown(body);
  const openingLine = buildOpeningFenceLine({
    indent: "",
    fenceToken,
    kind
  });
  const closingLine = fenceToken;
  if (!normalizedBody) {
    return `${openingLine}
${closingLine}`;
  }
  return `${openingLine}
${normalizedBody}${normalizedBody.endsWith("\n") ? "" : "\n"}${closingLine}`;
}
function buildEmptyEudicBlockInsertion(cursor, currentLine) {
  let from = cursor;
  let to = cursor;
  let insertText = EMPTY_EUDIC_BLOCK_MARKDOWN;
  let openingLine = cursor.line;
  if (currentLine.trim().length === 0) {
    from = { line: cursor.line, ch: 0 };
    to = { line: cursor.line, ch: currentLine.length };
  } else {
    const beforeCursor = currentLine.slice(0, cursor.ch);
    const afterCursor = currentLine.slice(cursor.ch);
    const needsLeadingNewline = beforeCursor.trim().length > 0;
    const needsTrailingNewline = afterCursor.trim().length > 0;
    insertText = `${needsLeadingNewline ? "\n" : ""}${EMPTY_EUDIC_BLOCK_MARKDOWN}${needsTrailingNewline ? "\n" : ""}`;
    openingLine = cursor.line + (needsLeadingNewline ? 1 : 0);
  }
  return {
    insertText,
    from,
    to,
    cursor: { line: openingLine, ch: EMPTY_EUDIC_BLOCK_OPENING_LINE.length }
  };
}
function findEudicBlockAtLine(markdown, targetLine) {
  const lines = normalizeMarkdown(markdown).split("\n");
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const currentLine = lines[lineIndex] ?? "";
    const openingFence = parseEudicBlockFenceLine(currentLine);
    if (!openingFence) {
      continue;
    }
    let closingLine = null;
    for (let candidateIndex = lineIndex + 1; candidateIndex < lines.length; candidateIndex += 1) {
      if (isClosingEudicBlockFenceLine2(lines[candidateIndex] ?? "", openingFence.fenceToken)) {
        closingLine = candidateIndex;
        break;
      }
    }
    const blockEndLine = closingLine ?? lines.length - 1;
    if (targetLine >= lineIndex && targetLine <= blockEndLine) {
      return {
        ...openingFence,
        openingLine: lineIndex,
        closingLine
      };
    }
    lineIndex = blockEndLine;
  }
  return null;
}
function findEudicBlockMatches(markdown) {
  const lines = normalizeMarkdown(markdown).split("\n");
  const blocks = [];
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const currentLine = lines[lineIndex] ?? "";
    const openingFence = parseEudicBlockFenceLine(currentLine);
    if (!openingFence) {
      const literalFence = currentLine.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
      if (literalFence) {
        do {
          lineIndex += 1;
        } while (lineIndex < lines.length && !isClosingEudicBlockFenceLine2(lines[lineIndex] ?? "", literalFence));
      }
      continue;
    }
    let closingLineIndex = null;
    for (let candidateIndex = lineIndex + 1; candidateIndex < lines.length; candidateIndex += 1) {
      if (isClosingEudicBlockFenceLine2(lines[candidateIndex] ?? "", openingFence.fenceToken)) {
        closingLineIndex = candidateIndex;
        break;
      }
    }
    if (closingLineIndex === null) {
      continue;
    }
    blocks.push({
      ...openingFence,
      openingLine: lineIndex,
      closingLine: closingLineIndex,
      body: lines.slice(lineIndex + 1, closingLineIndex).join("\n")
    });
    lineIndex = closingLineIndex;
  }
  return blocks;
}
function replaceEudicBlockKindInFenceLine(line, nextKind) {
  const parsed = parseEudicBlockFenceLine(line);
  if (!parsed) {
    return line;
  }
  return buildOpeningFenceLine({
    indent: parsed.indent,
    fenceToken: parsed.fenceToken,
    kind: nextKind
  });
}
function extractLeadingPresetKindFromBody(body, presetKinds) {
  const lines = normalizeMarkdown(body).split("\n");
  const firstContentLineIndex = lines.findIndex((line) => line.trim().length > 0);
  if (firstContentLineIndex < 0) {
    return {
      kind: null,
      body
    };
  }
  const firstContentLine = lines[firstContentLineIndex] ?? "";
  for (const presetKind of normalizePresetKinds(presetKinds)) {
    const remainder = getLineKindRemainder(firstContentLine, presetKind);
    if (remainder === null) {
      continue;
    }
    if (remainder.length === 0) {
      lines.splice(firstContentLineIndex, 1);
    } else {
      lines[firstContentLineIndex] = `${firstContentLine.match(/^\s*/)?.[0] ?? ""}${remainder}`;
    }
    return {
      kind: presetKind,
      body: lines.join("\n")
    };
  }
  return {
    kind: null,
    body
  };
}
function normalizeEudicBlockKindsFromBody(markdown, presetKinds) {
  const normalizedMarkdown = normalizeMarkdown(markdown);
  if (!normalizedMarkdown.includes(EUDIC_BLOCK_LANGUAGE)) {
    return {
      markdown,
      changed: false,
      normalizedCount: 0
    };
  }
  const lines = normalizedMarkdown.split("\n");
  const output = [];
  let changed = false;
  let normalizedCount = 0;
  const inferredKinds = presetKinds.filter((kind) => kind.trim() !== MORPHOLOGY_BLOCK_KIND);
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const currentLine = lines[lineIndex] ?? "";
    const openingFence = parseEudicBlockFenceLine(currentLine);
    if (!openingFence) {
      output.push(currentLine);
      continue;
    }
    let closingLineIndex = null;
    for (let candidateIndex = lineIndex + 1; candidateIndex < lines.length; candidateIndex += 1) {
      if (isClosingEudicBlockFenceLine2(lines[candidateIndex] ?? "", openingFence.fenceToken)) {
        closingLineIndex = candidateIndex;
        break;
      }
    }
    if (closingLineIndex === null) {
      output.push(currentLine);
      continue;
    }
    if (openingFence.kind === MORPHOLOGY_BLOCK_KIND) {
      output.push(...lines.slice(lineIndex, closingLineIndex + 1));
      lineIndex = closingLineIndex;
      continue;
    }
    const rawBody = lines.slice(lineIndex + 1, closingLineIndex).join("\n");
    const extracted = extractLeadingPresetKindFromBody(rawBody, inferredKinds);
    if (!extracted.kind) {
      output.push(currentLine, ...lines.slice(lineIndex + 1, closingLineIndex + 1));
      lineIndex = closingLineIndex;
      continue;
    }
    const nextOpeningLine = replaceEudicBlockKindInFenceLine(currentLine, extracted.kind);
    const nextBodyLines = extracted.body.length > 0 ? extracted.body.split("\n") : [];
    output.push(nextOpeningLine, ...nextBodyLines, lines[closingLineIndex] ?? "");
    if (nextOpeningLine !== currentLine || extracted.body !== rawBody) {
      changed = true;
      normalizedCount += 1;
    }
    lineIndex = closingLineIndex;
  }
  return {
    markdown: output.join("\n"),
    changed,
    normalizedCount
  };
}
function normalizePresetKinds(presetKinds) {
  const seen = /* @__PURE__ */ new Set();
  const normalized = [];
  for (const presetKind of presetKinds) {
    const trimmed = presetKind.trim();
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    normalized.push(trimmed);
  }
  return normalized.sort((left, right) => right.length - left.length || left.localeCompare(right));
}
function extractLeadingPresetKindFromList(markdown, presetKinds) {
  const normalized = trimBoundaryBlankLines(normalizeMarkdown(markdown));
  if (!normalized) {
    return {
      kind: null,
      markdown: ""
    };
  }
  const lines = normalized.split("\n");
  const firstContentLineIndex = lines.findIndex((line) => line.trim().length > 0);
  if (firstContentLineIndex < 0) {
    return {
      kind: null,
      markdown: normalized
    };
  }
  const firstContentLine = lines[firstContentLineIndex] ?? "";
  for (const presetKind of normalizePresetKinds(presetKinds)) {
    const remainder = getLineKindRemainder(firstContentLine, presetKind);
    if (remainder === null) {
      continue;
    }
    if (remainder.length === 0) {
      lines.splice(firstContentLineIndex, 1);
    } else {
      lines[firstContentLineIndex] = remainder;
    }
    return {
      kind: presetKind,
      markdown: trimBoundaryBlankLines(lines.join("\n"))
    };
  }
  return {
    kind: null,
    markdown: normalized
  };
}

// src/reference-note-service.ts
var import_obsidian4 = require("obsidian");

// src/reference-links.ts
var EMBED_PATTERN = /!\[\[([^[\]]+)\]\]/g;
function uniquePreservingOrder(values) {
  const seen = /* @__PURE__ */ new Set();
  const ordered = [];
  for (const value of values) {
    if (seen.has(value)) {
      continue;
    }
    seen.add(value);
    ordered.push(value);
  }
  return ordered;
}
function normalizeReferenceLinkPath(path) {
  return path.trim().replace(/\\/g, "/").replace(/\/+/g, "/");
}
function extractLinkpath(reference) {
  const trimmed = reference.trim();
  const wikiMatch = trimmed.match(/^\[\[([^\]]+)\]\]$/);
  const inner = wikiMatch ? wikiMatch[1] : trimmed;
  const beforeAlias = inner.split("|")[0]?.trim() ?? inner;
  const beforeSubpath = beforeAlias.split("#")[0]?.trim() ?? beforeAlias;
  return beforeSubpath;
}
function resolveManagedReferencePath(app, pathScope, sourcePath, linkpath) {
  if (!linkpath) {
    return null;
  }
  const destination = app.metadataCache.getFirstLinkpathDest(linkpath, sourcePath);
  if (destination?.extension === "md" && pathScope.isReferencePath(destination.path)) {
    return destination.path;
  }
  const normalizedStem = linkpath.replace(/\.md$/i, "").replace(/^\/+|\/+$/g, "");
  const referenceFolderPath = pathScope.getPrimaryReferenceFolderPath();
  if (referenceFolderPath && normalizedStem && !normalizedStem.includes("/")) {
    const basenameCandidate = normalizeReferenceLinkPath(`${referenceFolderPath}/${normalizedStem}.md`);
    const basenameCandidateFile = app.vault.getFileByPath(basenameCandidate);
    if (basenameCandidateFile?.extension === "md" && pathScope.isReferencePath(basenameCandidateFile.path)) {
      return basenameCandidateFile.path;
    }
    const basenameMatches = app.vault.getMarkdownFiles().filter((file) => pathScope.isReferencePath(file.path) && file.basename === normalizedStem);
    if (basenameMatches.length === 1) {
      return basenameMatches[0]?.path ?? null;
    }
  }
  const fallbackStemPath = pathScope.resolveStoredReferenceStemToVaultPath(linkpath);
  if (!fallbackStemPath) {
    return null;
  }
  const fallbackFile = app.vault.getFileByPath(`${fallbackStemPath}.md`);
  if (!fallbackFile || !pathScope.isReferencePath(fallbackFile.path)) {
    return null;
  }
  return fallbackFile.path;
}
function resolveManagedReferencePaths(app, pathScope, file, markdown) {
  const resolvedPaths = [];
  for (const { linkpath } of extractReferenceEmbedReferences(markdown)) {
    const resolvedPath = resolveManagedReferencePath(app, pathScope, file.path, linkpath);
    if (!resolvedPath) {
      continue;
    }
    resolvedPaths.push(resolvedPath);
  }
  return uniquePreservingOrder(resolvedPaths);
}
function extractReferenceEmbedReferences(markdown) {
  const body = stripYamlFrontmatter(markdown);
  const refs = [];
  for (const match of body.matchAll(EMBED_PATTERN)) {
    const rawTarget = match[1] ?? "";
    refs.push({
      rawTarget,
      linkpath: extractLinkpath(rawTarget)
    });
  }
  return refs;
}
function toStoredReferenceRef(pathScope, referencePath) {
  return pathScope.toStoredReferenceMarkdownStem(referencePath);
}
function toStoredReferenceRefs(pathScope, referencePaths) {
  const storedRefs = [];
  for (const referencePath of referencePaths) {
    const storedRef = toStoredReferenceRef(pathScope, referencePath);
    if (!storedRef) {
      continue;
    }
    storedRefs.push(storedRef);
  }
  return uniquePreservingOrder(storedRefs);
}
function buildReferenceAnchorName(stem) {
  return `${stem}-main`;
}
function buildReferenceBlockAnchor(stem) {
  return `^${buildReferenceAnchorName(stem)}`;
}
function buildReferenceEmbed(storedRef) {
  const stem = storedRef.split("/").pop() ?? storedRef;
  return `![[${storedRef}#${buildReferenceBlockAnchor(stem)}]]`;
}
function stringArraysEqual(left, right) {
  if (left.length !== right.length) {
    return false;
  }
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return false;
    }
  }
  return true;
}

// src/reference-properties.ts
function getReferenceType(frontmatter) {
  const explicitType = frontmatter[FRONTMATTER_KEYS.referenceType];
  if (explicitType !== void 0) {
    return explicitType === "block" || explicitType === "root" || explicitType === "affix" ? explicitType : null;
  }
  const legacyType = frontmatter.type;
  return legacyType === "root" || legacyType === "affix" ? legacyType : "block";
}
function needsReferenceTypeBackfill(frontmatter) {
  if (frontmatter[FRONTMATTER_KEYS.referenceType] !== void 0) {
    return false;
  }
  const type = getReferenceType(frontmatter);
  return type === "root" || type === "affix";
}
function ensureReferenceProperties(frontmatter, fallbackLinkId) {
  const existingLinkId = readEudicLinkId(frontmatter);
  const linkId = existingLinkId ?? fallbackLinkId ?? createEudicLinkId("reference");
  if (!existingLinkId) {
    frontmatter[FRONTMATTER_KEYS.eudicLinkId] = linkId;
  }
  if (needsReferenceTypeBackfill(frontmatter)) {
    frontmatter[FRONTMATTER_KEYS.referenceType] = getReferenceType(frontmatter);
  }
  return linkId;
}
function prependReferenceFrontmatter(markdown, linkId, type) {
  const body = markdown.replace(/^\uFEFF/, "");
  const properties = [`${FRONTMATTER_KEYS.eudicLinkId}: ${linkId}`];
  if (type) {
    properties.push(`${FRONTMATTER_KEYS.referenceType}: ${type}`);
  }
  const frontmatter = ["---", ...properties, "---"].join("\n");
  return body.trim() ? `${frontmatter}

${body}` : `${frontmatter}
`;
}

// src/reference-note-service.ts
var GENERATED_REFERENCE_PREFIX = "ref";
var GENERATED_REFERENCE_SUFFIX_ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";
var GENERATED_REFERENCE_SUFFIX_SPACE = GENERATED_REFERENCE_SUFFIX_ALPHABET.length * GENERATED_REFERENCE_SUFFIX_ALPHABET.length;
var PENDING_REFERENCE_FENCES = /* @__PURE__ */ new Set(["```eudic-reference", "```eudic-example"]);
function pad2(value) {
  return String(value).padStart(2, "0");
}
function formatTimestampStem(date) {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());
  return `${year}${month}${day}${hours}${minutes}${seconds}`;
}
function randomReferenceSuffix() {
  const alphabet = GENERATED_REFERENCE_SUFFIX_ALPHABET;
  return alphabet[Math.floor(Math.random() * alphabet.length)] + alphabet[Math.floor(Math.random() * alphabet.length)];
}
function normalizeReferenceText(rawText) {
  return rawText.replace(/\r\n?/g, "\n").trim();
}
function isBlankLine(line) {
  return line.trim().length === 0;
}
function isFenceLine(line) {
  return /^\s*(?:`{3,}|~{3,})/.test(line);
}
function isPendingReferenceFence(line) {
  return PENDING_REFERENCE_FENCES.has(line.trim());
}
function getTouchedEndLine(from, to) {
  if (to.ch === 0 && to.line > from.line) {
    return to.line - 1;
  }
  return to.line;
}
function getFrontmatterEndLine(lines) {
  if (lines[0]?.trim() !== "---") {
    return null;
  }
  for (let lineIndex = 1; lineIndex < lines.length; lineIndex += 1) {
    if (lines[lineIndex]?.trim() === "---") {
      return lineIndex;
    }
  }
  return lines.length - 1;
}
function getFenceRanges(lines) {
  const fenceRanges = [];
  let activeGenericFenceStart = null;
  let activeGenericFenceMarker = null;
  let activeEudicBlockFence = null;
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const currentLine = lines[lineIndex] ?? "";
    const fenceMatch = currentLine.match(/^\s*(```+|~~~+)/);
    if (activeGenericFenceStart !== null) {
      if (fenceMatch && activeGenericFenceMarker === fenceMatch[1][0]) {
        fenceRanges.push({ start: activeGenericFenceStart, end: lineIndex });
        activeGenericFenceStart = null;
        activeGenericFenceMarker = null;
      }
      continue;
    }
    if (activeEudicBlockFence) {
      if (isClosingEudicBlockFenceLine2(currentLine, activeEudicBlockFence.fenceToken)) {
        if (activeEudicBlockFence.morphology) {
          let anchorLine = lineIndex + 1;
          while (anchorLine < lines.length && isBlankLine(lines[anchorLine] ?? "")) {
            anchorLine += 1;
          }
          const hasAnchor = /^\s*\^[A-Za-z0-9][A-Za-z0-9_-]*\s*$/.test(lines[anchorLine] ?? "");
          fenceRanges.push({
            start: activeEudicBlockFence.openingLine,
            end: hasAnchor ? anchorLine : lineIndex,
            morphology: true
          });
        } else {
          fenceRanges.push({ start: lineIndex, end: lineIndex });
        }
        activeEudicBlockFence = null;
      }
      continue;
    }
    const eudicBlockFence = parseEudicBlockFenceLine(currentLine);
    if (eudicBlockFence) {
      fenceRanges.push({ start: lineIndex, end: lineIndex });
      activeEudicBlockFence = {
        openingLine: lineIndex,
        fenceToken: eudicBlockFence.fenceToken,
        morphology: eudicBlockFence.kind === MORPHOLOGY_BLOCK_KIND
      };
      continue;
    }
    if (!fenceMatch) {
      continue;
    }
    activeGenericFenceStart = lineIndex;
    activeGenericFenceMarker = fenceMatch[1][0];
  }
  if (activeGenericFenceStart !== null) {
    fenceRanges.push({ start: activeGenericFenceStart, end: lines.length - 1 });
  }
  if (activeEudicBlockFence) {
    if (activeEudicBlockFence.morphology) {
      fenceRanges.push({ start: activeEudicBlockFence.openingLine, end: lines.length - 1, morphology: true });
    }
  }
  return fenceRanges;
}
function rangeTouchesAnyLine(lineStart, lineEnd, ranges) {
  return ranges.some((range) => lineStart <= range.end && lineEnd >= range.start);
}
function getStandaloneFencedBlockClosingLine(lines, lastContentLine) {
  const openingMatch = (lines[0] ?? "").match(/^\s*(`{3,}|~{3,})/);
  if (!openingMatch) {
    return null;
  }
  const fenceToken = openingMatch[1];
  const fenceCharacter = fenceToken[0] ?? "`";
  const closingPattern = new RegExp(`^\\s*${fenceCharacter.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}{${fenceToken.length},}\\s*$`);
  for (let lineIndex = 1; lineIndex <= lastContentLine; lineIndex += 1) {
    if (!closingPattern.test(lines[lineIndex] ?? "")) {
      continue;
    }
    return lineIndex === lastContentLine ? lineIndex : null;
  }
  return null;
}
function createReferenceFileContent(rawText, stem) {
  const normalizedText = normalizeReferenceText(rawText);
  if (!normalizedText) {
    throw new Error("Reference text is empty.");
  }
  const lines = normalizedText.split("\n");
  let lastContentLine = lines.length - 1;
  while (lastContentLine >= 0 && !lines[lastContentLine]?.trim()) {
    lastContentLine -= 1;
  }
  if (lastContentLine < 0) {
    throw new Error("Reference text is empty.");
  }
  const anchorName = buildReferenceAnchorName(stem);
  const standaloneFenceClosingLine = getStandaloneFencedBlockClosingLine(lines, lastContentLine);
  if (standaloneFenceClosingLine !== null) {
    lines.splice(standaloneFenceClosingLine + 1, 0, `^${anchorName}`);
    return `${lines.join("\n")}
`;
  }
  lines[lastContentLine] = `${lines[lastContentLine].replace(/\s+$/, "")} ^${anchorName}`;
  return `${lines.join("\n")}
`;
}
function getPendingReferenceBlocks(markdown) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  if (!lines.some(isPendingReferenceFence)) {
    return blocks;
  }
  const morphologyRanges = getFenceRanges(lines).filter((range) => range.morphology);
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    if (!isPendingReferenceFence(lines[lineIndex] ?? "") || rangeTouchesAnyLine(lineIndex, lineIndex, morphologyRanges)) {
      continue;
    }
    let closingLineIndex = null;
    for (let candidateIndex = lineIndex + 1; candidateIndex < lines.length; candidateIndex += 1) {
      if ((lines[candidateIndex] ?? "").trim() === "```") {
        closingLineIndex = candidateIndex;
        break;
      }
    }
    if (closingLineIndex === null) {
      continue;
    }
    const to = closingLineIndex < lines.length - 1 ? { line: closingLineIndex + 1, ch: 0 } : { line: closingLineIndex, ch: (lines[closingLineIndex] ?? "").length };
    blocks.push({
      content: lines.slice(lineIndex + 1, closingLineIndex).join("\n"),
      from: { line: lineIndex, ch: 0 },
      to
    });
    lineIndex = closingLineIndex;
  }
  return blocks;
}
function hasPendingReferenceBlocks(markdown) {
  return getPendingReferenceBlocks(markdown).length > 0;
}
var ReferenceNoteService = class {
  constructor(app, pathScope) {
    this.app = app;
    this.pathScope = pathScope;
  }
  async createReferenceFromSelection(view) {
    this.requireMarkdownFile(view.file);
    const editor = view.editor;
    if (!editor.somethingSelected()) {
      throw new Error("Select reference text first.");
    }
    const from = editor.getCursor("from");
    const to = editor.getCursor("to");
    const selectedText = editor.getSelection();
    this.assertReplaceRangeAllowed(editor.getValue(), from, to);
    const createdReference = await this.createReference(selectedText);
    editor.replaceRange(createdReference.embed, from, to, "eudic-sync");
    editor.focus();
    return {
      changed: true,
      createdCount: 1,
      createdRefs: [createdReference.storedRef]
    };
  }
  async createReferenceFromCurrentParagraph(view) {
    this.requireMarkdownFile(view.file);
    const editor = view.editor;
    const markdown = editor.getValue();
    const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
    const cursor = editor.getCursor();
    this.assertSingleCursorAllowed(lines, cursor.line);
    const paragraphRange = this.getParagraphRange(lines, cursor.line);
    this.assertReplaceRangeAllowed(markdown, paragraphRange.from, paragraphRange.to);
    const paragraphText = editor.getRange(paragraphRange.from, paragraphRange.to);
    const createdReference = await this.createReference(paragraphText);
    editor.replaceRange(createdReference.embed, paragraphRange.from, paragraphRange.to, "eudic-sync");
    editor.focus();
    return {
      changed: true,
      createdCount: 1,
      createdRefs: [createdReference.storedRef]
    };
  }
  async extractPendingReferences(view) {
    this.requireMarkdownFile(view.file);
    const editor = view.editor;
    const pendingBlocks = getPendingReferenceBlocks(editor.getValue());
    if (pendingBlocks.length === 0) {
      return {
        changed: false,
        createdCount: 0,
        createdRefs: []
      };
    }
    const createdRefs = [];
    for (let blockIndex = pendingBlocks.length - 1; blockIndex >= 0; blockIndex -= 1) {
      const block = pendingBlocks[blockIndex];
      const createdReference = await this.createReference(block.content);
      editor.replaceRange(createdReference.embed, block.from, block.to, "eudic-sync");
      createdRefs.unshift(createdReference.storedRef);
    }
    editor.focus();
    return {
      changed: true,
      createdCount: createdRefs.length,
      createdRefs
    };
  }
  async extractCurrentEudicBlockToReference(view) {
    this.requireMarkdownFile(view.file);
    const editor = view.editor;
    const block = findEudicBlockAtLine(editor.getValue(), editor.getCursor().line);
    if (!block) {
      throw new Error("Place the cursor inside an eudic-block first.");
    }
    if (block.kind === MORPHOLOGY_BLOCK_KIND) {
      throw new Error("Keep Morph. in its source note. Embed its block ID to reuse it.");
    }
    if (block.closingLine === null) {
      throw new Error("Complete the current eudic-block closing fence first.");
    }
    const from = { line: block.openingLine, ch: 0 };
    const to = { line: block.closingLine, ch: editor.getLine(block.closingLine).length };
    const blockMarkdown2 = editor.getRange(from, to);
    const createdReference = await this.createReference(blockMarkdown2);
    editor.replaceRange(createdReference.embed, from, to, "eudic-sync");
    editor.focus();
    return {
      changed: true,
      createdCount: 1,
      createdRefs: [createdReference.storedRef]
    };
  }
  requireMarkdownFile(file) {
    if (!(file instanceof import_obsidian4.TFile) || file.extension !== "md") {
      throw new Error("Open a Markdown word note first.");
    }
    return file;
  }
  assertReplaceRangeAllowed(markdown, from, to) {
    const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
    const touchedEndLine = getTouchedEndLine(from, to);
    const frontmatterEndLine = getFrontmatterEndLine(lines);
    if (frontmatterEndLine !== null && from.line <= frontmatterEndLine) {
      throw new Error("Do not create references from frontmatter.");
    }
    const fenceRanges = getFenceRanges(lines);
    if (rangeTouchesAnyLine(from.line, touchedEndLine, fenceRanges.filter((range) => range.morphology))) {
      throw new Error("Keep Morph. and its block ID in the source note.");
    }
    if (rangeTouchesAnyLine(from.line, touchedEndLine, fenceRanges)) {
      throw new Error("Do not create references from inside an existing code fence.");
    }
    if (!editorRangeHasMeaningfulText(lines, from, to)) {
      throw new Error("The selected reference text is empty.");
    }
  }
  assertSingleCursorAllowed(lines, lineIndex) {
    const frontmatterEndLine = getFrontmatterEndLine(lines);
    if (frontmatterEndLine !== null && lineIndex <= frontmatterEndLine) {
      throw new Error("Move the cursor out of frontmatter first.");
    }
    const fenceRanges = getFenceRanges(lines);
    if (rangeTouchesAnyLine(lineIndex, lineIndex, fenceRanges.filter((range) => range.morphology))) {
      throw new Error("Keep Morph. and its block ID in the source note.");
    }
    if (rangeTouchesAnyLine(lineIndex, lineIndex, fenceRanges)) {
      throw new Error("Move the cursor out of an existing code fence first.");
    }
  }
  getParagraphRange(lines, lineIndex) {
    const currentLine = lines[lineIndex] ?? "";
    if (isBlankLine(currentLine)) {
      throw new Error("Place the cursor on a non-empty reference paragraph first.");
    }
    let startLine = lineIndex;
    while (startLine > 0) {
      const previousLine = lines[startLine - 1] ?? "";
      if (isBlankLine(previousLine) || isFenceLine(previousLine)) {
        break;
      }
      startLine -= 1;
    }
    let endLine = lineIndex;
    while (endLine < lines.length - 1) {
      const nextLine = lines[endLine + 1] ?? "";
      if (isBlankLine(nextLine) || isFenceLine(nextLine)) {
        break;
      }
      endLine += 1;
    }
    return {
      from: { line: startLine, ch: 0 },
      to: { line: endLine, ch: (lines[endLine] ?? "").length }
    };
  }
  async createReference(rawText) {
    const referenceRoot = this.pathScope.getPrimaryReferenceFolderPath();
    if (!referenceRoot) {
      throw new Error("No reference folder is configured.");
    }
    const referenceFolderPath = referenceRoot === "Vocabulary/References" ? `${referenceRoot}/Blocks` : referenceRoot;
    await this.ensureFolderPath(referenceFolderPath);
    let stem = "";
    let referenceFilePath = "";
    for (; ; ) {
      const timestamp = formatTimestampStem(/* @__PURE__ */ new Date());
      const triedSuffixes = /* @__PURE__ */ new Set();
      while (triedSuffixes.size < GENERATED_REFERENCE_SUFFIX_SPACE) {
        const suffix = randomReferenceSuffix();
        if (triedSuffixes.has(suffix)) {
          continue;
        }
        triedSuffixes.add(suffix);
        const candidateStem = `${GENERATED_REFERENCE_PREFIX}-${timestamp}-${suffix}`;
        const candidatePath = (0, import_obsidian4.normalizePath)(`${referenceFolderPath}/${candidateStem}.md`);
        if (this.app.vault.getAbstractFileByPath(candidatePath)) {
          continue;
        }
        stem = candidateStem;
        referenceFilePath = candidatePath;
        break;
      }
      if (stem && referenceFilePath) {
        break;
      }
    }
    const fileContent = createReferenceFileContent(rawText, stem);
    await this.app.vault.create(
      referenceFilePath,
      prependReferenceFrontmatter(fileContent, createEudicLinkId("reference"), "block")
    );
    const storedRef = this.pathScope.toStoredReferenceMarkdownStem(referenceFilePath);
    if (!storedRef) {
      throw new Error(`Failed to resolve the created reference path: ${referenceFilePath}`);
    }
    return {
      storedRef,
      embed: buildReferenceEmbed(storedRef)
    };
  }
  async ensureFolderPath(folderPath) {
    const normalizedFolderPath = (0, import_obsidian4.normalizePath)(folderPath);
    const existing = this.app.vault.getAbstractFileByPath(normalizedFolderPath);
    if (existing) {
      return;
    }
    const parts = normalizedFolderPath.split("/").filter(Boolean);
    let currentPath = "";
    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      if (this.app.vault.getAbstractFileByPath(currentPath)) {
        continue;
      }
      await this.app.vault.createFolder(currentPath);
    }
  }
};
function editorRangeHasMeaningfulText(lines, from, to) {
  if (from.line === to.line) {
    const currentLine = lines[from.line] ?? "";
    return currentLine.slice(from.ch, to.ch).trim().length > 0;
  }
  const touchedEndLine = getTouchedEndLine(from, to);
  for (let lineIndex = from.line; lineIndex <= touchedEndLine; lineIndex += 1) {
    const currentLine = lines[lineIndex] ?? "";
    let lineText = currentLine;
    if (lineIndex === from.line) {
      lineText = lineText.slice(from.ch);
    }
    if (lineIndex === to.line) {
      lineText = lineText.slice(0, to.ch);
    }
    if (lineText.trim().length > 0) {
      return true;
    }
  }
  return false;
}

// src/frontmatter-cache-settle.ts
var DEFAULT_TIMEOUT_MS = 1200;
var DEFAULT_INTERVAL_MS = 50;
function sleep(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}
function hasFrontmatterStringValue(frontmatter, key, expectedValue) {
  return readNullableString(frontmatter?.[key]) === expectedValue;
}
function hasCachedStringValue(app, file, key, expectedValue) {
  return hasFrontmatterStringValue(getFrontmatter(app, file), key, expectedValue);
}
function hasChangedMetadataStringValue(cache, key, expectedValue) {
  return hasFrontmatterStringValue(cache.frontmatter, key, expectedValue);
}
function sameFile(left, right) {
  return left.path === right.path;
}
async function waitForCachedFrontmatterString(app, file, key, expectedValue, options = {}) {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const intervalMs = options.intervalMs ?? DEFAULT_INTERVAL_MS;
  const now2 = options.now ?? Date.now;
  const wait = options.sleep ?? sleep;
  const deadline = now2() + timeoutMs;
  let settled = hasCachedStringValue(app, file, key, expectedValue);
  let wakeListener = null;
  let eventRef = null;
  if (settled) {
    return true;
  }
  const wake = () => {
    const listener = wakeListener;
    wakeListener = null;
    listener?.();
  };
  eventRef = app.metadataCache.on("changed", (changedFile, _data, cache) => {
    if (!sameFile(changedFile, file)) {
      return;
    }
    if (hasChangedMetadataStringValue(cache, key, expectedValue)) {
      settled = true;
      wake();
    }
  });
  try {
    while (true) {
      if (settled || hasCachedStringValue(app, file, key, expectedValue)) {
        return true;
      }
      const remainingMs = deadline - now2();
      if (remainingMs <= 0) {
        return false;
      }
      await Promise.race([
        wait(Math.min(intervalMs, remainingMs)),
        new Promise((resolve) => {
          wakeListener = resolve;
        })
      ]);
    }
  } finally {
    if (wakeListener) {
      wake();
    }
    if (eventRef) {
      app.metadataCache.offref(eventRef);
    }
  }
}

// src/managed-file-registry.ts
function normalizeRegistryPath(path) {
  return path.trim().replace(/\\/g, "/").replace(/\/+/g, "/");
}
function isMarkdownFile2(file) {
  return typeof file.path === "string" && file.extension === "md";
}
function sortFiles(files) {
  return Array.from(files).sort((left, right) => left.path.localeCompare(right.path));
}
var ManagedFileRegistry = class {
  constructor(app, pathScope) {
    this.app = app;
    this.pathScope = pathScope;
    this.filesByPath = /* @__PURE__ */ new Map();
    this.wordPaths = /* @__PURE__ */ new Set();
    this.referencePaths = /* @__PURE__ */ new Set();
  }
  rebuild() {
    this.filesByPath.clear();
    this.wordPaths.clear();
    this.referencePaths.clear();
    for (const file of this.app.vault.getMarkdownFiles()) {
      this.trackFile(file);
    }
  }
  update(file) {
    this.remove(file.path);
    if (isMarkdownFile2(file)) {
      this.trackFile(file);
    }
  }
  rename(file, oldPath) {
    this.remove(oldPath);
    this.update(file);
  }
  remove(path) {
    const normalizedPath = normalizeRegistryPath(path);
    this.filesByPath.delete(normalizedPath);
    this.wordPaths.delete(normalizedPath);
    this.referencePaths.delete(normalizedPath);
  }
  getFile(path) {
    return this.filesByPath.get(normalizeRegistryPath(path)) ?? null;
  }
  getWordFiles() {
    return this.getFilesByPathSet(this.wordPaths);
  }
  getReferenceFiles() {
    return this.getFilesByPathSet(this.referencePaths);
  }
  getReferencePaths() {
    return Array.from(this.referencePaths).sort((left, right) => left.localeCompare(right));
  }
  trackFile(file) {
    const normalizedPath = normalizeRegistryPath(file.path);
    this.filesByPath.set(normalizedPath, file);
    if (this.pathScope.isWordPath(normalizedPath)) {
      this.wordPaths.add(normalizedPath);
      this.referencePaths.delete(normalizedPath);
      return;
    }
    if (this.pathScope.isReferencePath(normalizedPath)) {
      this.referencePaths.add(normalizedPath);
      this.wordPaths.delete(normalizedPath);
      return;
    }
    this.wordPaths.delete(normalizedPath);
    this.referencePaths.delete(normalizedPath);
  }
  getFilesByPathSet(paths) {
    return sortFiles(
      Array.from(paths).map((path) => this.filesByPath.get(path)).filter((file) => !!file)
    );
  }
};

// src/managed-index-coordinator.ts
var CANCELLED_MESSAGE = "Managed index coordinator was cancelled.";
var ManagedIndexCoordinator = class {
  constructor(options) {
    this.options = options;
    this.state = "cold";
    this.generation = 0;
    this.cancelled = false;
    this.snapshot = null;
    this.lastError = null;
    this.activeBuild = null;
    this.pendingEvents = [];
  }
  ensureReady() {
    if (this.state === "ready" && this.snapshot) {
      return Promise.resolve(this.snapshot);
    }
    if (this.state === "building" && this.activeBuild) {
      return this.activeBuild;
    }
    return this.rebuild("ensure-ready");
  }
  rebuild(_reason) {
    this.cancelled = false;
    const generation = ++this.generation;
    this.state = "building";
    this.lastError = null;
    let operation;
    operation = this.performRebuild(generation).then(async (nextSnapshot) => {
      if (nextSnapshot) {
        return nextSnapshot;
      }
      const latestBuild = this.activeBuild;
      if (latestBuild && latestBuild !== operation) {
        return latestBuild;
      }
      if (this.snapshot) {
        return this.snapshot;
      }
      throw new Error("Managed index rebuild was superseded before a snapshot was ready.");
    });
    this.activeBuild = operation;
    return operation;
  }
  updateWord(file, markdown) {
    return this.runOrQueue(() => this.options.updateWord(file, markdown));
  }
  removeWord(path) {
    return this.runOrQueue(() => this.options.removeWord(path));
  }
  cancel() {
    this.cancelled = true;
    this.generation += 1;
    this.state = "cold";
    this.activeBuild = null;
    const error = new Error(CANCELLED_MESSAGE);
    for (const event of this.pendingEvents.splice(0)) {
      event.reject(error);
    }
  }
  getDiagnostics() {
    return {
      state: this.state,
      generation: this.generation,
      queuedEventCount: this.pendingEvents.length,
      snapshot: this.snapshot ? { ...this.snapshot } : null,
      lastError: this.lastError
    };
  }
  async performRebuild(generation) {
    const startedAt = this.options.now?.() ?? Date.now();
    const isCurrent = () => !this.cancelled && generation === this.generation;
    try {
      this.options.rebuildRegistry();
      const registryCounts = this.options.getRegistryCounts();
      const vaultCounts = this.options.getVaultCounts();
      if (registryCounts.wordCount !== vaultCounts.wordCount || registryCounts.referenceCount !== vaultCounts.referenceCount) {
        this.options.rebuildRegistry();
      }
      const committed = await this.options.rebuildGraph(isCurrent);
      if (!committed || !isCurrent()) {
        return null;
      }
      await this.replayPendingEvents(generation);
      if (!isCurrent()) {
        return null;
      }
      const counts = this.options.getRegistryCounts();
      const expectedCounts = this.options.getVaultCounts();
      if (counts.wordCount !== expectedCounts.wordCount || counts.referenceCount !== expectedCounts.referenceCount) {
        throw new Error(
          `Managed registry count mismatch (registry ${counts.wordCount}/${counts.referenceCount}, vault ${expectedCounts.wordCount}/${expectedCounts.referenceCount}).`
        );
      }
      const snapshot = {
        ...counts,
        generation,
        builtAt: this.options.now?.() ?? Date.now(),
        buildDurationMs: Math.max(0, (this.options.now?.() ?? Date.now()) - startedAt)
      };
      this.snapshot = snapshot;
      this.state = "ready";
      return snapshot;
    } catch (error) {
      if (!isCurrent()) {
        return null;
      }
      this.state = "failed";
      this.lastError = error instanceof Error ? error.message : String(error);
      for (const event of this.pendingEvents.splice(0)) {
        event.reject(error);
      }
      throw error;
    }
  }
  runOrQueue(run) {
    if (this.cancelled) {
      return Promise.reject(new Error(CANCELLED_MESSAGE));
    }
    if (this.state !== "building") {
      return Promise.resolve().then(run);
    }
    return new Promise((resolve, reject) => {
      this.pendingEvents.push({
        run,
        resolve,
        reject
      });
    });
  }
  async replayPendingEvents(generation) {
    while (!this.cancelled && generation === this.generation && this.pendingEvents.length > 0) {
      const event = this.pendingEvents.shift();
      if (!event) {
        continue;
      }
      try {
        event.resolve(await event.run());
      } catch (error) {
        event.reject(error);
      }
    }
  }
};

// src/html-renderer.ts
var import_obsidian5 = require("obsidian");

// src/authored-blank-lines.ts
var AUTHORED_GAP_MARKER_ATTRIBUTE = "data-eudic-authored-gap-id";
var AUTHORED_GAP_COUNT_ATTRIBUTE = "data-eudic-authored-gap-count";
function isBlankLine2(line) {
  return line.trim().length === 0;
}
function isThematicBreak(line) {
  return /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/.test(line);
}
function isStandaloneEmbed(line) {
  return /^!\[\[[^\]\n]+\]\]$/.test(line.trim());
}
function parseEudicOpeningFence(line) {
  const match = line.match(/^\s*(`{3,}|~{3,})\s*eudic-block(?:\s+.*?)?\s*$/);
  if (!match) {
    return null;
  }
  const token = match[1] ?? "```";
  return {
    character: token[0] === "~" ? "~" : "`",
    minimumLength: token.length
  };
}
function isMatchingEudicClosingFence(line, fence) {
  const tokenPattern = fence.character === "`" ? "`" : "~";
  return new RegExp(`^\\s*${tokenPattern}{${fence.minimumLength},}\\s*$`).test(line);
}
function buildStructuralLineMask(lines) {
  const structuralLines = lines.map(() => false);
  let activeEudicFence = null;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    if (activeEudicFence && isMatchingEudicClosingFence(line, activeEudicFence)) {
      structuralLines[index] = true;
      activeEudicFence = null;
      continue;
    }
    if (!activeEudicFence) {
      const openingFence = parseEudicOpeningFence(line);
      if (openingFence) {
        structuralLines[index] = true;
        activeEudicFence = openingFence;
        continue;
      }
    }
    structuralLines[index] = isThematicBreak(line) || isStandaloneEmbed(line);
  }
  return structuralLines;
}
function escapeHtmlAttribute(value) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function buildGapMarker(markerId, blankLines) {
  return `<div ${AUTHORED_GAP_MARKER_ATTRIBUTE}="${escapeHtmlAttribute(markerId)}" ${AUTHORED_GAP_COUNT_ATTRIBUTE}="${blankLines}"></div>`;
}
function annotateAuthoredBlankLines(markdown, markerId) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const structuralLines = buildStructuralLineMask(lines);
  const output = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (!isBlankLine2(line)) {
      output.push(line);
      index += 1;
      continue;
    }
    const runStart = index;
    while (index < lines.length && isBlankLine2(lines[index] ?? "")) {
      index += 1;
    }
    if (runStart === 0 || index === lines.length) {
      continue;
    }
    const runLength = index - runStart;
    const touchesStructuralLine = structuralLines[runStart - 1] || structuralLines[index];
    const authoredBlankLines = Math.max(0, runLength - (touchesStructuralLine ? 1 : 0));
    output.push("");
    if (authoredBlankLines > 0) {
      output.push(buildGapMarker(markerId, authoredBlankLines), "");
    }
  }
  return output.join("\n");
}

// src/reference-embed-expander.ts
var EMBED_PATTERN2 = /!\[\[([^[\]\n]+)\]\]/g;
var MAX_REFERENCE_EMBED_DEPTH = 4;
function normalizeMarkdown2(markdown) {
  return markdown.replace(/\r\n?/g, "\n");
}
function escapeForRegex3(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function stripAlias(rawTarget) {
  return rawTarget.split("|")[0]?.trim() ?? rawTarget.trim();
}
function parseReferenceEmbedTarget(rawTarget) {
  const targetWithoutAlias = stripAlias(rawTarget);
  const hashIndex = targetWithoutAlias.indexOf("#");
  const linkpath = (hashIndex >= 0 ? targetWithoutAlias.slice(0, hashIndex) : targetWithoutAlias).trim();
  const subpath = hashIndex >= 0 ? targetWithoutAlias.slice(hashIndex + 1).trim() : "";
  return {
    linkpath,
    blockId: subpath.startsWith("^") ? subpath.slice(1).trim() || null : null
  };
}
function isStandaloneBlockAnchorLine(line, blockId) {
  return new RegExp(`^\\s*\\^${escapeForRegex3(blockId)}\\s*$`).test(line);
}
function stripInlineBlockAnchor(line, blockId) {
  const pattern = new RegExp(`^(.*?)(?:\\s+)\\^${escapeForRegex3(blockId)}\\s*$`);
  const match = line.match(pattern);
  if (!match) {
    return null;
  }
  return (match[1] ?? "").replace(/\s+$/, "");
}
function stripAnyInlineBlockAnchor(line) {
  return line.replace(/\s+\^[A-Za-z0-9][A-Za-z0-9_-]*\s*$/, "");
}
function stripReferenceBlockAnchors(markdown) {
  const lines = normalizeMarkdown2(markdown).split("\n");
  const output = [];
  for (const line of lines) {
    if (/^\s*\^[A-Za-z0-9][A-Za-z0-9_-]*\s*$/.test(line)) {
      continue;
    }
    output.push(stripAnyInlineBlockAnchor(line));
  }
  return trimBoundaryBlankLines(output.join("\n"));
}
function findOpeningFenceLine(lines, closingLineIndex) {
  const closingLine = lines[closingLineIndex] ?? "";
  const closingMatch = closingLine.match(/^\s*(`{3,}|~{3,})\s*$/);
  if (!closingMatch) {
    return null;
  }
  const fenceToken = closingMatch[1] ?? "";
  const fenceCharacter = fenceToken[0] ?? "`";
  const minimumLength = fenceToken.length;
  const fencePattern = new RegExp(`^\\s*${escapeForRegex3(fenceCharacter)}{${minimumLength},}`);
  for (let lineIndex = closingLineIndex - 1; lineIndex >= 0; lineIndex -= 1) {
    if (fencePattern.test(lines[lineIndex] ?? "")) {
      return lineIndex;
    }
  }
  return null;
}
function findPreviousContentLine(lines, anchorLineIndex) {
  for (let lineIndex = anchorLineIndex - 1; lineIndex >= 0; lineIndex -= 1) {
    const line = lines[lineIndex] ?? "";
    if (line.trim().length > 0) {
      return lineIndex;
    }
  }
  return null;
}
function findContiguousBlockStart(lines, endLineIndex) {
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
function findContiguousBlockEnd(lines, startLineIndex) {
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
function extractReferenceMarkdownByBlockId(markdown, blockId) {
  const body = stripYamlFrontmatter(normalizeMarkdown2(markdown));
  const lines = body.split("\n");
  const anchors = lines.filter(
    (line) => isStandaloneBlockAnchorLine(line, blockId) || stripInlineBlockAnchor(line, blockId) !== null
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
function extractProfileLine(markdown, blockId) {
  const paragraph = extractReferenceMarkdownByBlockId(markdown, blockId);
  if (!paragraph || /\n|!\[\[|^\s*(?:[#>`~]|[-*+]\s)/.test(paragraph)) return null;
  const lines = stripYamlFrontmatter(normalizeMarkdown2(markdown)).split("\n");
  let inProfile = false;
  for (const line of lines) {
    if (/^#\s/.test(line)) inProfile = /^#\s+Profile\s*$/.test(line);
    if (inProfile && stripInlineBlockAnchor(line, blockId) === paragraph) return paragraph;
  }
  return null;
}
async function resolveMorphologyProfile(app, scope, sourcePath, target, context) {
  const { linkpath, blockId } = parseReferenceEmbedTarget(target);
  const expectedPath = linkpath.endsWith(".md") ? linkpath : linkpath + ".md";
  const file = blockId?.startsWith("profile-") && linkpath && scope.isReferencePath(expectedPath) ? app.vault.getFileByPath(expectedPath) : null;
  const root = !!file && getReferenceType(app.metadataCache.getFileCache(file)?.frontmatter ?? {}) === "root";
  let markdown = null;
  if (root && blockId) {
    const read = context.files?.get(file.path) ?? app.vault.cachedRead(file);
    context.files?.set(file.path, read);
    markdown = extractProfileLine(await read, blockId);
  }
  return { sourcePath, target, path: file?.path ?? null, markdown, structured: root, profile: true };
}
async function resolveRenderedReference(app, pathScope, sourcePath, rawTarget, context) {
  const { linkpath, blockId } = parseReferenceEmbedTarget(rawTarget);
  let path = linkpath ? resolveManagedReferencePath(app, pathScope, sourcePath, linkpath) : blockId && pathScope.isReferencePath(sourcePath) ? sourcePath : null;
  const allowWordBlock = !context.forSync && !!blockId && pathScope.isReferencePath(sourcePath);
  let wordTarget = false;
  if (linkpath && blockId && (blockId.startsWith("cog-") || !path && allowWordBlock) && !/[\/\\]/.test(linkpath)) {
    const basename = linkpath.replace(/\.md$/i, "");
    const matches = app.vault.getMarkdownFiles().filter(
      (candidate) => candidate.basename === basename && (pathScope.isReferencePath(candidate.path) || allowWordBlock && pathScope.isWordPath(candidate.path))
    );
    if (matches.length > 1) {
      return { sourcePath, target: rawTarget, path: null, markdown: null, structured: false };
    }
  }
  if (!path && linkpath && allowWordBlock) {
    const destination = app.metadataCache.getFirstLinkpathDest(linkpath, sourcePath) ?? app.vault.getFileByPath(linkpath.endsWith(".md") ? linkpath : `${linkpath}.md`);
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
  const markdown = blockId ? extractReferenceMarkdownByBlockId(rawMarkdown, blockId) : stripReferenceBlockAnchors(stripYamlFrontmatter(rawMarkdown));
  const kind = parseEudicBlockFenceLine(markdown?.split("\n", 1)[0] ?? "")?.kind;
  const type = pathScope.isReferencePath(file.path) ? getReferenceType(app.metadataCache.getFileCache?.(file)?.frontmatter ?? {}) : null;
  return {
    sourcePath,
    target: rawTarget,
    structured: type === "root" || type === "affix",
    path: file.path,
    markdown: wordTarget && kind !== MORPHOLOGY_BLOCK_KIND ? null : markdown
  };
}
async function renderedReferencesAreCurrent(app, pathScope, dependencies) {
  const context = { forSync: true, files: /* @__PURE__ */ new Map() };
  for (const dependency of dependencies) {
    const resolve = dependency.profile ? resolveMorphologyProfile : resolveRenderedReference;
    const current = await resolve(app, pathScope, dependency.sourcePath, dependency.target, context);
    if (current.path !== dependency.path || current.markdown !== dependency.markdown || current.structured !== dependency.structured) {
      return false;
    }
  }
  return true;
}
function findLiteralEmbedRanges(markdown) {
  const ranges = [];
  let fence = null;
  let offset = 0;
  for (const line of markdown.split("\n")) {
    if (fence) {
      if (isClosingEudicBlockFenceLine2(line, fence.token)) {
        if (fence.literal) ranges.push({ start: fence.start, end: offset + line.length });
        fence = null;
      }
    } else {
      const opening = line.match(/^\s*(`{3,}|~{3,})/);
      if (opening) {
        fence = { token: opening[1], start: offset, literal: !parseEudicBlockFenceLine(line) };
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
function pushSegment(segments, segment) {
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
async function expandManagedReferenceEmbedsInMarkdownSegments(app, pathScope, markdown, sourcePath, visited = /* @__PURE__ */ new Set(), depth = 0, embeddedFromPath, authoredGapMarkerId, context = {}) {
  if (!markdown.includes("![[") || !markdown.includes("]]")) {
    return [{ markdown, sourcePath, embeddedFromPath }];
  }
  const normalizedMarkdown = normalizeMarkdown2(markdown);
  const output = [];
  const literals = findLiteralEmbedRanges(normalizedMarkdown);
  const morphologyRanges = context.morphologyBody ? [] : findEudicBlockMatches(normalizedMarkdown).filter((block) => block.kind === MORPHOLOGY_BLOCK_KIND);
  const rootFieldOffsets = /* @__PURE__ */ new Set();
  let lineOffset = 0;
  normalizedMarkdown.split("\n").forEach((line, lineIndex) => {
    if (/^Root:[ \t]+/.test(line) && (context.morphologyBody || morphologyRanges.some(
      (block) => lineIndex > block.openingLine && lineIndex < block.closingLine
    ))) rootFieldOffsets.add(lineOffset);
    lineOffset += line.length + 1;
  });
  let cursor = 0;
  for (const match of normalizedMarkdown.matchAll(EMBED_PATTERN2)) {
    const index = match.index ?? 0;
    if (literals.some((range) => index >= range.start && index < range.end)) continue;
    const rawTarget = match[1] ?? "";
    const { blockId } = parseReferenceEmbedTarget(rawTarget);
    const atRootField = rootFieldOffsets.has(normalizedMarkdown.lastIndexOf("\n", index - 1) + 1);
    if (atRootField && blockId?.startsWith("profile-")) {
      const dependency2 = await resolveMorphologyProfile(app, pathScope, sourcePath, rawTarget, context);
      context.dependencies?.push(dependency2);
      if (!dependency2.markdown && context.forSync) {
        throw new Error(`Cannot expand Morph. Profile ![[${rawTarget}]] in ${sourcePath}. Check the Root Entry path and unique Profile anchor.`);
      }
      let value = dependency2.markdown ?? `[Unavailable Profile: ${rawTarget}]`;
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
    const sharedCog = namedCog || dependency.structured && !!blockId && targetKind === "Cog.";
    const required = context.forSync && (sharedCog || context.insideSharedCog);
    if (context.forSync && dependency.structured && dependency.path !== sourcePath && !sharedCog) {
      throw new Error(`Embed a shared Cog. block instead of ![[${rawTarget}]] in ${sourcePath}.`);
    }
    pushSegment(output, {
      markdown: normalizedMarkdown.slice(cursor, index),
      sourcePath,
      embeddedFromPath
    });
    cursor = index + match[0].length;
    if (!dependency.path || !dependency.markdown || visited.has(visitKey) || depth >= MAX_REFERENCE_EMBED_DEPTH || sharedCog && targetKind !== "Cog.") {
      if (required) {
        throw new Error(`Cannot expand shared Cog. reference ![[${rawTarget}]] in ${sourcePath}. Check the target file, block ID and reference cycle.`);
      }
      pushSegment(output, { markdown: match[0], sourcePath, embeddedFromPath });
      continue;
    }
    const nextVisited = new Set(visited);
    nextVisited.add(visitKey);
    const nextEmbeddedFrom = dependency.path === sourcePath ? embeddedFromPath : sourcePath;
    const referenceMarkdown = authoredGapMarkerId ? annotateAuthoredBlankLines(dependency.markdown, authoredGapMarkerId) : dependency.markdown;
    const expandedSegments = await expandManagedReferenceEmbedsInMarkdownSegments(
      app,
      pathScope,
      referenceMarkdown,
      dependency.path,
      nextVisited,
      depth + 1,
      nextEmbeddedFrom,
      authoredGapMarkerId,
      { ...context, insideSharedCog: context.insideSharedCog || sharedCog }
    );
    if (sharedCog) {
      pushSegment(output, {
        markdown: expandedSegments.map((segment) => segment.markdown).join(""),
        sourcePath: dependency.path,
        embeddedFromPath: nextEmbeddedFrom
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
    embeddedFromPath
  });
  return output.length > 0 ? output : [{ markdown, sourcePath, embeddedFromPath }];
}

// src/render-markdown-frontmatter.ts
var LEADING_HYPHEN_THEMATIC_BREAK_PATTERN = /^[ \t]{0,3}-{3,}[ \t]*$/;
function protectLeadingThematicBreakFromFrontmatter(markdown) {
  const normalizedMarkdown = markdown.replace(/\r\n?/g, "\n");
  const firstLineBreakIndex = normalizedMarkdown.indexOf("\n");
  const firstLine = firstLineBreakIndex === -1 ? normalizedMarkdown : normalizedMarkdown.slice(0, firstLineBreakIndex);
  if (!LEADING_HYPHEN_THEMATIC_BREAK_PATTERN.test(firstLine)) {
    return normalizedMarkdown;
  }
  const remainingMarkdown = firstLineBreakIndex === -1 ? "" : normalizedMarkdown.slice(firstLineBreakIndex + 1);
  const nextMarkdownBlock = remainingMarkdown.replace(/^(?:[ \t]*\n)+/, "");
  return nextMarkdownBlock ? `<hr>

${nextMarkdownBlock}` : "<hr>";
}

// src/html-renderer.ts
function waitForFrame() {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}
function normalizeMarkdown3(markdown) {
  return markdown.replace(/\r\n?/g, "\n");
}
function resolveSemanticOptions(source, sourcePath, embeddedFromPath) {
  if (!source) {
    return null;
  }
  return typeof source === "function" ? source(sourcePath, embeddedFromPath) : source;
}
async function expandReferenceSegments(app, pathScope, markdown, sourcePath, embeddedFromPath, authoredGapMarkerId, context) {
  return pathScope ? expandManagedReferenceEmbedsInMarkdownSegments(
    app,
    pathScope,
    markdown,
    sourcePath,
    /* @__PURE__ */ new Set(),
    0,
    embeddedFromPath,
    authoredGapMarkerId,
    context
  ) : [{ markdown, sourcePath, embeddedFromPath }];
}
async function transformRegularMarkdownForEudicRender(app, pathScope, markdown, sourcePath, semanticOptions, embeddedFromPath, authoredGapMarkerId, context) {
  const segments = await expandReferenceSegments(
    app,
    pathScope,
    markdown,
    sourcePath,
    embeddedFromPath,
    authoredGapMarkerId,
    context
  );
  const transformedMarkdownSegments = [];
  for (const segment of segments) {
    transformedMarkdownSegments.push(
      transformEudicBlocksToMarkdown(
        segment.markdown,
        await resolveSemanticOptions(semanticOptions, segment.sourcePath, segment.embeddedFromPath)
      )
    );
  }
  return transformedMarkdownSegments.join("");
}
async function transformEudicBlockForRender(app, pathScope, kind, body, sourcePath, semanticOptions, authoredGapMarkerId, context) {
  const bodySegments = await expandReferenceSegments(
    app,
    pathScope,
    body,
    sourcePath,
    void 0,
    authoredGapMarkerId,
    kind === MORPHOLOGY_BLOCK_KIND ? { ...context, morphologyBody: true } : context
  );
  const transformedBodySegments = [];
  for (const segment of bodySegments) {
    const resolvedOptions = await resolveSemanticOptions(semanticOptions, segment.sourcePath, segment.embeddedFromPath);
    transformedBodySegments.push(
      resolvedOptions ? transformSemanticBlockBody(kind, segment.markdown, resolvedOptions) : segment.markdown
    );
  }
  return renderEudicBlockToMarkdown(kind, transformedBodySegments.join(""), null);
}
async function transformMarkdownForEudicRender(app, pathScope, markdown, sourcePath, semanticOptions, authoredGapMarkerId, context) {
  const normalizedMarkdown = authoredGapMarkerId ? annotateAuthoredBlankLines(normalizeMarkdown3(markdown), authoredGapMarkerId) : normalizeMarkdown3(markdown);
  const lines = normalizedMarkdown.split("\n");
  const output = [];
  let regularLines = [];
  const flushRegularLines = async () => {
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
        void 0,
        authoredGapMarkerId,
        context
      )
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
    let closingLineIndex = null;
    for (let candidateIndex = lineIndex + 1; candidateIndex < lines.length; candidateIndex += 1) {
      if (isClosingEudicBlockFenceLine2(lines[candidateIndex] ?? "", openingFence.fenceToken)) {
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
        context
      )
    );
    lineIndex = closingLineIndex;
  }
  await flushRegularLines();
  return output.join("\n");
}
var HtmlRenderer = class {
  constructor(app, pathScope) {
    this.app = app;
    this.pathScope = pathScope;
  }
  async renderFile(file) {
    const rawMarkdown = await this.app.vault.cachedRead(file);
    const markdown = stripYamlFrontmatter(rawMarkdown);
    return this.renderMarkdown(markdown, file.path);
  }
  async renderMarkdown(markdown, sourcePath, semanticOptions, forSync = false) {
    const container = document.createElement("div");
    const component = new import_obsidian5.Component();
    const authoredGapMarkerId = globalThis.crypto.randomUUID();
    component.load();
    const dependencies = [];
    try {
      const transformedMarkdown = await transformMarkdownForEudicRender(
        this.app,
        this.pathScope,
        markdown,
        sourcePath,
        semanticOptions,
        authoredGapMarkerId,
        { forSync, dependencies, files: /* @__PURE__ */ new Map() }
      );
      const renderableMarkdown = protectLeadingThematicBreakFromFrontmatter(transformedMarkdown);
      await import_obsidian5.MarkdownRenderer.render(this.app, renderableMarkdown, container, sourcePath, component);
      await waitForFrame();
      return {
        html: container.innerHTML,
        authoredGapMarkerId,
        dependencies
      };
    } finally {
      component.unload();
    }
  }
};

// src/word-output.ts
var ANCHOR_LINE = /^\s*\^[A-Za-z0-9][A-Za-z0-9_-]*\s*$/;
var DIVIDER_LINE = /^ {0,3}---[ \t]*$/;
function prepareWordOutputMarkdown(markdown, includeMorphology) {
  const body = prepareSyncBodyMarkdown(markdown);
  const lines = body.split("\n");
  const output = [];
  let fence = null;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    if (fence) {
      output.push(line);
      if (isClosingEudicBlockFenceLine2(line, fence)) fence = null;
      continue;
    }
    const opening = parseEudicBlockFenceLine(line);
    if (opening?.kind !== MORPHOLOGY_BLOCK_KIND) {
      fence = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1] ?? null;
      output.push(line);
      continue;
    }
    let closing = index + 1;
    while (closing < lines.length && !isClosingEudicBlockFenceLine2(lines[closing] ?? "", opening.fenceToken)) {
      closing += 1;
    }
    if (closing === lines.length) {
      output.push(...lines.slice(index));
      break;
    }
    if (includeMorphology) {
      output.push(...lines.slice(index, closing + 1));
    } else {
      let divider = output.length - 1;
      while (divider >= 0 && !output[divider]?.trim()) divider -= 1;
      if (divider >= 0 && DIVIDER_LINE.test(output[divider] ?? "") && (divider === 0 || !output[divider - 1]?.trim())) {
        output.length = divider;
        while (output.length > 0 && !output[output.length - 1]?.trim()) output.pop();
      }
    }
    let anchor = closing + 1;
    while (anchor < lines.length && !lines[anchor]?.trim()) anchor += 1;
    index = ANCHOR_LINE.test(lines[anchor] ?? "") ? anchor : closing;
    if (!includeMorphology && output[output.length - 1]?.trim() && lines[index + 1]?.trim()) {
      output.push("");
    }
  }
  return trimBoundaryBlankLines(output.join("\n"));
}

// src/path-scope.ts
var import_obsidian6 = require("obsidian");
function normalizeSegment(value) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const normalized = (0, import_obsidian6.normalizePath)(trimmed);
  return normalized.replace(/^\/+|\/+$/g, "");
}
function stripMarkdownExtension(path) {
  return path.replace(/\.md$/i, "");
}
function matchesPrefix(path, folderPath) {
  return path === folderPath || path.startsWith(`${folderPath}/`);
}
function splitSegments(path) {
  return normalizeSegment(path).split("/").map((segment) => segment.trim()).filter(Boolean);
}
var PathScope = class {
  constructor(settings) {
    this.settings = settings;
  }
  updateSettings(settings) {
    this.settings = settings;
  }
  normalizeVaultPath(path) {
    return (0, import_obsidian6.normalizePath)(path);
  }
  getWordFolderPath() {
    return normalizeSegment(this.settings.wordFolder);
  }
  getReferenceFolderPath() {
    return normalizeSegment(this.settings.referenceFolder);
  }
  getReferenceFolderName() {
    const segments = splitSegments(this.getReferenceFolderPath());
    return segments[segments.length - 1] ?? "";
  }
  getReferenceFolderParentPath() {
    const segments = splitSegments(this.getReferenceFolderPath());
    if (segments.length <= 1) {
      return "";
    }
    return segments.slice(0, -1).join("/");
  }
  getPrimaryReferenceFolderPath() {
    const referenceFolderPath = this.getReferenceFolderPath();
    return referenceFolderPath || null;
  }
  toStoredReferenceMarkdownStem(path) {
    const normalizedPath = stripMarkdownExtension(this.normalizeVaultPath(path));
    const referenceFolderPath = this.getReferenceFolderPath();
    if (!referenceFolderPath || !matchesPrefix(normalizedPath, referenceFolderPath)) {
      return null;
    }
    const parentPath = this.getReferenceFolderParentPath();
    if (!parentPath) {
      return normalizedPath;
    }
    if (!normalizedPath.startsWith(`${parentPath}/`)) {
      return null;
    }
    return normalizedPath.slice(parentPath.length + 1);
  }
  normalizeStoredReferenceStem(storedRef) {
    const normalizedStoredRef = normalizeSegment(stripMarkdownExtension(storedRef));
    if (!normalizedStoredRef) {
      return "";
    }
    const referenceFolderName = this.getReferenceFolderName();
    if (!referenceFolderName) {
      return normalizedStoredRef;
    }
    if (normalizedStoredRef === "Examples") {
      return referenceFolderName;
    }
    if (normalizedStoredRef.startsWith("Examples/")) {
      return `${referenceFolderName}/${normalizedStoredRef.slice("Examples/".length)}`;
    }
    return normalizedStoredRef;
  }
  resolveStoredReferenceStemToVaultPath(storedRef) {
    const normalizedStoredRef = this.normalizeStoredReferenceStem(storedRef);
    if (!normalizedStoredRef) {
      return null;
    }
    const parentPath = this.getReferenceFolderParentPath();
    const candidatePath = parentPath ? (0, import_obsidian6.normalizePath)(`${parentPath}/${normalizedStoredRef}`) : normalizedStoredRef;
    const referenceFolderPath = this.getReferenceFolderPath();
    if (!referenceFolderPath || !matchesPrefix(candidatePath, referenceFolderPath)) {
      return null;
    }
    return candidatePath;
  }
  classifyPath(path) {
    const normalizedPath = this.normalizeVaultPath(path);
    const wordFolderPath = this.getWordFolderPath();
    if (wordFolderPath && matchesPrefix(normalizedPath, wordFolderPath)) {
      return "word";
    }
    const referenceFolderPath = this.getReferenceFolderPath();
    if (referenceFolderPath && matchesPrefix(normalizedPath, referenceFolderPath)) {
      return "reference";
    }
    return "other";
  }
  isWordPath(path) {
    return this.classifyPath(path) === "word";
  }
  isReferencePath(path) {
    return this.classifyPath(path) === "reference";
  }
};

// src/performance-monitor.ts
var STORAGE_KEY = "eudic-sync:perf";
function isEnabled() {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}
function now() {
  return globalThis.performance?.now?.() ?? Date.now();
}
var PerformanceMonitor = class {
  measure(label, callback) {
    if (!isEnabled()) {
      return callback();
    }
    const startedAt = now();
    try {
      const result = callback();
      if (result instanceof Promise) {
        return result.finally(() => this.log(label, startedAt));
      }
      this.log(label, startedAt);
      return result;
    } catch (error) {
      this.log(label, startedAt);
      throw error;
    }
  }
  log(label, startedAt) {
    if (!isEnabled()) {
      return;
    }
    const elapsedMs = Math.round((now() - startedAt) * 10) / 10;
    console.debug(`[eudic-sync:perf] ${label}: ${elapsedMs}ms`);
  }
};

// src/reference-index-service.ts
function normalizeGraphPath(path) {
  return path.trim().replace(/\\/g, "/").replace(/\/+/g, "/");
}
function formatUsageUpdatedAt(date = /* @__PURE__ */ new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteOffsetMinutes = Math.abs(offsetMinutes);
  const offsetHours = pad(Math.floor(absoluteOffsetMinutes / 60));
  const offsetRemainderMinutes = pad(absoluteOffsetMinutes % 60);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${offsetHours}:${offsetRemainderMinutes}`;
}
function buildWikiLink(file, displayText = file.basename) {
  return `[[${file.path}|${displayText}]]`;
}
function cloneSet(input) {
  return new Set(input);
}
function readNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function readYamlBoolean(markdown, key) {
  const yamlMatch = markdown.match(/^---\s*\n([\s\S]*?)\n---(?:\s*\n|$)/);
  const yaml = yamlMatch?.[1];
  if (!yaml) {
    return null;
  }
  const keyPattern = new RegExp(`^\\s*${escapeRegExp(key)}\\s*:\\s*(.+?)\\s*$`);
  for (const line of yaml.split(/\r?\n/)) {
    const match = line.match(keyPattern);
    if (!match) {
      continue;
    }
    const value = (match[1] ?? "").replace(/\s+#.*$/, "").trim().replace(/^["']|["']$/g, "").toLowerCase();
    if (value === "true") {
      return true;
    }
    if (value === "false") {
      return false;
    }
    return null;
  }
  return null;
}
function isWordSyncDisabledForIndex(app, file, markdown) {
  const syncEnabled = readYamlBoolean(markdown, FRONTMATTER_KEYS.syncEudicEnabled);
  if (syncEnabled !== null) {
    return !syncEnabled;
  }
  const legacyEnabled = readYamlBoolean(markdown, FRONTMATTER_KEYS.eudicSync);
  if (legacyEnabled !== null) {
    return legacyEnabled === false;
  }
  const frontmatter = getFrontmatter(app, file);
  return isWordSyncDisabledFrontmatter(frontmatter);
}
function sortedStrings(values) {
  return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right));
}
function setsEqual(left, right) {
  if (left.size !== right.size) {
    return false;
  }
  for (const value of left) {
    if (!right.has(value)) {
      return false;
    }
  }
  return true;
}
function usageNeedsRewrite(frontmatter, referenceId, referencedBy) {
  const referencedByPaths = referencedBy.map((file) => file.path);
  const referencedByLinks = referencedBy.map((file) => buildWikiLink(file));
  return readEudicLinkId(frontmatter) !== referenceId || readNumber(frontmatter[FRONTMATTER_KEYS.refCount]) !== referencedBy.length || !stringArraysEqual(readStringArray(frontmatter[FRONTMATTER_KEYS.referencedBy]), referencedByPaths) || !stringArraysEqual(readStringArray(frontmatter[FRONTMATTER_KEYS.referencedByLinks]), referencedByLinks) || readNullableString(frontmatter[FRONTMATTER_KEYS.usageUpdatedAt]) === null;
}
function readReferencedByWordPaths(frontmatter) {
  return readStringArray(frontmatter[FRONTMATTER_KEYS.referencedBy]);
}
var ReferenceGraphService = class {
  constructor(options) {
    this.options = options;
    this.wordToReferences = /* @__PURE__ */ new Map();
    this.referenceToWords = /* @__PURE__ */ new Map();
    this.scannedReferencePaths = /* @__PURE__ */ new Set();
    this.isIndexBuilt = false;
    this.fullRebuildCount = 0;
    this.lastFullRebuildWordReads = 0;
    this.targetedFullScanCount = 0;
    this.lastTargetedScanWordReads = 0;
  }
  async rebuildAll(shouldCommit = () => true) {
    const nextWordToReferences = /* @__PURE__ */ new Map();
    const nextReferenceToWords = /* @__PURE__ */ new Map();
    const files = await this.getManagedWordFilesForScan();
    let readCount = 0;
    let sliceStartedAt = globalThis.performance?.now?.() ?? Date.now();
    for (let index = 0; index < files.length; index += 1) {
      const now2 = globalThis.performance?.now?.() ?? Date.now();
      if (index > 0 && (index % 50 === 0 || now2 - sliceStartedAt >= 8)) {
        await new Promise((resolve) => globalThis.setTimeout(resolve, 0));
        sliceStartedAt = globalThis.performance?.now?.() ?? Date.now();
      }
      const file = files[index];
      const markdown = await this.options.app.vault.cachedRead(file);
      readCount += 1;
      this.options.onWordRead?.(file, markdown);
      if (!shouldCommit()) {
        return false;
      }
      if (isWordSyncDisabledForIndex(this.options.app, file, markdown)) {
        continue;
      }
      const wordPath = normalizeGraphPath(file.path);
      const referencePaths = new Set(
        resolveManagedReferencePaths(this.options.app, this.options.pathScope, file, markdown)
      );
      if (referencePaths.size === 0) {
        continue;
      }
      nextWordToReferences.set(wordPath, referencePaths);
      for (const referencePath of referencePaths) {
        let wordPaths = nextReferenceToWords.get(referencePath);
        if (!wordPaths) {
          wordPaths = /* @__PURE__ */ new Set();
          nextReferenceToWords.set(referencePath, wordPaths);
        }
        wordPaths.add(wordPath);
      }
    }
    if (!shouldCommit()) {
      return false;
    }
    this.wordToReferences = nextWordToReferences;
    this.referenceToWords = nextReferenceToWords;
    this.scannedReferencePaths = /* @__PURE__ */ new Set();
    this.isIndexBuilt = true;
    this.fullRebuildCount += 1;
    this.lastFullRebuildWordReads = readCount;
    return true;
  }
  getDiagnostics() {
    return {
      ready: this.isIndexBuilt,
      wordNodeCount: this.wordToReferences.size,
      referenceNodeCount: this.referenceToWords.size,
      fullRebuildCount: this.fullRebuildCount,
      lastFullRebuildWordReads: this.lastFullRebuildWordReads,
      targetedFullScanCount: this.targetedFullScanCount,
      lastTargetedScanWordReads: this.lastTargetedScanWordReads
    };
  }
  async updateWord(file, markdown) {
    const wordPath = normalizeGraphPath(file.path);
    if (!this.options.pathScope.isWordPath(wordPath)) {
      return {
        wordPath,
        referencePaths: [],
        storedReferencePaths: [],
        affectedReferencePaths: this.removeWord(wordPath),
        disabled: true
      };
    }
    const sourceMarkdown = markdown ?? await this.options.app.vault.cachedRead(file);
    if (isWordSyncDisabledForIndex(this.options.app, file, sourceMarkdown)) {
      return {
        wordPath,
        referencePaths: [],
        storedReferencePaths: [],
        affectedReferencePaths: this.removeWord(wordPath),
        disabled: true
      };
    }
    const referencePaths = resolveManagedReferencePaths(this.options.app, this.options.pathScope, file, sourceMarkdown);
    const affectedReferencePaths = this.setWordReferences(wordPath, new Set(referencePaths));
    const storedReferencePaths = toStoredReferenceRefs(this.options.pathScope, referencePaths);
    return {
      wordPath,
      referencePaths,
      storedReferencePaths,
      affectedReferencePaths,
      disabled: false
    };
  }
  removeWord(path) {
    const normalizedPath = normalizeGraphPath(path);
    const previousReferences = this.wordToReferences.get(normalizedPath) ?? /* @__PURE__ */ new Set();
    for (const referencePath of previousReferences) {
      this.scannedReferencePaths.delete(referencePath);
      const wordPaths = this.referenceToWords.get(referencePath);
      wordPaths?.delete(normalizedPath);
      if (wordPaths?.size === 0) {
        this.referenceToWords.delete(referencePath);
      }
    }
    this.wordToReferences.delete(normalizedPath);
    return sortedStrings(previousReferences);
  }
  findWordsReferencing(referencePath) {
    return sortedStrings(this.referenceToWords.get(normalizeGraphPath(referencePath)) ?? []);
  }
  async findWordsReferencingWithFallback(referencePath, options = {}) {
    const normalizedReferencePath = normalizeGraphPath(referencePath);
    if (options.forceScan) {
      return this.scanWordsReferencingReference(normalizedReferencePath);
    }
    const wordPaths = new Set(this.findWordsReferencing(normalizedReferencePath));
    const affectedReferencePaths = /* @__PURE__ */ new Set();
    affectedReferencePaths.add(normalizedReferencePath);
    if (this.isIndexBuilt) {
      return {
        wordPaths: sortedStrings(wordPaths),
        affectedReferencePaths: sortedStrings(affectedReferencePaths),
        scannedWordCount: 0
      };
    }
    return this.scanWordsReferencingReference(normalizedReferencePath);
  }
  async scanWordsReferencingReference(referencePath) {
    const normalizedReferencePath = normalizeGraphPath(referencePath);
    const wordPaths = /* @__PURE__ */ new Set();
    const affectedReferencePaths = /* @__PURE__ */ new Set([normalizedReferencePath]);
    let scannedWordCount = 0;
    for (const file of await this.getManagedWordFilesForScan()) {
      scannedWordCount += 1;
      const markdown = await this.options.app.vault.cachedRead(file);
      const result = await this.updateWord(file, markdown);
      for (const affectedPath of result.affectedReferencePaths) {
        affectedReferencePaths.add(affectedPath);
      }
      if (result.disabled) {
        continue;
      }
      if (result.referencePaths.includes(normalizedReferencePath)) {
        wordPaths.add(file.path);
      }
    }
    this.scannedReferencePaths.add(normalizedReferencePath);
    this.isIndexBuilt = true;
    this.targetedFullScanCount += 1;
    this.lastTargetedScanWordReads = scannedWordCount;
    return {
      referencePath: normalizedReferencePath,
      wordPaths: sortedStrings(wordPaths),
      affectedReferencePaths: sortedStrings(affectedReferencePaths),
      scannedWordCount
    };
  }
  async refreshReferenceUsage(referencePaths) {
    if (!referencePaths) {
      return this.emptyRepairResult();
    }
    return this.repairReferenceMetadata(referencePaths, {
      write: this.getReferenceMetadataWriteMode() === "auto",
      forceFreshScan: false
    });
  }
  async rebuildLegacyReferenceMetadata() {
    return this.repairAllReferenceMetadata({ write: true });
  }
  async repairAllReferenceMetadata(options = {}) {
    return this.repairReferenceMetadata(void 0, {
      write: options.write ?? true,
      forceFreshScan: true
    });
  }
  async repairReferenceMetadataForReference(referencePath, options = {}) {
    return this.repairReferenceMetadata([referencePath], {
      write: options.write ?? this.getReferenceMetadataWriteMode() === "auto",
      forceFreshScan: options.forceFreshScan ?? true
    });
  }
  async repairReferenceMetadata(referencePaths, options = {}) {
    const shouldWrite = options.write === true;
    const forceFreshScan = options.forceFreshScan === true;
    const affectedWordPaths = /* @__PURE__ */ new Set();
    const affectedReferencePaths = /* @__PURE__ */ new Set();
    const repairedWordPaths = /* @__PURE__ */ new Set();
    let scannedWordCount = 0;
    let targetReferencePaths;
    if (referencePaths) {
      targetReferencePaths = sortedStrings(referencePaths).filter(
        (referencePath) => this.options.pathScope.isReferencePath(referencePath)
      );
      if (forceFreshScan) {
        await this.rebuildAll();
        scannedWordCount = (await this.getManagedWordFilesForScan()).length;
      }
      for (const referencePath of targetReferencePaths) {
        const existingReferencedBy = this.readReferencePropertyWordPaths(referencePath);
        for (const wordPath of existingReferencedBy) {
          affectedWordPaths.add(wordPath);
        }
        const lookup = await this.findWordsReferencingWithFallback(referencePath);
        if (!forceFreshScan) {
          scannedWordCount += lookup.scannedWordCount;
        }
        for (const wordPath of lookup.wordPaths) {
          repairedWordPaths.add(wordPath);
          affectedWordPaths.add(wordPath);
        }
        for (const affectedReferencePath of lookup.affectedReferencePaths) {
          affectedReferencePaths.add(affectedReferencePath);
        }
        affectedReferencePaths.add(referencePath);
      }
    } else {
      await this.rebuildAll();
      scannedWordCount += (await this.getManagedWordFilesForScan()).length;
      targetReferencePaths = await this.getAllReferencePaths();
      for (const referencePath of targetReferencePaths) {
        affectedReferencePaths.add(referencePath);
        for (const wordPath of this.findWordsReferencing(referencePath)) {
          repairedWordPaths.add(wordPath);
          affectedWordPaths.add(wordPath);
        }
        for (const wordPath of this.readReferencePropertyWordPaths(referencePath)) {
          affectedWordPaths.add(wordPath);
        }
      }
    }
    let wordMetadataUpdated = 0;
    let referenceMetadataUpdated = 0;
    if (shouldWrite) {
      const wordFilesToRepair = referencePaths ? sortedStrings(affectedWordPaths).map((wordPath) => this.getMarkdownFileByPath(wordPath)).filter((file) => !!file && file.extension === "md" && this.options.pathScope.isWordPath(file.path)) : await this.getManagedWordFilesForScan();
      for (const wordFile of wordFilesToRepair) {
        const references = this.findReferencesForWord(wordFile.path);
        const storedReferencePaths = toStoredReferenceRefs(this.options.pathScope, references);
        if (await this.writeWordLegacyReferencePathsIfNeeded(wordFile, storedReferencePaths)) {
          wordMetadataUpdated += 1;
          affectedWordPaths.add(wordFile.path);
        }
      }
      for (const referencePath of targetReferencePaths) {
        const file = this.options.managedFiles.getFile(referencePath) ?? this.options.app.vault.getFileByPath(referencePath);
        if (!file || file.extension !== "md" || !this.options.pathScope.isReferencePath(file.path)) {
          continue;
        }
        if (await this.writeReferenceLegacyUsageIfNeeded(file)) {
          referenceMetadataUpdated += 1;
          affectedReferencePaths.add(file.path);
          for (const wordPath of this.findWordsReferencing(file.path)) {
            affectedWordPaths.add(wordPath);
          }
        }
      }
    }
    return {
      wordMetadataUpdated,
      referenceMetadataUpdated,
      affectedWordPaths: sortedStrings(affectedWordPaths),
      affectedReferencePaths: sortedStrings(affectedReferencePaths),
      wordPaths: sortedStrings(repairedWordPaths),
      scannedWordCount
    };
  }
  emptyRepairResult() {
    return {
      wordMetadataUpdated: 0,
      referenceMetadataUpdated: 0,
      affectedWordPaths: [],
      affectedReferencePaths: [],
      wordPaths: [],
      scannedWordCount: 0
    };
  }
  findReferencesForWord(wordPath) {
    return sortedStrings(this.wordToReferences.get(normalizeGraphPath(wordPath)) ?? []);
  }
  readReferencePropertyWordPaths(referencePath) {
    const normalizedPath = normalizeGraphPath(referencePath);
    const file = this.getMarkdownFileByPath(normalizedPath);
    if (!file || file.extension !== "md" || !this.options.pathScope.isReferencePath(file.path)) {
      return [];
    }
    return readReferencedByWordPaths(getFrontmatter(this.options.app, file)).map(normalizeGraphPath).filter((wordPath) => this.options.pathScope.isWordPath(wordPath));
  }
  invalidate(paths) {
    if (!paths) {
      this.isIndexBuilt = false;
      this.wordToReferences.clear();
      this.referenceToWords.clear();
      this.scannedReferencePaths.clear();
      return;
    }
    for (const path of paths) {
      const normalizedPath = normalizeGraphPath(path);
      if (this.options.pathScope.isWordPath(normalizedPath)) {
        this.removeWord(normalizedPath);
      }
      if (this.options.pathScope.isReferencePath(normalizedPath)) {
        this.scannedReferencePaths.delete(normalizedPath);
        const wordPaths = this.referenceToWords.get(normalizedPath) ?? /* @__PURE__ */ new Set();
        for (const wordPath of wordPaths) {
          this.wordToReferences.get(wordPath)?.delete(normalizedPath);
        }
        this.referenceToWords.delete(normalizedPath);
      }
    }
  }
  async writeWordLegacyReferencePathsIfNeeded(file, storedReferencePaths) {
    const currentStoredReferenceRefs = readStringArray(getFrontmatter(this.options.app, file)[FRONTMATTER_KEYS.referencePaths]);
    const frontmatter = getFrontmatter(this.options.app, file);
    const hasStableReferencePaths = Array.isArray(frontmatter[FRONTMATTER_KEYS.referencePaths]);
    const hasLegacyReferenceRefs = FRONTMATTER_KEYS.legacyReferenceRefs in frontmatter;
    if (stringArraysEqual(currentStoredReferenceRefs, storedReferencePaths) && hasStableReferencePaths && !hasLegacyReferenceRefs) {
      return false;
    }
    await this.options.writeFrontmatter(file, (nextFrontmatter) => {
      nextFrontmatter[FRONTMATTER_KEYS.referencePaths] = storedReferencePaths;
      delete nextFrontmatter[FRONTMATTER_KEYS.legacyReferenceRefs];
    });
    return true;
  }
  getReferenceMetadataWriteMode() {
    return this.options.getReferenceMetadataWriteMode?.() ?? "off";
  }
  setWordReferences(wordPath, nextReferences) {
    const normalizedWordPath = normalizeGraphPath(wordPath);
    const previousReferences = this.wordToReferences.get(normalizedWordPath) ?? /* @__PURE__ */ new Set();
    if (setsEqual(previousReferences, nextReferences)) {
      return [];
    }
    const affectedReferencePaths = /* @__PURE__ */ new Set([...previousReferences, ...nextReferences]);
    for (const referencePath of affectedReferencePaths) {
      this.scannedReferencePaths.delete(referencePath);
    }
    for (const referencePath of previousReferences) {
      const wordPaths = this.referenceToWords.get(referencePath);
      wordPaths?.delete(normalizedWordPath);
      if (wordPaths?.size === 0) {
        this.referenceToWords.delete(referencePath);
      }
    }
    if (nextReferences.size === 0) {
      this.wordToReferences.delete(normalizedWordPath);
      return sortedStrings(affectedReferencePaths);
    }
    const clonedReferences = cloneSet(nextReferences);
    this.wordToReferences.set(normalizedWordPath, clonedReferences);
    for (const referencePath of clonedReferences) {
      let wordPaths = this.referenceToWords.get(referencePath);
      if (!wordPaths) {
        wordPaths = /* @__PURE__ */ new Set();
        this.referenceToWords.set(referencePath, wordPaths);
      }
      wordPaths.add(normalizedWordPath);
    }
    return sortedStrings(affectedReferencePaths);
  }
  async writeReferenceLegacyUsageIfNeeded(referenceFile) {
    const frontmatter = getFrontmatter(this.options.app, referenceFile);
    const referenceId = readEudicLinkId(frontmatter) ?? createEudicLinkId("reference");
    const referencedByPaths = this.findWordsReferencing(referenceFile.path);
    const referencedBy = referencedByPaths.map((wordPath) => this.getMarkdownFileByPath(wordPath)).filter((file) => !!file && file.extension === "md").filter((file) => !isWordSyncDisabledFrontmatter(getFrontmatter(this.options.app, file))).sort((left, right) => left.path.localeCompare(right.path));
    for (const wordFile of referencedBy) {
      this.ensureWordReferencesInclude(wordFile.path, referenceFile.path);
    }
    const usageChanged = usageNeedsRewrite(frontmatter, referenceId, referencedBy);
    if (!usageChanged && !needsReferenceTypeBackfill(frontmatter)) {
      return false;
    }
    const nextReferencedByPaths = referencedBy.map((file) => file.path);
    const referencedByLinks = referencedBy.map((file) => buildWikiLink(file));
    await this.options.writeFrontmatter(referenceFile, (nextFrontmatter) => {
      ensureReferenceProperties(nextFrontmatter, referenceId);
      if (!usageChanged) {
        return;
      }
      nextFrontmatter[FRONTMATTER_KEYS.refCount] = referencedBy.length;
      nextFrontmatter[FRONTMATTER_KEYS.referencedBy] = nextReferencedByPaths;
      nextFrontmatter[FRONTMATTER_KEYS.referencedByLinks] = referencedByLinks;
      nextFrontmatter[FRONTMATTER_KEYS.usageUpdatedAt] = formatUsageUpdatedAt();
    });
    return true;
  }
  ensureWordReferencesInclude(wordPath, referencePath) {
    const normalizedWordPath = normalizeGraphPath(wordPath);
    const normalizedReferencePath = normalizeGraphPath(referencePath);
    let references = this.wordToReferences.get(normalizedWordPath);
    if (!references) {
      references = /* @__PURE__ */ new Set();
      this.wordToReferences.set(normalizedWordPath, references);
    }
    references.add(normalizedReferencePath);
    let wordPaths = this.referenceToWords.get(normalizedReferencePath);
    if (!wordPaths) {
      wordPaths = /* @__PURE__ */ new Set();
      this.referenceToWords.set(normalizedReferencePath, wordPaths);
    }
    wordPaths.add(normalizedWordPath);
  }
  getMarkdownFileByPath(path) {
    const normalizedPath = normalizeGraphPath(path);
    const registryFile = this.options.managedFiles.getFile(normalizedPath);
    if (registryFile?.extension === "md") {
      return registryFile;
    }
    const vaultFile = this.options.app.vault.getFileByPath(normalizedPath);
    if (vaultFile?.extension === "md") {
      return vaultFile;
    }
    const abstractFile = this.options.app.vault.getAbstractFileByPath?.(normalizedPath);
    if (abstractFile && "extension" in abstractFile && abstractFile.extension === "md") {
      return abstractFile;
    }
    return null;
  }
  async getAllReferencePaths() {
    return (await this.getManagedReferenceFilesForScan()).map((file) => file.path);
  }
  async getManagedWordFilesForScan() {
    return this.getManagedFilesForScan("word");
  }
  async getManagedReferenceFilesForScan() {
    return this.getManagedFilesForScan("reference");
  }
  async getManagedFilesForScan(kind) {
    const registryFiles = kind === "word" ? this.options.managedFiles.getWordFiles() : this.options.managedFiles.getReferenceFiles();
    if (registryFiles.length > 0) {
      return registryFiles;
    }
    return this.options.app.vault.getMarkdownFiles().filter((file) => kind === "word" ? this.options.pathScope.isWordPath(file.path) : this.options.pathScope.isReferencePath(file.path)).sort((left, right) => left.path.localeCompare(right.path));
  }
};

// src/root-reconcile.ts
var import_obsidian7 = require("obsidian");
var ANCHOR = /^\s*\^([A-Za-z0-9][A-Za-z0-9_-]*)\s*$/;
var EMBED = /!\[\[([^\[\]\n]+)\]\]/g;
var WORD = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}'’‐-]*(?=\s|$)/u;
function splitLines2(markdown) {
  return markdown.split(/\r?\n/);
}
function joinLines(lines, original) {
  return lines.join(original.includes("\r\n") ? "\r\n" : "\n");
}
function anchorAfter(lines, end) {
  let line = end + 1;
  while (line < lines.length && !lines[line]?.trim()) line += 1;
  const match = lines[line]?.match(ANCHOR);
  return match ? { id: match[1], line } : null;
}
function embed(path, id) {
  return `![[${path.replace(/\.md$/i, "")}#^${id}]]`;
}
function headword(body) {
  return body.trim().split("\n", 1)[0]?.trim() ?? "";
}
function wordKey(word) {
  return word.normalize("NFC").trim().toLowerCase();
}
function morphologyBlocks(markdown) {
  return findEudicBlockMatches(markdown).filter((block) => block.kind === MORPHOLOGY_BLOCK_KIND);
}
function blockMarkdown(lines, block) {
  return lines.slice(block.openingLine, block.closingLine + 1).join("\n");
}
function readRootStructure(markdown) {
  const lines = splitLines2(markdown);
  const cognates = lines.findIndex((line) => /^# Cognates\s*$/.test(line));
  const morphStart = lines.findIndex((line) => /^# Morphology\s*$/.test(line));
  const cogs = findEudicBlockMatches(markdown).filter(
    (block) => block.kind === "Cog." && block.openingLine > cognates && block.closingLine < morphStart
  );
  if (cognates < 0 || cogs.length !== 1) {
    throw new Error("Expected one Cog. block in the Root Entry's Cognates chapter.");
  }
  const cog = cogs[0];
  const cogId = anchorAfter(lines, cog.closingLine)?.id;
  if (!cogId?.startsWith("cog-") || !extractReferenceMarkdownByBlockId(markdown, cogId)) {
    throw new Error("The shared Cog. needs a unique ^cog-\u2026 block ID.");
  }
  const words = /* @__PURE__ */ new Map();
  for (const match of cog.body.matchAll(EMBED)) {
    const { linkpath, blockId } = parseReferenceEmbedTarget(match[1]);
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
function chainTerms(line, id) {
  const terms = /* @__PURE__ */ new Map();
  for (const member of line.trim().replace(/^[-*+]\s+/, "").replace(/\s+\^[\w-]+$/, "").split("\u2192")) {
    const text = member.trim();
    const word = text.replace(/^[*_]+/, "").replace(/([\p{L}\p{M}\p{N}])[*_]+(?=\s|$)/u, "$1").match(WORD)?.[0];
    if (!word) throw new Error(`Cannot read a word from ^${id}.`);
    const key = wordKey(word);
    if (terms.has(key)) throw new Error(`Duplicate word ${word} at ^${id}.`);
    terms.set(key, { word, text });
  }
  return terms;
}
function getRootReconcileWordKeys(markdown) {
  return [...readRootStructure(markdown).words.keys()];
}
function localTargets(markdown, cog) {
  return [...cog.body.matchAll(EMBED)].map((match) => parseReferenceEmbedTarget(match[1]).blockId);
}
function rootProfile(markdown, cog) {
  const ids = localTargets(markdown, cog).filter((id) => id.startsWith("profile-"));
  const definition = ids.length === 1 ? extractReferenceMarkdownByBlockId(markdown, ids[0]) : null;
  const profile = definition?.trim().match(/^([^=\n]+)=([^\n]+)$/);
  if (!profile) throw new Error("The Root Entry needs one anchored Profile definition.");
  return JSON.stringify([
    profile[1].split(/[,，]/).map(wordKey).sort(),
    profile[2].trim().replace(/[;；]$/, "").trim().replace(/\s+/g, " ")
  ]);
}
function readFamilies(markdown, cog) {
  const lines = splitLines2(markdown);
  const eligible = standaloneLines(lines);
  let heading = -1;
  let variant = "";
  const familyIds = new Set(localTargets(markdown, cog).filter((id) => /^(family|deriv)-/.test(id)));
  const families = [];
  for (let i = cog.closingLine + 1; i < lines.length; i += 1) {
    if (!eligible[i]) continue;
    const line = lines[i];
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
async function mergeCapturedRoot(app, scope, root, before, candidate, conflicts, blocked) {
  const original = readRootStructure(before);
  const incoming = readRootStructure(candidate);
  const originalCog = findEudicBlockMatches(before).find((block) => block.kind === "Cog.");
  const incomingCog = findEudicBlockMatches(candidate).find((block) => block.kind === "Cog.");
  if (rootProfile(before, originalCog) !== rootProfile(candidate, incomingCog)) {
    throw new Error("The captured Profile differs from the existing Root Entry.");
  }
  const families = readFamilies(before, originalCog);
  const capturedFamilies = readFamilies(candidate, incomingCog);
  const lines = splitLines2(before);
  const capturedLines = splitLines2(candidate);
  const eligible = standaloneLines(lines);
  const existingMorph = /* @__PURE__ */ new Map();
  const remember = (block) => {
    const key = wordKey(headword(block.body));
    const blocks = existingMorph.get(key) ?? [];
    blocks.push(block);
    existingMorph.set(key, blocks);
  };
  for (const block of morphologyBlocks(before)) if (block.openingLine > original.morphStart) remember(block);
  let unresolved = false;
  for (let i = original.morphStart + 1; i < lines.length; i += 1) {
    if (!eligible[i]) continue;
    const wiki = lines[i].trim().match(/^!\[\[([^\[\]]+)\]\]$/);
    if (!wiki) continue;
    const { linkpath, blockId } = parseReferenceEmbedTarget(wiki[1]);
    if (!linkpath || !blockId?.startsWith("morph-")) continue;
    const file = app.metadataCache.getFirstLinkpathDest(linkpath, root.path) ?? app.vault.getFileByPath(linkpath.endsWith(".md") ? linkpath : `${linkpath}.md`);
    const target = file && scope.isWordPath(file.path) ? extractReferenceMarkdownByBlockId(await app.vault.read(file), blockId) : null;
    const blocks = target ? morphologyBlocks(target) : [];
    if (blocks.length !== 1 || !file || wordKey(getConfiguredWord(getFrontmatter(app, file), file)) !== wordKey(headword(blocks[0].body))) {
      conflicts.push(`Unresolved or mismatched Morph. embed \xB7 ${lines[i].trim()}`);
      unresolved = true;
    } else remember(blocks[0]);
  }
  const additions = /* @__PURE__ */ new Map();
  const newVariants = /* @__PURE__ */ new Map();
  const addAt = (index, ...text) => {
    const existing = additions.get(index) ?? [];
    existing.push(...text);
    additions.set(index, existing);
  };
  const capturedMorph = morphologyBlocks(candidate).filter((block) => block.openingLine > incoming.morphStart);
  const parentByWord = /* @__PURE__ */ new Map();
  for (const family of families) for (const key of family.terms.keys()) {
    if (parentByWord.has(key)) blocked.add(key);
    else parentByWord.set(key, family);
  }
  for (const family of capturedFamilies) {
    const base = [...family.terms.keys()][0];
    const existing = parentByWord.get(base);
    const alias = families.find((old) => old.id === family.id);
    if (existing && [...existing.terms.keys()][0] !== base || alias && alias !== existing || existing?.variant && existing.variant !== family.variant || blocked.has(base) || !existing && (family.heading < 0 || !family.variant || extractReferenceMarkdownByBlockId(before, family.id))) {
      conflicts.push(`Family identity differs \xB7 ^${family.id}`);
      for (const key of family.terms.keys()) blocked.add(key);
      continue;
    }
    const terms = [];
    const blocks = [];
    for (const [key, term] of family.terms) {
      const previous = existing?.terms.get(key);
      const owners = parentByWord.get(key);
      const oldMorph = existingMorph.get(key) ?? [];
      const newMorph = capturedMorph.filter((block) => wordKey(headword(block.body)) === key);
      let reason;
      if (blocked.has(key) || owners && owners !== existing) reason = "ambiguous family";
      else if (previous && previous.text !== term.text) reason = "different derivation entry";
      else if (oldMorph.length > 1 || newMorph.length > 1) reason = "multiple Morph. blocks";
      else if (oldMorph.length && newMorph.length && !await compareMorphology(app, scope, oldMorph[0].body, root.path, newMorph[0].body, root.path)) reason = "different Morph. content";
      else if (unresolved && !oldMorph.length && newMorph.length && original.words.has(key)) reason = "an existing Morph. embed could not be resolved";
      if (reason) {
        conflicts.push(`${term.word} \xB7 ${reason}`);
        blocked.add(key);
        if (!existing && key === base) break;
        continue;
      }
      if (!previous) terms.push(term.text);
      if (!oldMorph.length && newMorph.length) blocks.push("", blockMarkdown(capturedLines, newMorph[0]));
    }
    if (existing) {
      const line = lines[existing.line];
      const anchorAt = line.lastIndexOf(` ^${existing.id}`);
      if (terms.length) lines[existing.line] = line.slice(0, anchorAt).trimEnd() + ` \u2192 ${terms.join("\u2192 ")}` + line.slice(anchorAt);
      if (blocks.length) addAt(existing.line + 1, ...blocks, "");
    } else if (terms.length && !blocked.has(base)) {
      const variantIndex = lines.findIndex((line, index) => index > original.morphStart && eligible[index] && line.trim() === family.variant);
      const nextVariant = variantIndex < 0 ? -1 : lines.findIndex((line, index) => index > variantIndex && eligible[index] && /^#{1,2} /.test(line));
      const insertAt = nextVariant < 0 ? lines.length : nextVariant;
      const section = ["", "---", "", capturedLines[family.heading], "", `- ${terms.join("\u2192 ")} ^${family.id}`, ...blocks, ""];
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
function standaloneLines(lines) {
  let fence = null;
  let frontmatter = /^\uFEFF?---\s*$/.test(lines[0] ?? "");
  return lines.map((line, index) => {
    if (frontmatter) {
      if (index > 0 && /^---\s*$/.test(line)) frontmatter = false;
      return false;
    }
    if (fence) {
      if (isClosingEudicBlockFenceLine2(line, fence)) fence = null;
      return false;
    }
    fence = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1] ?? null;
    return fence === null;
  });
}
function arrangeSharedCog(markdown, rootPath, cogId, resolveCog) {
  const lines = splitLines2(markdown);
  const eligible = standaloneLines(lines);
  const removed = /* @__PURE__ */ new Set();
  const tail = /* @__PURE__ */ new Map();
  const key = `${rootPath}#${cogId}`;
  for (const block of morphologyBlocks(markdown)) {
    if (!anchorAfter(lines, block.closingLine)?.id.startsWith("morph-")) continue;
    let divider = block.openingLine - 1;
    while (divider >= 0 && !lines[divider]?.trim()) divider -= 1;
    if (divider >= 0 && eligible[divider] && /^ {0,3}---[ \t]*$/.test(lines[divider] ?? "") && (divider === 0 || !lines[divider - 1]?.trim())) {
      for (let index = divider + 1; index < block.openingLine; index += 1) removed.add(index);
    }
  }
  let duplicates = 0;
  for (const [index, line] of lines.entries()) {
    if (!eligible[index]) continue;
    for (const match of line.matchAll(EMBED)) {
      const { linkpath, blockId } = parseReferenceEmbedTarget(match[1]);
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
      const hasDivider = previous >= 0 && eligible[previous] && /^ {0,3}---[ \t]*$/.test(lines[previous] ?? "") && (previous === 0 || !lines[previous - 1]?.trim());
      const next = lines[index + 1]?.trim() ?? "";
      const previousIsEmbed = previous >= 0 && /^!\[\[[^\[\]]+\]\]$/.test(lines[previous]?.trim() ?? "");
      const nextIsEmbed = /^!\[\[[^\[\]]+\]\]$/.test(next);
      if (!hasDivider && !previousIsEmbed && previous === index - 1 || next && next !== "---" && !nextIsEmbed) {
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
async function compareMorphology(app, scope, left, leftPath, right, rightPath) {
  const dependencies = [];
  for (const [body, path] of [[left, leftPath], [right, rightPath]]) {
    if (body.includes("#^profile-")) {
      await expandManagedReferenceEmbedsInMarkdownSegments(
        app,
        scope,
        body,
        path,
        void 0,
        0,
        void 0,
        void 0,
        { forSync: true, morphologyBody: true, dependencies }
      );
    }
  }
  if (left === right) return true;
  const profiles = dependencies.filter((dependency) => dependency.profile);
  if (!profiles.length) return false;
  const clean = (value) => value.trim().replace(/[;；]$/, "").trim();
  const canonical = (body) => body.replace(/^Root:[ \t]+(.+)$/gm, (_, field) => {
    const parts = field.match(/(?:!\[\[[^\]\n]+\]\]|[^;；])+|[;；]/g) ?? [];
    return "Root: " + parts.filter((part) => !/^[;；]$/.test(part) && part.trim()).map((part) => {
      const value = clean(part);
      const targets = /* @__PURE__ */ new Set();
      for (const profile of profiles) {
        const { blockId } = parseReferenceEmbedTarget(profile.target);
        const target = `${profile.path}#^${blockId}`;
        const definition = clean(profile.markdown ?? "");
        const match = definition.match(/^(.+?)\s*=\s*(.+)$/);
        const variant = value.match(/^(.+?)\s*=\s*(.+)$/);
        if (value === `![[${profile.target}]]` || value === definition || match && variant && match[2] === variant[2] && match[1].split(/[,，]/).some((form) => form.trim() === variant[1])) {
          targets.add(target);
        }
      }
      return targets.size === 1 ? [...targets][0] : value;
    }).join("\uFF1B");
  });
  return canonical(left) === canonical(right);
}
function putMorphology(markdown, word, source, equivalent) {
  const lines = splitLines2(markdown);
  const blocks = morphologyBlocks(markdown);
  const matches = blocks.filter((block) => wordKey(headword(block.body)) === wordKey(word));
  if (blocks.length > 1 || blocks.length === 1 && (matches.length !== 1 || !equivalent)) {
    throw new Error("The Word Entry already has a different or ambiguous Morph. block.");
  }
  const existing = matches[0];
  const anchor = existing ? anchorAfter(lines, existing.closingLine) : null;
  const id = anchor?.id ?? `morph-${wordKey(word).replace(/[^a-z0-9_-]+/g, "-").replace(/-+$/, "") || "word"}`;
  if (anchor) {
    if (extractReferenceMarkdownByBlockId(markdown, id) !== blockMarkdown(lines, existing)) {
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
function noteChange(file, before, after = before) {
  return { file, path: file.path, before, after };
}
async function planRootReconcile(app, scope, root, wordFiles, options = {}) {
  const before = await app.vault.read(root);
  const mergeConflicts = [];
  const blocked = /* @__PURE__ */ new Set();
  const original = options.candidate ? await mergeCapturedRoot(app, scope, root, before, options.candidate, mergeConflicts, blocked) : before;
  const properties = original.match(/^\uFEFF?---[^\S\r\n]*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  const frontmatter = properties ? (0, import_obsidian7.parseYaml)(properties[1]) : {};
  if (!scope.isReferencePath(root.path) || getReferenceType(frontmatter ?? {}) !== "root") {
    throw new Error("Open a Root Entry within the configured Reference folder.");
  }
  const { cogId, words, morphStart } = readRootStructure(original);
  const lines = splitLines2(original);
  const rootMorphology = /* @__PURE__ */ new Map();
  for (const block of morphologyBlocks(original).filter((block2) => block2.openingLine > morphStart)) {
    const key = wordKey(headword(block.body));
    const matches = rootMorphology.get(key) ?? [];
    matches.push(block);
    rootMorphology.set(key, matches);
  }
  const identities = /* @__PURE__ */ new Map();
  const aliases = /* @__PURE__ */ new Set();
  for (const file of wordFiles) {
    if (!scope.isWordPath(file.path)) continue;
    const metadata = getFrontmatter(app, file);
    const key = wordKey(getConfiguredWord(metadata, file));
    const candidates = identities.get(key) ?? /* @__PURE__ */ new Set();
    candidates.add(file);
    identities.set(key, candidates);
    for (const alias of getNormalizedAliases(metadata, file)) aliases.add(wordKey(alias));
  }
  const result = {
    root: noteChange(root, before, original),
    words: [],
    addedCog: 0,
    migratedMorph: 0,
    reusedMorph: 0,
    deduplicatedCog: 0,
    pending: [],
    conflicts: mergeConflicts
  };
  const noteReads = /* @__PURE__ */ new Map();
  const read = (file) => {
    let snapshot = noteReads.get(file);
    if (!snapshot) {
      const planned = options.snapshots?.get(file.path);
      snapshot = planned === void 0 ? app.vault.read(file) : Promise.resolve(planned);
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
    const { linkpath, blockId } = parseReferenceEmbedTarget(wiki[1]);
    if (!linkpath || !blockId) continue;
    const file = app.metadataCache.getFirstLinkpathDest(linkpath, root.path) ?? app.vault.getFileByPath(linkpath.endsWith(".md") ? linkpath : `${linkpath}.md`);
    if (!blockId.startsWith("morph-") && (!file || !scope.isWordPath(file.path))) continue;
    const target = file && scope.isWordPath(file.path) ? extractReferenceMarkdownByBlockId(await read(file), blockId) : null;
    if (!target || morphologyBlocks(target).length !== 1) {
      result.conflicts.push(`${root.path} \xB7 Unresolved Morph. embed ${line}`);
    }
  }
  const replacements = [];
  for (const [key, word] of words) {
    if (blocked.has(key)) continue;
    const candidates = identities.get(key);
    const file = candidates?.values().next().value;
    if (!file && !aliases.has(key)) {
      result.pending.push(word);
      continue;
    }
    if (!file || candidates.size !== 1) {
      result.conflicts.push(`${word} \xB7 Ambiguous or alias-only Word Entry`);
      continue;
    }
    if (options.blockedPaths?.has(file.path)) {
      result.conflicts.push(`${file.path} \xB7 incompatible Morph. proposals from multiple Root Entries`);
      continue;
    }
    if (isWordSyncExplicitlyDisabled(app, file)) {
      result.conflicts.push(`${file.path} \xB7 Word Entry is disabled`);
      continue;
    }
    const sources = rootMorphology.get(key) ?? [];
    if (sources.length > 1) {
      result.conflicts.push(`${file.path} \xB7 Multiple Morph. blocks in the Root Entry`);
      continue;
    }
    try {
      const before2 = await read(file);
      let after = before2;
      const source = sources[0];
      let migration;
      if (source) {
        const existing = morphologyBlocks(before2)[0];
        const equivalent = await compareMorphology(app, scope, source.body, root.path, existing?.body ?? source.body, file.path);
        migration = putMorphology(before2, word, blockMarkdown(lines, source), equivalent);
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
        if (!expected || morphologyBlocks(expected)[0]?.body !== (migration.reused ? morphologyBlocks(before2)[0]?.body : source.body)) {
          throw new Error(`The planned Morph. could not be verified at ^${migration.id}.`);
        }
        replacements.push({ block: source, text: embed(file.path, migration.id) });
        if (migration.reused) result.reusedMorph += 1;
        else result.migratedMorph += 1;
      }
      result.addedCog += Number(arranged.added);
      result.deduplicatedCog += arranged.duplicates;
      result.words.push(noteChange(file, before2, arranged.markdown));
    } catch (error) {
      result.conflicts.push(`${file.path} \xB7 ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  for (const { block, text } of replacements.sort((left, right) => right.block.openingLine - left.block.openingLine)) {
    lines.splice(block.openingLine, block.closingLine - block.openingLine + 1, text);
  }
  result.root.after = joinLines(lines, original);
  return result;
}
async function planRootReconcileBatch(app, scope, roots, wordFiles) {
  const proposed = /* @__PURE__ */ new Map();
  const valid = [];
  const errors = [];
  for (const root of roots) {
    try {
      const plan = await planRootReconcile(app, scope, root, wordFiles);
      valid.push(root);
      for (const note of plan.words) {
        const body = morphologyBlocks(note.after)[0]?.body;
        if (!body || body === morphologyBlocks(note.before)[0]?.body) continue;
        const entries = proposed.get(note.path) ?? /* @__PURE__ */ new Set();
        entries.add(body);
        proposed.set(note.path, entries);
      }
    } catch (error) {
      errors.push(`Skipped \xB7 ${root.path} \xB7 ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  const blockedPaths = new Set([...proposed].filter(([, entries]) => entries.size > 1).map(([path]) => path));
  const snapshots = /* @__PURE__ */ new Map();
  const plans = [];
  for (const root of valid) {
    try {
      const plan = await planRootReconcile(app, scope, root, wordFiles, { snapshots, blockedPaths });
      for (const note of plan.words) snapshots.set(note.path, note.after);
      plans.push(plan);
    } catch (error) {
      errors.push(`Skipped \xB7 ${root.path} \xB7 ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return { plans, errors };
}
async function applyRootReconcileChanges(words, roots, io) {
  const changed = [];
  try {
    const targets = [...words, ...roots];
    if (!targets.some((note) => note.before !== note.after)) return { changed };
    for (const note of targets) await io.assertCurrent(note, note.before);
    for (const note of words) {
      if (note.before === note.after) continue;
      await io.write(note);
      changed.push(note);
    }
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

// src/root-opportunity-index.ts
var RootOpportunityIndex = class {
  constructor() {
    this.keysByRoot = /* @__PURE__ */ new Map();
    this.rootsByKey = /* @__PURE__ */ new Map();
  }
  update(file, markdown) {
    this.remove(file.path);
    let keys;
    try {
      keys = new Set(getRootReconcileWordKeys(markdown));
    } catch {
      return;
    }
    this.keysByRoot.set(file.path, keys);
    for (const key of keys) {
      const files = this.rootsByKey.get(key) ?? /* @__PURE__ */ new Set();
      files.add(file);
      this.rootsByKey.set(key, files);
    }
  }
  remove(path, renamed) {
    for (const key of this.keysByRoot.get(path) ?? []) {
      const files = this.rootsByKey.get(key);
      for (const file of files) if (file.path === path || file === renamed) files.delete(file);
      if (!files.size) this.rootsByKey.delete(key);
    }
    this.keysByRoot.delete(path);
  }
  find(word) {
    return [...this.rootsByKey.get(word.normalize("NFC").trim().toLowerCase()) ?? []];
  }
  clear() {
    this.keysByRoot.clear();
    this.rootsByKey.clear();
  }
};

// src/root-preview-request.ts
var import_obsidian8 = require("obsidian");
var MAX_BYTES = 2e6;
var MAX_AGE_SECONDS = 1800;
async function readRootPreviewRequest(app, params) {
  const request = params.request;
  const adapter = app.vault.adapter;
  if (!import_obsidian8.Platform.isDesktopApp || !(adapter instanceof import_obsidian8.FileSystemAdapter) || !/^[a-f0-9]{32}$/.test(request ?? "")) {
    throw new Error("Invalid desktop Root Entry preview request.");
  }
  const fs = require("node:fs/promises");
  const { homedir } = require("node:os");
  const { join } = require("node:path");
  const directory = join(homedir(), "Library", "Caches", "bubei-capture-peng", "root-preview-v1");
  const info = await fs.lstat(directory);
  if (!info.isDirectory() || info.uid !== process.getuid?.() || info.mode & 63) {
    throw new Error("Root Entry preview cache is not private.");
  }
  const requestPath = join(directory, `${request}.json`);
  const { constants } = require("node:fs");
  const handle = await fs.open(requestPath, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  let data;
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.uid !== info.uid || stat.mode & 63 || stat.size > MAX_BYTES) throw new Error("Invalid preview request file.");
    data = JSON.parse(await handle.readFile("utf8"));
  } finally {
    await handle.close();
  }
  const age = Date.now() / 1e3 - data?.created;
  if (data?.version !== 1 || typeof data.created !== "number" || age < -10 || age > MAX_AGE_SECONDS || typeof data.vault !== "string" || await fs.realpath(adapter.getBasePath()) !== data.vault || typeof data.relative !== "string" || !data.relative.endsWith(".md") || /[\\:#\[\]\x00-\x1f]/.test(data.relative) || data.relative.split("/").some((part) => !part || part === "." || part === "..") || data.candidate !== null && typeof data.candidate !== "string") {
    throw new Error("Expired or invalid Root Entry request, or the Vault does not match.");
  }
  const receipt = join(directory, `${request}.ready`);
  try {
    await fs.lstat(receipt);
    throw new Error("This Root Entry request has already been opened.");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  return {
    relative: data.relative,
    candidate: data.candidate ?? void 0,
    acknowledge: async () => {
      await fs.writeFile(receipt, "", { flag: "wx", mode: 384 });
    }
  };
}

// src/reference-sync.ts
function selectReferenceSyncTargets(wordPaths, options) {
  const paths = Array.from(new Set(wordPaths)).sort((left, right) => left.localeCompare(right));
  const runnableFiles = [];
  let unavailable = 0;
  let alreadySyncing = 0;
  for (const path of paths) {
    const file = options.resolveFile(path);
    if (!file || !options.canSyncFile(file)) {
      unavailable += 1;
      continue;
    }
    if (options.isSyncInFlight(file)) {
      alreadySyncing += 1;
      continue;
    }
    runnableFiles.push(file);
  }
  return {
    referenced: paths.length,
    runnableFiles,
    unavailable,
    alreadySyncing
  };
}
function getReferenceSyncCompletionNotice(summary) {
  return [
    `Eudic Sync: checked ${summary.checked}`,
    `uploaded ${summary.uploaded}`,
    `unchanged ${summary.unchanged}`,
    `failed ${summary.failed}`,
    `unavailable ${summary.unavailable}`,
    `already syncing ${summary.alreadySyncing}.`
  ].join(", ");
}

// src/semantic-block-automation-resolver.ts
function normalizeResolverPath(path) {
  return path.trim().replace(/\\/g, "/").replace(/\/+/g, "/");
}
function encodeQuery2(params) {
  return Object.entries(params).map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join("&");
}
function buildWordProtocolUrl(app, id, word) {
  return `obsidian://eudic-sync?${encodeQuery2({
    vault: app.vault.getName(),
    kind: "word",
    id,
    word
  })}`;
}
var SemanticBlockAutomationResolver = class {
  constructor(options) {
    this.options = options;
    this.referenceTargetsByPath = /* @__PURE__ */ new Map();
  }
  invalidateReferenceLinkTargets(referencePaths) {
    if (!referencePaths) {
      this.referenceTargetsByPath.clear();
      return;
    }
    for (const referencePath of referencePaths) {
      this.referenceTargetsByPath.delete(normalizeResolverPath(referencePath));
    }
  }
  async getTransformOptionsForSourcePath(resolveOptions) {
    const sourcePath = normalizeResolverPath(resolveOptions.sourcePath ?? "");
    const sourceFile = this.options.managedFiles.getFile(sourcePath) ?? this.options.app.vault.getFileByPath(sourcePath);
    if (!sourceFile || sourceFile.extension !== "md") {
      return null;
    }
    const settings = this.options.getSettings();
    if (this.options.pathScope.isWordPath(sourceFile.path)) {
      const wordTarget = this.getWordTarget(sourceFile, resolveOptions);
      return wordTarget ? buildWordSemanticBlockTransformOptions(settings, wordTarget) : null;
    }
    if (this.options.pathScope.isReferencePath(sourceFile.path)) {
      const currentWordTarget = resolveOptions.currentWordFile ? this.getWordTarget(resolveOptions.currentWordFile, resolveOptions) : null;
      const referenceTargets = await this.getReferenceSemanticTargets(sourceFile, resolveOptions);
      return buildReferenceSemanticBlockTransformOptions(
        settings,
        currentWordTarget?.word ?? referenceTargets.currentWordTarget?.word ?? null,
        referenceTargets.linkTargets
      );
    }
    return null;
  }
  getReferenceSemanticTargets(referenceFile, resolveOptions) {
    if (resolveOptions.currentWordFile || resolveOptions.currentWord || resolveOptions.currentWordLinkId || resolveOptions.embeddedFromPath) {
      return this.resolveReferenceSemanticTargets(referenceFile, resolveOptions);
    }
    const normalizedPath = normalizeResolverPath(referenceFile.path);
    const cached = this.referenceTargetsByPath.get(normalizedPath);
    if (cached) {
      return Promise.resolve(cached.targets);
    }
    return this.resolveReferenceSemanticTargets(referenceFile, resolveOptions).then((targets) => {
      this.referenceTargetsByPath.set(normalizedPath, {
        referencePath: normalizedPath,
        targets
      });
      return targets;
    });
  }
  async resolveReferenceSemanticTargets(referenceFile, resolveOptions) {
    const propertyWordPaths = this.getReferencePropertyWordPaths(referenceFile);
    const graphWordPaths = this.options.referenceIndex?.findWordsReferencing(referenceFile.path) ?? [];
    const wordPaths = new Set(propertyWordPaths);
    for (const wordPath of graphWordPaths) {
      wordPaths.add(wordPath);
    }
    if ((propertyWordPaths.length === 0 || propertyWordPaths.length > 0 && graphWordPaths.length === 0) && this.options.referenceIndex?.repairReferenceMetadataForReference) {
      const lookup = await this.options.referenceIndex.repairReferenceMetadataForReference(referenceFile.path, {
        forceFreshScan: true
      });
      for (const wordPath of lookup.wordPaths) {
        wordPaths.add(wordPath);
      }
      for (const wordPath of this.getReferencePropertyWordPaths(referenceFile)) {
        wordPaths.add(wordPath);
      }
    }
    const currentWordFile = resolveOptions.currentWordFile ?? null;
    const currentWordReferences = currentWordFile ? this.currentWordReferencesReference(wordPaths, currentWordFile, resolveOptions) : false;
    const currentWordTarget = currentWordReferences && currentWordFile ? this.getWordTarget(currentWordFile, resolveOptions) : null;
    if (currentWordReferences && currentWordFile) {
      wordPaths.add(currentWordFile.path);
    }
    const targets = [];
    for (const wordPath of Array.from(wordPaths).sort((left, right) => left.localeCompare(right))) {
      const wordFile = this.options.managedFiles.getFile(wordPath) ?? this.options.app.vault.getFileByPath(wordPath);
      if (!wordFile || wordFile.extension !== "md" || !this.options.pathScope.isWordPath(wordFile.path)) {
        continue;
      }
      const wordTarget = this.getWordTarget(wordFile, {});
      if (wordTarget?.linkUrl) {
        targets.push({
          word: wordTarget.word,
          linkUrl: wordTarget.linkUrl
        });
      }
    }
    return {
      currentWordTarget,
      linkTargets: mergeSemanticBlockLinkTargets(currentWordTarget, targets)
    };
  }
  currentWordReferencesReference(referenceWordPaths, currentWordFile, resolveOptions) {
    if (resolveOptions.embeddedFromPath && normalizeResolverPath(resolveOptions.embeddedFromPath) === normalizeResolverPath(currentWordFile.path)) {
      return true;
    }
    return Array.from(referenceWordPaths).map(normalizeResolverPath).includes(normalizeResolverPath(currentWordFile.path));
  }
  getReferencePropertyWordPaths(referenceFile) {
    const fromIndex = this.options.referenceIndex?.readReferencePropertyWordPaths?.(referenceFile.path);
    if (fromIndex) {
      return fromIndex;
    }
    return readStringArray(getFrontmatter(this.options.app, referenceFile)[FRONTMATTER_KEYS.referencedBy]).map(normalizeResolverPath).filter((wordPath) => this.options.pathScope.isWordPath(wordPath));
  }
  getWordTarget(wordFile, resolveOptions) {
    const context = getWordNoteContext(this.options.app, this.options.pathScope, wordFile);
    if (!context) {
      return null;
    }
    if (resolveOptions.currentWordFile && normalizeResolverPath(wordFile.path) === normalizeResolverPath(resolveOptions.currentWordFile.path) && resolveOptions.currentWord && resolveOptions.currentWordLinkId) {
      return {
        word: resolveOptions.currentWord,
        linkUrl: buildWordProtocolUrl(this.options.app, resolveOptions.currentWordLinkId, resolveOptions.currentWord)
      };
    }
    const frontmatter = getFrontmatter(this.options.app, wordFile);
    const linkId = readNullableString(frontmatter[FRONTMATTER_KEYS.eudicLinkId]);
    return {
      word: context.word,
      linkUrl: linkId ? buildWordProtocolUrl(this.options.app, linkId, context.word) : null
    };
  }
};

// src/semantic-block-edit-interaction.ts
var LIVE_EUDIC_BLOCK_SELECTOR = ".cm-preview-code-block.cm-lang-eudic-block";
var NATIVE_EDIT_ACTIONS_CLASS = "embed-actions";
var NATIVE_EDIT_BUTTON_SELECTOR = ".edit-block-button";
var INTERACTIVE_TARGET_SELECTOR = [
  "a",
  "button",
  "input",
  "textarea",
  "select",
  "summary",
  '[role="button"]',
  '[role="link"]',
  '[contenteditable="true"]'
].join(", ");
function getClosestCapableElement(target) {
  if (!target || typeof target.closest !== "function") {
    const parentElement = target?.parentElement;
    return parentElement && typeof parentElement.closest === "function" ? parentElement : null;
  }
  return target;
}
function isInteractiveTarget(target, interactionBoundary) {
  const targetElement = getClosestCapableElement(target);
  if (!targetElement || !interactionBoundary.contains(targetElement)) {
    return true;
  }
  const interactiveElement = targetElement.closest(INTERACTIVE_TARGET_SELECTOR);
  return interactiveElement !== null && interactionBoundary.contains(interactiveElement);
}
function shouldActivateEudicBlockEdit(event, selection, interactionBoundary) {
  if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return false;
  }
  if (selection?.isCollapsed === false || isInteractiveTarget(event.target, interactionBoundary)) {
    return false;
  }
  return true;
}
function findNativeEudicBlockEditButton(previewEl) {
  const liveBlock = previewEl.closest(LIVE_EUDIC_BLOCK_SELECTOR);
  if (!liveBlock) {
    return null;
  }
  const actions = Array.from(liveBlock.children).find((child) => child.classList.contains(NATIVE_EDIT_ACTIONS_CLASS));
  return actions?.querySelector(NATIVE_EDIT_BUTTON_SELECTOR) ?? null;
}
function activateEudicBlockEdit(previewEl, event, selection, enterEditMode) {
  if (!shouldActivateEudicBlockEdit(event, selection, previewEl)) {
    return false;
  }
  const editButton = findNativeEudicBlockEditButton(previewEl);
  if (!editButton) {
    return false;
  }
  if (!enterEditMode()) {
    return false;
  }
  event.preventDefault();
  event.stopPropagation();
  return true;
}
function enhanceNativeEudicBlockEditButton(editButton) {
  editButton.classList.add("eudic-sync-block-edit-button");
  if (!editButton.getAttribute("aria-label")) {
    editButton.setAttribute("aria-label", "Edit Eudic block");
  }
  editButton.setAttribute("role", "button");
  editButton.setAttribute("tabindex", "0");
}
function activateEudicBlockEditFromKeyboard(event, enterEditMode) {
  if (event.key !== "Enter" && event.key !== " ") {
    return false;
  }
  if (!enterEditMode()) {
    return false;
  }
  event.preventDefault();
  event.stopPropagation();
  return true;
}

// src/settings.ts
var import_obsidian11 = require("obsidian");

// src/folder-suggest.ts
var import_obsidian9 = require("obsidian");
function normalizeFolderPath(value) {
  return (0, import_obsidian9.normalizePath)(value.trim()).replace(/^\/+|\/+$/g, "");
}
function uniqueOrdered(values) {
  const seen = /* @__PURE__ */ new Set();
  const ordered = [];
  for (const value of values) {
    if (seen.has(value)) {
      continue;
    }
    seen.add(value);
    ordered.push(value);
  }
  return ordered;
}
var FolderInputSuggest = class extends import_obsidian9.AbstractInputSuggest {
  constructor(app, textInputEl, onChoose) {
    super(app, textInputEl);
    this.onChoose = onChoose;
  }
  getSuggestions(query) {
    const normalizedQuery = normalizeFolderPath(query).toLowerCase();
    const folderPaths = uniqueOrdered(
      this.app.vault.getAllLoadedFiles().filter((entry) => entry instanceof import_obsidian9.TFolder).map((folder) => normalizeFolderPath(folder.path)).filter(Boolean)
    ).sort((left, right) => left.localeCompare(right));
    if (!normalizedQuery) {
      return folderPaths;
    }
    return folderPaths.filter((folderPath) => folderPath.toLowerCase().includes(normalizedQuery));
  }
  renderSuggestion(value, el) {
    el.createDiv({ text: value });
  }
  selectSuggestion(value, _evt) {
    this.setValue(value);
    void this.onChoose(value);
    this.close();
  }
};

// src/settings-data.ts
var import_obsidian10 = require("obsidian");
var LEGACY_AUTO_EXTRACT_PENDING_REFERENCES_SETTING = "enableAutoExtractPendingExamplesOnSave";
var SETTINGS_BACKUP_TYPE = "settings-backup";
var SETTINGS_BACKUP_VERSION = 1;
var IMPORTABLE_SETTINGS_KEYS = [
  "wordFolder",
  "referenceFolder",
  "authorizationToken",
  "newWordDefaultStudylists",
  "noteOutputMode",
  "includeMorphologyInEudicNotes",
  "enableAutoBoldMarkersOnEdit",
  "boldMarkers",
  "enableSemanticBlockWordBold",
  "semanticBlockWordBoldKinds",
  "enableSemanticBlockMarkerBold",
  "enableSemanticBlockWordLinks",
  "semanticBlockWordLinkKinds",
  "semanticBlockKindPresets",
  "enableAutoExtractPendingReferencesOnSave",
  "enableAutoSyncWordOnLeave",
  "referenceMetadataWriteMode",
  "enableHeaderSyncButton",
  "enableStatusBarSyncButton"
];
function isRecord(value) {
  return typeof value === "object" && value !== null;
}
function normalizeFolderPath2(value) {
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }
  return (0, import_obsidian10.normalizePath)(trimmed).replace(/^\/+|\/+$/g, "");
}
function readString(value) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
function readStringArray2(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((entry) => typeof entry === "string").map((entry) => normalizeFolderPath2(entry)).filter(Boolean);
}
function readLiteralStringArray(value, fallback) {
  if (!Array.isArray(value)) {
    return fallback;
  }
  const seen = /* @__PURE__ */ new Set();
  const result = [];
  for (const entry of value) {
    if (typeof entry !== "string") {
      continue;
    }
    const marker = entry.trim();
    if (!marker || seen.has(marker)) {
      continue;
    }
    seen.add(marker);
    result.push(marker);
  }
  return result;
}
function readNumber2(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function joinNormalizedPath(parent, child) {
  if (!parent) {
    return child;
  }
  if (!child) {
    return parent;
  }
  return normalizeFolderPath2(`${parent}/${child}`);
}
function rewriteLegacyExamplesFolderToReferences(path) {
  const normalizedPath = normalizeFolderPath2(path);
  if (!normalizedPath) {
    return "";
  }
  const segments = normalizedPath.split("/").filter(Boolean);
  if (segments[segments.length - 1] !== "Examples") {
    return normalizedPath;
  }
  segments[segments.length - 1] = "References";
  return segments.join("/");
}
function readBoolean(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}
function readStudylistCache(value) {
  if (!isRecord(value)) {
    return DEFAULT_SETTINGS.studylistCache;
  }
  const categories = Array.isArray(value.categories) ? value.categories.filter(isRecord).map((category) => ({
    id: readString(category.id) ?? "",
    language: readString(category.language) ?? "",
    name: readString(category.name) ?? ""
  })).filter((category) => category.id && category.language && category.name) : [];
  return {
    categories,
    refreshedAt: readString(value.refreshedAt)
  };
}
function readStudylistCategories(value, fallback = []) {
  if (!Array.isArray(value)) {
    return fallback.map((category) => ({ ...category }));
  }
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  for (const entry of value) {
    if (!isRecord(entry)) {
      continue;
    }
    const id = readString(entry.id);
    const language = readString(entry.language)?.toLocaleLowerCase() ?? null;
    const name = readString(entry.name);
    if (!id || !language || !name) {
      continue;
    }
    const key = `${language}\0${id}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push({ id, language, name });
  }
  return result;
}
function hasExactStudylistCategories(value, expected) {
  if (!Array.isArray(value) || value.length !== expected.length) {
    return false;
  }
  return value.every((entry, index) => {
    if (!isRecord(entry)) {
      return false;
    }
    const category = expected[index];
    return entry.id === category?.id && entry.language === category?.language && entry.name === category?.name;
  });
}
function refreshSelectedStudylistSnapshots(selected, cache) {
  const cachedByKey = new Map(
    cache.categories.map((category) => [`${category.language.trim().toLocaleLowerCase()}\0${category.id.trim()}`, category])
  );
  return readStudylistCategories(selected).map((category) => ({
    ...cachedByKey.get(`${category.language.toLocaleLowerCase()}\0${category.id}`) ?? category
  }));
}
function readNoteOutputMode(value) {
  return value === "compatible" ? "compatible" : "minimal";
}
function readReferenceMetadataWriteMode(value, rawNoteOutputFormatVersion) {
  if (value === "manual") {
    return "manual";
  }
  if (value === "off") {
    return rawNoteOutputFormatVersion < 7 ? "auto" : "off";
  }
  return "auto";
}
function pickImportableSettings(settings) {
  const result = {};
  for (const key of IMPORTABLE_SETTINGS_KEYS) {
    const value = settings[key];
    result[key] = key === "newWordDefaultStudylists" ? settings.newWordDefaultStudylists.map((category) => ({ ...category })) : Array.isArray(value) ? [...value] : value;
  }
  return result;
}
function buildExportSettingsPayload(settings) {
  return {
    plugin: PLUGIN_ID,
    type: SETTINGS_BACKUP_TYPE,
    version: SETTINGS_BACKUP_VERSION,
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    settings: pickImportableSettings(settings)
  };
}
function readImportedSettingsPayload(rawData) {
  if (!isRecord(rawData)) {
    throw new Error(`${PLUGIN_NAME}: invalid settings backup file.`);
  }
  if (readString(rawData.plugin) !== PLUGIN_ID) {
    throw new Error(`${PLUGIN_NAME}: this file is not an eudic-sync settings backup.`);
  }
  if (readString(rawData.type) !== SETTINGS_BACKUP_TYPE) {
    throw new Error(`${PLUGIN_NAME}: unsupported settings backup type.`);
  }
  if (readNumber2(rawData.version) !== SETTINGS_BACKUP_VERSION) {
    throw new Error(`${PLUGIN_NAME}: unsupported settings backup version.`);
  }
  if (!isRecord(rawData.settings)) {
    throw new Error(`${PLUGIN_NAME}: settings backup is missing a valid settings object.`);
  }
  const loadResult = migrateLoadedSettings(rawData.settings);
  return {
    settings: pickImportableSettings(loadResult.settings),
    notices: loadResult.notices
  };
}
function migrateLoadedSettings(rawData) {
  const raw = isRecord(rawData) ? rawData : {};
  const notices = [];
  const rawNoteOutputFormatVersion = readNumber2(raw.noteOutputFormatVersion) ?? 1;
  const hasLegacyPathKeys = "libraryRoot" in raw || "syncFolders" in raw || "watchOnlyFolders" in raw || "excludeFolders" in raw;
  const hasLegacyAutoSyncOnSave = "enableAutoSyncWordOnSave" in raw;
  const legacyLibraryRoot = normalizeFolderPath2(readString(raw.libraryRoot) ?? DEFAULT_SETTINGS.wordFolder.split("/")[0] ?? "");
  const legacySyncFolders = readStringArray2(raw.syncFolders);
  const legacyWatchFolders = readStringArray2(raw.watchOnlyFolders);
  if (legacySyncFolders.length > 1) {
    notices.push(`${PLUGIN_NAME}: multiple legacy sync folders were found. Only the first folder was kept.`);
  }
  if (legacyWatchFolders.length > 1) {
    notices.push(`${PLUGIN_NAME}: multiple legacy watch-only folders were found. Only the first folder was kept.`);
  }
  const derivedLegacyWordFolder = joinNormalizedPath(legacyLibraryRoot, legacySyncFolders[0] ?? "Words");
  const derivedLegacyReferenceFolder = rewriteLegacyExamplesFolderToReferences(
    joinNormalizedPath(legacyLibraryRoot, legacyWatchFolders[0] ?? "Examples")
  );
  const normalizedWordFolder = normalizeFolderPath2(readString(raw.wordFolder) ?? "") || derivedLegacyWordFolder || DEFAULT_SETTINGS.wordFolder;
  const normalizedReferenceFolder = rewriteLegacyExamplesFolderToReferences(readString(raw.referenceFolder) ?? "") || derivedLegacyReferenceFolder || DEFAULT_SETTINGS.referenceFolder;
  const studylistCache = readStudylistCache(raw.studylistCache);
  const newWordDefaultStudylists = refreshSelectedStudylistSnapshots(
    readStudylistCategories(raw.newWordDefaultStudylists, DEFAULT_SETTINGS.newWordDefaultStudylists),
    studylistCache
  );
  const settings = {
    wordFolder: normalizedWordFolder,
    notifyNewWordRootMatches: readBoolean(raw.notifyNewWordRootMatches, DEFAULT_SETTINGS.notifyNewWordRootMatches),
    referenceFolder: normalizedReferenceFolder,
    authorizationToken: readString(raw.authorizationToken) ?? DEFAULT_SETTINGS.authorizationToken,
    studylistCache,
    newWordDefaultStudylists,
    noteOutputMode: readNoteOutputMode(raw.noteOutputMode),
    includeMorphologyInEudicNotes: readBoolean(raw.includeMorphologyInEudicNotes, true),
    noteOutputFormatVersion: isRecord(rawData) ? rawNoteOutputFormatVersion : NOTE_OUTPUT_FORMAT_VERSION,
    enableAutoBoldMarkersOnEdit: readBoolean(
      raw.enableAutoBoldMarkersOnEdit,
      DEFAULT_SETTINGS.enableAutoBoldMarkersOnEdit
    ),
    boldMarkers: readLiteralStringArray(raw.boldMarkers, DEFAULT_SETTINGS.boldMarkers),
    enableSemanticBlockWordBold: readBoolean(
      raw.enableSemanticBlockWordBold,
      DEFAULT_SETTINGS.enableSemanticBlockWordBold
    ),
    semanticBlockWordBoldKinds: readLiteralStringArray(
      raw.semanticBlockWordBoldKinds,
      DEFAULT_SETTINGS.semanticBlockWordBoldKinds
    ),
    enableSemanticBlockMarkerBold: readBoolean(
      raw.enableSemanticBlockMarkerBold,
      DEFAULT_SETTINGS.enableSemanticBlockMarkerBold
    ),
    enableSemanticBlockWordLinks: readBoolean(
      raw.enableSemanticBlockWordLinks,
      DEFAULT_SETTINGS.enableSemanticBlockWordLinks
    ),
    semanticBlockWordLinkKinds: readLiteralStringArray(
      raw.semanticBlockWordLinkKinds,
      DEFAULT_SETTINGS.semanticBlockWordLinkKinds
    ),
    semanticBlockKindPresets: readLiteralStringArray(
      raw.semanticBlockKindPresets,
      DEFAULT_SETTINGS.semanticBlockKindPresets
    ),
    enableAutoExtractPendingReferencesOnSave: readBoolean(
      raw.enableAutoExtractPendingReferencesOnSave,
      readBoolean(
        raw[LEGACY_AUTO_EXTRACT_PENDING_REFERENCES_SETTING],
        DEFAULT_SETTINGS.enableAutoExtractPendingReferencesOnSave
      )
    ),
    enableAutoSyncWordOnLeave: readBoolean(
      raw.enableAutoSyncWordOnLeave,
      readBoolean(raw.enableAutoSyncWordOnSave, DEFAULT_SETTINGS.enableAutoSyncWordOnLeave)
    ),
    referenceMetadataWriteMode: readReferenceMetadataWriteMode(raw.referenceMetadataWriteMode, rawNoteOutputFormatVersion),
    enableHeaderSyncButton: readBoolean(raw.enableHeaderSyncButton, DEFAULT_SETTINGS.enableHeaderSyncButton),
    enableStatusBarSyncButton: readBoolean(raw.enableStatusBarSyncButton, DEFAULT_SETTINGS.enableStatusBarSyncButton)
  };
  const changed = hasLegacyPathKeys || !isRecord(rawData) || readString(raw.wordFolder) !== settings.wordFolder || readString(raw.referenceFolder) !== settings.referenceFolder || hasLegacyAutoSyncOnSave || !("wordFolder" in raw) || !("referenceFolder" in raw) || !("studylistCache" in raw) || !hasExactStudylistCategories(raw.newWordDefaultStudylists, settings.newWordDefaultStudylists) || "defaultStudylistSource" in raw || !("noteOutputFormatVersion" in raw) || typeof raw.includeMorphologyInEudicNotes !== "boolean" || !("enableAutoBoldMarkersOnEdit" in raw) || !("boldMarkers" in raw) || !("enableSemanticBlockWordBold" in raw) || !("semanticBlockWordBoldKinds" in raw) || !("enableSemanticBlockMarkerBold" in raw) || !("enableSemanticBlockWordLinks" in raw) || !("semanticBlockWordLinkKinds" in raw) || !("semanticBlockKindPresets" in raw) || !("enableAutoExtractPendingReferencesOnSave" in raw) || LEGACY_AUTO_EXTRACT_PENDING_REFERENCES_SETTING in raw || !("enableAutoSyncWordOnLeave" in raw) || !("referenceMetadataWriteMode" in raw) || raw.referenceMetadataWriteMode !== settings.referenceMetadataWriteMode;
  return {
    settings,
    changed,
    notices
  };
}

// src/studylist-settings-model.ts
function getStudylistCategoryKey(category) {
  return `${category.language.trim().toLocaleLowerCase()}\0${category.id.trim()}`;
}
function matchesQuery(category, query) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) {
    return true;
  }
  return [category.name, category.language, category.id].some((value) => value.toLocaleLowerCase().includes(normalizedQuery));
}
function compareItems(left, right) {
  if (left.selected !== right.selected) {
    return left.selected ? -1 : 1;
  }
  return left.category.name.localeCompare(right.category.name);
}
function buildStudylistSelectionGroups(cached, selected, query) {
  const selectedKeys = new Set(selected.map(getStudylistCategoryKey));
  const cachedKeys = new Set(cached.map(getStudylistCategoryKey));
  const availableGroups = /* @__PURE__ */ new Map();
  for (const category of cached) {
    if (!matchesQuery(category, query)) {
      continue;
    }
    const language = category.language.trim().toLocaleLowerCase();
    const items = availableGroups.get(language) ?? [];
    items.push({
      key: getStudylistCategoryKey(category),
      category: { ...category },
      selected: selectedKeys.has(getStudylistCategoryKey(category)),
      available: true
    });
    availableGroups.set(language, items);
  }
  const groups = Array.from(availableGroups.entries()).sort(([left], [right]) => left.localeCompare(right)).map(([language, items]) => ({
    key: `language:${language}`,
    label: language,
    unavailable: false,
    items: items.sort(compareItems)
  }));
  const unavailableItems = selected.filter((category) => !cachedKeys.has(getStudylistCategoryKey(category)) && matchesQuery(category, query)).map((category) => ({
    key: getStudylistCategoryKey(category),
    category: { ...category },
    selected: true,
    available: false
  })).sort(compareItems);
  if (unavailableItems.length > 0) {
    groups.push({
      key: "unavailable",
      label: "Unavailable in Eudic",
      unavailable: true,
      items: unavailableItems
    });
  }
  return groups;
}
function getStudylistSelectionSummary(selected) {
  if (selected.length === 0) {
    return "None selected";
  }
  const visibleNames = selected.slice(0, 2).map((category) => category.name);
  const remaining = selected.length - visibleNames.length;
  return `${selected.length} selected: ${visibleNames.join(", ")}${remaining > 0 ? ` +${remaining} more` : ""}`;
}

// src/settings-update-queue.ts
var DebouncedSettingsCommitter = class {
  constructor(options) {
    this.options = options;
    this.pending = {};
    this.timer = null;
    this.commitQueue = Promise.resolve();
  }
  schedule(partial) {
    Object.assign(this.pending, partial);
    if (this.timer !== null) {
      globalThis.clearTimeout(this.timer);
    }
    this.timer = globalThis.setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, this.options.delayMs);
  }
  flush() {
    if (this.timer !== null) {
      globalThis.clearTimeout(this.timer);
      this.timer = null;
    }
    if (Object.keys(this.pending).length === 0) {
      return this.commitQueue;
    }
    const batch = this.pending;
    this.pending = {};
    this.commitQueue = this.commitQueue.then(() => this.options.commit(batch));
    return this.commitQueue;
  }
};

// src/settings.ts
function normalizePathInput(value) {
  const normalized = normalizeFolderPath2(value);
  return normalized ? (0, import_obsidian11.normalizePath)(normalized) : "";
}
function createSection(containerEl, title, description) {
  const sectionEl = containerEl.createDiv({ cls: "eudic-sync-settings-section" });
  sectionEl.createEl("h3", { text: title });
  sectionEl.createDiv({ cls: "eudic-sync-settings-section-description", text: description });
  return sectionEl;
}
function parseLines(value) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}
function configureTextarea(text, rows) {
  text.inputEl.rows = rows;
}
function toErrorMessage(error) {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
function padTimestampPart(value) {
  return String(value).padStart(2, "0");
}
function formatBackupFilenameTimestamp(date) {
  return `${date.getFullYear()}${padTimestampPart(date.getMonth() + 1)}${padTimestampPart(date.getDate())}-${padTimestampPart(date.getHours())}${padTimestampPart(date.getMinutes())}${padTimestampPart(date.getSeconds())}`;
}
function downloadJsonFile(filename, content) {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
function formatStudylistCatalogStatus(refreshedAt) {
  if (!refreshedAt) {
    return "Catalog has not been refreshed yet";
  }
  const refreshedDate = new Date(refreshedAt);
  if (Number.isNaN(refreshedDate.getTime())) {
    return `Catalog updated ${refreshedAt}`;
  }
  return `Catalog updated ${refreshedDate.toLocaleString()}`;
}
var DefaultStudylistsModal = class extends import_obsidian11.Modal {
  constructor(app, plugin, selected, onChanged) {
    super(app);
    this.plugin = plugin;
    this.onChanged = onChanged;
    this.draftByKey = /* @__PURE__ */ new Map();
    this.query = "";
    this.refreshButtonEl = null;
    this.refreshing = false;
    this.saving = false;
    for (const category of selected) {
      this.draftByKey.set(getStudylistCategoryKey(category), { ...category });
    }
  }
  onOpen() {
    this.modalEl.addClass("eudic-sync-studylist-modal");
    this.setTitle("Default studylists for new words");
    this.contentEl.createDiv({
      cls: "eudic-sync-studylist-modal-description",
      text: "Choose the Eudic studylists assigned to newly created or clearly incomplete word notes. This does not change existing notes or push anything to Eudic."
    });
    new import_obsidian11.Setting(this.contentEl).setClass("eudic-sync-studylist-toolbar").addSearch((search) => {
      search.setPlaceholder("Search name, language, or ID").onChange((value) => {
        this.query = value;
        this.renderList();
      });
    }).addButton((button) => {
      button.setButtonText("Refresh from Eudic").setTooltip("Refresh only the Eudic studylist catalog").onClick(() => {
        void this.refreshCatalog();
      });
      this.refreshButtonEl = button.buttonEl;
    });
    this.statusEl = this.contentEl.createDiv({ cls: "eudic-sync-studylist-status" });
    this.listEl = this.contentEl.createDiv({ cls: "eudic-sync-studylist-list" });
    new import_obsidian11.Setting(this.contentEl).setClass("eudic-sync-studylist-actions").addButton((button) => {
      button.setButtonText("Cancel").onClick(() => this.close());
    }).addButton((button) => {
      button.setButtonText("Save").setCta().onClick(() => {
        if (!this.saving) {
          void this.save();
        }
      });
    });
    this.setStatus(formatStudylistCatalogStatus(this.plugin.settings.studylistCache.refreshedAt));
    this.renderList();
    void this.refreshCatalog();
  }
  onClose() {
    this.contentEl.empty();
    this.onChanged();
  }
  setStatus(text, isError = false) {
    this.statusEl.setText(text);
    this.statusEl.toggleClass("is-error", isError);
  }
  renderList() {
    this.listEl.empty();
    const groups = buildStudylistSelectionGroups(
      this.plugin.settings.studylistCache.categories,
      Array.from(this.draftByKey.values()),
      this.query
    );
    if (groups.length === 0) {
      this.listEl.createDiv({
        cls: "eudic-sync-studylist-empty",
        text: this.query ? "No studylists match this search." : "No cached studylists. Refresh from Eudic to load them."
      });
      return;
    }
    for (const group of groups) {
      const groupEl = this.listEl.createDiv({ cls: "eudic-sync-studylist-group" });
      groupEl.toggleClass("is-unavailable", group.unavailable);
      groupEl.createEl("h4", { text: group.label });
      if (group.unavailable) {
        groupEl.createDiv({
          cls: "eudic-sync-studylist-group-warning",
          text: "These saved selections were not found in the latest catalog. They are preserved until you remove them."
        });
      }
      for (const item of group.items) {
        new import_obsidian11.Setting(groupEl).setName(item.category.name).setDesc(`Eudic studylist ID: ${item.category.id}`).addToggle((toggle) => {
          toggle.setValue(item.selected).onChange((selected) => {
            if (selected) {
              this.draftByKey.set(item.key, { ...item.category });
            } else {
              this.draftByKey.delete(item.key);
            }
            this.renderList();
          });
        });
      }
    }
  }
  async refreshCatalog() {
    if (this.refreshing) {
      return;
    }
    this.refreshing = true;
    this.refreshButtonEl?.setAttribute("disabled", "true");
    this.setStatus("Refreshing the studylist catalog\u2026");
    try {
      const result = await this.plugin.refreshStudylistCatalog();
      const refreshedDraft = refreshSelectedStudylistSnapshots(Array.from(this.draftByKey.values()), result.cache);
      this.draftByKey.clear();
      for (const category of refreshedDraft) {
        this.draftByKey.set(getStudylistCategoryKey(category), category);
      }
      this.setStatus(formatStudylistCatalogStatus(result.cache.refreshedAt));
      this.renderList();
      this.onChanged();
    } catch (error) {
      const message = toErrorMessage(error);
      this.setStatus(`Refresh failed: ${message}`, true);
      new import_obsidian11.Notice(`${PLUGIN_NAME}: failed to refresh Eudic studylist catalog: ${message}`, 8e3);
    } finally {
      this.refreshing = false;
      this.refreshButtonEl?.removeAttribute("disabled");
    }
  }
  async save() {
    this.saving = true;
    try {
      const selected = refreshSelectedStudylistSnapshots(
        Array.from(this.draftByKey.values()),
        this.plugin.settings.studylistCache
      );
      await this.plugin.updateSettings({ newWordDefaultStudylists: selected });
      this.close();
    } catch (error) {
      new import_obsidian11.Notice(`${PLUGIN_NAME}: failed to save default studylists: ${toErrorMessage(error)}`, 8e3);
    } finally {
      this.saving = false;
    }
  }
};
var EudicSyncSettingTab = class extends import_obsidian11.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
    this.settingsCommitter = new DebouncedSettingsCommitter({
      delayMs: 400,
      commit: (partial) => this.plugin.updateSettings(partial)
    });
  }
  hide() {
    void this.settingsCommitter.flush();
  }
  flushDraftOnBlur(input) {
    input.addEventListener("blur", () => {
      void this.settingsCommitter.flush();
    });
  }
  exportSettingsBackup() {
    const payload = buildExportSettingsPayload(this.plugin.settings);
    const filename = `eudic-sync-settings-${formatBackupFilenameTimestamp(/* @__PURE__ */ new Date())}.json`;
    downloadJsonFile(filename, `${JSON.stringify(payload, null, 2)}
`);
    new import_obsidian11.Notice(`${PLUGIN_NAME}: exported plugin settings backup.`, 5e3);
  }
  openImportSettingsPicker() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.style.display = "none";
    const cleanup = () => {
      input.remove();
    };
    input.addEventListener(
      "change",
      () => {
        const file = input.files?.[0] ?? null;
        cleanup();
        if (!file) {
          return;
        }
        void this.importSettingsBackup(file);
      },
      { once: true }
    );
    document.body.appendChild(input);
    input.click();
    window.setTimeout(() => {
      window.addEventListener(
        "focus",
        () => {
          if (!input.files?.length) {
            cleanup();
          }
        },
        { once: true }
      );
    }, 0);
  }
  async importSettingsBackup(file) {
    try {
      const rawContent = await file.text();
      const parsed = JSON.parse(rawContent);
      const result = readImportedSettingsPayload(parsed);
      await this.plugin.updateSettings(result.settings);
      this.display();
      const suffix = result.notices.length > 0 ? ` ${result.notices.join(" ")}` : "";
      new import_obsidian11.Notice(`${PLUGIN_NAME}: imported plugin settings backup.${suffix}`, 8e3);
    } catch (error) {
      if (error instanceof SyntaxError) {
        new import_obsidian11.Notice(`${PLUGIN_NAME}: invalid JSON in settings backup file.`, 8e3);
        return;
      }
      new import_obsidian11.Notice(toErrorMessage(error), 8e3);
    }
  }
  display() {
    const { containerEl } = this;
    const { settings } = this.plugin;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Eudic Sync" });
    containerEl.createDiv({
      cls: "eudic-sync-settings-intro",
      text: "Configure folders and Eudic connection first, then tune writing helpers and semantic block behavior."
    });
    const basicSection = createSection(
      containerEl,
      "Basic setup",
      "\u5148\u786E\u8BA4\u63D2\u4EF6\u7BA1\u7406\u54EA\u4E9B\u7B14\u8BB0\uFF0C\u4EE5\u53CA\u5982\u4F55\u8FDE\u63A5\u6B27\u8DEF\u8BCD\u5178 OpenAPI\u3002"
    );
    new import_obsidian11.Setting(basicSection).setName("Word notes folder").setDesc("Vault-relative path for word notes. Any vault-relative path can be used.").addText((text) => {
      const commit = async (value) => {
        const normalizedValue = normalizePathInput(value) || "Eudic/Words";
        text.setValue(normalizedValue);
        await this.plugin.updateSettings({ wordFolder: normalizedValue });
      };
      new FolderInputSuggest(this.app, text.inputEl, async (value) => {
        await commit(value);
      });
      text.setPlaceholder("Eudic/Words").setValue(settings.wordFolder);
      text.inputEl.addEventListener("blur", () => void commit(text.getValue()));
      text.inputEl.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          void commit(text.getValue());
        }
      });
    });
    new import_obsidian11.Setting(basicSection).setName("Reference notes folder").setDesc("Vault-relative path for reference notes. Any vault-relative path can be used.").addText((text) => {
      const commit = async (value) => {
        const normalizedValue = normalizePathInput(value) || "Eudic/References";
        text.setValue(normalizedValue);
        await this.plugin.updateSettings({ referenceFolder: normalizedValue });
      };
      new FolderInputSuggest(this.app, text.inputEl, async (value) => {
        await commit(value);
      });
      text.setPlaceholder("Eudic/References").setValue(settings.referenceFolder);
      text.inputEl.addEventListener("blur", () => void commit(text.getValue()));
      text.inputEl.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          void commit(text.getValue());
        }
      });
    });
    new import_obsidian11.Setting(basicSection).setName("Eudic Authorization").setDesc("Authorization header value for the Eudic OpenAPI.").addText((text) => {
      text.setPlaceholder("NIS xxxx").setValue(settings.authorizationToken).onChange((value) => {
        this.settingsCommitter.schedule({ authorizationToken: value.trim() });
      });
      text.inputEl.type = "password";
      this.flushDraftOnBlur(text.inputEl);
    });
    const syncOutputSection = createSection(
      containerEl,
      "Sync output",
      "\u63A7\u5236\u540C\u6B65\u5230\u6B27\u8DEF\u8BCD\u5178\u7AEF\u65F6\u7684\u6700\u7EC8\u8F93\u51FA\u65B9\u5F0F\uFF0C\u4EE5\u53CA\u79BB\u5F00\u8BCD\u6761\u65F6\u662F\u5426\u81EA\u52A8\u540C\u6B65\u3002"
    );
    new import_obsidian11.Setting(syncOutputSection).setName("Final note output mode").setDesc("Choose how the final synced note HTML is generated for Eudic.").addDropdown((dropdown) => {
      dropdown.addOption("minimal", "Minimal").addOption("compatible", "Compatible").setValue(settings.noteOutputMode).onChange(async (value) => {
        await this.plugin.updateSettings({ noteOutputMode: value === "compatible" ? "compatible" : "minimal" });
      });
    });
    new import_obsidian11.Setting(syncOutputSection).setName("Include morphology in Eudic notes").setDesc("Include the current word's Morph. block in Eudic. Obsidian still shows the block in either mode.").addToggle((toggle) => {
      toggle.setValue(settings.includeMorphologyInEudicNotes).onChange(async (value) => {
        await this.plugin.updateSettings({ includeMorphologyInEudicNotes: value });
      });
    });
    new import_obsidian11.Setting(syncOutputSection).setName("Suggest Root Entry reconciliation for new words").setDesc("Show a preview shortcut when new Word Entries match existing roots.").addToggle((toggle) => toggle.setValue(settings.notifyNewWordRootMatches).onChange(async (value) => {
      await this.plugin.updateSettings({ notifyNewWordRootMatches: value });
    }));
    new import_obsidian11.Setting(syncOutputSection).setName("Auto-sync when leaving word").setDesc("When enabled, leaving a dirty word note schedules an automatic sync for that word.").addToggle((toggle) => {
      toggle.setValue(settings.enableAutoSyncWordOnLeave).onChange(async (value) => {
        await this.plugin.updateSettings({ enableAutoSyncWordOnLeave: value });
      });
    });
    new import_obsidian11.Setting(syncOutputSection).setName("Studylist category authority").setDesc(
      "Obsidian chooses which existing Eudic studylists a word belongs to. Create, rename, and delete studylist categories in Eudic cloud first, then refresh them back into Obsidian. Empty studylist fields are safe by default: they are pushed only when the word is explicitly dirty."
    );
    new import_obsidian11.Setting(syncOutputSection).setName("Default studylists for new words").setDesc(
      `${getStudylistSelectionSummary(settings.newWordDefaultStudylists)}. ${formatStudylistCatalogStatus(settings.studylistCache.refreshedAt)}. Defaults affect only new or clearly incomplete word notes.`
    ).addButton((button) => {
      button.setButtonText("Manage\u2026").onClick(() => {
        new DefaultStudylistsModal(this.app, this.plugin, this.plugin.settings.newWordDefaultStudylists, () => {
          this.display();
        }).open();
      });
    });
    new import_obsidian11.Setting(syncOutputSection).setName("Reference metadata writeback").setDesc("Reference relationships are inferred from word-note embeds and written into visible reference properties for stable linking and repair.").addDropdown((dropdown) => {
      dropdown.addOption("auto", "Auto").addOption("manual", "Manual command only").addOption("off", "Off").setValue(settings.referenceMetadataWriteMode).onChange(async (value) => {
        await this.plugin.updateSettings({
          referenceMetadataWriteMode: value === "manual" || value === "off" ? value : "auto"
        });
      });
    });
    const writingHelpersSection = createSection(
      containerEl,
      "Writing helpers",
      "\u8FD9\u4E9B\u8BBE\u7F6E\u5F71\u54CD\u4F60\u5728 Obsidian \u4E2D\u5199\u7B14\u8BB0\u65F6\u7684\u81EA\u52A8\u683C\u5F0F\u5316\u548C reference \u63D0\u53D6\u4F53\u9A8C\u3002"
    );
    new import_obsidian11.Setting(writingHelpersSection).setName("Auto bold markers while editing").setDesc("Automatically write Markdown bold syntax around configured markers while editing managed word or reference notes.").addToggle((toggle) => {
      toggle.setValue(settings.enableAutoBoldMarkersOnEdit).onChange(async (value) => {
        await this.plugin.updateSettings({ enableAutoBoldMarkersOnEdit: value });
      });
    });
    new import_obsidian11.Setting(writingHelpersSection).setName("Bold markers").setDesc("Literal markers to bold in managed notes. Enter one marker per line; regular expressions are not supported.").addTextArea((text) => {
      text.setPlaceholder("n.\ne.g.\nSyn.\nCog.\nP.S.").setValue(settings.boldMarkers.join("\n")).onChange((value) => {
        this.settingsCommitter.schedule({ boldMarkers: parseLines(value) });
      });
      configureTextarea(text, 6);
      this.flushDraftOnBlur(text.inputEl);
    });
    new import_obsidian11.Setting(writingHelpersSection).setName("Auto-extract pending references on save").setDesc(
      "When enabled, saving a word note converts ```eudic-reference``` blocks into shared reference notes before the note is written. Legacy ```eudic-example``` blocks are still recognized."
    ).addToggle((toggle) => {
      toggle.setValue(settings.enableAutoExtractPendingReferencesOnSave).onChange(async (value) => {
        await this.plugin.updateSettings({ enableAutoExtractPendingReferencesOnSave: value });
      });
    });
    const semanticBlockSection = createSection(
      containerEl,
      "Semantic blocks",
      "\u914D\u7F6E\u8BED\u4E49\u5757\u7C7B\u578B\u8BC6\u522B\uFF0C\u4EE5\u53CA\u5728\u9884\u89C8\u548C\u540C\u6B65\u8F93\u51FA\u65F6\u5982\u4F55\u81EA\u52A8\u5904\u7406\u5F53\u524D\u8BCD\u6761\u3002"
    );
    new import_obsidian11.Setting(semanticBlockSection).setName("Semantic block kind presets").setDesc(
      "Enter one semantic block kind per line. These presets are used by Insert Eudic block, Wrap selection as Eudic block, and save/sync kind auto-detection."
    ).addTextArea((text) => {
      text.setPlaceholder("n.\nv.\na.\nCog.\nSyn.\nSyn./Cog.\nAnt.\nP.S.").setValue(settings.semanticBlockKindPresets.join("\n")).onChange((value) => {
        this.settingsCommitter.schedule({ semanticBlockKindPresets: parseLines(value) });
      });
      configureTextarea(text, 8);
      this.flushDraftOnBlur(text.inputEl);
    });
    new import_obsidian11.Setting(semanticBlockSection).setName("Auto-bold word in semantic blocks").setDesc(
      "Automatically bold the current word inside matching semantic block kinds during preview and sync rendering. Can combine with auto-link as a bold link; manually bolded word text keeps its source styling."
    ).addToggle((toggle) => {
      toggle.setValue(settings.enableSemanticBlockWordBold).onChange(async (value) => {
        await this.plugin.updateSettings({ enableSemanticBlockWordBold: value });
      });
    });
    new import_obsidian11.Setting(semanticBlockSection).setName("Render bold markers in semantic blocks").setDesc(
      "Use Writing helpers > Bold markers during semantic block preview and sync rendering without modifying the source Markdown."
    ).addToggle((toggle) => {
      toggle.setValue(settings.enableSemanticBlockMarkerBold).onChange(async (value) => {
        await this.plugin.updateSettings({ enableSemanticBlockMarkerBold: value });
      });
    });
    new import_obsidian11.Setting(semanticBlockSection).setName("Semantic block kinds for word bolding").setDesc("Enter one semantic block kind per line. Matching kinds bold the whole word when it starts with the current word, such as absent -> **absently**.").addTextArea((text) => {
      text.setPlaceholder("n.\nv.\na.\nadj.\nadv.").setValue(settings.semanticBlockWordBoldKinds.join("\n")).onChange((value) => {
        this.settingsCommitter.schedule({ semanticBlockWordBoldKinds: parseLines(value) });
      });
      configureTextarea(text, 6);
      this.flushDraftOnBlur(text.inputEl);
    });
    new import_obsidian11.Setting(semanticBlockSection).setName("Auto-link word in semantic blocks").setDesc(
      "Automatically add managed Obsidian URL Scheme links inside matching semantic block kinds. Manually bolded words can still be linked, and partial bold styling is preserved. Word-note blocks link the current word; reference blocks link all words that reference that note."
    ).addToggle((toggle) => {
      toggle.setValue(settings.enableSemanticBlockWordLinks).onChange(async (value) => {
        await this.plugin.updateSettings({ enableSemanticBlockWordLinks: value });
      });
    });
    new import_obsidian11.Setting(semanticBlockSection).setName("Semantic block kinds for word links").setDesc("Enter one semantic block kind per line. Matching kinds link only full current-word occurrences, such as absent but not absence.").addTextArea((text) => {
      text.setPlaceholder("Cog.\nSyn.\nSyn./Cog.\nAnt.").setValue(settings.semanticBlockWordLinkKinds.join("\n")).onChange((value) => {
        this.settingsCommitter.schedule({ semanticBlockWordLinkKinds: parseLines(value) });
      });
      configureTextarea(text, 6);
      this.flushDraftOnBlur(text.inputEl);
    });
    const obsidianUiSection = createSection(
      containerEl,
      "Obsidian UI",
      "\u63A7\u5236\u63D2\u4EF6\u5728 Obsidian \u754C\u9762\u4E2D\u663E\u793A\u54EA\u4E9B\u540C\u6B65\u5165\u53E3\u548C\u72B6\u6001\u63D0\u793A\u3002"
    );
    new import_obsidian11.Setting(obsidianUiSection).setName("Enable note header sync button").setDesc("Show a sync action in the current Markdown note header.").addToggle((toggle) => {
      toggle.setValue(settings.enableHeaderSyncButton).onChange(async (value) => {
        await this.plugin.updateSettings({ enableHeaderSyncButton: value });
      });
    });
    new import_obsidian11.Setting(obsidianUiSection).setName("Enable status bar sync button").setDesc("Show sync status and a clickable sync action in the status bar.").addToggle((toggle) => {
      toggle.setValue(settings.enableStatusBarSyncButton).onChange(async (value) => {
        await this.plugin.updateSettings({ enableStatusBarSyncButton: value });
      });
    });
    const backupSection = createSection(
      containerEl,
      "Settings backup",
      "\u5907\u4EFD\u3001\u8FC1\u79FB\u6216\u6062\u590D\u63D2\u4EF6\u8BBE\u7F6E\u3002\u5BFC\u51FA\u7684 JSON \u9ED8\u8BA4\u5305\u542B Eudic Authorization Token\uFF0C\u8BF7\u6309\u654F\u611F\u4FE1\u606F\u4FDD\u7BA1\u3002"
    );
    new import_obsidian11.Setting(backupSection).setName("Import and export").setDesc("Export a portable JSON backup, or import a previously exported settings file into this vault.").addButton((button) => {
      button.setButtonText("Export settings").onClick(() => {
        this.exportSettingsBackup();
      });
    }).addButton((button) => {
      button.setButtonText("Import settings").setCta().onClick(() => {
        this.openImportSettingsPicker();
      });
    });
  }
};

// src/settings-impact.ts
var SCOPE_KEYS = /* @__PURE__ */ new Set([
  "wordFolder",
  "referenceFolder"
]);
var RENDER_KEYS = /* @__PURE__ */ new Set([
  "noteOutputMode",
  "noteOutputFormatVersion",
  "boldMarkers",
  "enableSemanticBlockMarkerBold",
  "enableSemanticBlockWordBold",
  "enableSemanticBlockWordLinks",
  "semanticBlockKindPresets",
  "semanticBlockWordBoldKinds",
  "semanticBlockWordLinkKinds"
]);
var UI_KEYS = /* @__PURE__ */ new Set([
  "enableHeaderSyncButton",
  "enableStatusBarSyncButton",
  "newWordDefaultStudylists",
  "studylistCache"
]);
function valuesEqual(left, right) {
  if (Object.is(left, right)) {
    return true;
  }
  if (typeof left !== "object" || left === null || typeof right !== "object" || right === null) {
    return false;
  }
  return JSON.stringify(left) === JSON.stringify(right);
}
function classifySettingsImpact(previous, next) {
  const changedKeys = Object.keys(next).filter((key) => !valuesEqual(previous[key], next[key]));
  const has = (key) => changedKeys.includes(key);
  return {
    changedKeys,
    rebuildManagedIndex: changedKeys.some((key) => SCOPE_KEYS.has(key)),
    invalidateRenderCache: changedKeys.some((key) => RENDER_KEYS.has(key)),
    markAllWordsDirty: has("noteOutputMode"),
    refreshStudylistSnapshots: changedKeys.some((key) => SCOPE_KEYS.has(key)),
    clearAutoSyncTimers: has("enableAutoSyncWordOnLeave") && previous.enableAutoSyncWordOnLeave && !next.enableAutoSyncWordOnLeave,
    refreshUi: changedKeys.some((key) => UI_KEYS.has(key))
  };
}

// src/serial-task-queue.ts
var SerialTaskQueue = class {
  constructor() {
    this.tails = /* @__PURE__ */ new Map();
  }
  enqueue(key, task) {
    const previous = this.tails.get(key) ?? Promise.resolve();
    const current = previous.catch(() => void 0).then(task);
    const tail = current.then(
      () => void 0,
      () => void 0
    );
    this.tails.set(key, tail);
    void tail.finally(() => {
      if (this.tails.get(key) === tail) {
        this.tails.delete(key);
      }
    });
    return current;
  }
};

// src/save-hook-controller.ts
var import_obsidian12 = require("obsidian");
var EudicSyncSaveHookController = class {
  constructor(options) {
    this.options = options;
    this.originalViewSaves = /* @__PURE__ */ new WeakMap();
  }
  refresh() {
    const markdownLeaves = this.options.app.workspace.getLeavesOfType("markdown");
    for (const leaf of markdownLeaves) {
      const view = leaf.view;
      if (!(view instanceof import_obsidian12.MarkdownView)) {
        continue;
      }
      this.installSaveHook(view);
    }
  }
  restore() {
    const markdownLeaves = this.options.app.workspace.getLeavesOfType("markdown");
    for (const leaf of markdownLeaves) {
      const view = leaf.view;
      if (!(view instanceof import_obsidian12.MarkdownView)) {
        continue;
      }
      const originalSave = this.originalViewSaves.get(view);
      if (!originalSave) {
        continue;
      }
      view.save = originalSave;
      this.originalViewSaves.delete(view);
    }
  }
  installSaveHook(view) {
    if (this.originalViewSaves.has(view)) {
      return;
    }
    const originalSave = view.save.bind(view);
    this.originalViewSaves.set(view, originalSave);
    view.save = async (clear) => {
      if (view.file && this.options.canFormatBoldMarkers(view.file)) {
        this.normalizeEudicBlockKindsBeforeSave(view);
      }
      if (this.options.getSettings().enableAutoExtractPendingReferencesOnSave && view.file && this.options.canSyncFile(view.file)) {
        try {
          await this.options.extractPendingReferences(view);
        } catch (error) {
          new import_obsidian12.Notice(
            `${PLUGIN_NAME}: failed to auto-extract pending references: ${this.options.toErrorMessage(error)}`
          );
        }
      }
      return originalSave(clear);
    };
  }
  normalizeEudicBlockKindsBeforeSave(view) {
    const currentMarkdown = view.editor.getValue();
    if (!currentMarkdown.includes(EUDIC_BLOCK_LANGUAGE)) {
      return;
    }
    const result = normalizeEudicBlockKindsFromBody(currentMarkdown, this.options.getSemanticBlockKindPresets());
    if (!result.changed) {
      return;
    }
    view.editor.setValue(result.markdown);
  }
};

// src/eudic-mcp-client.ts
var import_obsidian13 = require("obsidian");

// src/eudic-mcp-response.ts
function isRecord2(value) {
  return typeof value === "object" && value !== null;
}
function isJsonRpcFailure(value) {
  return isRecord2(value) && isRecord2(value.error);
}
function isJsonRpcSuccess(value) {
  return isRecord2(value) && "result" in value;
}
function toErrorMessage2(error) {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
function quoteUnsafeJsonIntegers(jsonText) {
  let result = "";
  let index = 0;
  let inString = false;
  let escaped = false;
  while (index < jsonText.length) {
    const char = jsonText[index] ?? "";
    if (escaped) {
      result += char;
      escaped = false;
      index += 1;
      continue;
    }
    if (inString) {
      result += char;
      if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      index += 1;
      continue;
    }
    if (char === '"') {
      result += char;
      inString = true;
      index += 1;
      continue;
    }
    if (!/[0-9-]/.test(char)) {
      result += char;
      index += 1;
      continue;
    }
    const numberMatch = jsonText.slice(index).match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/);
    if (!numberMatch) {
      result += char;
      index += 1;
      continue;
    }
    const token = numberMatch[0];
    const digitCount = token.replace(/^-/, "").length;
    const isInteger = !/[.eE]/.test(token);
    result += isInteger && digitCount >= 16 ? `"${token}"` : token;
    index += token.length;
  }
  return result;
}
function parseMcpSseJsonMessages(text) {
  const messages = [];
  const normalizedText = text.replace(/\r\n/g, "\n");
  const eventBlocks = normalizedText.split(/\n\n+/);
  for (const block of eventBlocks) {
    const dataLines = block.split("\n").filter((line) => line.startsWith("data:")).map((line) => line.slice("data:".length).trimStart());
    if (dataLines.length === 0) {
      continue;
    }
    const dataText = dataLines.join("\n").trim();
    if (!dataText) {
      continue;
    }
    try {
      messages.push(JSON.parse(dataText));
    } catch (error) {
      throw new Error(`Failed to parse Eudic MCP SSE message: ${toErrorMessage2(error)}`);
    }
  }
  if (messages.length > 0) {
    return messages;
  }
  const trimmedText = text.trim();
  if (!trimmedText) {
    return [];
  }
  try {
    return [JSON.parse(trimmedText)];
  } catch (error) {
    throw new Error(`Failed to parse Eudic MCP response: ${toErrorMessage2(error)}`);
  }
}
function readMcpToolTextResult(jsonRpcMessage) {
  if (isJsonRpcFailure(jsonRpcMessage)) {
    const message = typeof jsonRpcMessage.error.message === "string" ? jsonRpcMessage.error.message : "Unknown MCP tool error.";
    const code = typeof jsonRpcMessage.error.code === "number" || typeof jsonRpcMessage.error.code === "string" ? ` (${jsonRpcMessage.error.code})` : "";
    throw new Error(`Eudic MCP error${code}: ${message}`);
  }
  if (!isJsonRpcSuccess(jsonRpcMessage) || !isRecord2(jsonRpcMessage.result)) {
    return null;
  }
  const content = jsonRpcMessage.result.content;
  if (!Array.isArray(content)) {
    return null;
  }
  const textPart = content.find(
    (part) => isRecord2(part) && part.type === "text" && typeof part.text === "string"
  );
  return textPart?.text ?? null;
}
function parseMcpToolJsonResult(jsonRpcMessage) {
  const text = readMcpToolTextResult(jsonRpcMessage);
  if (text === null || !text.trim()) {
    return null;
  }
  try {
    return JSON.parse(quoteUnsafeJsonIntegers(text));
  } catch (error) {
    throw new Error(`Failed to parse Eudic MCP tool JSON result: ${toErrorMessage2(error)}`);
  }
}

// src/retry.ts
function delay(ms) {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, ms);
  });
}
async function withRetry(run, options) {
  let attempt = 0;
  let delayMs = options.initialDelayMs;
  for (; ; ) {
    attempt += 1;
    try {
      return await run();
    } catch (error) {
      if (attempt >= options.attempts || !options.shouldRetry(error, attempt)) {
        throw error;
      }
      const overrideDelayMs = options.getDelayMs?.(error, attempt, delayMs);
      const baseDelayMs = overrideDelayMs === null || overrideDelayMs === void 0 ? delayMs : overrideDelayMs;
      const jitterRatio = Math.max(0, options.jitterRatio ?? 0);
      const jitter = jitterRatio > 0 ? baseDelayMs * jitterRatio * Math.random() : 0;
      await delay(Math.max(0, Math.round(baseDelayMs + jitter)));
      delayMs = Math.min(options.maxDelayMs, delayMs * 2);
    }
  }
}

// src/eudic-mcp-client.ts
var EUDIC_MCP_API_BASE_URL = "https://api.frdic.com";
var MCP_PROTOCOL_VERSION = "2025-06-18";
var MCP_REQUEST_TIMEOUT_MS = 2e4;
var MCP_RETRY_ATTEMPTS = 3;
var MCP_RETRY_INITIAL_DELAY_MS = 500;
var MCP_RETRY_MAX_DELAY_MS = 2e3;
var EudicMcpHttpError = class extends Error {
  constructor(message, status, retryAfterMs = null) {
    super(message);
    this.status = status;
    this.retryAfterMs = retryAfterMs;
    this.name = "EudicMcpHttpError";
  }
};
function isEudicMcpReadTool(toolName) {
  return toolName.startsWith("get_");
}
function readRetryAfterMs(headers) {
  if (!headers || typeof headers !== "object") {
    return null;
  }
  const record = headers;
  const rawValue = record["retry-after"] ?? record["Retry-After"];
  if (typeof rawValue !== "string") {
    return null;
  }
  const seconds = Number(rawValue.trim());
  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds * 1e3;
  }
  const retryAt = Date.parse(rawValue);
  return Number.isFinite(retryAt) ? Math.max(0, retryAt - Date.now()) : null;
}
var EudicMcpNetworkError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "EudicMcpNetworkError";
  }
};
function toErrorMessage3(error) {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
async function withTimeout(promise, timeoutMs, message) {
  let timer = null;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = globalThis.setTimeout(() => {
          reject(new Error(message));
        }, timeoutMs);
      })
    ]);
  } finally {
    if (timer !== null) {
      globalThis.clearTimeout(timer);
    }
  }
}
var EudicMcpClient = class {
  constructor(getAuthorizationToken, options = {}) {
    this.getAuthorizationToken = getAuthorizationToken;
    this.options = options;
    this.mutationTail = Promise.resolve();
  }
  async callTool(toolName, args, language) {
    if (!isEudicMcpReadTool(toolName)) {
      return this.callMutationTool(toolName, args, language);
    }
    return withRetry(
      () => this.callToolOnce(toolName, args, language),
      {
        attempts: this.options.retryAttempts ?? MCP_RETRY_ATTEMPTS,
        initialDelayMs: this.options.retryInitialDelayMs ?? MCP_RETRY_INITIAL_DELAY_MS,
        maxDelayMs: this.options.retryMaxDelayMs ?? MCP_RETRY_MAX_DELAY_MS,
        jitterRatio: this.options.retryJitterRatio ?? 0.1,
        getDelayMs: (error) => error instanceof EudicMcpHttpError ? error.retryAfterMs : null,
        shouldRetry: (error) => {
          if (error instanceof EudicMcpHttpError) {
            return error.status === 429 || error.status >= 500;
          }
          return error instanceof EudicMcpNetworkError;
        }
      }
    );
  }
  callMutationTool(toolName, args, language) {
    const previousMutation = this.mutationTail;
    let resolveVisible;
    let rejectVisible;
    const visibleResult = new Promise((resolve, reject) => {
      resolveVisible = resolve;
      rejectVisible = reject;
    });
    this.mutationTail = previousMutation.then(async () => {
      let underlyingRequestSettled = Promise.resolve();
      try {
        const result = await this.callToolOnce(toolName, args, language, (request) => {
          underlyingRequestSettled = request.then(() => void 0, () => void 0);
        });
        resolveVisible(result);
      } catch (error) {
        rejectVisible(error);
      } finally {
        await underlyingRequestSettled;
      }
    }).catch(() => void 0);
    return visibleResult;
  }
  async callToolOnce(toolName, args, language, trackUnderlyingRequest) {
    const token = this.getAuthorizationToken().trim();
    if (!token) {
      throw new Error("Missing Eudic Authorization token. Set it in Eudic Sync settings.");
    }
    const normalizedLanguage = language.trim() || "en";
    const url = `${EUDIC_MCP_API_BASE_URL}/${encodeURIComponent(normalizedLanguage)}/mcp`;
    let response;
    try {
      const request = (this.options.request ?? import_obsidian13.requestUrl)({
        url,
        method: "POST",
        contentType: "application/json",
        headers: {
          Authorization: token,
          language: normalizedLanguage,
          Accept: "application/json, text/event-stream",
          "MCP-Protocol-Version": MCP_PROTOCOL_VERSION
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "tools/call",
          params: {
            name: toolName,
            arguments: args
          }
        }),
        throw: false
      });
      trackUnderlyingRequest?.(request);
      response = await withTimeout(
        request,
        this.options.timeoutMs ?? MCP_REQUEST_TIMEOUT_MS,
        `Eudic MCP request timed out after ${this.options.timeoutMs ?? MCP_REQUEST_TIMEOUT_MS}ms.`
      );
    } catch (error) {
      const message = toErrorMessage3(error);
      throw new EudicMcpNetworkError(
        /timed out/i.test(message) ? message : "Eudic MCP request failed."
      );
    }
    if (response.status >= 400) {
      throw new EudicMcpHttpError(
        `Eudic MCP request returned HTTP ${response.status}.`,
        response.status,
        readRetryAfterMs(response.headers)
      );
    }
    const messages = parseMcpSseJsonMessages(response.text);
    if (messages.length === 0) {
      return null;
    }
    return parseMcpToolJsonResult(messages[messages.length - 1]);
  }
};

// src/eudic-note-envelope.ts
var META_FILES_PREFIX = "<!--meta files ";
var META_FILES_SUFFIX = " -->";
function isRecord3(value) {
  return typeof value === "object" && value !== null;
}
function normalizeRemoteNote(note) {
  return note.replace(/^\uFEFF/, "");
}
function findMetaJsonEnd(note) {
  let index = META_FILES_PREFIX.length;
  while (index < note.length && /\s/.test(note[index] ?? "")) {
    index += 1;
  }
  if (note[index] !== "{") {
    throw new Error("Malformed Eudic note metadata envelope.");
  }
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let cursor = index; cursor < note.length; cursor += 1) {
    const char = note[cursor];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (inString) {
      if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === "{") {
      depth += 1;
      continue;
    }
    if (char !== "}") {
      continue;
    }
    depth -= 1;
    if (depth < 0) {
      throw new Error("Malformed Eudic note metadata envelope.");
    }
    if (depth === 0) {
      const jsonEnd = cursor + 1;
      if (note.slice(jsonEnd, jsonEnd + META_FILES_SUFFIX.length) !== META_FILES_SUFFIX) {
        throw new Error("Malformed Eudic note metadata envelope.");
      }
      return jsonEnd;
    }
  }
  throw new Error("Malformed Eudic note metadata envelope.");
}
function hasEudicAttachmentMetadata(meta) {
  for (const [key, value] of Object.entries(meta)) {
    if (!Array.isArray(value) || value.length === 0) {
      continue;
    }
    const normalizedKey = key.toLocaleLowerCase();
    if (normalizedKey === "image_list" || normalizedKey === "voice_list" || normalizedKey === "audio_list" || normalizedKey === "file_list" || normalizedKey.endsWith("_file_list")) {
      return true;
    }
    if (value.some(
      (item) => isRecord3(item) && typeof item.type === "string" && /^(image|audio|voice|file)$/i.test(item.type)
    )) {
      return true;
    }
  }
  return false;
}
function parseEudicMetaFilesEnvelope(note) {
  const normalizedNote = normalizeRemoteNote(note);
  if (!normalizedNote.startsWith(META_FILES_PREFIX)) {
    return null;
  }
  const jsonEnd = findMetaJsonEnd(normalizedNote);
  const rawJson = normalizedNote.slice(META_FILES_PREFIX.length, jsonEnd);
  let parsedJson;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch (error) {
    throw new Error(
      error instanceof Error ? `Failed to parse Eudic note metadata JSON: ${error.message}` : "Failed to parse Eudic note metadata JSON."
    );
  }
  if (!isRecord3(parsedJson)) {
    throw new Error("Eudic note metadata envelope must contain a JSON object.");
  }
  return {
    meta: parsedJson,
    body: normalizedNote.slice(jsonEnd + META_FILES_SUFFIX.length)
  };
}
function unwrapEudicMetaFilesBody(note) {
  let body = normalizeRemoteNote(note);
  for (let depth = 0; depth < 5; depth += 1) {
    const parsedEnvelope = parseEudicMetaFilesEnvelope(body);
    if (!parsedEnvelope) {
      return body;
    }
    body = parsedEnvelope.body;
  }
  return body;
}
function buildAttachmentPreservingNotePayload(remoteNote, nextBodyHtml) {
  const normalizedNextBodyHtml = unwrapEudicMetaFilesBody(nextBodyHtml);
  if (!remoteNote?.trim()) {
    return normalizedNextBodyHtml;
  }
  let body = normalizeRemoteNote(remoteNote);
  for (let depth = 0; depth < 5; depth += 1) {
    const parsedEnvelope = parseEudicMetaFilesEnvelope(body);
    if (!parsedEnvelope) {
      return normalizedNextBodyHtml;
    }
    if (hasEudicAttachmentMetadata(parsedEnvelope.meta)) {
      throw new Error(
        "Existing Eudic note contains image/audio/file attachments. The Eudic OpenAPI overwrites attachments when updating text, so sync was aborted to protect them."
      );
    }
    body = parsedEnvelope.body;
  }
  return normalizedNextBodyHtml;
}

// src/eudic-api.ts
var EudicApiError = class extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
    this.name = "EudicApiError";
  }
};
function toErrorMessage4(error) {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
var EudicApiClient = class {
  constructor(getAuthorizationToken) {
    this.mcpClient = new EudicMcpClient(getAuthorizationToken);
  }
  async overwriteNote(payload) {
    await this.callMcpTool("add_note", {
      word: payload.word,
      note: payload.note
    }, payload.language);
  }
  async getNote(query) {
    const json = await this.callMcpTool("get_note", { word: query.word }, query.language);
    const data = readDataObject(json);
    if (!data) {
      return null;
    }
    return {
      word: readRequiredString(data.word) || query.word,
      language: readOptionalString(data.language) ?? query.language,
      note: readOptionalString(data.note) ?? null,
      add_time: readOptionalString(data.add_time)
    };
  }
  async overwriteNotePreservingAttachments(payload) {
    let remoteNote = null;
    try {
      remoteNote = await this.getNote({
        word: payload.word,
        language: payload.language
      });
    } catch (error) {
      const status = error instanceof EudicApiError ? error.status : void 0;
      throw new EudicApiError(
        `Failed to read existing Eudic note before preserving attachments: ${toErrorMessage4(error)}`,
        status
      );
    }
    let mergedNote;
    try {
      mergedNote = buildAttachmentPreservingNotePayload(remoteNote?.note ?? null, payload.note);
    } catch (error) {
      throw new EudicApiError(
        `Failed to preserve existing Eudic attachments for "${payload.word}": ${toErrorMessage4(error)}`
      );
    }
    await this.overwriteNote({
      ...payload,
      note: mergedNote
    });
  }
  async deleteNote(payload) {
    await this.callMcpTool("delete_note", { word: payload.word }, payload.language);
  }
  async getStudylistCategories(language) {
    const json = await this.callMcpTool("get_category", {}, language);
    const data = readDataArray(json);
    return data.map((entry) => ({
      id: readRequiredString(entry.id),
      language: readRequiredString(entry.language),
      name: readRequiredString(entry.name)
    })).filter((category) => category.id && category.language && category.name);
  }
  async getStudylistWords(payload) {
    const json = await this.callMcpTool("get_words", {
      id: payload.categoryId,
      page: payload.page,
      page_size: payload.pageSize
    }, payload.language);
    return readDataArray(json).map((entry) => ({
      word: readRequiredString(entry.word),
      category_ids: [],
      exp: readOptionalString(entry.exp),
      add_time: readOptionalString(entry.add_time),
      context_line: readOptionalString(entry.context_line),
      star: typeof entry.star === "number" ? entry.star : void 0
    })).filter((wordInfo) => wordInfo.word);
  }
  async getStudylistWord(query) {
    const json = await this.callMcpTool("get_word", { word: query.word }, query.language);
    const data = readDataObject(json);
    if (!data) {
      return null;
    }
    return {
      word: readRequiredString(data.word) || query.word,
      language: readOptionalString(data.language) ?? query.language,
      category_ids: readStringIds(data.category_ids),
      exp: readOptionalString(data.exp),
      add_time: readOptionalString(data.add_time),
      context_line: readOptionalString(data.context_line),
      star: typeof data.star === "number" ? data.star : void 0
    };
  }
  async addWordsToStudylist(payload) {
    await this.callMcpTool("add_words", {
      category_id: payload.category_id,
      words: payload.words
    }, payload.language);
  }
  async deleteWordsFromStudylist(payload) {
    await this.callMcpTool("delete_words", {
      category_id: payload.category_id,
      language: payload.language,
      words: payload.words
    }, payload.language);
  }
  async callMcpTool(toolName, args, language) {
    try {
      return await this.mcpClient.callTool(toolName, args, language);
    } catch (error) {
      throw new EudicApiError(
        error instanceof Error ? error.message : String(error)
      );
    }
  }
};
function isRecord4(value) {
  return typeof value === "object" && value !== null;
}
function readDataArray(json) {
  if (!isRecord4(json)) {
    return [];
  }
  return Array.isArray(json.data) ? json.data.filter(isRecord4) : [];
}
function readDataObject(json) {
  if (!isRecord4(json)) {
    return null;
  }
  if (isRecord4(json.data)) {
    return json.data;
  }
  return json;
}
function readRequiredString(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return typeof value === "string" ? value.trim() : "";
}
function readOptionalString(value) {
  const valueAsString = readRequiredString(value);
  return valueAsString || void 0;
}
function readStringIds(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map(readRequiredString).filter(Boolean).filter((entry, index, array) => array.indexOf(entry) === index);
}

// src/studylist-catalog-resolver.ts
function pad22(value) {
  return String(value).padStart(2, "0");
}
function nowLocalIsoString(date = /* @__PURE__ */ new Date()) {
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteOffsetMinutes = Math.abs(offsetMinutes);
  return `${date.getFullYear()}-${pad22(date.getMonth() + 1)}-${pad22(date.getDate())}T${pad22(date.getHours())}:${pad22(date.getMinutes())}:${pad22(date.getSeconds())}${sign}${pad22(Math.floor(absoluteOffsetMinutes / 60))}:${pad22(absoluteOffsetMinutes % 60)}`;
}
function normalizeId(value) {
  return value.trim();
}
function normalizeLanguage(value) {
  return value.trim().toLocaleLowerCase();
}
function normalizeCategoryName(value) {
  return value.trim().toLocaleLowerCase();
}
function uniqueNormalized(values) {
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  for (const rawValue of values) {
    const value = normalizeId(rawValue);
    if (!value || seen.has(value)) {
      continue;
    }
    seen.add(value);
    result.push(value);
  }
  return result;
}
function updateStudylistCacheForLanguage(cache, language, categories) {
  const normalizedLanguage = normalizeLanguage(language);
  const categoriesForOtherLanguages = cache.categories.filter(
    (category) => normalizeLanguage(category.language) !== normalizedLanguage
  );
  return {
    categories: [...categoriesForOtherLanguages, ...categories].sort((left, right) => {
      const leftLanguage = normalizeLanguage(left.language);
      const rightLanguage = normalizeLanguage(right.language);
      if (leftLanguage !== rightLanguage) {
        return leftLanguage.localeCompare(rightLanguage);
      }
      return left.name.localeCompare(right.name);
    }),
    refreshedAt: nowLocalIsoString()
  };
}
var StudylistCatalogResolver = class {
  constructor(options) {
    this.options = options;
  }
  async refreshLanguage(language) {
    const categories = await this.options.fetchCategories(language);
    const nextCache = updateStudylistCacheForLanguage(this.options.getCache(), language, categories);
    await this.options.setCache(nextCache);
    return nextCache;
  }
  async resolveIdsFromNames(language, names, refreshOnUnknown = true) {
    const resolved = this.resolveIdsFromNamesUsingCache(language, names, this.options.getCache(), false);
    if (resolved.unknownNames.length === 0 || !refreshOnUnknown) {
      return resolved;
    }
    const refreshedCache = await this.refreshLanguage(language);
    return this.resolveIdsFromNamesUsingCache(language, names, refreshedCache, true);
  }
  async resolveAssignment(language, input, options = {}) {
    const ids = uniqueNormalized(input.ids);
    const names = uniqueNormalized(input.names);
    const preferredSource = input.preferredSource ?? (names.length > 0 ? "names" : "ids");
    const refreshOnUnknown = options.refreshOnUnknown ?? true;
    if (preferredSource === "names") {
      const resolved2 = await this.resolveIdsFromNames(language, names, refreshOnUnknown);
      return {
        ids: resolved2.unknownNames.length === 0 ? resolved2.ids : ids,
        names: resolved2.names,
        unknownNames: resolved2.unknownNames,
        unknownIds: [],
        refreshed: resolved2.refreshed,
        preferredSource: "names"
      };
    }
    const resolved = await this.resolveNamesFromIds(language, ids, refreshOnUnknown);
    return {
      ids: resolved.ids,
      names: resolved.unknownIds.length === 0 ? resolved.names : names.length > 0 ? names : resolved.names,
      unknownNames: [],
      unknownIds: resolved.unknownIds,
      refreshed: resolved.refreshed,
      preferredSource: "ids"
    };
  }
  async getNamesForIds(language, ids, refreshMissingIds = false) {
    return (await this.resolveNamesFromIds(language, ids, refreshMissingIds)).names;
  }
  getNamesForIdsFromCache(language, ids, cache = this.options.getCache()) {
    return this.getNamesForIdsUsingCache(language, uniqueNormalized(ids), cache);
  }
  async resolveNamesFromIds(language, ids, refreshMissingIds) {
    const resolved = this.resolveNamesFromIdsUsingCache(language, ids, this.options.getCache(), false);
    if (resolved.unknownIds.length === 0 || !refreshMissingIds) {
      return resolved;
    }
    const refreshedCache = await this.refreshLanguage(language);
    return this.resolveNamesFromIdsUsingCache(language, ids, refreshedCache, true);
  }
  resolveIdsFromNamesUsingCache(language, names, cache, refreshed) {
    const categories = this.getCategoriesForLanguage(language, cache);
    const categoriesByName = new Map(categories.map((category) => [normalizeCategoryName(category.name), category]));
    const categoriesById = new Map(categories.map((category) => [category.id, category]));
    const ids = [];
    const unknownNames = [];
    for (const name of uniqueNormalized(names)) {
      const idMatch = categoriesById.get(name);
      if (idMatch) {
        ids.push(idMatch.id);
        continue;
      }
      const nameMatch = categoriesByName.get(normalizeCategoryName(name));
      if (nameMatch) {
        ids.push(nameMatch.id);
        continue;
      }
      unknownNames.push(name);
    }
    const normalizedIds = uniqueNormalized(ids);
    return {
      ids: normalizedIds,
      names: unknownNames.length === 0 ? this.getNamesForIdsUsingCache(language, normalizedIds, cache) : uniqueNormalized(names),
      unknownNames,
      refreshed
    };
  }
  resolveNamesFromIdsUsingCache(language, ids, cache, refreshed) {
    const normalizedIds = uniqueNormalized(ids);
    const categoriesById = new Map(this.getCategoriesForLanguage(language, cache).map((category) => [category.id, category.name]));
    const names = [];
    const unknownIds = [];
    for (const id of normalizedIds) {
      const name = categoriesById.get(id);
      if (name) {
        names.push(name);
      } else {
        unknownIds.push(id);
        names.push(id);
      }
    }
    return {
      ids: normalizedIds,
      names,
      unknownIds,
      refreshed
    };
  }
  getNamesForIdsUsingCache(language, ids, cache) {
    const categoriesById = new Map(this.getCategoriesForLanguage(language, cache).map((category) => [category.id, category.name]));
    return ids.map((id) => categoriesById.get(id) ?? id);
  }
  getCategoriesForLanguage(language, cache) {
    const normalizedLanguage = normalizeLanguage(language);
    return cache.categories.filter((category) => normalizeLanguage(category.language) === normalizedLanguage);
  }
};

// src/studylist-word-modify-analysis.ts
function normalizeId2(value) {
  return value.trim();
}
function uniqueNormalized2(values) {
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  for (const rawValue of values) {
    const value = normalizeId2(rawValue);
    if (!value || seen.has(value)) {
      continue;
    }
    seen.add(value);
    result.push(value);
  }
  return result;
}
function arraysEqual(left, right) {
  if (left.length !== right.length) {
    return false;
  }
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return false;
    }
  }
  return true;
}
function getDiff(left, right) {
  const rightSet = new Set(right);
  return left.filter((entry) => !rightSet.has(entry));
}
function getAssignmentDelta(previous, current) {
  return {
    idsChanged: !arraysEqual(previous.ids, current.ids),
    namesChanged: !arraysEqual(previous.names, current.names),
    addedIds: getDiff(current.ids, previous.ids),
    removedIds: getDiff(previous.ids, current.ids),
    addedNames: getDiff(current.names, previous.names),
    removedNames: getDiff(previous.names, current.names)
  };
}
function mapPairedNamesById(snapshot) {
  const result = /* @__PURE__ */ new Map();
  for (let index = 0; index < snapshot.ids.length; index += 1) {
    const id = snapshot.ids[index];
    const name = snapshot.names[index];
    if (id && name && !result.has(id)) {
      result.set(id, name);
    }
  }
  return result;
}
function mapPairedIdsByName(snapshot) {
  const result = /* @__PURE__ */ new Map();
  for (let index = 0; index < snapshot.names.length; index += 1) {
    const name = snapshot.names[index];
    const id = snapshot.ids[index];
    if (name && id && !result.has(name)) {
      result.set(name, id);
    }
  }
  return result;
}
function applyPairDeletionDelta(current, previous) {
  if (!previous) {
    return { ids: current.ids, names: current.names };
  }
  const delta = getAssignmentDelta(previous, current);
  if (delta.removedIds.length === 0 && delta.removedNames.length === 0) {
    return { ids: current.ids, names: current.names };
  }
  let ids = current.ids;
  let names = current.names;
  if (delta.removedIds.length > 0) {
    const namesById = mapPairedNamesById(previous);
    const staleNames = new Set(delta.removedIds.map((id) => namesById.get(id)).filter((name) => !!name));
    if (staleNames.size > 0) {
      names = names.filter((name) => !staleNames.has(name));
    }
  }
  if (delta.removedNames.length > 0) {
    const idsByName = mapPairedIdsByName(previous);
    const staleIds = new Set(delta.removedNames.map((name) => idsByName.get(name)).filter((id) => !!id));
    if (staleIds.size > 0) {
      ids = ids.filter((id) => !staleIds.has(id));
    }
  }
  if (delta.removedIds.length > 0 && delta.removedNames.length === 0) {
    return { ids, names, preferredSource: "ids" };
  }
  if (delta.removedNames.length > 0 && delta.removedIds.length === 0) {
    return { ids, names, preferredSource: "names" };
  }
  return {
    ids,
    names,
    preferredSource: delta.idsChanged && !delta.namesChanged ? "ids" : "names"
  };
}
function getPreferredSourceFromDelta(delta) {
  if (!delta.idsChanged && !delta.namesChanged) {
    return null;
  }
  if (delta.idsChanged && !delta.namesChanged) {
    return "ids";
  }
  if (delta.namesChanged && !delta.idsChanged) {
    return "names";
  }
  if (delta.removedIds.length > 0 && delta.removedNames.length === 0) {
    return "ids";
  }
  if (delta.removedNames.length > 0 && delta.removedIds.length === 0) {
    return "names";
  }
  if (delta.addedIds.length > 0 && delta.addedNames.length === 0) {
    return "ids";
  }
  if (delta.addedNames.length > 0 && delta.addedIds.length === 0) {
    return "names";
  }
  return null;
}
function getPreferredSource(ids, names, previousSnapshot) {
  const currentSnapshot = { ids, names };
  if (!previousSnapshot) {
    return names.length > 0 ? "names" : "ids";
  }
  const namesChanged = !arraysEqual(previousSnapshot.names, names);
  const idsChanged = !arraysEqual(previousSnapshot.ids, ids);
  const preferredSourceFromCanonicalDelta = getPreferredSourceFromDelta(getAssignmentDelta(previousSnapshot, currentSnapshot));
  if (preferredSourceFromCanonicalDelta) {
    return preferredSourceFromCanonicalDelta;
  }
  if (idsChanged && !namesChanged) {
    return "ids";
  }
  if (namesChanged && !idsChanged) {
    return "names";
  }
  if (idsChanged && namesChanged) {
    return "names";
  }
  return names.length > 0 ? "names" : "ids";
}
function readYamlFrontmatter(markdown) {
  const match = markdown.match(/^---\s*\n([\s\S]*?)\n---(?:\s*\n|$)/);
  return match?.[1] ?? null;
}
function escapeRegExp2(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function stripYamlQuotes(value) {
  return value.trim().replace(/^["']|["']$/g, "");
}
function readYamlStringArray(markdown, key) {
  const yaml = readYamlFrontmatter(markdown);
  if (!yaml) {
    return null;
  }
  const lines = yaml.split(/\r?\n/);
  const keyPattern = new RegExp(`^\\s*${escapeRegExp2(key)}\\s*:\\s*(.*?)\\s*$`);
  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index]?.match(keyPattern);
    if (!match) {
      continue;
    }
    const rawValue = (match[1] ?? "").trim();
    if (rawValue.startsWith("[") && rawValue.endsWith("]")) {
      const inner = rawValue.slice(1, -1).trim();
      if (!inner) {
        return [];
      }
      return uniqueNormalized2(inner.split(",").map((entry) => stripYamlQuotes(entry)));
    }
    if (rawValue) {
      return uniqueNormalized2([stripYamlQuotes(rawValue)]);
    }
    const values = [];
    for (let nestedIndex = index + 1; nestedIndex < lines.length; nestedIndex += 1) {
      const nestedLine = lines[nestedIndex] ?? "";
      const nestedMatch = nestedLine.match(/^\s*-\s*(.*?)\s*$/);
      if (!nestedMatch) {
        if (/^\S/.test(nestedLine)) {
          break;
        }
        continue;
      }
      values.push(stripYamlQuotes(nestedMatch[1] ?? ""));
    }
    return uniqueNormalized2(values);
  }
  return null;
}
function readYamlStringValue(markdown, key) {
  const yaml = readYamlFrontmatter(markdown);
  if (!yaml) {
    return void 0;
  }
  const keyPattern = new RegExp(`^\\s*${escapeRegExp2(key)}\\s*:\\s*(.*?)\\s*$`);
  for (const line of yaml.split(/\r?\n/)) {
    const match = line.match(keyPattern);
    if (match) {
      return stripYamlQuotes(match[1] ?? "").trim();
    }
  }
  return void 0;
}
function readStudylistStatusFromMarkdown(markdown, fallback) {
  const value = readYamlStringValue(markdown, FRONTMATTER_KEYS.studylistSyncStatus);
  return value === "dirty" || value === "synced" ? value : fallback;
}
function getUnknownNamesError(names) {
  return `Unknown Eudic studylist name(s): ${names.join(", ")} after refreshing Eudic studylists. Create the category in Eudic first or choose an existing category name.`;
}
function getUnknownIdsError(ids) {
  return `Unknown Eudic studylist id(s): ${ids.join(", ")} after refreshing Eudic studylists. Refresh Eudic studylists or pull the word assignment from Eudic.`;
}
function getAssignmentError(unknownNames, unknownIds) {
  const messages = [];
  if (unknownNames.length > 0) {
    messages.push(getUnknownNamesError(unknownNames));
  }
  if (unknownIds.length > 0) {
    messages.push(getUnknownIdsError(unknownIds));
  }
  return messages.length > 0 ? messages.join(" ") : null;
}
async function analyzeStudylistWordModify(options) {
  const {
    state,
    previousSnapshot,
    markdown,
    refreshOnUnknown = true
  } = options;
  if (state.disabled) {
    return {
      disabled: true,
      language: state.language,
      ids: [],
      names: [],
      preferredSource: "names",
      isResolved: true,
      shouldDirty: false,
      shouldWrite: false,
      nextStatus: "synced",
      nextLastError: null
    };
  }
  const idsFromMarkdown = readYamlStringArray(markdown, FRONTMATTER_KEYS.studylistIds);
  const namesFromMarkdown = readYamlStringArray(markdown, FRONTMATTER_KEYS.studylistNames);
  const idsFromCurrentMarkdown = uniqueNormalized2(idsFromMarkdown ?? state.ids);
  const namesFromCurrentMarkdown = uniqueNormalized2(namesFromMarkdown ?? state.names);
  const deletionAdjustedAssignment = applyPairDeletionDelta(
    { ids: idsFromCurrentMarkdown, names: namesFromCurrentMarkdown },
    previousSnapshot
  );
  const idsForResolution = deletionAdjustedAssignment.ids;
  const namesForResolution = deletionAdjustedAssignment.names;
  const statusFromCurrentMarkdown = readStudylistStatusFromMarkdown(markdown, state.status);
  const lastErrorFromMarkdown = readYamlStringValue(markdown, FRONTMATTER_KEYS.studylistLastError);
  const lastErrorFromCurrentMarkdown = lastErrorFromMarkdown === void 0 ? null : lastErrorFromMarkdown || null;
  const preferredSource = deletionAdjustedAssignment.preferredSource ?? getPreferredSource(
    idsForResolution,
    namesForResolution,
    previousSnapshot
  );
  const resolved = await options.resolveAssignment(
    state.language,
    {
      ids: idsForResolution,
      names: namesForResolution,
      preferredSource
    },
    { refreshOnUnknown }
  );
  const normalizedIds = resolved.ids;
  const names = resolved.names;
  const nextLastError = getAssignmentError(resolved.unknownNames, resolved.unknownIds);
  const isResolved = nextLastError === null;
  const idsChanged = previousSnapshot === void 0 ? !arraysEqual(state.ids, normalizedIds) : !arraysEqual(previousSnapshot.ids, normalizedIds);
  const shouldDirty = statusFromCurrentMarkdown === "dirty" || idsChanged || nextLastError !== null;
  const nextStatus = shouldDirty ? "dirty" : "synced";
  const shouldWrite = !arraysEqual(idsFromCurrentMarkdown, normalizedIds) || !arraysEqual(namesFromCurrentMarkdown, names) || !arraysEqual(state.ids, normalizedIds) || !arraysEqual(state.names, names) || statusFromCurrentMarkdown !== nextStatus || lastErrorFromCurrentMarkdown !== nextLastError;
  return {
    disabled: false,
    language: state.language,
    ids: normalizedIds,
    names,
    preferredSource,
    isResolved,
    shouldDirty,
    shouldWrite,
    nextStatus,
    nextLastError
  };
}

// src/studylist-service.ts
var STUDYLIST_PAGE_SIZE = 100;
var STUDYLIST_MAX_PAGE = 50;
function pad23(value) {
  return String(value).padStart(2, "0");
}
function nowLocalIsoString2(date = /* @__PURE__ */ new Date()) {
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteOffsetMinutes = Math.abs(offsetMinutes);
  return `${date.getFullYear()}-${pad23(date.getMonth() + 1)}-${pad23(date.getDate())}T${pad23(date.getHours())}:${pad23(date.getMinutes())}:${pad23(date.getSeconds())}${sign}${pad23(Math.floor(absoluteOffsetMinutes / 60))}:${pad23(absoluteOffsetMinutes % 60)}`;
}
function normalizeId3(value) {
  return value.trim();
}
function uniqueNormalized3(values) {
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  for (const rawValue of values) {
    const value = normalizeId3(rawValue);
    if (!value || seen.has(value)) {
      continue;
    }
    seen.add(value);
    result.push(value);
  }
  return result;
}
function arraysEqual2(left, right) {
  if (left.length !== right.length) {
    return false;
  }
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return false;
    }
  }
  return true;
}
function normalizeWordKey2(word, language) {
  return `${language.trim().toLocaleLowerCase()}\0${word.trim().toLocaleLowerCase()}`;
}
function readIdArray(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return uniqueNormalized3(
    value.map((entry) => {
      if (typeof entry === "number" && Number.isFinite(entry)) {
        return String(entry);
      }
      return typeof entry === "string" ? entry : "";
    })
  );
}
function readNameArray(value) {
  if (typeof value === "string") {
    return uniqueNormalized3([value]);
  }
  if (!Array.isArray(value)) {
    return [];
  }
  return uniqueNormalized3(value.map((entry) => typeof entry === "string" ? entry : ""));
}
function getDiff2(left, right) {
  const rightSet = new Set(right);
  return left.filter((entry) => !rightSet.has(entry));
}
function getUnknownNamesError2(names) {
  return `Unknown Eudic studylist name(s): ${names.join(", ")} after refreshing Eudic studylists. Create the category in Eudic first or choose an existing category name.`;
}
function getUnknownIdsError2(ids) {
  return `Unknown Eudic studylist id(s): ${ids.join(", ")} after refreshing Eudic studylists. Refresh Eudic studylists or pull the word assignment from Eudic.`;
}
function getAssignmentError2(unknownNames, unknownIds) {
  const messages = [];
  if (unknownNames.length > 0) {
    messages.push(getUnknownNamesError2(unknownNames));
  }
  if (unknownIds.length > 0) {
    messages.push(getUnknownIdsError2(unknownIds));
  }
  return messages.length > 0 ? messages.join(" ") : null;
}
function readStateFromFrontmatter(app, pathScope, file) {
  if (!pathScope.isWordPath(file.path) || file.extension !== "md") {
    return null;
  }
  const frontmatter = getFrontmatter(app, file);
  const disabled = isWordSyncDisabledFrontmatter(frontmatter);
  const language = readNullableString(frontmatter[FRONTMATTER_KEYS.lang]) ?? "en";
  return {
    file,
    word: getConfiguredWord(frontmatter, file),
    language,
    ids: readIdArray(frontmatter[FRONTMATTER_KEYS.studylistIds]),
    names: readNameArray(frontmatter[FRONTMATTER_KEYS.studylistNames]),
    status: readStudylistSyncStatus(frontmatter),
    disabled,
    lastError: readNullableString(frontmatter[FRONTMATTER_KEYS.studylistLastError])
  };
}
var StudylistService = class {
  constructor(options) {
    this.options = options;
    this.localAssignmentSnapshots = /* @__PURE__ */ new Map();
    this.apiClient = new EudicApiClient(() => this.options.getAuthorizationToken());
    this.catalog = new StudylistCatalogResolver({
      getCache: () => this.options.getStudylistCache(),
      setCache: (cache) => this.options.setStudylistCache(cache),
      fetchCategories: (language) => this.apiClient.getStudylistCategories(language)
    });
  }
  async ensureAllWordStudylistFrontmatter() {
    for (const file of this.getManagedWordFiles()) {
      await this.ensureWordStudylistFrontmatter(file);
    }
  }
  captureAllLocalSnapshots() {
    this.localAssignmentSnapshots.clear();
    for (const file of this.getManagedWordFiles()) {
      const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
      if (!state || state.disabled || state.lastError) {
        continue;
      }
      this.localAssignmentSnapshots.set(file.path, { ids: state.ids, names: state.names });
    }
  }
  removeWord(path) {
    this.localAssignmentSnapshots.delete(path);
  }
  async handleWordModify(file, markdown) {
    await this.reconcileWordAssignment(file, markdown);
  }
  async reconcileWordAssignment(file, markdown) {
    if (!this.options.pathScope.isWordPath(file.path)) {
      return null;
    }
    await this.ensureWordStudylistFrontmatter(file);
    const analysis = await this.analyzeWordModify(file, markdown);
    if (!analysis || analysis.disabled) {
      return analysis;
    }
    await this.applyWordModifyAnalysis(file, analysis);
    return analysis;
  }
  async analyzeWordModify(file, markdown, options = {}) {
    if (!this.options.pathScope.isWordPath(file.path)) {
      return null;
    }
    const frontmatterState = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
    if (!frontmatterState || frontmatterState.disabled) {
      this.localAssignmentSnapshots.delete(file.path);
      return {
        disabled: true,
        language: frontmatterState?.language ?? "en",
        ids: [],
        names: [],
        preferredSource: "names",
        isResolved: true,
        shouldDirty: false,
        shouldWrite: false,
        nextStatus: "synced",
        nextLastError: null
      };
    }
    const previousSnapshot = this.localAssignmentSnapshots.get(file.path);
    return analyzeStudylistWordModify({
      state: frontmatterState,
      previousSnapshot,
      markdown,
      refreshOnUnknown: options.refreshOnUnknown,
      resolveAssignment: (language, assignment, resolveOptions) => this.catalog.resolveAssignment(language, assignment, resolveOptions)
    });
  }
  async refreshStudylistCatalogForLanguage(language) {
    await this.catalog.refreshLanguage(language);
  }
  async refreshCatalogFromEudic() {
    const languages = this.getManagedLanguages();
    let cache = this.options.getStudylistCache();
    for (const language of languages) {
      const categories = await this.apiClient.getStudylistCategories(language);
      cache = updateStudylistCacheForLanguage(cache, language, categories);
    }
    await this.options.setStudylistCache(cache);
    return {
      categories: cache.categories.length,
      languages,
      cache
    };
  }
  applyWordModifyAnalysisToFrontmatter(frontmatter, analysis) {
    frontmatter[FRONTMATTER_KEYS.studylistIds] = analysis.ids;
    frontmatter[FRONTMATTER_KEYS.studylistNames] = analysis.names;
    frontmatter[FRONTMATTER_KEYS.studylistSyncStatus] = analysis.nextStatus;
    if (analysis.nextLastError) {
      frontmatter[FRONTMATTER_KEYS.studylistLastError] = analysis.nextLastError;
    } else {
      delete frontmatter[FRONTMATTER_KEYS.studylistLastError];
    }
  }
  captureWordModifyAnalysisSnapshot(file, analysis) {
    if (analysis.disabled) {
      this.localAssignmentSnapshots.delete(file.path);
      return;
    }
    if (analysis.nextLastError) {
      return;
    }
    this.localAssignmentSnapshots.set(file.path, { ids: analysis.ids, names: analysis.names });
  }
  async applyWordModifyAnalysis(file, analysis) {
    if (analysis.disabled) {
      this.localAssignmentSnapshots.delete(file.path);
      return;
    }
    if (analysis.shouldWrite) {
      await this.options.writeFrontmatter(file, (frontmatter) => {
        this.applyWordModifyAnalysisToFrontmatter(frontmatter, analysis);
      });
    }
    this.captureWordModifyAnalysisSnapshot(file, analysis);
  }
  async refreshFromEudic() {
    const cloudSnapshot = await this.fetchCloudStudylistSnapshot();
    await this.options.setStudylistCache(cloudSnapshot.cache);
    const updatedFiles = await this.applyCloudAssignmentsToLocalWords(cloudSnapshot);
    this.captureAllLocalSnapshots();
    return {
      categories: cloudSnapshot.cache.categories.length,
      words: cloudSnapshot.wordCount,
      updatedWords: updatedFiles.length,
      updatedFiles
    };
  }
  async pullAssignmentsFromEudic() {
    return this.refreshFromEudic();
  }
  async pullCurrentWordAssignmentFromEudic(file, overwriteDirty = false) {
    await this.ensureWordStudylistFrontmatter(file);
    const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
    if (!state || state.disabled) {
      throw new Error(`File is not an eligible Eudic word note: ${file.path}`);
    }
    if (state.status === "dirty" && !overwriteDirty) {
      throw new Error(`Current word "${state.word}" has local dirty studylist changes.`);
    }
    const nextCache = await this.catalog.refreshLanguage(state.language);
    const wordInfo = await this.apiClient.getStudylistWord({
      word: state.word,
      language: state.language
    });
    const ids = uniqueNormalized3(wordInfo?.category_ids ?? []);
    const names = this.catalog.getNamesForIdsFromCache(state.language, ids, nextCache);
    const updated = !arraysEqual2(state.ids, ids) || !arraysEqual2(state.names, names) || state.status !== "synced" || !!state.lastError;
    if (updated) {
      await this.options.writeFrontmatter(file, (frontmatter) => {
        frontmatter[FRONTMATTER_KEYS.studylistIds] = ids;
        frontmatter[FRONTMATTER_KEYS.studylistNames] = names;
        frontmatter[FRONTMATTER_KEYS.studylistSyncStatus] = "synced";
        frontmatter[FRONTMATTER_KEYS.studylistSyncedAt] = nowLocalIsoString2();
        delete frontmatter[FRONTMATTER_KEYS.studylistLastError];
      });
    }
    this.localAssignmentSnapshots.set(file.path, { ids, names });
    return {
      file,
      word: state.word,
      language: state.language,
      ids,
      names,
      updated,
      wasDirty: state.status === "dirty"
    };
  }
  async rebuildLocalMetadata() {
    return (await this.rebuildLocalMetadataInternal()).updated;
  }
  async repairNamesIdsForAllWords() {
    return this.rebuildLocalMetadataInternal();
  }
  async rebuildLocalMetadataInternal() {
    let updated = 0;
    let unresolved = 0;
    for (const file of this.getManagedWordFiles()) {
      const changed = await this.ensureWordStudylistFrontmatter(file);
      const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
      if (!state || state.disabled) {
        continue;
      }
      const resolved = await this.catalog.resolveAssignment(state.language, {
        ids: state.ids,
        names: state.names,
        preferredSource: state.names.length > 0 ? "names" : "ids"
      });
      const nextLastError = getAssignmentError2(resolved.unknownNames, resolved.unknownIds);
      if (nextLastError) {
        unresolved += 1;
      }
      const idsChanged = !arraysEqual2(state.ids, resolved.ids);
      const nextStatus = state.status === "dirty" || idsChanged || nextLastError ? "dirty" : "synced";
      if (!arraysEqual2(state.ids, resolved.ids) || !arraysEqual2(state.names, resolved.names) || state.status !== nextStatus || state.lastError !== nextLastError) {
        await this.options.writeFrontmatter(file, (frontmatter) => {
          if (nextLastError) {
            frontmatter[FRONTMATTER_KEYS.studylistLastError] = nextLastError;
          } else {
            frontmatter[FRONTMATTER_KEYS.studylistIds] = resolved.ids;
            frontmatter[FRONTMATTER_KEYS.studylistNames] = resolved.names;
            delete frontmatter[FRONTMATTER_KEYS.studylistLastError];
          }
          frontmatter[FRONTMATTER_KEYS.studylistSyncStatus] = nextStatus;
        });
        updated += 1;
      } else if (changed) {
        updated += 1;
      }
      if (!nextLastError) {
        this.localAssignmentSnapshots.set(file.path, { ids: resolved.ids, names: resolved.names });
      }
    }
    return { updated, unresolved };
  }
  collectDirtyStudylistWords() {
    return this.getManagedWordFiles().filter((file) => {
      const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
      return !!state && !state.disabled && state.status === "dirty";
    });
  }
  getCurrentWordForPush(file) {
    const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
    if (!state || state.disabled) {
      return null;
    }
    return file;
  }
  getCurrentWordStudylistLastError(file) {
    const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
    return state?.lastError ?? null;
  }
  getCurrentWordStudylistStatus(file) {
    const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
    return state?.status ?? null;
  }
  getCurrentDirtyWordForPush(file) {
    const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
    if (!state || state.disabled || state.status !== "dirty") {
      return null;
    }
    return file;
  }
  async previewPush(files) {
    let added = 0;
    let removed = 0;
    const pushableFiles = [];
    for (const file of files) {
      const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
      if (!state || state.disabled) {
        continue;
      }
      if (shouldSkipEmptySyncedStudylistAssignment(state.ids, state.names, state.status)) {
        continue;
      }
      const prepared = await this.prepareStateForPush(state);
      if (prepared.error) {
        continue;
      }
      const cloudIds = await this.getCloudCategoryIds(prepared.state);
      added += getDiff2(prepared.state.ids, cloudIds).length;
      removed += getDiff2(cloudIds, prepared.state.ids).length;
      pushableFiles.push(file);
    }
    return {
      total: pushableFiles.length,
      added,
      removed,
      files: pushableFiles
    };
  }
  async pushAssignments(files) {
    const results = [];
    for (const file of files) {
      const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
      if (!state || state.disabled) {
        continue;
      }
      if (shouldSkipEmptySyncedStudylistAssignment(state.ids, state.names, state.status)) {
        continue;
      }
      const prepared = await this.prepareStateForPush(state);
      if (prepared.error) {
        results.push({
          file: state.file,
          word: state.word,
          language: state.language,
          added: 0,
          removed: 0,
          changed: false,
          error: prepared.error
        });
        continue;
      }
      results.push(await this.pushWordAssignment(prepared.state));
    }
    return {
      total: results.length,
      succeeded: results.filter((result) => !result.error).length,
      failed: results.filter((result) => result.error).length,
      added: results.reduce((sum, result) => sum + result.added, 0),
      removed: results.reduce((sum, result) => sum + result.removed, 0),
      results
    };
  }
  async ensureWordStudylistFrontmatter(file) {
    const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
    if (!state) {
      return false;
    }
    const frontmatter = getFrontmatter(this.options.app, file);
    const shouldNormalizeStudylistStatus = !isStudylistSyncStatusNormalized(frontmatter);
    const shouldWrite = shouldNormalizeStudylistStatus || !Array.isArray(frontmatter[FRONTMATTER_KEYS.studylistIds]) || !Array.isArray(frontmatter[FRONTMATTER_KEYS.studylistNames]);
    if (!shouldWrite) {
      return false;
    }
    await this.options.writeFrontmatter(file, (frontmatter2) => {
      normalizeStudylistSyncStatus(frontmatter2);
      if (!Array.isArray(frontmatter2[FRONTMATTER_KEYS.studylistIds])) {
        frontmatter2[FRONTMATTER_KEYS.studylistIds] = [];
      }
      if (!Array.isArray(frontmatter2[FRONTMATTER_KEYS.studylistNames])) {
        frontmatter2[FRONTMATTER_KEYS.studylistNames] = [];
      }
    });
    return true;
  }
  async fetchCloudStudylistSnapshot() {
    const languages = this.getManagedLanguages();
    const categories = [];
    const assignments = /* @__PURE__ */ new Map();
    let wordCount = 0;
    for (const language of languages) {
      const languageCategories = await this.apiClient.getStudylistCategories(language);
      categories.push(...languageCategories);
      for (const category of languageCategories) {
        for (let page = 0; page <= STUDYLIST_MAX_PAGE; page += 1) {
          const words = await this.apiClient.getStudylistWords({
            language,
            categoryId: category.id,
            page,
            pageSize: STUDYLIST_PAGE_SIZE
          });
          if (words.length === 0) {
            break;
          }
          wordCount += words.length;
          for (const wordInfo of words) {
            const key = normalizeWordKey2(wordInfo.word, language);
            assignments.set(key, uniqueNormalized3([...assignments.get(key) ?? [], category.id]));
          }
          if (words.length < STUDYLIST_PAGE_SIZE) {
            break;
          }
        }
      }
    }
    return {
      cache: {
        categories,
        refreshedAt: nowLocalIsoString2()
      },
      assignments,
      wordCount
    };
  }
  async applyCloudAssignmentsToLocalWords(snapshot) {
    const updatedFiles = [];
    for (const file of this.getManagedWordFiles()) {
      const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
      if (!state || state.disabled || state.status === "dirty") {
        continue;
      }
      const ids = snapshot.assignments.get(normalizeWordKey2(state.word, state.language)) ?? [];
      const names = this.catalog.getNamesForIdsFromCache(state.language, ids, snapshot.cache);
      if (arraysEqual2(state.ids, ids) && arraysEqual2(state.names, names) && state.status === "synced" && readNullableString(getFrontmatter(this.options.app, file)[FRONTMATTER_KEYS.studylistLastError]) === null) {
        continue;
      }
      await this.options.writeFrontmatter(file, (frontmatter) => {
        frontmatter[FRONTMATTER_KEYS.studylistIds] = ids;
        frontmatter[FRONTMATTER_KEYS.studylistNames] = names;
        frontmatter[FRONTMATTER_KEYS.studylistSyncStatus] = "synced";
        frontmatter[FRONTMATTER_KEYS.studylistSyncedAt] = nowLocalIsoString2();
        delete frontmatter[FRONTMATTER_KEYS.studylistLastError];
      });
      updatedFiles.push(file);
    }
    return updatedFiles;
  }
  async prepareStateForPush(state) {
    const resolved = await this.catalog.resolveAssignment(state.language, {
      ids: state.ids,
      names: state.names,
      preferredSource: state.names.length > 0 ? "names" : "ids"
    });
    const error = getAssignmentError2(resolved.unknownNames, resolved.unknownIds) ?? void 0;
    if (error) {
      await this.options.writeFrontmatter(state.file, (frontmatter) => {
        frontmatter[FRONTMATTER_KEYS.studylistSyncStatus] = "dirty";
        frontmatter[FRONTMATTER_KEYS.studylistLastError] = error;
      });
      return { state, error };
    }
    const nextState = {
      ...state,
      ids: resolved.ids,
      names: resolved.names,
      lastError: null
    };
    const idsChanged = !arraysEqual2(state.ids, nextState.ids);
    if (idsChanged || !arraysEqual2(state.names, nextState.names) || state.lastError) {
      await this.options.writeFrontmatter(state.file, (frontmatter) => {
        frontmatter[FRONTMATTER_KEYS.studylistIds] = nextState.ids;
        frontmatter[FRONTMATTER_KEYS.studylistNames] = nextState.names;
        delete frontmatter[FRONTMATTER_KEYS.studylistLastError];
        if (idsChanged) {
          frontmatter[FRONTMATTER_KEYS.studylistSyncStatus] = "dirty";
        }
      });
    }
    this.localAssignmentSnapshots.set(state.file.path, { ids: nextState.ids, names: nextState.names });
    return { state: nextState };
  }
  async pushWordAssignment(state) {
    try {
      const cloudIds = await this.getCloudCategoryIds(state);
      const idsToAdd = getDiff2(state.ids, cloudIds);
      const idsToRemove = getDiff2(cloudIds, state.ids);
      for (const categoryId of idsToAdd) {
        await this.apiClient.addWordsToStudylist({
          language: state.language,
          category_id: categoryId,
          words: [state.word]
        });
      }
      for (const categoryId of idsToRemove) {
        await this.apiClient.deleteWordsFromStudylist({
          language: state.language,
          category_id: categoryId,
          words: [state.word]
        });
      }
      await this.options.writeFrontmatter(state.file, (frontmatter) => {
        frontmatter[FRONTMATTER_KEYS.studylistIds] = state.ids;
        frontmatter[FRONTMATTER_KEYS.studylistNames] = state.names;
        frontmatter[FRONTMATTER_KEYS.studylistSyncStatus] = "synced";
        frontmatter[FRONTMATTER_KEYS.studylistSyncedAt] = nowLocalIsoString2();
        delete frontmatter[FRONTMATTER_KEYS.studylistLastError];
      });
      this.localAssignmentSnapshots.set(state.file.path, { ids: state.ids, names: state.names });
      return {
        file: state.file,
        word: state.word,
        language: state.language,
        added: idsToAdd.length,
        removed: idsToRemove.length,
        changed: idsToAdd.length > 0 || idsToRemove.length > 0
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.options.writeFrontmatter(state.file, (frontmatter) => {
        frontmatter[FRONTMATTER_KEYS.studylistSyncStatus] = "dirty";
        frontmatter[FRONTMATTER_KEYS.studylistLastError] = message;
      });
      return {
        file: state.file,
        word: state.word,
        language: state.language,
        added: 0,
        removed: 0,
        changed: false,
        error: message
      };
    }
  }
  async getCloudCategoryIds(state) {
    const wordInfo = await this.apiClient.getStudylistWord({
      word: state.word,
      language: state.language
    });
    return uniqueNormalized3(wordInfo?.category_ids ?? []);
  }
  getManagedWordFiles() {
    return this.options.managedFiles.getWordFiles();
  }
  getManagedLanguages() {
    const languages = /* @__PURE__ */ new Set(["en"]);
    for (const file of this.getManagedWordFiles()) {
      const state = readStateFromFrontmatter(this.options.app, this.options.pathScope, file);
      if (!state || state.disabled) {
        continue;
      }
      languages.add(state.language);
    }
    return Array.from(languages).sort((left, right) => {
      if (left === "en") return -1;
      if (right === "en") return 1;
      return left.localeCompare(right);
    });
  }
};

// src/startup-coordinator.ts
function yieldToUi() {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, 0);
  });
}
var StartupCoordinator = class {
  constructor(options) {
    this.options = options;
    this.running = false;
    this.completed = false;
  }
  async run(tasks) {
    if (this.running || this.completed || this.options.isUnloaded()) {
      return;
    }
    this.running = true;
    try {
      for (const task of tasks) {
        if (this.options.isUnloaded()) {
          return;
        }
        try {
          await this.options.measure(task.label, () => task.run());
        } catch (error) {
          this.options.onError(task.label, error);
        } finally {
          this.options.afterTask?.();
        }
        await yieldToUi();
      }
      this.completed = true;
    } finally {
      this.running = false;
    }
  }
};

// src/sync-status-frontmatter-patch.ts
function getLineBreak(markdown) {
  return markdown.includes("\r\n") ? "\r\n" : "\n";
}
function stripTrailingCarriageReturn(line) {
  return line.endsWith("\r") ? line.slice(0, -1) : line;
}
function isFrontmatterFence(line) {
  return stripTrailingCarriageReturn(line).trim() === "---";
}
function findYamlFrontmatterEndLine(lines) {
  if (!isFrontmatterFence(lines[0] ?? "")) {
    return null;
  }
  for (let index = 1; index < lines.length; index += 1) {
    if (isFrontmatterFence(lines[index] ?? "")) {
      return index;
    }
  }
  return null;
}
function buildSyncStatusLine(status, indent = "") {
  return `${indent}${FRONTMATTER_KEYS.syncStatus}: ${status}`;
}
function buildSyncStatusPatch(markdown, status) {
  const lines = markdown.split("\n");
  const frontmatterEndLine = findYamlFrontmatterEndLine(lines);
  const lineBreak = getLineBreak(markdown);
  if (frontmatterEndLine === null) {
    return {
      changed: true,
      from: { line: 0, ch: 0 },
      replacement: ["---", buildSyncStatusLine(status), "---", ""].join(lineBreak) + lineBreak
    };
  }
  const syncStatusPattern = new RegExp(`^(\\s*)${FRONTMATTER_KEYS.syncStatus}\\s*:\\s*(.*?)\\s*$`);
  for (let lineIndex = 1; lineIndex < frontmatterEndLine; lineIndex += 1) {
    const line = stripTrailingCarriageReturn(lines[lineIndex] ?? "");
    const match = line.match(syncStatusPattern);
    if (!match) {
      continue;
    }
    const indent = match[1] ?? "";
    const replacement = buildSyncStatusLine(status, indent);
    return {
      changed: line !== replacement,
      from: { line: lineIndex, ch: 0 },
      to: { line: lineIndex, ch: line.length },
      replacement
    };
  }
  return {
    changed: true,
    from: { line: frontmatterEndLine, ch: 0 },
    replacement: `${buildSyncStatusLine(status)}${lineBreak}`
  };
}
function applySyncStatusPatchToEditor(editor, status) {
  const patch = buildSyncStatusPatch(editor.getValue(), status);
  if (!patch.changed) {
    return true;
  }
  editor.replaceRange(patch.replacement, patch.from, patch.to, "eudic-sync");
  return true;
}

// src/word-sync-frontmatter-patch.ts
function getLineBreak2(markdown) {
  return markdown.includes("\r\n") ? "\r\n" : "\n";
}
function stripTrailingCarriageReturn2(line) {
  return line.endsWith("\r") ? line.slice(0, -1) : line;
}
function isFrontmatterFence2(line) {
  return stripTrailingCarriageReturn2(line).trim() === "---";
}
function findYamlFrontmatterEndLine2(lines) {
  if (!isFrontmatterFence2(lines[0] ?? "")) {
    return null;
  }
  for (let index = 1; index < lines.length; index += 1) {
    if (isFrontmatterFence2(lines[index] ?? "")) {
      return index;
    }
  }
  return null;
}
function arraysEqual3(left, right) {
  if (left.length !== right.length) {
    return false;
  }
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return false;
    }
  }
  return true;
}
function getTopLevelKey(line) {
  const normalized = stripTrailingCarriageReturn2(line);
  if (/^\s/.test(normalized)) {
    return null;
  }
  return normalized.match(/^([^:#]+)\s*:/)?.[1]?.trim() ?? null;
}
function formatYamlScalar(value, bare = false) {
  if (bare || /^[A-Za-z0-9._:/+-]+$/.test(value)) {
    return value;
  }
  return JSON.stringify(value);
}
function formatYamlArrayValue(value) {
  return JSON.stringify(value);
}
function buildFields(data) {
  return [
    { key: FRONTMATTER_KEYS.syncEudicEnabled, value: data.syncEudicEnabled, bare: true },
    { key: FRONTMATTER_KEYS.lang, value: data.lang, bare: true },
    { key: FRONTMATTER_KEYS.aliases, value: data.aliases },
    { key: FRONTMATTER_KEYS.eudicLinkId, value: data.eudicLinkId },
    { key: FRONTMATTER_KEYS.eudicUrl, value: data.eudicUrl },
    { key: FRONTMATTER_KEYS.eudicUri, value: data.eudicUri },
    { key: FRONTMATTER_KEYS.syncStatus, value: data.syncStatus, bare: true },
    { key: FRONTMATTER_KEYS.referencePaths, value: data.referencePaths },
    { key: FRONTMATTER_KEYS.studylistIds, value: data.studylistIds },
    { key: FRONTMATTER_KEYS.studylistNames, value: data.studylistNames },
    { key: FRONTMATTER_KEYS.studylistSyncStatus, value: data.studylistSyncStatus, bare: true },
    { key: FRONTMATTER_KEYS.syncedAt, value: data.syncedAt },
    { key: FRONTMATTER_KEYS.lastSyncedHash, value: data.lastSyncedHash },
    { key: FRONTMATTER_KEYS.lastSyncedAliasesHash, value: data.lastSyncedAliasesHash },
    { key: FRONTMATTER_KEYS.lastError, value: data.lastError }
  ];
}
function buildReplacementLines(data) {
  return buildFields(data).filter((field) => field.value !== void 0 && field.value !== null).flatMap(buildFieldLines);
}
function buildFieldLines(field) {
  if (Array.isArray(field.value)) {
    return field.value.length === 0 ? [`${field.key}: []`] : [`${field.key}:`, ...field.value.map((value) => `  - ${formatYamlArrayValue(value)}`)];
  }
  if (typeof field.value === "boolean") {
    return [`${field.key}: ${field.value ? "true" : "false"}`];
  }
  return [`${field.key}: ${formatYamlScalar(field.value, field.bare)}`];
}
function buildPatchedFrontmatterLines(lines, frontmatterEndLine, data) {
  const providedFields = buildFields(data).filter((field) => field.value !== void 0);
  const fieldByKey = new Map(providedFields.map((field) => [field.key, field]));
  const writtenKeys = /* @__PURE__ */ new Set();
  const nextLines = [];
  for (let index = 1; index < frontmatterEndLine; index += 1) {
    const line = stripTrailingCarriageReturn2(lines[index] ?? "");
    const key = getTopLevelKey(line);
    const field = key ? fieldByKey.get(key) : void 0;
    if (!field) {
      nextLines.push(line);
      continue;
    }
    let rangeEnd = index + 1;
    while (rangeEnd < frontmatterEndLine && getTopLevelKey(lines[rangeEnd] ?? "") === null) {
      rangeEnd += 1;
    }
    if (!writtenKeys.has(field.key) && field.value !== null) {
      nextLines.push(...buildFieldLines(field));
    }
    writtenKeys.add(field.key);
    index = rangeEnd - 1;
  }
  for (const field of providedFields) {
    if (!writtenKeys.has(field.key) && field.value !== null) {
      nextLines.push(...buildFieldLines(field));
    }
  }
  return nextLines;
}
function applyPatch(markdown, patch) {
  if (!patch.changed) {
    return markdown;
  }
  const lines = markdown.split("\n");
  if (!patch.to) {
    const prefix = lines.slice(0, patch.from.line).join("\n");
    const suffix = lines.slice(patch.from.line).join("\n");
    return `${prefix}${prefix ? "\n" : ""}${patch.replacement}${suffix}`;
  }
  const before = lines.slice(0, patch.from.line);
  const after = lines.slice(patch.to.line);
  const replacementLines = patch.replacement.endsWith("\n") ? patch.replacement.slice(0, -1).split("\n") : patch.replacement.split("\n");
  return [...before, ...replacementLines, ...after].join("\n");
}
function applyWordSyncFrontmatterToObject(frontmatter, data) {
  const fields = buildFields(data);
  for (const field of fields) {
    if (field.value === void 0) {
      continue;
    }
    if (field.value === null) {
      delete frontmatter[field.key];
    } else {
      frontmatter[field.key] = Array.isArray(field.value) ? [...field.value] : field.value;
    }
  }
}
function buildWordSyncFrontmatterPatch(markdown, data) {
  const lines = markdown.split("\n");
  const frontmatterEndLine = findYamlFrontmatterEndLine2(lines);
  const lineBreak = getLineBreak2(markdown);
  const replacementLines = buildReplacementLines(data);
  const hasWritableFields = buildFields(data).some((field) => field.value !== void 0 && field.value !== null);
  if (frontmatterEndLine === null) {
    if (!hasWritableFields) {
      return {
        changed: false,
        from: { line: 0, ch: 0 },
        replacement: ""
      };
    }
    return {
      changed: true,
      from: { line: 0, ch: 0 },
      replacement: ["---", ...replacementLines, "---", ""].join(lineBreak) + lineBreak
    };
  }
  const currentFrontmatterLines = lines.slice(1, frontmatterEndLine).map(stripTrailingCarriageReturn2);
  const nextFrontmatterLines = buildPatchedFrontmatterLines(lines, frontmatterEndLine, data);
  const replacement = nextFrontmatterLines.length > 0 ? nextFrontmatterLines.join(lineBreak) + lineBreak : "";
  return {
    changed: !arraysEqual3(currentFrontmatterLines, nextFrontmatterLines),
    from: { line: 1, ch: 0 },
    to: { line: frontmatterEndLine, ch: 0 },
    replacement
  };
}
function setWordSyncFrontmatterInMarkdown(markdown, data) {
  return applyPatch(markdown, buildWordSyncFrontmatterPatch(markdown, data));
}
function applyWordSyncFrontmatterPatchToEditor(editor, data) {
  const patch = buildWordSyncFrontmatterPatch(editor.getValue(), data);
  if (!patch.changed) {
    return false;
  }
  editor.replaceRange(patch.replacement, patch.from, patch.to, "eudic-sync");
  return true;
}

// src/alias-sync.ts
var import_obsidian14 = require("obsidian");

// src/hash.ts
function bytesToHex(bytes) {
  return Array.from(bytes).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
async function sha256Hex(content) {
  const data = new TextEncoder().encode(content);
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
    return bytesToHex(new Uint8Array(digest));
  }
  const crypto = await import("node:crypto");
  return crypto.createHash("sha256").update(content).digest("hex");
}

// src/note-output/obsidian-edit-link.ts
function escapeText(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeAttribute(value) {
  return escapeText(value).replace(/"/g, "&quot;");
}
function buildManagedObsidianUrl(app, pathScope, file, linkId) {
  return buildManagedFileProtocolUrl(app, pathScope, file, linkId);
}
function buildLinkedWordHtml(word, href) {
  return `<a href="${escapeAttribute(href)}"><b>${escapeText(word)}</b></a>`;
}

// src/alias-sync.ts
function normalizeKey(value) {
  return value.trim().toLocaleLowerCase();
}
function compareAliasNames(left, right) {
  return left.localeCompare(right, void 0, { sensitivity: "base" });
}
function buildAliasRedirectNoteHtml(app, pathScope, file, mainWord, wordLinkId) {
  const href = buildManagedObsidianUrl(app, pathScope, file, wordLinkId);
  return `See detail: ${buildLinkedWordHtml(mainWord, href)}`;
}
function toErrorMessage5(error) {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
var AliasSyncService = class {
  constructor(options) {
    this.options = options;
    this.apiClient = new EudicApiClient(options.getAuthorizationToken);
  }
  async syncAliasesForWord(file, language, storedAliasHash, options = {}) {
    const frontmatter = getFrontmatter(this.options.app, file);
    const mainWord = getConfiguredWord(frontmatter, file);
    const normalizedAliases = getNormalizedAliases(frontmatter, file);
    if (normalizedAliases.length === 0) {
      return {
        hash: null,
        uploaded: false,
        skipped: storedAliasHash === null,
        aliasCount: 0,
        normalizedAliases
      };
    }
    const conflict = this.findConflict(file, normalizedAliases);
    if (conflict) {
      return {
        hash: null,
        uploaded: false,
        skipped: false,
        aliasCount: normalizedAliases.length,
        normalizedAliases,
        error: conflict
      };
    }
    if (!options.wordLinkId) {
      return {
        hash: null,
        uploaded: false,
        skipped: false,
        aliasCount: normalizedAliases.length,
        normalizedAliases,
        error: `Missing '${FRONTMATTER_KEYS.eudicLinkId}' for ${file.path}.`
      };
    }
    const noteHtml = buildAliasRedirectNoteHtml(
      this.options.app,
      this.options.pathScope,
      file,
      mainWord,
      options.wordLinkId
    );
    const currentHash = await sha256Hex(this.buildAliasBundleHashInput(language, normalizedAliases, noteHtml));
    if (!options.force && storedAliasHash === currentHash) {
      return {
        hash: currentHash,
        uploaded: false,
        skipped: true,
        aliasCount: normalizedAliases.length,
        normalizedAliases
      };
    }
    try {
      for (const alias of normalizedAliases) {
        await this.apiClient.overwriteNotePreservingAttachments({
          word: alias,
          language,
          note: noteHtml
        });
      }
    } catch (error) {
      return {
        hash: null,
        uploaded: false,
        skipped: false,
        aliasCount: normalizedAliases.length,
        normalizedAliases,
        error: toErrorMessage5(error)
      };
    }
    return {
      hash: currentHash,
      uploaded: true,
      skipped: false,
      aliasCount: normalizedAliases.length,
      normalizedAliases
    };
  }
  async getCurrentAliasHash(file, language, wordLinkId) {
    const frontmatter = getFrontmatter(this.options.app, file);
    const mainWord = getConfiguredWord(frontmatter, file);
    const normalizedAliases = getNormalizedAliases(frontmatter, file);
    if (normalizedAliases.length === 0) {
      return {
        hash: null,
        aliasCount: 0
      };
    }
    const conflict = this.findConflict(file, normalizedAliases);
    if (conflict) {
      return {
        hash: null,
        aliasCount: normalizedAliases.length,
        error: conflict
      };
    }
    const noteHtml = buildAliasRedirectNoteHtml(
      this.options.app,
      this.options.pathScope,
      file,
      mainWord,
      wordLinkId
    );
    return {
      hash: await sha256Hex(this.buildAliasBundleHashInput(language, normalizedAliases, noteHtml)),
      aliasCount: normalizedAliases.length
    };
  }
  buildAliasBundleHashInput(language, aliases, noteHtml) {
    const sortedAliases = [...aliases].sort(compareAliasNames);
    return JSON.stringify({
      language,
      aliases: sortedAliases,
      note: noteHtml
    });
  }
  findConflict(currentFile, aliases) {
    const currentPath = (0, import_obsidian14.normalizePath)(currentFile.path);
    const normalizedAliases = aliases.map((alias) => ({
      original: alias,
      key: normalizeKey(alias)
    }));
    for (const file of this.options.managedFiles.getWordFiles()) {
      const frontmatter = getFrontmatter(this.options.app, file);
      if (isWordSyncDisabledFrontmatter(frontmatter)) {
        continue;
      }
      const filePath = (0, import_obsidian14.normalizePath)(file.path);
      const fileMainWord = getConfiguredWord(frontmatter, file);
      const fileMainWordKey = normalizeKey(fileMainWord);
      if (filePath === currentPath) {
        continue;
      }
      const primaryConflict = normalizedAliases.find((alias) => alias.key === fileMainWordKey);
      if (primaryConflict) {
        return `Alias "${primaryConflict.original}" conflicts with enabled main entry "${fileMainWord}" in ${file.path}.`;
      }
      for (const fileAlias of getNormalizedAliases(frontmatter, file)) {
        const aliasConflict = normalizedAliases.find((alias) => alias.key === normalizeKey(fileAlias));
        if (!aliasConflict) {
          continue;
        }
        return `Alias "${aliasConflict.original}" is already claimed by enabled word note ${file.path}.`;
      }
    }
    return null;
  }
};

// src/eudic-url.ts
var EUDIC_DICT_BASE_URL = "https://dict.eudic.net/dicts";
function buildEudicQueryUrl(word, lang) {
  const normalizedLang = lang?.trim() || "en";
  return `${EUDIC_DICT_BASE_URL}/${encodeURIComponent(normalizedLang)}/${encodeURIComponent(word)}`;
}
function buildEudicDictionaryUri(word) {
  return `eudic://dict/${encodeURIComponent(word.trim())}`;
}
function getExpectedEudicUri(frontmatter, file) {
  return buildEudicDictionaryUri(getConfiguredWord(frontmatter, file));
}
function shouldFillEudicUrlBeforeFirstSync(frontmatter) {
  const currentUrl = readNullableString(frontmatter[FRONTMATTER_KEYS.eudicUrl]);
  if (!currentUrl) {
    return true;
  }
  if (readNullableString(frontmatter[FRONTMATTER_KEYS.lastSyncedHash])) {
    return false;
  }
  return currentUrl === buildEudicQueryUrl("Untitled", "en");
}

// src/note-output/dom-parser.ts
var BLOCK_TAGS = /* @__PURE__ */ new Set([
  "article",
  "blockquote",
  "body",
  "div",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "li",
  "main",
  "ol",
  "p",
  "section",
  "table",
  "tbody",
  "thead",
  "tr",
  "ul"
]);
var PARAGRAPH_TAGS = /* @__PURE__ */ new Set(["blockquote", "h1", "h2", "h3", "h4", "h5", "h6", "p", "pre"]);
var INLINE_TAGS = /* @__PURE__ */ new Set([
  "a",
  "abbr",
  "b",
  "br",
  "cite",
  "code",
  "em",
  "i",
  "img",
  "kbd",
  "mark",
  "s",
  "small",
  "span",
  "strong",
  "sub",
  "sup",
  "time",
  "u"
]);
var STRIP_TAGS = /* @__PURE__ */ new Set(["script", "style"]);
var STRIP_CLASSES = /* @__PURE__ */ new Set([
  "copy-code-button",
  "embed-title",
  "embedded-backlinks",
  "frontmatter",
  "markdown-embed-title",
  "metadata-container",
  "mod-header",
  "mod-footer",
  "snw-block-preview",
  "snw-embed-preview",
  "snw-link-preview",
  "snw-reference"
]);
function normalizeText(value) {
  return value.replace(/\s+/g, " ");
}
function hasStripClass(element) {
  return Array.from(element.classList).some((className) => STRIP_CLASSES.has(className));
}
function shouldStripElement(element) {
  const tagName = element.tagName.toLowerCase();
  if (STRIP_TAGS.has(tagName)) {
    return true;
  }
  if (hasStripClass(element)) {
    return true;
  }
  if (element.hasAttribute("data-snw-type") || element.hasAttribute("data-snw-key") || element.hasAttribute("data-snw-filepath")) {
    return true;
  }
  if (tagName === "span" && element.hasAttribute("src")) {
    const hasEmbeddedContent = element.childElementCount > 0 || normalizeText(element.textContent ?? "").trim().length > 0;
    return !hasEmbeddedContent;
  }
  return false;
}
var BLOCKED_HREF_SCHEMES = /* @__PURE__ */ new Set(["data", "javascript", "vbscript"]);
var ALLOWED_IMAGE_SCHEMES = /* @__PURE__ */ new Set(["http", "https"]);
function getHrefScheme(href) {
  const match = href.match(/^([A-Za-z][A-Za-z0-9+.-]*):/);
  return match?.[1]?.toLowerCase() ?? null;
}
function isAllowedHref(href) {
  if (typeof href !== "string") {
    return false;
  }
  const trimmedHref = href.trim();
  if (!trimmedHref || trimmedHref.startsWith("#")) {
    return false;
  }
  const scheme = getHrefScheme(trimmedHref);
  if (!scheme || BLOCKED_HREF_SCHEMES.has(scheme)) {
    return false;
  }
  return true;
}
function normalizeInternalTarget(value) {
  if (typeof value !== "string") {
    return null;
  }
  const trimmedValue = value.trim();
  if (!trimmedValue || trimmedValue.startsWith("#") || getHrefScheme(trimmedValue)) {
    return null;
  }
  const hashIndex = trimmedValue.indexOf("#");
  const withoutSubpath = hashIndex >= 0 ? trimmedValue.slice(0, hashIndex) : trimmedValue;
  const withoutMarkdownExtension = withoutSubpath.replace(/\.md$/i, "");
  try {
    return decodeURIComponent(withoutMarkdownExtension).trim() || null;
  } catch {
    return null;
  }
}
function getInternalLinkTarget(element) {
  const dataHrefTarget = normalizeInternalTarget(element.getAttribute("data-href"));
  if (element.classList.contains("internal-link") || dataHrefTarget) {
    return dataHrefTarget ?? normalizeInternalTarget(element.getAttribute("href"));
  }
  return normalizeInternalTarget(element.getAttribute("href"));
}
function resolveManagedInternalLinkHref(target, linkResolver) {
  if (!linkResolver) {
    return null;
  }
  const normalizedTarget = normalizeInternalTarget(target);
  if (!normalizedTarget) {
    return null;
  }
  try {
    const file = linkResolver.app.metadataCache.getFirstLinkpathDest(normalizedTarget, linkResolver.sourcePath);
    if (!file || file.extension !== "md") {
      return null;
    }
    const kind = linkResolver.pathScope.isWordPath(file.path) ? "word" : linkResolver.pathScope.isReferencePath(file.path) ? "reference" : null;
    if (!kind) {
      return null;
    }
    const frontmatter = getFrontmatter(linkResolver.app, file);
    if (kind === "word" && isWordSyncDisabledFrontmatter(frontmatter)) {
      return null;
    }
    const linkId = readNullableString(frontmatter[FRONTMATTER_KEYS.eudicLinkId]);
    if (!linkId) {
      return null;
    }
    return buildManagedFileProtocolUrl(linkResolver.app, linkResolver.pathScope, file, linkId);
  } catch {
    return null;
  }
}
function buildManagedInternalLinkHref(element, context) {
  const resolver = context.linkResolver;
  if (!resolver) {
    return null;
  }
  const target = getInternalLinkTarget(element);
  return resolveManagedInternalLinkHref(target, resolver);
}
function isAllowedNoteOutputImageSrc(src) {
  if (typeof src !== "string") {
    return false;
  }
  const trimmedSrc = src.trim();
  if (!trimmedSrc) {
    return false;
  }
  const scheme = getHrefScheme(trimmedSrc);
  return !!scheme && ALLOWED_IMAGE_SCHEMES.has(scheme);
}
function createImageInline(element, hrefOverride) {
  const src = element.getAttribute("src");
  if (!isAllowedNoteOutputImageSrc(src)) {
    return null;
  }
  const trimmedSrc = src.trim();
  const hrefCandidate = hrefOverride ?? null;
  const trimmedHref = isAllowedHref(hrefCandidate) ? hrefCandidate.trim() : trimmedSrc;
  return {
    type: "image",
    src: trimmedSrc,
    href: trimmedHref,
    alt: normalizeText(element.getAttribute("alt") ?? "").trim()
  };
}
function hasDirectBlockChildren(element) {
  return Array.from(element.childNodes).some((child) => {
    if (child.nodeType !== Node.ELEMENT_NODE) {
      return false;
    }
    const childElement = child;
    if (shouldStripElement(childElement)) {
      return false;
    }
    const tagName = childElement.tagName.toLowerCase();
    return tagName === "hr" || BLOCK_TAGS.has(tagName);
  });
}
function isBlockChildElement(element) {
  const tagName = element.tagName.toLowerCase();
  return tagName === "hr" || !INLINE_TAGS.has(tagName) && BLOCK_TAGS.has(tagName);
}
function hasMeaningfulInline(inlines) {
  return inlines.some((inline) => {
    if (inline.type === "lineBreak") {
      return true;
    }
    if (inline.type === "text") {
      return inline.text.trim().length > 0;
    }
    if (inline.type === "image") {
      return true;
    }
    return hasMeaningfulInline(inline.children);
  });
}
function collectInlineFromChildren(childNodes, context) {
  const parts = [];
  for (const child of Array.from(childNodes)) {
    parts.push(...collectInlineFromNode(child, context));
  }
  return parts;
}
function collectInlineFromNode(node, context) {
  if (node.nodeType === Node.COMMENT_NODE) {
    return [];
  }
  if (node.nodeType === Node.TEXT_NODE) {
    const text = normalizeText(node.textContent ?? "");
    return text.length > 0 ? [{ type: "text", text }] : [];
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return [];
  }
  const element = node;
  if (shouldStripElement(element)) {
    return [];
  }
  const tagName = element.tagName.toLowerCase();
  if (tagName === "br") {
    return [{ type: "lineBreak" }];
  }
  if (tagName === "strong" || tagName === "b") {
    const children = collectInlineFromChildren(element.childNodes, context);
    return hasMeaningfulInline(children) ? [{ type: "bold", children }] : [];
  }
  if (tagName === "a") {
    const href = element.getAttribute("href");
    const managedInternalHref = buildManagedInternalLinkHref(element, context);
    const directImageChildren = Array.from(element.childNodes).filter((child) => child.nodeType === Node.ELEMENT_NODE && child.tagName.toLowerCase() === "img");
    if (managedInternalHref || isAllowedHref(href)) {
      const resolvedHref = managedInternalHref ?? href.trim();
      const imageChildren = directImageChildren.flatMap((imageElement) => createImageInline(imageElement, resolvedHref)).filter((inline) => !!inline);
      if (imageChildren.length > 0) {
        const nonImageChildren = Array.from(element.childNodes).filter((child) => !directImageChildren.includes(child));
        return [...imageChildren, ...collectInlineFromChildren(nonImageChildren, context)];
      }
      const children2 = collectInlineFromChildren(element.childNodes, context);
      return [{ type: "link", href: resolvedHref, children: children2 }];
    }
    const children = collectInlineFromChildren(element.childNodes, context);
    return children;
  }
  if (tagName === "img") {
    const image = createImageInline(element);
    return image ? [image] : [];
  }
  return collectInlineFromChildren(element.childNodes, context);
}
function createTextInline(text) {
  return { type: "text", text };
}
function createParagraph(inlines, prefixInlines = []) {
  const nextInlines = prefixInlines.length > 0 ? [...prefixInlines, ...inlines] : inlines;
  return hasMeaningfulInline(nextInlines) ? [{ type: "paragraph", inlines: nextInlines }] : [];
}
function appendInlinesToPreviousParagraph(blocks, inlines) {
  const previousBlock = blocks.at(-1);
  if (previousBlock?.type !== "paragraph" || !hasMeaningfulInline(inlines)) {
    return false;
  }
  previousBlock.inlines.push(...inlines);
  return true;
}
function createOrderedListPrefixInlines(index) {
  return [
    {
      type: "bold",
      children: [createTextInline(`${index}.`)]
    },
    createTextInline(" ")
  ];
}
function prependPrefixToFirstParagraphBlock(blocks, prefixInlines) {
  if (prefixInlines.length === 0) {
    return blocks;
  }
  const prefixedBlocks = [...blocks];
  for (let index = 0; index < prefixedBlocks.length; index += 1) {
    const block = prefixedBlocks[index];
    if (block?.type !== "paragraph") {
      continue;
    }
    prefixedBlocks[index] = {
      type: "paragraph",
      inlines: [...prefixInlines, ...block.inlines]
    };
    return prefixedBlocks;
  }
  return prefixedBlocks;
}
function collectPrefixedBlocksFromListItem(element, prefixInlines, context) {
  const blocks = [];
  let pendingInlineNodes = [];
  let hasPrefixedParagraph = false;
  const flushPendingInlineNodes = () => {
    const paragraphBlocks = createParagraph(collectInlineFromChildren(pendingInlineNodes, context), hasPrefixedParagraph ? [] : prefixInlines);
    pendingInlineNodes = [];
    if (paragraphBlocks.length === 0) {
      return;
    }
    hasPrefixedParagraph = true;
    blocks.push(...paragraphBlocks);
  };
  for (const child of Array.from(element.childNodes)) {
    if (child.nodeType === Node.COMMENT_NODE) {
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) {
      pendingInlineNodes.push(child);
      continue;
    }
    const childElement = child;
    if (shouldStripElement(childElement)) {
      continue;
    }
    const tagName = childElement.tagName.toLowerCase();
    if (tagName !== "hr" && !BLOCK_TAGS.has(tagName)) {
      pendingInlineNodes.push(child);
      continue;
    }
    flushPendingInlineNodes();
    let childBlocks = collectBlocksFromNode(child, context);
    if (!hasPrefixedParagraph) {
      childBlocks = prependPrefixToFirstParagraphBlock(childBlocks, prefixInlines);
      hasPrefixedParagraph = childBlocks.some((block) => block.type === "paragraph");
    }
    blocks.push(...childBlocks);
  }
  flushPendingInlineNodes();
  return blocks;
}
function collectStructuredListItem(element, context) {
  const blocks = [];
  let pendingInlineNodes = [];
  const flushPendingInlineNodes = () => {
    const paragraphBlocks = createParagraph(collectInlineFromChildren(pendingInlineNodes, context));
    pendingInlineNodes = [];
    if (paragraphBlocks.length === 0) {
      return;
    }
    blocks.push(...paragraphBlocks);
  };
  for (const child of Array.from(element.childNodes)) {
    if (child.nodeType === Node.COMMENT_NODE) {
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) {
      pendingInlineNodes.push(child);
      continue;
    }
    const childElement = child;
    if (shouldStripElement(childElement)) {
      continue;
    }
    const tagName = childElement.tagName.toLowerCase();
    if (tagName !== "hr" && !BLOCK_TAGS.has(tagName)) {
      pendingInlineNodes.push(child);
      continue;
    }
    flushPendingInlineNodes();
    blocks.push(...collectBlocksFromNode(child, context));
  }
  flushPendingInlineNodes();
  const normalizedBlocks = normalizeBlocks(blocks);
  if (normalizedBlocks.length === 0) {
    return null;
  }
  return { blocks: normalizedBlocks };
}
function readIntegerAttribute(element, attributeName) {
  const rawValue = element.getAttribute(attributeName);
  if (typeof rawValue !== "string") {
    return null;
  }
  const parsed = Number.parseInt(rawValue, 10);
  return Number.isFinite(parsed) ? parsed : null;
}
function collectOrderedListBlocks(element, context) {
  const blocks = [];
  let nextIndex = readIntegerAttribute(element, "start") ?? 1;
  for (const child of Array.from(element.childNodes)) {
    if (child.nodeType === Node.COMMENT_NODE) {
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) {
      blocks.push(...collectBlocksFromNode(child, context));
      continue;
    }
    const childElement = child;
    if (shouldStripElement(childElement)) {
      continue;
    }
    if (childElement.tagName.toLowerCase() !== "li") {
      blocks.push(...collectBlocksFromNode(child, context));
      continue;
    }
    const explicitIndex = readIntegerAttribute(childElement, "value");
    const currentIndex = explicitIndex ?? nextIndex;
    blocks.push(...collectPrefixedBlocksFromListItem(childElement, createOrderedListPrefixInlines(currentIndex), context));
    nextIndex = currentIndex + 1;
  }
  return blocks;
}
function collectUnorderedListBlocks(element, context) {
  const blocks = [];
  const items = [];
  for (const child of Array.from(element.childNodes)) {
    if (child.nodeType === Node.COMMENT_NODE) {
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) {
      const textBlocks = collectBlocksFromNode(child, context);
      if (textBlocks.length > 0) {
        if (items.length > 0) {
          blocks.push({ type: "unorderedList", items: [...items] });
          items.length = 0;
        }
        blocks.push(...textBlocks);
      }
      continue;
    }
    const childElement = child;
    if (shouldStripElement(childElement)) {
      continue;
    }
    if (childElement.tagName.toLowerCase() !== "li") {
      if (items.length > 0) {
        blocks.push({ type: "unorderedList", items: [...items] });
        items.length = 0;
      }
      blocks.push(...collectBlocksFromNode(child, context));
      continue;
    }
    const item = collectStructuredListItem(childElement, context);
    if (item) {
      items.push(item);
    }
  }
  if (items.length > 0) {
    blocks.push({ type: "unorderedList", items });
  }
  return blocks;
}
function collectBlocksFromChildren(childNodes, context) {
  const blocks = [];
  let pendingInlineNodes = [];
  let joinPendingInlineWithPreviousParagraph = false;
  const flushPendingInlineNodes = () => {
    if (pendingInlineNodes.length === 0) {
      return;
    }
    const pendingInlines = collectInlineFromChildren(pendingInlineNodes, context);
    if (!joinPendingInlineWithPreviousParagraph || !appendInlinesToPreviousParagraph(blocks, pendingInlines)) {
      blocks.push(...createParagraph(pendingInlines));
    }
    pendingInlineNodes = [];
    joinPendingInlineWithPreviousParagraph = false;
  };
  for (const child of Array.from(childNodes)) {
    if (child.nodeType === Node.COMMENT_NODE) {
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) {
      pendingInlineNodes.push(child);
      continue;
    }
    const childElement = child;
    if (shouldStripElement(childElement)) {
      if (blocks.at(-1)?.type === "paragraph" && pendingInlineNodes.length === 0) {
        joinPendingInlineWithPreviousParagraph = true;
      }
      continue;
    }
    if (!isBlockChildElement(childElement)) {
      pendingInlineNodes.push(child);
      continue;
    }
    flushPendingInlineNodes();
    joinPendingInlineWithPreviousParagraph = false;
    blocks.push(...collectBlocksFromNode(child, context));
  }
  flushPendingInlineNodes();
  return blocks;
}
function collectBlocksFromNode(node, context) {
  if (node.nodeType === Node.COMMENT_NODE) {
    return [];
  }
  if (node.nodeType === Node.TEXT_NODE) {
    const text = normalizeText(node.textContent ?? "");
    return text.trim() ? [{ type: "paragraph", inlines: [{ type: "text", text }] }] : [];
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return [];
  }
  const element = node;
  if (shouldStripElement(element)) {
    return [];
  }
  const tagName = element.tagName.toLowerCase();
  const markerId = element.getAttribute(AUTHORED_GAP_MARKER_ATTRIBUTE);
  if (tagName === "div" && element.childNodes.length === 0 && context.authoredGapMarkerId && markerId === context.authoredGapMarkerId) {
    const rawBlankLines = element.getAttribute(AUTHORED_GAP_COUNT_ATTRIBUTE) ?? "";
    const blankLines = Number(rawBlankLines);
    if (/^[1-9]\d*$/.test(rawBlankLines) && Number.isSafeInteger(blankLines)) {
      return [{ type: "authoredGap", blankLines }];
    }
  }
  if (tagName === "hr") {
    return [{ type: "separator" }];
  }
  if (tagName === "ol") {
    return collectOrderedListBlocks(element, context);
  }
  if (tagName === "ul") {
    return collectUnorderedListBlocks(element, context);
  }
  if (PARAGRAPH_TAGS.has(tagName)) {
    return createParagraph(collectInlineFromChildren(element.childNodes, context));
  }
  if (tagName === "li") {
    const item = collectStructuredListItem(element, context);
    return item ? item.blocks : [];
  }
  if (hasDirectBlockChildren(element)) {
    return collectBlocksFromChildren(element.childNodes, context);
  }
  return createParagraph(collectInlineFromChildren(element.childNodes, context));
}
function normalizeBlocks(blocks) {
  const normalized = [];
  for (const block of blocks) {
    if (block.type === "authoredGap") {
      if (!Number.isSafeInteger(block.blankLines) || block.blankLines <= 0 || normalized.length === 0) {
        continue;
      }
      const previousBlock = normalized.at(-1);
      if (previousBlock?.type === "authoredGap") {
        previousBlock.blankLines += block.blankLines;
      } else {
        normalized.push({ ...block });
      }
      continue;
    }
    if (block.type === "paragraph" && !hasMeaningfulInline(block.inlines)) {
      continue;
    }
    if (block.type === "unorderedList" && block.items.length === 0) {
      continue;
    }
    if (block.type === "separator" && normalized.at(-1)?.type === "separator") {
      continue;
    }
    normalized.push(block);
  }
  if (normalized.at(-1)?.type === "authoredGap") {
    normalized.pop();
  }
  return normalized;
}
function buildNoteOutputBlocks(renderedHtml, linkResolver, authoredGapMarkerId) {
  const documentRoot = new DOMParser().parseFromString(`<html><body>${renderedHtml}</body></html>`, "text/html");
  return normalizeBlocks(collectBlocksFromChildren(documentRoot.body.childNodes, { linkResolver, authoredGapMarkerId }));
}

// src/note-output/serializer.ts
function escapeText2(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeAttribute2(value) {
  return escapeText2(value).replace(/"/g, "&quot;");
}
function normalizeInlineOutput(output, mode) {
  const collapsedSpaces = output.replace(/[ \t\f\r\v]+/g, " ");
  if (mode === "minimal") {
    return collapsedSpaces.replace(/ *\n */g, "\n").trim();
  }
  return collapsedSpaces.replace(/\s*<br>\s*/g, "<br>").trim();
}
function renderInline(inline, mode) {
  switch (inline.type) {
    case "text":
      return escapeText2(inline.text);
    case "lineBreak":
      return mode === "minimal" ? "\n" : "<br>";
    case "bold": {
      const children = renderInlines(inline.children, mode);
      return children ? `<b>${children}</b>` : "";
    }
    case "link": {
      const children = renderInlines(inline.children, mode) || escapeText2(inline.href);
      return `<a href="${escapeAttribute2(inline.href)}">${children}</a>`;
    }
    case "image": {
      const alt = inline.alt ? ` alt="${escapeAttribute2(inline.alt)}"` : "";
      return `<a href="${escapeAttribute2(inline.href)}" target="_blank" style="float:right;margin:0 0 2px 2px;"><img src="${escapeAttribute2(inline.src)}" width="100"${alt}></a>`;
    }
  }
}
function renderInlines(inlines, mode) {
  const rendered = inlines.map((inline) => renderInline(inline, mode)).join("");
  return normalizeInlineOutput(rendered, mode);
}
function getPlainInlineText(inline) {
  switch (inline.type) {
    case "text":
      return inline.text;
    case "bold": {
      let text = "";
      for (const child of inline.children) {
        const childText = getPlainInlineText(child);
        if (childText === null) {
          return null;
        }
        text += childText;
      }
      return text;
    }
    case "lineBreak":
    case "link":
    case "image":
      return null;
  }
}
function isOrderedListMarkerParagraph(block) {
  if (block.type !== "paragraph") {
    return false;
  }
  let text = "";
  let hasBoldMarker = false;
  for (const inline of block.inlines) {
    const inlineText = getPlainInlineText(inline);
    if (inlineText === null) {
      return false;
    }
    text += inlineText;
    hasBoldMarker ||= inline.type === "bold";
  }
  return hasBoldMarker && /^\d+\.$/.test(text.trim());
}
function getUnorderedListPadding(depth) {
  return depth === 0 ? "1.1em" : "1em";
}
function getUnorderedListMarkerType(depth) {
  return depth === 0 ? "disc" : "circle";
}
function renderUnorderedList(list, mode, depth) {
  const items = list.items.map((item) => renderListItem(item, mode, depth)).filter((rendered) => rendered.length > 0).join("");
  if (!items) {
    return "";
  }
  const markerType = getUnorderedListMarkerType(depth);
  return `<ul type="${markerType}" style="margin:0;padding-left:${getUnorderedListPadding(depth)};list-style-type:${markerType};list-style-position:outside">${items}</ul>`;
}
function renderListItem(item, mode, depth) {
  const rendered = renderBlocks(item.blocks, mode, "list-item", depth + 1);
  return rendered ? `<li style="margin:0;display:list-item;list-style-type:inherit;list-style-position:outside">${rendered}</li>` : "";
}
function renderBlock(block, mode, depth) {
  switch (block.type) {
    case "authoredGap":
      return "";
    case "separator":
      return "<hr>";
    case "paragraph":
      return renderInlines(block.inlines, mode);
    case "unorderedList":
      return renderUnorderedList(block, mode, depth);
  }
}
function renderAuthoredGap(blankLines, mode) {
  const lineBreak = mode === "minimal" ? "\n" : "<br>";
  return lineBreak.repeat(blankLines + 1);
}
function getBlockJoiner(previous, next, mode) {
  if (isOrderedListMarkerParagraph(previous) && next.type === "paragraph") {
    return " ";
  }
  if (mode === "minimal") {
    return "\n";
  }
  if (previous.type === "separator" || next.type === "separator" || previous.type === "unorderedList" || next.type === "unorderedList") {
    return "";
  }
  return "<br>";
}
function renderBlocks(blocks, mode, _context, depth) {
  let output = "";
  let previousBlock = null;
  let pendingAuthoredBlankLines = 0;
  for (const block of blocks) {
    if (block.type === "authoredGap") {
      if (previousBlock && Number.isSafeInteger(block.blankLines) && block.blankLines > 0) {
        pendingAuthoredBlankLines += block.blankLines;
      }
      continue;
    }
    const rendered = renderBlock(block, mode, depth);
    if (!rendered) {
      continue;
    }
    if (!previousBlock) {
      output = rendered;
      previousBlock = block;
      pendingAuthoredBlankLines = 0;
      continue;
    }
    output += (pendingAuthoredBlankLines > 0 ? renderAuthoredGap(pendingAuthoredBlankLines, mode) : getBlockJoiner(previousBlock, block, mode)) + rendered;
    previousBlock = block;
    pendingAuthoredBlankLines = 0;
  }
  return output.trim();
}
function serializeNoteOutputBlocks(blocks, mode) {
  return renderBlocks(blocks, mode, "top-level", 0);
}

// src/note-output/index.ts
function buildFinalNoteHtml(rendered, mode, linkResolver) {
  const blocks = buildNoteOutputBlocks(rendered.html, linkResolver, rendered.authoredGapMarkerId);
  return serializeNoteOutputBlocks(blocks, mode);
}
function createTextInline2(text) {
  return { type: "text", text };
}
function buildLinkedWordHeadingBlock(word, href) {
  return {
    type: "paragraph",
    inlines: [
      {
        type: "link",
        href,
        children: [
          {
            type: "bold",
            children: [createTextInline2(word)]
          }
        ]
      }
    ]
  };
}
function buildFinalWordNoteHtml(rendered, mode, word, href, linkResolver) {
  const blocks = buildNoteOutputBlocks(rendered.html, linkResolver, rendered.authoredGapMarkerId);
  return serializeNoteOutputBlocks([buildLinkedWordHeadingBlock(word, href), ...blocks], mode);
}

// src/sync-render-cache.ts
var DEFAULT_MAX_ENTRIES = 128;
var DEFAULT_MAX_CHARACTERS = 5e6;
function stableJson(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stableJson).join(",")}]`;
  }
  if (value && typeof value === "object") {
    const record = value;
    return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}
function getSemanticSettingsSignature(settings) {
  return stableJson({
    boldMarkers: settings.boldMarkers,
    enableSemanticBlockMarkerBold: settings.enableSemanticBlockMarkerBold,
    enableSemanticBlockWordBold: settings.enableSemanticBlockWordBold,
    enableSemanticBlockWordLinks: settings.enableSemanticBlockWordLinks,
    semanticBlockKindPresets: settings.semanticBlockKindPresets,
    semanticBlockWordBoldKinds: settings.semanticBlockWordBoldKinds,
    semanticBlockWordLinkKinds: settings.semanticBlockWordLinkKinds
  });
}
function keysEqual(left, right) {
  return left.wordPath === right.wordPath && left.wordSignature === right.wordSignature && left.noteOutputMode === right.noteOutputMode && left.noteOutputFormatVersion === right.noteOutputFormatVersion && left.semanticSettingsSignature === right.semanticSettingsSignature && left.referenceDependencySignature === right.referenceDependencySignature;
}
var SyncRenderCache = class {
  constructor(limits = {}) {
    this.entries = /* @__PURE__ */ new Map();
    this.totalCharacters = 0;
    this.maxEntries = Math.max(0, Math.floor(limits.maxEntries ?? DEFAULT_MAX_ENTRIES));
    this.maxCharacters = Math.max(0, Math.floor(limits.maxCharacters ?? DEFAULT_MAX_CHARACTERS));
  }
  get(key) {
    return this.getEntry(key)?.finalNoteHtml ?? null;
  }
  getEntry(key) {
    const entry = this.entries.get(key.wordPath);
    if (!entry || !keysEqual(entry.key, key)) {
      return null;
    }
    this.entries.delete(key.wordPath);
    this.entries.set(key.wordPath, entry);
    return entry;
  }
  set(key, finalNoteHtml, dependencies = []) {
    this.removeEntry(key.wordPath);
    const characters = finalNoteHtml.length + dependencies.reduce((count, entry) => count + (entry.markdown?.length ?? 0), 0);
    if (characters > this.maxCharacters || this.maxEntries === 0) {
      return;
    }
    this.entries.set(key.wordPath, {
      key: { ...key },
      finalNoteHtml,
      dependencies,
      characters
    });
    this.totalCharacters += characters;
    this.evictOverLimits();
  }
  getEntriesReferencing(path) {
    return [...this.entries.values()].filter((entry) => entry.dependencies.some((dependency) => dependency.path === path));
  }
  invalidateWord(path) {
    this.removeEntry(path);
  }
  invalidateAll() {
    this.entries.clear();
    this.totalCharacters = 0;
  }
  getDiagnostics() {
    return {
      entryCount: this.entries.size,
      totalCharacters: this.totalCharacters,
      maxEntries: this.maxEntries,
      maxCharacters: this.maxCharacters
    };
  }
  removeEntry(path) {
    const entry = this.entries.get(path);
    if (!entry) {
      return;
    }
    this.entries.delete(path);
    this.totalCharacters -= entry.characters;
  }
  evictOverLimits() {
    while (this.entries.size > this.maxEntries || this.totalCharacters > this.maxCharacters) {
      const oldestPath = this.entries.keys().next().value;
      if (oldestPath === void 0) {
        return;
      }
      this.removeEntry(oldestPath);
    }
  }
};

// src/word-sync-signature.ts
function readYamlBlock(markdown) {
  return markdown.match(/^---\s*\n([\s\S]*?)\n---(?:\s*\n|$)/)?.[1] ?? "";
}
function readYamlFieldSource(markdown, key) {
  const lines = readYamlBlock(markdown).split(/\r?\n/);
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const keyPattern = new RegExp(`^\\s*${escapedKey}\\s*:\\s*(.*?)\\s*$`);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const match = line.match(keyPattern);
    if (!match) {
      continue;
    }
    const collected = [line.trim()];
    for (let nestedIndex = index + 1; nestedIndex < lines.length; nestedIndex += 1) {
      const nestedLine = lines[nestedIndex] ?? "";
      if (/^\S/.test(nestedLine)) {
        break;
      }
      if (nestedLine.trim()) {
        collected.push(nestedLine.trim());
      }
    }
    return collected.join("\n");
  }
  return "";
}
function getWordSyncSignature(markdown) {
  const syncRelevantFrontmatter = [
    FRONTMATTER_KEYS.word,
    FRONTMATTER_KEYS.lang,
    FRONTMATTER_KEYS.aliases,
    FRONTMATTER_KEYS.eudicLinkId,
    FRONTMATTER_KEYS.syncEudicEnabled
  ].map((key) => `${key}:${readYamlFieldSource(markdown, key)}`).join("\n");
  return `${syncRelevantFrontmatter}
---body---
${stripYamlFrontmatter(markdown)}`;
}

// src/sync-service.ts
function pad24(value) {
  return String(value).padStart(2, "0");
}
function formatLocalOffsetIso(date) {
  const year = date.getFullYear();
  const month = pad24(date.getMonth() + 1);
  const day = pad24(date.getDate());
  const hours = pad24(date.getHours());
  const minutes = pad24(date.getMinutes());
  const seconds = pad24(date.getSeconds());
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteOffsetMinutes = Math.abs(offsetMinutes);
  const offsetHours = pad24(Math.floor(absoluteOffsetMinutes / 60));
  const offsetRemainderMinutes = pad24(absoluteOffsetMinutes % 60);
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${sign}${offsetHours}:${offsetRemainderMinutes}`;
}
function nowIsoString() {
  return formatLocalOffsetIso(/* @__PURE__ */ new Date());
}
function toErrorMessage6(error) {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
function normalizeWordKey3(value) {
  return value.trim().toLocaleLowerCase();
}
function normalizeLanguageKey(value) {
  return value.trim().toLocaleLowerCase();
}
var SyncService = class {
  constructor(options) {
    this.options = options;
    this.renderCache = new SyncRenderCache();
    this.renderer = new HtmlRenderer(options.app, options.pathScope);
    this.apiClient = new EudicApiClient(() => this.options.getSettings().authorizationToken);
    this.semanticBlockAutomation = new SemanticBlockAutomationResolver({
      app: options.app,
      pathScope: options.pathScope,
      managedFiles: options.managedFiles,
      referenceIndex: options.referenceIndex,
      getSettings: options.getSettings
    });
    this.aliasSyncService = new AliasSyncService({
      app: options.app,
      pathScope: options.pathScope,
      managedFiles: options.managedFiles,
      getAuthorizationToken: () => this.options.getSettings().authorizationToken
    });
  }
  getWordContext(file) {
    return getWordNoteContext(this.options.app, this.options.pathScope, file);
  }
  canSyncFile(file) {
    if (!file) return false;
    if (file.extension !== "md") return false;
    return this.getWordContext(file) !== null;
  }
  getSemanticBlockTransformOptionsForSourcePath(sourcePath, embeddedFromPath, currentFile, currentWord, currentWordLinkId) {
    return this.semanticBlockAutomation.getTransformOptionsForSourcePath({
      sourcePath,
      embeddedFromPath,
      currentWordFile: currentFile,
      currentWord,
      currentWordLinkId
    });
  }
  invalidateSemanticBlockReferenceCache(referencePaths, preserveWordCache) {
    this.semanticBlockAutomation.invalidateReferenceLinkTargets(referencePaths);
    const referenceIndex = this.options.referenceIndex;
    if (!referencePaths || !referenceIndex) {
      this.renderCache.invalidateAll();
      return;
    }
    for (const referencePath of referencePaths) {
      for (const wordPath of referenceIndex.findWordsReferencing(referencePath)) {
        if (!preserveWordCache?.has(wordPath)) {
          this.renderCache.invalidateWord(wordPath);
        }
      }
    }
  }
  async invalidateChangedReferenceBlocks(path) {
    const changed = [];
    const unchanged = [];
    for (const entry of this.renderCache.getEntriesReferencing(path)) {
      const dependencies = entry.dependencies.filter((dependency) => dependency.path === path);
      if (await renderedReferencesAreCurrent(this.options.app, this.options.pathScope, dependencies)) {
        unchanged.push(entry.key.wordPath);
      } else {
        this.renderCache.invalidateWord(entry.key.wordPath);
        changed.push(entry.key.wordPath);
      }
    }
    return { changed, unchanged };
  }
  invalidateWordRenderCache(path) {
    this.renderCache.invalidateWord(path);
  }
  getRenderCacheDiagnostics() {
    return this.renderCache.getDiagnostics();
  }
  async collectDirtyWords() {
    const dirtyWords = [];
    for (const file of this.options.managedFiles.getWordFiles()) {
      const context = this.getWordContext(file);
      if (!context) continue;
      if (context.bodyStatus !== "dirty") continue;
      dirtyWords.push(file);
    }
    return dirtyWords;
  }
  /**
   * Dirty is intentionally a cheap "needs confirmation" marker.
   * Do not render Markdown or compute the final Eudic HTML hash here; that work belongs in syncWord().
   */
  async markWordDirty(file, reason) {
    const context = this.getWordContext(file);
    if (!context) {
      return false;
    }
    if (context.bodyStatus === "dirty" && !context.lastError) {
      return false;
    }
    await this.options.writeSyncFrontmatter(file, {
      syncStatus: "dirty",
      lastError: reason ?? null
    });
    return true;
  }
  /**
   * This is the single sync gate: rebuild final Eudic HTML, hash that exact string,
   * and only upload when it differs from last_synced_hash.
   */
  async syncWord(file, options = {}) {
    const context = this.getWordContext(file);
    if (!context) {
      throw new Error(`File is not an eligible Eudic word note: ${file.path}`);
    }
    try {
      const prepared = await this.prepareWordSync(file, options);
      return await this.commitPreparedWordSync(prepared);
    } catch (error) {
      return this.writeFailedSyncResult(file, context.word, error);
    }
  }
  async prepareWordSync(file, options = {}) {
    const wordLinkId = await this.options.ensureWordLinkId(file);
    const context = this.getWordContext(file);
    if (!context) {
      throw new Error(`File is not an eligible Eudic word note: ${file.path}`);
    }
    if (!context.lang) {
      throw new Error(`Missing '${FRONTMATTER_KEYS.lang}' in ${file.path}.`);
    }
    await this.ensureEudicUrlBeforeFirstSync(file, context);
    const frontmatter = getFrontmatter(this.options.app, file);
    const storedAliasHash = readNullableString(frontmatter[FRONTMATTER_KEYS.lastSyncedAliasesHash]);
    const settings = this.options.getSettings();
    const rawMarkdown = await this.options.app.vault.cachedRead(file);
    const localContentSignature = getWordSyncSignature(rawMarkdown);
    const { finalNoteHtml, dependencies } = await this.renderFinalWordNoteHtml(file, context, wordLinkId, settings, rawMarkdown);
    const currentHash = await sha256Hex(finalNoteHtml);
    return {
      file,
      word: context.word,
      language: context.lang,
      wordLinkId,
      localContentSignature,
      dependencies,
      includeMorphology: settings.includeMorphologyInEudicNotes,
      finalNoteHtml,
      currentHash,
      storedAliasHash,
      shouldUpload: options.force === true || context.lastSyncedHash !== currentHash,
      force: options.force === true
    };
  }
  async commitPreparedWordSync(prepared) {
    if (!await renderedReferencesAreCurrent(this.options.app, this.options.pathScope, prepared.dependencies)) {
      throw new Error(`Reference content changed during sync preparation; retry ${prepared.file.path}.`);
    }
    const latestMarkdown = await this.options.app.vault.cachedRead(prepared.file);
    if (getWordSyncSignature(latestMarkdown) !== prepared.localContentSignature) {
      throw new Error(`Word note changed during sync preparation; upload skipped for ${prepared.file.path}.`);
    }
    const settings = this.options.getSettings();
    if (settings.includeMorphologyInEudicNotes !== prepared.includeMorphology && prepareWordOutputMarkdown(latestMarkdown, true) !== prepareWordOutputMarkdown(latestMarkdown, false)) {
      throw new Error(`Morphology output setting changed during sync preparation; retry ${prepared.file.path}.`);
    }
    let uploaded = false;
    if (prepared.shouldUpload) {
      await this.apiClient.overwriteNotePreservingAttachments({
        word: prepared.word,
        language: prepared.language,
        note: prepared.finalNoteHtml
      });
      uploaded = true;
    }
    const aliasResult = await this.aliasSyncService.syncAliasesForWord(
      prepared.file,
      prepared.language,
      prepared.storedAliasHash,
      {
        force: prepared.force,
        wordLinkId: prepared.wordLinkId
      }
    );
    if (aliasResult.error) {
      await this.writeDirtyStateAfterMainConfirmation(prepared.file, prepared.currentHash, aliasResult.error);
      return {
        file: prepared.file,
        word: prepared.word,
        status: "dirty",
        uploaded,
        skipped: false,
        aliasCount: aliasResult.aliasCount,
        aliasUploaded: 0,
        aliasSkipped: false,
        aliasError: aliasResult.error,
        error: aliasResult.error
      };
    }
    const status = await this.writeSyncedState(prepared.file, prepared.currentHash, aliasResult.hash);
    return {
      file: prepared.file,
      word: prepared.word,
      status,
      uploaded: uploaded || aliasResult.uploaded,
      skipped: !uploaded && !aliasResult.uploaded && aliasResult.skipped,
      aliasCount: aliasResult.aliasCount,
      aliasUploaded: aliasResult.uploaded ? aliasResult.aliasCount : 0,
      aliasSkipped: aliasResult.skipped || aliasResult.aliasCount === 0
    };
  }
  async ensureEudicUrlBeforeFirstSync(file, context) {
    const frontmatter = getFrontmatter(this.options.app, file);
    if (!shouldFillEudicUrlBeforeFirstSync(frontmatter)) {
      return;
    }
    await this.options.writeSyncFrontmatter(file, {
      eudicUrl: buildEudicQueryUrl(context.word, context.lang)
    });
  }
  async reconcileWordSyncStatus(file) {
    let wordContentSynced = false;
    try {
      wordContentSynced = await this.isWordContentSynced(file);
    } catch {
      wordContentSynced = false;
    }
    let nextStatus = "dirty";
    nextStatus = wordContentSynced ? "synced" : "dirty";
    await this.options.writeSyncFrontmatter(file, {
      syncStatus: nextStatus,
      lastError: nextStatus === "synced" ? null : void 0
    });
    return nextStatus;
  }
  async resyncAliases(file) {
    const context = this.getWordContext(file);
    if (!context) {
      throw new Error(`File is not an eligible Eudic word note: ${file.path}`);
    }
    if (!context.lang) {
      throw new Error(`Missing '${FRONTMATTER_KEYS.lang}' in ${file.path}.`);
    }
    const frontmatter = getFrontmatter(this.options.app, file);
    const storedAliasHash = readNullableString(frontmatter[FRONTMATTER_KEYS.lastSyncedAliasesHash]);
    const wordLinkId = await this.options.ensureWordLinkId(file);
    const aliasResult = await this.aliasSyncService.syncAliasesForWord(file, context.lang, storedAliasHash, {
      force: true,
      wordLinkId
    });
    if (aliasResult.aliasCount === 0) {
      return {
        file,
        word: context.word,
        status: context.effectiveStatus,
        aliasCount: 0,
        aliasUploaded: 0,
        aliasSkipped: true,
        noAliases: true
      };
    }
    if (aliasResult.error) {
      await this.options.writeSyncFrontmatter(file, {
        lastError: aliasResult.error
      });
      return {
        file,
        word: context.word,
        status: context.effectiveStatus,
        aliasCount: aliasResult.aliasCount,
        aliasUploaded: 0,
        aliasSkipped: false,
        noAliases: false,
        error: aliasResult.error
      };
    }
    await this.options.writeSyncFrontmatter(file, {
      lastSyncedAliasesHash: aliasResult.hash,
      lastError: null
    });
    return {
      file,
      word: context.word,
      status: context.effectiveStatus,
      aliasCount: aliasResult.aliasCount,
      aliasUploaded: aliasResult.aliasCount,
      aliasSkipped: false,
      noAliases: false
    };
  }
  async deleteCurrentWordNote(file) {
    const context = this.getWordContext(file);
    if (!context) {
      throw new Error(`File is not an eligible Eudic word note: ${file.path}`);
    }
    if (!context.lang) {
      throw new Error(`Missing '${FRONTMATTER_KEYS.lang}' in ${file.path}.`);
    }
    await this.apiClient.deleteNote({
      word: context.word,
      language: context.lang
    });
    await this.invalidateMainWordAfterDelete(file);
    return {
      word: context.word,
      language: context.lang,
      matchedMainFiles: [file],
      matchedAliasOwnerFiles: []
    };
  }
  async deleteTypedWordNote(word, language) {
    const trimmedWord = word.trim();
    const trimmedLanguage = language.trim();
    if (!trimmedWord) {
      throw new Error("Word is required.");
    }
    if (!trimmedLanguage) {
      throw new Error("Language is required.");
    }
    await this.apiClient.deleteNote({
      word: trimmedWord,
      language: trimmedLanguage
    });
    const matchedMainFiles = this.findMatchingMainWordFiles(trimmedWord, trimmedLanguage);
    const matchedAliasOwnerFiles = this.findMatchingAliasOwnerFiles(trimmedWord, trimmedLanguage, matchedMainFiles);
    for (const file of matchedMainFiles) {
      await this.invalidateMainWordAfterDelete(file);
    }
    for (const file of matchedAliasOwnerFiles) {
      await this.invalidateAliasOwnerAfterDelete(file);
    }
    return {
      word: trimmedWord,
      language: trimmedLanguage,
      matchedMainFiles,
      matchedAliasOwnerFiles
    };
  }
  async syncWords(files, options = {}) {
    const results = [];
    for (let index = 0; index < files.length; index += 2) {
      if (options.signal?.aborted) {
        break;
      }
      const chunk = files.slice(index, index + 2);
      const preparedChunk = await Promise.all(chunk.map(async (file) => {
        const context = this.getWordContext(file);
        if (!context) {
          return {
            result: await this.writeFailedSyncResult(
              file,
              file.basename,
              new Error(`File is not an eligible Eudic word note: ${file.path}`)
            )
          };
        }
        try {
          return { prepared: await this.prepareWordSync(file) };
        } catch (error) {
          return { result: await this.writeFailedSyncResult(file, context.word, error) };
        }
      }));
      for (const item of preparedChunk) {
        if (options.signal?.aborted) {
          break;
        }
        if (item.result) {
          results.push(item.result);
          options.onProgress?.(results.length, files.length);
          continue;
        }
        try {
          results.push(await this.commitPreparedWordSync(item.prepared));
        } catch (error) {
          results.push(await this.writeFailedSyncResult(item.prepared.file, item.prepared.word, error));
        }
        options.onProgress?.(results.length, files.length);
      }
    }
    return {
      total: results.length,
      uploaded: results.filter((result) => result.uploaded).length,
      skipped: results.filter((result) => result.skipped).length,
      failed: results.filter((result) => result.error).length,
      aliasUploaded: results.reduce((sum, result) => sum + result.aliasUploaded, 0),
      results,
      canceled: files.length - results.length
    };
  }
  getAvailableWordLanguages() {
    const languages = /* @__PURE__ */ new Set(["en"]);
    for (const file of this.options.managedFiles.getWordFiles()) {
      const context = this.getWordContext(file);
      if (!context?.lang) {
        continue;
      }
      languages.add(context.lang);
    }
    return Array.from(languages).sort((left, right) => {
      if (left === "en") return -1;
      if (right === "en") return 1;
      return left.localeCompare(right);
    });
  }
  getReferenceDependencySignature(file) {
    const references = this.options.referenceIndex?.findReferencesForWord?.(file.path) ?? [];
    return references.join("\0");
  }
  async renderFinalWordNoteHtml(file, context, wordLinkId, settings, rawMarkdown) {
    const sourceMarkdown = rawMarkdown ?? await this.options.app.vault.cachedRead(file);
    const normalizedMarkdown = normalizeEudicBlockKindsFromBody(sourceMarkdown, settings.semanticBlockKindPresets);
    const syncBodyMarkdown = prepareWordOutputMarkdown(normalizedMarkdown.markdown, settings.includeMorphologyInEudicNotes);
    if (!syncBodyMarkdown) {
      throw new Error(EMPTY_WORD_BODY_SYNC_ERROR);
    }
    const wordMetadata = getWordSyncSignature(sourceMarkdown).split("\n---body---\n", 1)[0];
    const wordSignature = [wordMetadata, context.word, context.lang, wordLinkId, syncBodyMarkdown].join("\0");
    const cacheKey = {
      wordPath: file.path,
      wordSignature,
      noteOutputMode: settings.noteOutputMode,
      noteOutputFormatVersion: settings.noteOutputFormatVersion,
      semanticSettingsSignature: getSemanticSettingsSignature(settings),
      referenceDependencySignature: this.getReferenceDependencySignature(file)
    };
    const cached = this.renderCache.getEntry(cacheKey);
    if (cached && await renderedReferencesAreCurrent(this.options.app, this.options.pathScope, cached.dependencies)) {
      return cached;
    }
    const rendered = await this.renderer.renderMarkdown(
      syncBodyMarkdown,
      file.path,
      (sourcePath, embeddedFromPath) => this.getSemanticBlockTransformOptionsForSourcePath(sourcePath, embeddedFromPath, file, context.word, wordLinkId),
      true
    );
    const linkResolver = {
      app: this.options.app,
      pathScope: this.options.pathScope,
      sourcePath: file.path
    };
    const finalNoteBodyHtml = buildFinalNoteHtml(rendered, settings.noteOutputMode, linkResolver);
    if (!finalNoteBodyHtml.trim()) {
      throw new Error(EMPTY_WORD_BODY_SYNC_ERROR);
    }
    const finalNoteHtml = buildFinalWordNoteHtml(
      rendered,
      settings.noteOutputMode,
      context.word,
      buildEudicProtocolUrl(this.options.app, "word", wordLinkId, context.word),
      linkResolver
    );
    const dependencies = rendered.dependencies ?? [];
    this.renderCache.set(cacheKey, finalNoteHtml, dependencies);
    return { finalNoteHtml, dependencies };
  }
  async isWordContentSynced(file) {
    const context = this.getWordContext(file);
    if (!context?.lang) {
      return false;
    }
    const frontmatter = getFrontmatter(this.options.app, file);
    const wordLinkId = readEudicLinkId(frontmatter);
    if (!wordLinkId) {
      return false;
    }
    const { finalNoteHtml } = await this.renderFinalWordNoteHtml(
      file,
      context,
      wordLinkId,
      this.options.getSettings()
    );
    const currentHash = await sha256Hex(finalNoteHtml);
    if (context.lastSyncedHash !== currentHash) {
      return false;
    }
    const storedAliasHash = readNullableString(frontmatter[FRONTMATTER_KEYS.lastSyncedAliasesHash]);
    const aliasHash = await this.aliasSyncService.getCurrentAliasHash(file, context.lang, wordLinkId);
    return !aliasHash.error && aliasHash.hash === storedAliasHash;
  }
  async writeDirtyStateAfterMainConfirmation(file, hash, error) {
    await this.options.writeSyncFrontmatter(file, {
      syncStatus: "dirty",
      syncedAt: nowIsoString(),
      lastSyncedHash: hash,
      lastError: error
    });
  }
  async writeFailedSyncResult(file, word, error) {
    const message = toErrorMessage6(error);
    try {
      await this.options.writeSyncFrontmatter(file, {
        syncStatus: "dirty",
        lastError: message
      });
    } catch {
    }
    return {
      file,
      word,
      status: "dirty",
      uploaded: false,
      skipped: false,
      aliasCount: 0,
      aliasUploaded: 0,
      aliasSkipped: false,
      error: message
    };
  }
  async writeSyncedState(file, hash, aliasesHash) {
    await this.options.writeSyncFrontmatter(file, {
      syncStatus: "synced",
      syncedAt: nowIsoString(),
      lastSyncedHash: hash,
      lastSyncedAliasesHash: aliasesHash,
      lastError: null
    });
    return "synced";
  }
  async invalidateMainWordAfterDelete(file) {
    await this.options.writeSyncFrontmatter(file, {
      syncStatus: "dirty",
      lastSyncedHash: null,
      syncedAt: null,
      lastError: null
    });
  }
  async invalidateAliasOwnerAfterDelete(file) {
    await this.options.writeSyncFrontmatter(file, {
      syncStatus: "dirty",
      lastSyncedAliasesHash: null,
      lastError: null
    });
  }
  findMatchingMainWordFiles(word, language) {
    const targetWordKey = normalizeWordKey3(word);
    const targetLanguageKey = normalizeLanguageKey(language);
    const matches = [];
    for (const file of this.options.managedFiles.getWordFiles()) {
      const context = this.getWordContext(file);
      if (!context?.lang) {
        continue;
      }
      if (normalizeLanguageKey(context.lang) !== targetLanguageKey) {
        continue;
      }
      if (normalizeWordKey3(context.word) !== targetWordKey) {
        continue;
      }
      matches.push(file);
    }
    return matches;
  }
  findMatchingAliasOwnerFiles(word, language, matchedMainFiles) {
    const targetWordKey = normalizeWordKey3(word);
    const targetLanguageKey = normalizeLanguageKey(language);
    const matchedMainPaths = new Set(matchedMainFiles.map((file) => file.path));
    const matches = [];
    for (const file of this.options.managedFiles.getWordFiles()) {
      if (matchedMainPaths.has(file.path)) {
        continue;
      }
      const context = this.getWordContext(file);
      if (!context?.lang) {
        continue;
      }
      if (normalizeLanguageKey(context.lang) !== targetLanguageKey) {
        continue;
      }
      const frontmatter = getFrontmatter(this.options.app, file);
      const mainWord = getConfiguredWord(frontmatter, file);
      if (normalizeWordKey3(mainWord) === targetWordKey) {
        continue;
      }
      const aliases = getNormalizedAliases(frontmatter, file);
      if (!aliases.some((alias) => normalizeWordKey3(alias) === targetWordKey)) {
        continue;
      }
      matches.push(file);
    }
    return matches;
  }
};

// src/sync-notice-text.ts
function getAliasNoticeSummary(aliasCount, aliasUploaded, aliasSkipped) {
  if (aliasCount === 0) {
    return "";
  }
  if (aliasUploaded > 0) {
    return ` Aliases updated ${aliasUploaded}.`;
  }
  if (aliasSkipped) {
    return " Aliases unchanged.";
  }
  return "";
}
function getSyncWordNoticeText(result) {
  if (result.error) {
    return `${PLUGIN_NAME}: failed to sync "${result.word}": ${result.error ?? "Unknown error."}`;
  }
  const aliasSummary = getAliasNoticeSummary(result.aliasCount, result.aliasUploaded, result.aliasSkipped);
  if (result.skipped) {
    return `${PLUGIN_NAME}: "${result.word}" is already up to date.${aliasSummary}`;
  }
  return `${PLUGIN_NAME}: synced "${result.word}".${aliasSummary}`;
}
function getResyncAliasesNoticeText(result) {
  if (result.error) {
    return `${PLUGIN_NAME}: failed to resync aliases for "${result.word}": ${result.error}`;
  }
  if (result.noAliases) {
    return `${PLUGIN_NAME}: "${result.word}" has no aliases to sync.`;
  }
  return `${PLUGIN_NAME}: resynced ${result.aliasUploaded} alias(es) for "${result.word}".`;
}
function getDeleteNoteNoticeText(result) {
  const parts = [`${PLUGIN_NAME}: deleted the Eudic note for "${result.word}" (${result.language}).`];
  if (result.matchedMainFiles.length > 0) {
    parts.push(`Marked ${result.matchedMainFiles.length} local main word(s) dirty.`);
  }
  if (result.matchedAliasOwnerFiles.length > 0) {
    parts.push(`Marked ${result.matchedAliasOwnerFiles.length} alias owner word(s) dirty.`);
  }
  return parts.join(" ");
}
function getStudylistRefreshNoticeText(result) {
  return `${PLUGIN_NAME}: refreshed ${result.categories} Eudic studylist(s), scanned ${result.words} cloud word assignment(s), updated ${result.updatedWords} local word(s).`;
}
function getStudylistCatalogRefreshNoticeText(result) {
  return `${PLUGIN_NAME}: refreshed ${result.categories} Eudic studylist(s) for ${result.languages.length} language(s).`;
}
function getStudylistPushNoticeText(result) {
  return `${PLUGIN_NAME}: pushed ${result.succeeded}/${result.total} studylist assignment(s), added ${result.added}, removed ${result.removed}, failed ${result.failed}.`;
}

// src/sync-orchestrator.ts
var import_obsidian15 = require("obsidian");
var SyncOrchestrator = class {
  constructor(options) {
    this.options = options;
    this.inFlightSyncPaths = /* @__PURE__ */ new Set();
  }
  isSyncInFlight(file) {
    return this.inFlightSyncPaths.has((0, import_obsidian15.normalizePath)(file.path));
  }
  beginSync(file) {
    const normalizedPath = (0, import_obsidian15.normalizePath)(file.path);
    if (this.inFlightSyncPaths.has(normalizedPath)) {
      return false;
    }
    this.inFlightSyncPaths.add(normalizedPath);
    this.options.refreshUi();
    return true;
  }
  endSync(file) {
    this.inFlightSyncPaths.delete((0, import_obsidian15.normalizePath)(file.path));
    this.options.refreshUi();
  }
  async syncFile(file, options = {}) {
    if (!this.beginSync(file)) {
      if (!options.silentIfAlreadySyncing) {
        new import_obsidian15.Notice(`${PLUGIN_NAME}: "${file.basename}" is already syncing.`);
      }
      return;
    }
    try {
      const initialContext = this.options.getDisplayWordContext(file);
      await this.options.saveActiveViewForFile(file);
      const result = await this.options.syncService.syncWord(file, { force: options.force });
      const studylistResult = options.source === "manual" && !result.error ? await this.pushCurrentDirtyStudylistAssignmentAfterWordSync(file) : null;
      if (result.error) {
        const nextStudylistStatus = initialContext?.studylistStatus ?? "synced";
        this.options.setWordStatusOverride(
          file,
          getEffectiveWordStatus("dirty", nextStudylistStatus),
          result.error,
          "dirty",
          nextStudylistStatus
        );
      } else {
        const bodyStatus = result.status;
        const studylistStatus = studylistResult === null ? initialContext?.studylistStatus ?? "synced" : studylistResult.failed > 0 ? "dirty" : "synced";
        const studylistEntry = studylistResult?.results.find((entry) => entry.file.path === file.path);
        const studylistError = studylistResult === null ? this.options.studylistService.getCurrentWordStudylistLastError(file) : studylistEntry?.error ?? null;
        this.options.setWordStatusOverride(
          file,
          getEffectiveWordStatus(bodyStatus, studylistStatus),
          studylistError,
          bodyStatus,
          studylistStatus
        );
      }
      if (options.source === "auto" && result.uploaded && !result.error) {
        new import_obsidian15.Notice(`${PLUGIN_NAME}: auto-synced "${result.word}".`);
      } else if (options.source !== "auto") {
        const studylistSummary = studylistResult ? ` ${getStudylistPushNoticeText(studylistResult).replace(`${PLUGIN_NAME}: `, "")}` : "";
        new import_obsidian15.Notice(`${getSyncWordNoticeText(result)}${studylistSummary}`, 8e3);
      }
    } finally {
      this.endSync(file);
    }
  }
  async pushCurrentDirtyStudylistAssignmentAfterWordSync(file) {
    const pushFile = this.options.studylistService.getCurrentDirtyWordForPush(file);
    if (!pushFile) {
      return null;
    }
    const result = await this.options.studylistService.pushAssignments([pushFile]);
    return result.total > 0 ? result : null;
  }
};

// src/ui-controller.ts
var import_obsidian16 = require("obsidian");
var EudicSyncUiController = class {
  constructor(options) {
    this.options = options;
    this.headerActions = /* @__PURE__ */ new WeakMap();
    this.headerActionFilePaths = /* @__PURE__ */ new WeakMap();
    this.statusBarEl = null;
  }
  initialize(statusBarEl) {
    this.statusBarEl = statusBarEl;
    this.statusBarEl.addClass("eudic-sync-status-bar");
  }
  refresh() {
    this.refreshStatusBar();
    this.refreshHeaderActions();
  }
  clearHeaderActions() {
    const markdownLeaves = this.options.app.workspace.getLeavesOfType("markdown");
    for (const leaf of markdownLeaves) {
      const view = leaf.view;
      if (view instanceof import_obsidian16.MarkdownView) {
        this.removeHeaderAction(view);
      }
    }
  }
  refreshStatusBar() {
    if (!this.statusBarEl) {
      return;
    }
    this.statusBarEl.empty();
    this.statusBarEl.removeClass("is-hidden");
    delete this.statusBarEl.dataset.status;
    this.statusBarEl.onclick = null;
    if (!this.options.getSettings().enableStatusBarSyncButton) {
      this.statusBarEl.addClass("is-hidden");
      return;
    }
    const file = this.options.getActiveMarkdownFile();
    if (!file) {
      this.statusBarEl.addClass("is-hidden");
      return;
    }
    const context = this.options.getDisplayWordContext(file);
    if (!context) {
      this.statusBarEl.addClass("is-hidden");
      return;
    }
    const isSyncing = this.options.isSyncInFlight(file);
    this.statusBarEl.dataset.status = context.effectiveStatus;
    if (!isSyncing) {
      this.statusBarEl.onclick = () => {
        void this.options.syncCurrentWord();
      };
    }
    const statusLabel = `Eudic: ${context.effectiveStatus}`;
    const titleParts = [
      `${PLUGIN_NAME}: ${context.word} is ${context.effectiveStatus}.`,
      `Body: ${context.bodyStatus}.`,
      `Studylist: ${context.studylistStatus}.`
    ];
    if (isSyncing) {
      titleParts.push("Syncing...");
    } else {
      titleParts.push("Click to sync the current word.");
    }
    if (context.lastError) {
      titleParts.push(`Last error: ${context.lastError}`);
    }
    this.statusBarEl.setAttribute("aria-label", titleParts.join(" "));
    const iconEl = this.statusBarEl.createSpan({ cls: "eudic-sync-status-bar-icon" });
    (0, import_obsidian16.setIcon)(iconEl, getStatusIcon(context.effectiveStatus));
    this.statusBarEl.createSpan({ text: statusLabel });
  }
  refreshHeaderActions() {
    if (!this.options.getSettings().enableHeaderSyncButton) {
      this.clearHeaderActions();
      return;
    }
    const activeView = this.options.app.workspace.getActiveViewOfType(import_obsidian16.MarkdownView);
    const file = activeView?.file;
    if (!activeView || !file) {
      this.clearHeaderActions();
      return;
    }
    const context = this.options.getDisplayWordContext(file);
    if (!context) {
      this.clearHeaderActions();
      return;
    }
    this.removeInactiveHeaderActions(activeView);
    const isSyncing = this.options.isSyncInFlight(file);
    const titleParts = [
      `Eudic Sync: ${context.effectiveStatus}`,
      `Body: ${context.bodyStatus}`,
      `Studylist: ${context.studylistStatus}`
    ];
    if (isSyncing) {
      titleParts.push("Syncing...");
    }
    if (context.lastError) {
      titleParts.push(`Last error: ${context.lastError}`);
    }
    const title = titleParts.join(" | ");
    const icon = getStatusIcon(context.effectiveStatus);
    const existingAction = this.headerActions.get(activeView);
    const existingFilePath = this.headerActionFilePaths.get(activeView);
    if (existingAction && existingFilePath === file.path) {
      (0, import_obsidian16.setIcon)(existingAction, icon);
      existingAction.dataset.status = context.effectiveStatus;
      existingAction.setAttribute("aria-label", title);
      existingAction.setAttribute("title", title);
      return;
    }
    this.removeHeaderAction(activeView);
    const action = activeView.addAction(icon, title, () => {
      if (this.options.isSyncInFlight(file)) {
        new import_obsidian16.Notice(`${PLUGIN_NAME}: "${file.basename}" is already syncing.`);
        return;
      }
      void this.options.syncCurrentWord();
    });
    action.addClass("eudic-sync-header-action");
    action.dataset.status = context.effectiveStatus;
    this.headerActions.set(activeView, action);
    this.headerActionFilePaths.set(activeView, file.path);
  }
  removeInactiveHeaderActions(activeView) {
    const markdownLeaves = this.options.app.workspace.getLeavesOfType("markdown");
    for (const leaf of markdownLeaves) {
      const view = leaf.view;
      if (view instanceof import_obsidian16.MarkdownView && view !== activeView) {
        this.removeHeaderAction(view);
      }
    }
  }
  removeHeaderAction(view) {
    const existingAction = this.headerActions.get(view);
    if (!existingAction) {
      return;
    }
    existingAction.remove();
    this.headerActions.delete(view);
    this.headerActionFilePaths.delete(view);
  }
};

// src/vault-event-controller.ts
var import_obsidian17 = require("obsidian");
var EudicSyncVaultEventController = class {
  constructor(options) {
    this.options = options;
    this.vaultEventsRegistered = false;
    this.uiRefreshTimer = null;
    this.referenceUsageRefreshTimer = null;
    this.pendingReferenceUsagePaths = /* @__PURE__ */ new Set();
  }
  registerOnLayoutReady() {
    this.options.app.workspace.onLayoutReady(() => {
      if (this.options.isUnloaded()) {
        return;
      }
      this.registerVaultEvents();
      this.options.onLayoutReady();
      this.refreshUi();
    });
  }
  refreshUi() {
    if (this.options.isUnloaded() || this.uiRefreshTimer !== null) {
      return;
    }
    this.uiRefreshTimer = window.setTimeout(() => {
      this.uiRefreshTimer = null;
      if (!this.options.isUnloaded()) {
        this.options.flushUi();
      }
    }, 0);
  }
  scheduleReferenceUsageRefresh(referencePaths) {
    for (const referencePath of referencePaths) {
      const normalizedPath = (0, import_obsidian17.normalizePath)(referencePath);
      if (normalizedPath) {
        this.pendingReferenceUsagePaths.add(normalizedPath);
      }
    }
    if (this.options.isUnloaded() || this.referenceUsageRefreshTimer !== null || this.pendingReferenceUsagePaths.size === 0) {
      return;
    }
    this.referenceUsageRefreshTimer = window.setTimeout(() => {
      this.referenceUsageRefreshTimer = null;
      void this.flushReferenceUsageRefresh();
    }, 150);
  }
  clear() {
    if (this.uiRefreshTimer !== null) {
      window.clearTimeout(this.uiRefreshTimer);
      this.uiRefreshTimer = null;
    }
    if (this.referenceUsageRefreshTimer !== null) {
      window.clearTimeout(this.referenceUsageRefreshTimer);
      this.referenceUsageRefreshTimer = null;
    }
    this.pendingReferenceUsagePaths.clear();
  }
  registerVaultEvents() {
    if (this.vaultEventsRegistered) {
      return;
    }
    this.vaultEventsRegistered = true;
    this.options.plugin.registerEvent(
      this.options.app.vault.on("modify", (file) => {
        void this.options.onModify(file);
      })
    );
    this.options.plugin.registerEvent(
      this.options.app.workspace.on("editor-change", (editor, info) => {
        const file = info.file;
        if (!(file instanceof import_obsidian17.TFile) || file.extension !== "md") {
          return;
        }
        void this.options.onEditorChange(file, editor.getValue(), editor);
      })
    );
    this.options.plugin.registerEvent(
      this.options.app.vault.on("create", (file) => {
        void this.options.onCreate(file);
      })
    );
    this.options.plugin.registerEvent(
      this.options.app.vault.on("delete", (file) => {
        void this.options.onDelete(file);
      })
    );
    this.options.plugin.registerEvent(
      this.options.app.vault.on("rename", (file, oldPath) => {
        void this.options.onRename(file, oldPath);
      })
    );
    this.options.plugin.registerEvent(
      this.options.app.metadataCache.on("changed", (file) => {
        this.options.onMetadataChanged(file);
      })
    );
  }
  async flushReferenceUsageRefresh() {
    if (this.options.isUnloaded() || this.pendingReferenceUsagePaths.size === 0) {
      return;
    }
    const referencePaths = Array.from(this.pendingReferenceUsagePaths);
    this.pendingReferenceUsagePaths.clear();
    try {
      await this.options.refreshReferenceUsage(referencePaths);
    } catch (error) {
      console.error(`${PLUGIN_NAME}: failed to refresh Reference usage`, error);
      new import_obsidian17.Notice(`${PLUGIN_NAME}: failed to refresh Reference usage: ${this.options.toErrorMessage(error)}`, 8e3);
    } finally {
      this.refreshUi();
    }
  }
};

// src/word-dirty-signature-state.ts
function resolveWordDirtySignatureDecision(state) {
  if (state.cleanSignature !== void 0) {
    return state.nextSignature === state.cleanSignature ? "clean" : "dirty";
  }
  if (state.previousSignature === void 0) {
    return "dirty";
  }
  return state.nextSignature === state.previousSignature ? "unchanged" : "dirty";
}

// src/word-frontmatter.ts
var import_obsidian18 = require("obsidian");
function parseFrontmatterFromMarkdown(markdown, file) {
  const lines = markdown.replace(/^\uFEFF/, "").split("\n");
  if ((lines[0] ?? "").replace(/\r$/, "").trim() !== "---") {
    return {};
  }
  let endLine = -1;
  for (let index = 1; index < lines.length; index += 1) {
    if ((lines[index] ?? "").replace(/\r$/, "").trim() === "---") {
      endLine = index;
      break;
    }
  }
  if (endLine < 0) {
    throw new Error(`Malformed YAML frontmatter in ${file.path}: missing closing fence.`);
  }
  try {
    const parsed = (0, import_obsidian18.parseYaml)(lines.slice(1, endLine).map((line) => line.replace(/\r$/, "")).join("\n"));
    if (parsed === null || parsed === void 0) {
      return {};
    }
    if (typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("frontmatter root must be a mapping");
    }
    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Malformed YAML frontmatter in ${file.path}: ${message}`);
  }
}
function readSyncEudicEnabled(frontmatter) {
  const value = frontmatter[FRONTMATTER_KEYS.syncEudicEnabled];
  return typeof value === "boolean" ? value : null;
}
function getDefaultSyncEudicEnabled(frontmatter) {
  return frontmatter[FRONTMATTER_KEYS.eudicSync] === false ? false : true;
}
function hasMissingCreationField(frontmatter) {
  return typeof frontmatter[FRONTMATTER_KEYS.syncEudicEnabled] !== "boolean" || !Array.isArray(frontmatter[FRONTMATTER_KEYS.aliases]) || typeof frontmatter[FRONTMATTER_KEYS.eudicUrl] !== "string" || !Array.isArray(frontmatter[FRONTMATTER_KEYS.referencePaths]);
}
function isIncompleteCreationShell(frontmatter) {
  return readNullableString(frontmatter[FRONTMATTER_KEYS.lang]) === null && hasMissingCreationField(frontmatter) && readNullableString(frontmatter[FRONTMATTER_KEYS.lastSyncedHash]) === null && readNullableString(frontmatter[FRONTMATTER_KEYS.syncedAt]) === null && readLooseStringArray(frontmatter[FRONTMATTER_KEYS.studylistIds], true).length === 0 && readLooseStringArray(frontmatter[FRONTMATTER_KEYS.studylistNames]).length === 0;
}
function getDefaultStudylistPairs(categories, language) {
  const normalizedLanguage = language.trim().toLocaleLowerCase();
  const seen = /* @__PURE__ */ new Set();
  const ids = [];
  const names = [];
  for (const category of categories) {
    const id = category.id.trim();
    const name = category.name.trim();
    if (!id || !name || category.language.trim().toLocaleLowerCase() !== normalizedLanguage || seen.has(id)) {
      continue;
    }
    seen.add(id);
    ids.push(id);
    names.push(name);
  }
  return { ids, names };
}
function readLooseStringArray(value, allowNumbers = false) {
  const values = Array.isArray(value) ? value : [value];
  const seen = /* @__PURE__ */ new Set();
  const result = [];
  for (const entry of values) {
    const normalized = typeof entry === "string" ? entry.trim() : allowNumbers && typeof entry === "number" && Number.isFinite(entry) ? String(entry) : "";
    if (!normalized || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    result.push(normalized);
  }
  return result;
}
function repairStudylistPair(frontmatter, language, catalog) {
  const rawIds = frontmatter[FRONTMATTER_KEYS.studylistIds];
  const rawNames = frontmatter[FRONTMATTER_KEYS.studylistNames];
  const ids = readLooseStringArray(rawIds, true);
  const names = readLooseStringArray(rawNames);
  if (ids.length === 0 && names.length === 0) {
    return null;
  }
  if (Array.isArray(rawIds) && Array.isArray(rawNames) && ids.length === names.length && ids.length > 0) {
    return null;
  }
  const normalizedLanguage = language.trim().toLocaleLowerCase();
  const available = catalog.filter(
    (category) => category.language.trim().toLocaleLowerCase() === normalizedLanguage
  );
  const byId = new Map(available.map((category) => [category.id.trim(), category]));
  const byName = new Map(available.map((category) => [category.name.trim(), category]));
  if (ids.length > 0) {
    const categories = ids.map((id) => byId.get(id));
    if (categories.every((category) => category !== void 0)) {
      return { ids, names: categories.map((category) => category.name.trim()) };
    }
  }
  if (names.length > 0) {
    const categories = names.map((name) => byName.get(name));
    if (categories.every((category) => category !== void 0)) {
      return { ids: categories.map((category) => category.id.trim()), names };
    }
  }
  return null;
}
function isGeneratedMissingLangError(value) {
  const error = readNullableString(value);
  return error !== null && /^Missing 'lang' in .+\.$/.test(error);
}
function getNormalizedStudylistStatus(frontmatter) {
  const copy = { ...frontmatter };
  normalizeStudylistSyncStatus(copy);
  return copy[FRONTMATTER_KEYS.studylistSyncStatus] === "dirty" ? "dirty" : "synced";
}
function reconcileManagedWordMarkdown(options) {
  const {
    file,
    markdown,
    ensureEudicUri = true,
    trigger = "touch",
    defaultStudylists = [],
    studylistCatalog = []
  } = options;
  const frontmatter = parseFrontmatterFromMarkdown(markdown, file);
  const existingSyncEnabled = readSyncEudicEnabled(frontmatter);
  const nextSyncEnabled = existingSyncEnabled ?? getDefaultSyncEudicEnabled(frontmatter);
  const isDisabled = isWordSyncDisabledFrontmatter({
    ...frontmatter,
    [FRONTMATTER_KEYS.syncEudicEnabled]: nextSyncEnabled
  });
  if (trigger === "startup") {
    return {
      skipped: isDisabled,
      changed: false,
      markdown,
      patchData: {},
      lang: readNullableString(frontmatter[FRONTMATTER_KEYS.lang]),
      eudicLinkId: readEudicLinkId(frontmatter),
      eudicUri: readNullableString(frontmatter[FRONTMATTER_KEYS.eudicUri])
    };
  }
  const missingLang = readNullableString(frontmatter[FRONTMATTER_KEYS.lang]) === null;
  const language = readNullableString(frontmatter[FRONTMATTER_KEYS.lang]) ?? "en";
  const hasExistingAssignment = readLooseStringArray(frontmatter[FRONTMATTER_KEYS.studylistIds], true).length > 0 || readLooseStringArray(frontmatter[FRONTMATTER_KEYS.studylistNames]).length > 0;
  const shouldSeedDefaultStudylists = !isDisabled && !hasExistingAssignment && (trigger === "create" || trigger === "touch" && isIncompleteCreationShell(frontmatter));
  const defaultPairs = getDefaultStudylistPairs(defaultStudylists, language);
  const patchData = {};
  if (existingSyncEnabled === null) {
    patchData.syncEudicEnabled = nextSyncEnabled;
  }
  if (!Array.isArray(frontmatter[FRONTMATTER_KEYS.aliases])) {
    patchData.aliases = normalizeAliasesValue(frontmatter[FRONTMATTER_KEYS.aliases], getConfiguredWord(frontmatter, file));
  }
  if (readEudicLinkId(frontmatter) === null) {
    patchData.eudicLinkId = createEudicLinkId("word");
  }
  if (typeof frontmatter[FRONTMATTER_KEYS.eudicUrl] !== "string") {
    patchData.eudicUrl = "";
  }
  if (ensureEudicUri) {
    const expectedUri = getExpectedEudicUri(frontmatter, file);
    if (readNullableString(frontmatter[FRONTMATTER_KEYS.eudicUri]) !== expectedUri) {
      patchData.eudicUri = expectedUri;
    }
  }
  if (!Array.isArray(frontmatter[FRONTMATTER_KEYS.referencePaths])) {
    patchData.referencePaths = [];
  }
  if (!isDisabled && missingLang) {
    patchData.lang = "en";
    if (isGeneratedMissingLangError(frontmatter[FRONTMATTER_KEYS.lastError])) {
      patchData.lastError = null;
    }
  }
  if (!isDisabled && readNullableString(frontmatter[FRONTMATTER_KEYS.syncStatus]) === null) {
    patchData.syncStatus = "dirty";
  }
  if (shouldSeedDefaultStudylists) {
    patchData.studylistIds = defaultPairs.ids;
    patchData.studylistNames = defaultPairs.names;
    patchData.studylistSyncStatus = defaultPairs.ids.length > 0 ? "dirty" : "synced";
  } else {
    const repairedPair = repairStudylistPair(frontmatter, language, studylistCatalog);
    if (repairedPair) {
      patchData.studylistIds = repairedPair.ids;
      patchData.studylistNames = repairedPair.names;
      patchData.studylistSyncStatus = "dirty";
    } else if (!hasExistingAssignment) {
      if (!Array.isArray(frontmatter[FRONTMATTER_KEYS.studylistIds])) {
        patchData.studylistIds = [];
      }
      if (!Array.isArray(frontmatter[FRONTMATTER_KEYS.studylistNames])) {
        patchData.studylistNames = [];
      }
    }
    if (patchData.studylistSyncStatus === void 0 && !isStudylistSyncStatusNormalized(frontmatter)) {
      patchData.studylistSyncStatus = getNormalizedStudylistStatus(frontmatter);
    }
  }
  const nextMarkdown = setWordSyncFrontmatterInMarkdown(markdown, patchData);
  const nextFrontmatter = { ...frontmatter };
  applyWordSyncFrontmatterToObject(nextFrontmatter, patchData);
  return {
    skipped: isDisabled,
    changed: nextMarkdown !== markdown,
    markdown: nextMarkdown,
    patchData,
    lang: readNullableString(nextFrontmatter[FRONTMATTER_KEYS.lang]),
    eudicLinkId: readEudicLinkId(nextFrontmatter),
    eudicUri: readNullableString(nextFrontmatter[FRONTMATTER_KEYS.eudicUri])
  };
}
async function ensureManagedWordProperties(options) {
  const { app, file, writeFrontmatter } = options;
  const reconciled = reconcileManagedWordMarkdown({
    file,
    markdown: options.markdown ?? await app.vault.cachedRead(file),
    ensureEudicUri: options.ensureEudicUri,
    trigger: options.trigger,
    defaultStudylists: options.defaultStudylists,
    studylistCatalog: options.studylistCatalog
  });
  if (!reconciled.changed) {
    return reconciled;
  }
  await writeFrontmatter(file, (frontmatter) => {
    applyWordSyncFrontmatterToObject(frontmatter, reconciled.patchData);
  });
  return {
    skipped: reconciled.skipped,
    changed: true,
    markdown: await app.vault.cachedRead(file),
    lang: reconciled.lang,
    eudicLinkId: reconciled.eudicLinkId,
    eudicUri: reconciled.eudicUri
  };
}

// src/main.ts
function restoreOptionalAttribute(el, name, value) {
  if (value === null) {
    el.removeAttribute(name);
  } else {
    el.setAttribute(name, value);
  }
}
var EudicBlockInteractionRenderChild = class extends import_obsidian19.MarkdownRenderChild {
  constructor(previewEl, enterEditMode) {
    super(previewEl);
    this.previewEl = previewEl;
    this.enterEditMode = enterEditMode;
    this.animationFrame = null;
    this.editButton = null;
    this.editButtonOriginalAttributes = null;
    this.handlePreviewClick = (event) => {
      activateEudicBlockEdit(this.previewEl, event, window.getSelection(), this.enterEditMode);
    };
    this.handleEditButtonKeydown = (event) => {
      activateEudicBlockEditFromKeyboard(event, this.enterEditMode);
    };
  }
  onload() {
    this.previewEl.addEventListener("click", this.handlePreviewClick);
    this.animationFrame = window.requestAnimationFrame(() => {
      this.animationFrame = null;
      const editButton = findNativeEudicBlockEditButton(this.previewEl);
      if (!editButton) {
        return;
      }
      this.editButton = editButton;
      this.editButtonOriginalAttributes = {
        ariaLabel: editButton.getAttribute("aria-label"),
        role: editButton.getAttribute("role"),
        tabindex: editButton.getAttribute("tabindex")
      };
      enhanceNativeEudicBlockEditButton(editButton);
      editButton.addEventListener("keydown", this.handleEditButtonKeydown);
    });
  }
  onunload() {
    this.previewEl.removeEventListener("click", this.handlePreviewClick);
    if (this.animationFrame !== null) {
      window.cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
    if (this.editButton) {
      this.editButton.removeEventListener("keydown", this.handleEditButtonKeydown);
      this.editButton.classList.remove("eudic-sync-block-edit-button");
      if (this.editButtonOriginalAttributes) {
        restoreOptionalAttribute(this.editButton, "aria-label", this.editButtonOriginalAttributes.ariaLabel);
        restoreOptionalAttribute(this.editButton, "role", this.editButtonOriginalAttributes.role);
        restoreOptionalAttribute(this.editButton, "tabindex", this.editButtonOriginalAttributes.tabindex);
      }
    }
    this.editButton = null;
    this.editButtonOriginalAttributes = null;
  }
};
var AUTO_SYNC_AFTER_LEAVE_DELAY_MS = 2e3;
var EDITOR_CHANGE_DEBOUNCE_MS = 150;
function isMarkdownFile3(file) {
  return file instanceof import_obsidian19.TFile && file.extension === "md";
}
function toErrorMessage7(error) {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
function hasYamlFrontmatter(markdown) {
  return /^---\s*\n[\s\S]*?\n---(?:\s*\n|$)/.test(markdown);
}
async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "true");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    const copied = document.execCommand("copy");
    if (!copied) {
      throw new Error("Clipboard copy failed.");
    }
  } finally {
    textarea.remove();
  }
}
var EudicSyncPlugin = class extends import_obsidian19.Plugin {
  constructor() {
    super(...arguments);
    this.settings = DEFAULT_SETTINGS;
    this.pathScope = new PathScope(DEFAULT_SETTINGS);
    this.managedFiles = new ManagedFileRegistry(this.app, this.pathScope);
    this.startupWordMarkdown = /* @__PURE__ */ new Map();
    this.captureStartupWordMarkdown = false;
    this.perf = new PerformanceMonitor();
    this.referenceIndex = new ReferenceGraphService({
      app: this.app,
      pathScope: this.pathScope,
      managedFiles: this.managedFiles,
      writeFrontmatter: async (file, mutate) => {
        await this.writeFrontmatter(file, mutate);
      },
      getReferenceMetadataWriteMode: () => this.settings.referenceMetadataWriteMode,
      onWordRead: (file, markdown) => {
        if (this.captureStartupWordMarkdown) {
          this.startupWordMarkdown.set((0, import_obsidian19.normalizePath)(file.path), markdown);
        }
      }
    });
    this.managedIndexCoordinator = new ManagedIndexCoordinator({
      rebuildRegistry: () => this.managedFiles.rebuild(),
      getRegistryCounts: () => ({
        wordCount: this.managedFiles.getWordFiles().length,
        referenceCount: this.managedFiles.getReferenceFiles().length
      }),
      getVaultCounts: () => {
        let wordCount = 0;
        let referenceCount = 0;
        for (const file of this.app.vault.getMarkdownFiles()) {
          if (this.pathScope.isWordPath(file.path)) {
            wordCount += 1;
          } else if (this.pathScope.isReferencePath(file.path)) {
            referenceCount += 1;
          }
        }
        return { wordCount, referenceCount };
      },
      rebuildGraph: (shouldCommit) => this.perf.measure("reference.rebuildAll", () => this.referenceIndex.rebuildAll(shouldCommit)),
      updateWord: (file, markdown) => this.referenceIndex.updateWord(file, markdown),
      removeWord: (path) => this.referenceIndex.removeWord(path)
    });
    this.startupCoordinator = new StartupCoordinator({
      isUnloaded: () => this.isUnloaded,
      measure: (label, callback) => this.perf.measure(label, callback),
      onError: (label, error) => this.handleStartupTaskError(label, error),
      afterTask: () => this.refreshUi()
    });
    this.semanticBlockAutomation = new SemanticBlockAutomationResolver({
      app: this.app,
      pathScope: this.pathScope,
      managedFiles: this.managedFiles,
      referenceIndex: this.referenceIndex,
      getSettings: () => this.settings
    });
    this.rootOpportunities = new RootOpportunityIndex();
    this.rootIndexUpdates = /* @__PURE__ */ new Set();
    this.newRootWords = /* @__PURE__ */ new Map();
    this.rootDetectionReady = false;
    this.suppressedWrites = /* @__PURE__ */ new Map();
    this.inFlightDeletePaths = /* @__PURE__ */ new Set();
    this.typedDeleteInFlight = false;
    this.leaveAutoSyncTimers = /* @__PURE__ */ new Map();
    this.wordStatusOverrides = new WordStatusOverrideStore();
    this.wordSyncSignatures = /* @__PURE__ */ new Map();
    this.wordCleanSyncSignatures = /* @__PURE__ */ new Map();
    this.pendingOpenWordStatusWrites = /* @__PURE__ */ new Map();
    this.wordLifecycleQueue = new SerialTaskQueue();
    this.flushingOpenWordStatusWritePaths = /* @__PURE__ */ new Set();
    this.editorChangeTimers = /* @__PURE__ */ new Map();
    this.autoBodyDirtyPaths = /* @__PURE__ */ new Set();
    this.restorableEditorBodyDirtyPaths = /* @__PURE__ */ new Set();
    this.nonRestorableBodyDirtyPaths = /* @__PURE__ */ new Set();
    this.syncingEditorWordStatusPatchSignatures = /* @__PURE__ */ new Map();
    this.startupKnownPaths = /* @__PURE__ */ new Set();
    this.startupNotices = [];
    this.lastActiveWordPath = null;
    this.startupKnownPathClearTimer = null;
    this.isUnloaded = false;
    this.settingsSaveQueue = Promise.resolve();
    this.activeBatchAbortController = null;
    this.reconcilingRootEntry = false;
  }
  async onload() {
    this.isUnloaded = false;
    await this.loadSettings();
    this.referenceNoteService = new ReferenceNoteService(this.app, this.pathScope);
    this.syncService = new SyncService({
      app: this.app,
      pathScope: this.pathScope,
      managedFiles: this.managedFiles,
      getSettings: () => this.settings,
      referenceIndex: this.referenceIndex,
      ensureWordLinkId: async (file) => this.ensureWordManagedFrontmatterForSync(file),
      writeSyncFrontmatter: async (file, data) => {
        await this.writeWordSyncFrontmatter(file, data);
      }
    });
    this.studylistService = new StudylistService({
      app: this.app,
      pathScope: this.pathScope,
      managedFiles: this.managedFiles,
      getAuthorizationToken: () => this.settings.authorizationToken,
      getStudylistCache: () => this.settings.studylistCache,
      setStudylistCache: async (cache) => {
        await this.setStudylistCache(cache);
      },
      writeFrontmatter: async (file, mutate) => {
        await this.writeStudylistFrontmatter(file, mutate);
      }
    });
    this.syncOrchestrator = new SyncOrchestrator({
      syncService: this.syncService,
      studylistService: this.studylistService,
      saveActiveViewForFile: async (file) => this.saveActiveViewForFile(file),
      getDisplayWordContext: (file) => this.getDisplayWordContext(file),
      setWordStatusOverride: (file, status, lastError, bodyStatus, studylistStatus) => {
        this.setWordStatusOverride(file, status, lastError, bodyStatus, studylistStatus);
      },
      refreshUi: () => this.refreshUi()
    });
    this.saveHookController = new EudicSyncSaveHookController({
      app: this.app,
      getSettings: () => this.settings,
      canSyncFile: (file) => this.syncService.canSyncFile(file),
      canFormatBoldMarkers: (file) => this.canFormatBoldMarkers(file),
      getSemanticBlockKindPresets: () => this.getSemanticBlockKindPresets(),
      extractPendingReferences: (view) => this.referenceNoteService.extractPendingReferences(view),
      toErrorMessage: toErrorMessage7
    });
    this.uiController = new EudicSyncUiController({
      app: this.app,
      getSettings: () => this.settings,
      getActiveMarkdownFile: () => this.getActiveMarkdownFile(),
      getDisplayWordContext: (file) => this.getDisplayWordContext(file),
      isSyncInFlight: (file) => this.isSyncInFlight(file),
      syncCurrentWord: () => this.syncCurrentWord()
    });
    this.vaultEventController = new EudicSyncVaultEventController({
      app: this.app,
      plugin: this,
      isUnloaded: () => this.isUnloaded,
      onLayoutReady: () => {
        void this.initializeAfterLayoutReady();
      },
      onEditorChange: (file, markdown, editor) => this.handleEditorChange(file, markdown, editor),
      onModify: (file) => this.handleModify(file),
      onCreate: (file) => this.handleCreate(file),
      onDelete: (file) => this.handleDelete(file),
      onRename: (file, oldPath) => this.handleRename(file, oldPath),
      onMetadataChanged: (file) => this.handleMetadataCacheChanged(file),
      flushUi: () => this.flushUi(),
      refreshReferenceUsage: (referencePaths) => this.refreshReferenceUsage(referencePaths),
      toErrorMessage: toErrorMessage7
    });
    this.commandController = new EudicSyncCommandController({
      plugin: this,
      app: this.app,
      syncService: this.syncService,
      getActiveMarkdownFile: () => this.getActiveMarkdownFile(),
      getDisplayWordContext: (file) => this.getDisplayWordContext(file),
      isManagedReferenceFile: (file) => this.pathScope.isReferencePath(file.path),
      isManagedRootEntry: (file) => this.pathScope.isReferencePath(file.path) && getReferenceType(getFrontmatter(this.app, file)) === "root",
      actions: {
        syncCurrentWord: () => this.syncCurrentWord(),
        syncAllDirtyWords: () => this.syncAllDirtyWords(),
        syncCurrentReferenceWords: () => this.syncCurrentReferenceWords(),
        reconcileRootEntry: (file) => this.reconcileRootEntry(file),
        syncWordsReferencingReference: (file) => this.syncWordsReferencingReference(file),
        resyncAliasesForCurrentWord: () => this.resyncAliasesForCurrentWord(),
        deleteCurrentWordNoteInEudic: () => this.deleteCurrentWordNoteInEudic(),
        deleteTypedWordNoteInEudic: () => this.deleteTypedWordNoteInEudic(),
        rebuildReferenceIndexManually: () => this.rebuildReferenceIndexManually(),
        rebuildLegacyReferenceMetadata: () => this.rebuildLegacyReferenceMetadata(),
        repairCurrentReferenceMetadata: () => this.repairCurrentReferenceMetadata(),
        refreshEudicStudylists: () => this.refreshEudicStudylists(),
        pullStudylistAssignmentsFromEudic: () => this.pullStudylistAssignmentsFromEudic(),
        pullCurrentWordStudylistAssignmentFromEudic: () => this.pullCurrentWordStudylistAssignmentFromEudic(),
        pushAllDirtyStudylistAssignmentsToEudic: () => this.pushAllDirtyStudylistAssignmentsToEudic(),
        pushCurrentWordStudylistAssignmentToEudic: () => this.pushCurrentWordStudylistAssignmentToEudic(),
        rebuildLocalStudylistMetadata: () => this.rebuildLocalStudylistMetadata(),
        repairStudylistNamesIdsForAllWordNotes: () => this.repairStudylistNamesIdsForAllWordNotes(),
        copyManagedUrlForCurrentNote: () => this.copyManagedUrlForCurrentNote(),
        formatCurrentEudicNoteBoldMarkers: () => this.formatCurrentEudicNoteBoldMarkers(),
        formatAllEudicNoteBoldMarkers: () => this.formatAllEudicNoteBoldMarkers(),
        createReferenceFromSelection: () => this.createReferenceFromSelection(),
        createReferenceFromCurrentParagraph: () => this.createReferenceFromCurrentParagraph(),
        extractPendingReferencesInCurrentWord: () => this.extractPendingReferencesInCurrentWord(),
        extractCurrentEudicBlockToReference: () => this.extractCurrentEudicBlockToReference(),
        wrapSelectionAsEudicBlock: () => this.wrapSelectionAsEudicBlock(),
        insertEudicBlock: () => this.insertEudicBlock(),
        syncFile: (file, options) => this.syncFile(file, options)
      }
    });
    this.addSettingTab(new EudicSyncSettingTab(this.app, this));
    this.registerEditorExtension(createAutoBoldMarkersExtension({
      pathScope: this.pathScope,
      getSettings: () => this.settings
    }));
    this.registerMarkdownProcessors();
    this.uiController.initialize(this.addStatusBarItem());
    this.commandController.registerCommands();
    this.addCommand({
      id: "reconcile-all-root-entries",
      name: "Reconcile All Root Entries",
      callback: () => this.openAllRootEntries()
    });
    this.registerWorkspaceEvents();
    this.commandController.registerFileMenuAction();
    this.registerProtocolHandler();
    this.lastActiveWordPath = this.getActiveWordPath();
    this.refreshUi();
    this.registerVaultEventsOnLayoutReady();
    for (const message of this.startupNotices) {
      new import_obsidian19.Notice(message, 8e3);
    }
  }
  onunload() {
    this.isUnloaded = true;
    window.clearTimeout(this.rootIndexTimer);
    this.rootDetectionReady = false;
    this.activeBatchAbortController?.abort();
    this.activeBatchAbortController = null;
    this.managedIndexCoordinator.cancel();
    this.startupWordMarkdown.clear();
    this.clearStartupKnownPathTimer();
    this.clearAutoSyncTimers();
    this.clearEditorChangeTimers();
    this.vaultEventController.clear();
    this.uiController.clearHeaderActions();
    this.saveHookController.restore();
  }
  async updateSettings(partial) {
    const previousSettings = this.settings;
    const nextSettings = Object.assign({}, this.settings, partial);
    const impact = classifySettingsImpact(previousSettings, nextSettings);
    if (impact.changedKeys.length === 0) {
      return;
    }
    this.settings = nextSettings;
    if (impact.rebuildManagedIndex) {
      this.pathScope.updateSettings(this.settings);
    }
    await this.enqueueSettingsSave(nextSettings);
    if (impact.invalidateRenderCache) {
      this.invalidateSemanticReferenceCaches();
    }
    if (impact.rebuildManagedIndex) {
      await this.managedIndexCoordinator.rebuild("settings-scope-change");
      this.queueInitialRootIndex();
    }
    if (impact.refreshStudylistSnapshots) {
      this.studylistService.captureAllLocalSnapshots();
    }
    if (impact.clearAutoSyncTimers) {
      this.clearAutoSyncTimers();
    }
    if (impact.markAllWordsDirty) {
      const markedCount = await this.markAllSyncWordsDirty();
      new import_obsidian19.Notice(
        `${PLUGIN_NAME}: note output mode changed to ${this.settings.noteOutputMode}. Marked ${markedCount} word(s) dirty.`
      );
    }
    if (impact.changedKeys.includes("includeMorphologyInEudicNotes")) {
      await this.managedIndexCoordinator.ensureReady();
      for (const file of this.managedFiles.getWordFiles()) {
        if (!this.syncService.canSyncFile(file)) continue;
        const source = this.getOpenMarkdownViewForFile(file)?.editor.getValue() ?? await this.app.vault.cachedRead(file);
        if (prepareWordOutputMarkdown(source, true) !== prepareWordOutputMarkdown(source, false)) {
          this.syncService.invalidateWordRenderCache(file.path);
          await this.markWordDirtyWithAutomaticDeferral(file);
        }
      }
      this.refreshUi();
    }
    if (impact.refreshUi) {
      this.refreshUi();
    }
  }
  registerMarkdownProcessors() {
    this.registerMarkdownCodeBlockProcessor(EUDIC_BLOCK_LANGUAGE, async (source, el, ctx) => {
      const sectionInfo = ctx.getSectionInfo(el);
      const sectionText = sectionInfo?.text ?? "";
      const openingFence = findEudicBlockFenceForBody(sectionText, source);
      const embedContainer = el.closest(".markdown-embed, .internal-embed");
      if (!openingFence) {
        this.renderInvalidEudicBlockPreview(el, source);
        return;
      }
      el.empty();
      el.addClass("eudic-sync-block-preview");
      embedContainer?.classList.add("eudic-sync-block-embed");
      const isLiveEudicBlock = !!el.closest(".cm-preview-code-block.cm-lang-eudic-block");
      const enterEditMode = () => {
        const view = this.getActiveMarkdownView();
        if (!sectionInfo || !view?.file || (0, import_obsidian19.normalizePath)(view.file.path) !== (0, import_obsidian19.normalizePath)(ctx.sourcePath)) {
          return false;
        }
        view.editor.setCursor({
          line: Math.min(sectionInfo.lineStart + 1, sectionInfo.lineEnd),
          ch: 0
        });
        view.editor.focus();
        return true;
      };
      const child = isLiveEudicBlock ? new EudicBlockInteractionRenderChild(el, enterEditMode) : new import_obsidian19.MarkdownRenderChild(el);
      ctx.addChild(child);
      const currentWord = this.getActiveWordFileForSemanticPreview();
      const semanticOptions = await this.getSemanticBlockTransformOptionsForSourcePath(ctx.sourcePath, currentWord);
      const kind = openingFence.kind;
      const isMorphology = kind === MORPHOLOGY_BLOCK_KIND && source.includes("![[");
      const expand = isMorphology || kind === "Cog." && this.pathScope.isReferencePath(ctx.sourcePath) && source.includes("![[");
      const dependencies = [];
      const renderMarkdown = () => expand ? transformEudicBlockForRender(this.app, this.pathScope, kind, source, ctx.sourcePath, semanticOptions, void 0, { dependencies }) : Promise.resolve(renderEudicBlockToMarkdown(kind, source, semanticOptions));
      await import_obsidian19.MarkdownRenderer.render(this.app, await renderMarkdown(), el, ctx.sourcePath, child);
      if (isMorphology) {
        const targets = new Set(dependencies.filter((dependency) => dependency.profile).map(
          (dependency) => dependency.path ?? dependency.target.split("#")[0]?.replace(/(?:\.md)?$/, ".md")
        ));
        let generation = 0;
        child.register(() => {
          generation++;
        });
        const refresh = (file, oldPath) => {
          if (!targets.has(file.path) && !(oldPath && targets.has(oldPath))) return;
          const revision = ++generation;
          dependencies.length = 0;
          void renderMarkdown().then(async (markdown) => {
            const next = document.createElement("div");
            await import_obsidian19.MarkdownRenderer.render(this.app, markdown, next, ctx.sourcePath, child);
            if (revision === generation) el.replaceChildren(...Array.from(next.childNodes));
          }).catch((error) => console.error("Eudic Sync: could not refresh Morph. preview", error));
        };
        child.registerEvent(this.app.vault.on("modify", refresh));
        child.registerEvent(this.app.vault.on("delete", refresh));
        child.registerEvent(this.app.vault.on("rename", refresh));
        child.registerEvent(this.app.metadataCache.on("changed", refresh));
      }
    });
  }
  renderInvalidEudicBlockPreview(el, text) {
    el.empty();
    const pre = el.createEl("pre");
    pre.createEl("code", { text });
  }
  getActiveWordFileForSemanticPreview() {
    const activeFile = this.app.workspace.getActiveFile();
    if (!(activeFile instanceof import_obsidian19.TFile) || activeFile.extension !== "md" || !this.pathScope.isWordPath(activeFile.path)) {
      return null;
    }
    return activeFile;
  }
  getSemanticBlockTransformOptionsForSourcePath(sourcePath, currentWordFile = null, embeddedFromPath) {
    return this.semanticBlockAutomation.getTransformOptionsForSourcePath({
      sourcePath,
      embeddedFromPath,
      currentWordFile
    });
  }
  registerProtocolHandler() {
    this.registerObsidianProtocolHandler(EUDIC_PROTOCOL_ACTION, (params) => {
      void this.handleManagedObsidianProtocol(params).catch((error) => new import_obsidian19.Notice(`${PLUGIN_NAME}: ${toErrorMessage7(error)}`));
    });
  }
  registerVaultEventsOnLayoutReady() {
    this.vaultEventController.registerOnLayoutReady();
  }
  getManagedIndexDiagnostics() {
    return this.managedIndexCoordinator.getDiagnostics();
  }
  getOptimizationDiagnostics() {
    return {
      managedIndex: this.managedIndexCoordinator.getDiagnostics(),
      referenceGraph: this.referenceIndex.getDiagnostics(),
      renderCache: this.syncService ? this.syncService.getRenderCacheDiagnostics() : null
    };
  }
  async initializeAfterLayoutReady() {
    this.startupWordMarkdown.clear();
    this.captureStartupWordMarkdown = true;
    try {
      await this.managedIndexCoordinator.rebuild("layout-ready");
    } catch (error) {
      if (this.isUnloaded) {
        return;
      }
      this.startupWordMarkdown.clear();
      console.error(`${PLUGIN_NAME}: failed to initialize managed index`, error);
      new import_obsidian19.Notice(`${PLUGIN_NAME}: managed index initialization failed: ${toErrorMessage7(error)}`, 8e3);
      return;
    } finally {
      this.captureStartupWordMarkdown = false;
    }
    if (this.isUnloaded) {
      return;
    }
    this.captureStartupKnownPaths();
    this.rootDetectionReady = true;
    this.queueInitialRootIndex();
    this.lastActiveWordPath = this.getActiveWordPath();
    const activeFile = this.getActiveMarkdownFile();
    if (activeFile && this.pathScope.isWordPath(activeFile.path)) {
      void this.enqueueWordLifecycle(
        activeFile,
        () => this.ensureManagedWordProperties(activeFile, { ensureEudicUri: false, trigger: "touch" })
      ).catch((error) => this.reportWordReconcileError("layout-ready", activeFile, error));
    }
    this.scheduleStartupKnownPathClear();
    this.runStartupTasks();
  }
  runStartupTasks() {
    void this.startupCoordinator.run(this.getStartupTasks()).then(() => {
      if (this.isUnloaded) {
        return;
      }
      this.lastActiveWordPath = this.getActiveWordPath();
      this.refreshUi();
    });
  }
  getStartupTasks() {
    return [
      {
        label: "startup.ensureReferenceFrontmatter",
        run: () => this.ensureAllReferenceManagedFrontmatter()
      },
      {
        label: "startup.ensureWordFrontmatter",
        run: () => this.ensureAllWordManagedFrontmatter()
      },
      {
        label: "startup.captureStudylistSnapshots",
        run: () => this.studylistService.captureAllLocalSnapshots()
      },
      {
        label: "startup.ensureNoteOutputFormatVersion",
        run: () => this.ensureCurrentNoteOutputFormatVersion()
      },
      {
        label: "startup.captureWordSyncSignatures",
        run: () => this.captureWordSyncSignatures()
      }
    ];
  }
  handleStartupTaskError(label, error) {
    console.error(`${PLUGIN_NAME}: startup task failed (${label})`, error);
    new import_obsidian19.Notice(`${PLUGIN_NAME}: startup task failed (${label}): ${toErrorMessage7(error)}`, 8e3);
  }
  captureStartupKnownPaths() {
    this.startupKnownPaths.clear();
    for (const file of [...this.managedFiles.getWordFiles(), ...this.managedFiles.getReferenceFiles()]) {
      this.startupKnownPaths.add((0, import_obsidian19.normalizePath)(file.path));
    }
  }
  scheduleStartupKnownPathClear() {
    this.clearStartupKnownPathTimer();
    this.startupKnownPathClearTimer = window.setTimeout(() => {
      this.startupKnownPathClearTimer = null;
      this.startupKnownPaths.clear();
    }, 5e3);
  }
  clearStartupKnownPathTimer() {
    if (this.startupKnownPathClearTimer === null) {
      return;
    }
    window.clearTimeout(this.startupKnownPathClearTimer);
    this.startupKnownPathClearTimer = null;
  }
  async rebuildReferenceIndexManually() {
    try {
      this.invalidateSemanticReferenceCaches();
      await this.perf.measure("reference.rebuildAll.manual", () => this.managedIndexCoordinator.rebuild("manual"));
      new import_obsidian19.Notice(`${PLUGIN_NAME}: rebuilt Reference graph.`);
      this.refreshUi();
    } catch (error) {
      console.error(`${PLUGIN_NAME}: failed to rebuild reference index`, error);
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to rebuild Reference index: ${toErrorMessage7(error)}`, 8e3);
    }
  }
  async rebuildLegacyReferenceMetadata() {
    try {
      this.invalidateSemanticReferenceCaches();
      new import_obsidian19.Notice(`${PLUGIN_NAME}: repairing All Reference metadata...`);
      const result = await this.perf.measure(
        "reference.repairMetadata.manual",
        () => this.referenceIndex.repairAllReferenceMetadata({ write: true })
      );
      await this.markWordsDirtyByPaths(result.affectedWordPaths);
      new import_obsidian19.Notice(
        `${PLUGIN_NAME}: repaired All Reference metadata (${result.scannedWordCount} word note(s) scanned, ${result.wordMetadataUpdated} word note(s), ${result.referenceMetadataUpdated} reference note(s) updated).`
      );
      this.refreshUi();
    } catch (error) {
      console.error(`${PLUGIN_NAME}: failed to repair reference metadata`, error);
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to repair Reference metadata: ${toErrorMessage7(error)}`, 8e3);
    }
  }
  async repairCurrentReferenceMetadata() {
    const file = this.getActiveMarkdownFile();
    if (!file || !this.pathScope.isReferencePath(file.path)) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: open a reference note in the configured References folder first.`);
      return;
    }
    try {
      this.invalidateSemanticReferenceCaches([file.path]);
      new import_obsidian19.Notice(`${PLUGIN_NAME}: repairing Reference metadata for "${file.basename}"...`);
      await this.ensureReferenceManagedFrontmatter(file);
      const result = await this.perf.measure(
        "reference.repairMetadata.current",
        () => this.referenceIndex.repairReferenceMetadataForReference(file.path, {
          write: true,
          forceFreshScan: true
        })
      );
      await this.markWordsDirtyByPaths(result.affectedWordPaths);
      new import_obsidian19.Notice(
        `${PLUGIN_NAME}: repaired "${file.basename}" (${result.scannedWordCount} word note(s) scanned, ${result.wordPaths.length} referring word note(s), ${result.referenceMetadataUpdated} reference note updated).`
      );
      this.refreshUi();
    } catch (error) {
      console.error(`${PLUGIN_NAME}: failed to repair current reference metadata`, error);
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to repair current Reference metadata: ${toErrorMessage7(error)}`, 8e3);
    }
  }
  registerWorkspaceEvents() {
    const handleActiveContextChange = () => {
      this.handleActiveWordChanged();
      this.refreshUi();
    };
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", handleActiveContextChange)
    );
    this.registerEvent(
      this.app.workspace.on("layout-change", handleActiveContextChange)
    );
    this.registerEvent(
      this.app.workspace.on("file-open", (file) => {
        if (file && this.pathScope.isWordPath(file.path)) {
          void this.enqueueWordLifecycle(
            file,
            () => this.ensureManagedWordProperties(file, { ensureEudicUri: false, trigger: "touch" })
          ).catch((error) => this.reportWordReconcileError("file-open", file, error));
        }
        handleActiveContextChange();
      })
    );
  }
  async loadSettings() {
    const loadResult = migrateLoadedSettings(await this.loadData());
    this.settings = Object.assign({}, DEFAULT_SETTINGS, loadResult.settings);
    this.startupNotices.push(...loadResult.notices);
    this.pathScope.updateSettings(this.settings);
    if (loadResult.changed) {
      await this.saveData(this.settings);
    }
  }
  enqueueSettingsSave(settings) {
    const snapshot = JSON.parse(JSON.stringify(settings));
    const save = this.settingsSaveQueue.then(() => this.saveData(snapshot));
    this.settingsSaveQueue = save.catch((error) => {
      console.error(`${PLUGIN_NAME}: failed to save settings`, error);
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to save settings: ${toErrorMessage7(error)}`, 8e3);
    });
    return save;
  }
  async setStudylistCache(cache) {
    const newWordDefaultStudylists = refreshSelectedStudylistSnapshots(
      this.settings.newWordDefaultStudylists,
      cache
    );
    this.settings = Object.assign({}, this.settings, { studylistCache: cache, newWordDefaultStudylists });
    await this.enqueueSettingsSave(this.settings);
  }
  async ensureCurrentNoteOutputFormatVersion() {
    if (this.settings.noteOutputFormatVersion >= NOTE_OUTPUT_FORMAT_VERSION) {
      return;
    }
    const markedCount = await this.markAllSyncWordsDirty();
    this.settings = Object.assign({}, this.settings, {
      noteOutputFormatVersion: NOTE_OUTPUT_FORMAT_VERSION
    });
    await this.enqueueSettingsSave(this.settings);
    this.startupNotices.push(
      `${PLUGIN_NAME}: final note output format upgraded to v${NOTE_OUTPUT_FORMAT_VERSION}. Marked ${markedCount} word(s) dirty.`
    );
  }
  async captureWordSyncSignatures() {
    this.wordSyncSignatures.clear();
    this.wordCleanSyncSignatures.clear();
    for (const file of this.managedFiles.getWordFiles()) {
      const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
      const markdown = this.startupWordMarkdown.get(normalizedPath) ?? await this.app.vault.cachedRead(file);
      const signature = getWordSyncSignature(markdown);
      this.wordSyncSignatures.set(normalizedPath, signature);
      if (this.syncService.getWordContext(file)?.bodyStatus === "synced") {
        this.wordCleanSyncSignatures.set(normalizedPath, signature);
      }
    }
    this.startupWordMarkdown.clear();
  }
  async captureWordCleanSignatureIfSynced(file) {
    if (!this.pathScope.isWordPath(file.path)) {
      return;
    }
    const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
    const context = this.getDisplayWordContext(file);
    if (context?.bodyStatus !== "synced") {
      return;
    }
    const view = this.getOpenMarkdownViewForFile(file);
    const markdown = view?.editor.getValue() ?? await this.app.vault.cachedRead(file);
    const signature = getWordSyncSignature(markdown);
    this.wordSyncSignatures.set(normalizedPath, signature);
    this.wordCleanSyncSignatures.set(normalizedPath, signature);
    this.clearPendingOpenWordBodyWrite(normalizedPath);
    this.autoBodyDirtyPaths.delete(normalizedPath);
    this.restorableEditorBodyDirtyPaths.delete(normalizedPath);
    this.nonRestorableBodyDirtyPaths.delete(normalizedPath);
  }
  recordWordBodySyncedFromMarkdown(file, markdown) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
    const signature = getWordSyncSignature(markdown);
    this.wordSyncSignatures.set(normalizedPath, signature);
    this.wordCleanSyncSignatures.set(normalizedPath, signature);
    this.clearPendingOpenWordBodyWrite(normalizedPath);
    this.autoBodyDirtyPaths.delete(normalizedPath);
    this.restorableEditorBodyDirtyPaths.delete(normalizedPath);
    this.nonRestorableBodyDirtyPaths.delete(normalizedPath);
    this.setWordBodyStatusOverride(file, "synced", null);
  }
  handleEditorChange(file, _markdown, editor) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
    const existingTimer = this.editorChangeTimers.get(normalizedPath);
    if (existingTimer !== void 0) {
      window.clearTimeout(existingTimer);
    }
    const timer = window.setTimeout(() => {
      this.editorChangeTimers.delete(normalizedPath);
      void this.perf.measure("event.editorChange", () => this.handleEditorChangeInternal(file, editor.getValue(), editor));
    }, EDITOR_CHANGE_DEBOUNCE_MS);
    this.editorChangeTimers.set(normalizedPath, timer);
  }
  async handleEditorChangeInternal(file, markdown, editor) {
    if (file.extension !== "md") {
      return;
    }
    if (this.pathScope.isWordPath(file.path)) {
      await this.handleWordEditorChange(file, markdown, editor);
      return;
    }
    if (this.pathScope.isReferencePath(file.path)) {
      await this.handleReferenceEditorChange(file);
    }
  }
  async handleWordEditorChange(file, markdown, editor) {
    if (!this.syncService.canSyncFile(file)) {
      return;
    }
    const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
    const nextSignature = getWordSyncSignature(markdown);
    const expectedSyncPatchSignature = this.syncingEditorWordStatusPatchSignatures.get(normalizedPath);
    if (expectedSyncPatchSignature) {
      if (expectedSyncPatchSignature === nextSignature) {
        this.syncingEditorWordStatusPatchSignatures.delete(normalizedPath);
        this.wordSyncSignatures.set(normalizedPath, nextSignature);
        if (this.getDisplayWordContext(file)?.bodyStatus === "synced") {
          this.wordCleanSyncSignatures.set(normalizedPath, nextSignature);
        }
        this.refreshUi();
        return;
      }
      this.syncingEditorWordStatusPatchSignatures.delete(normalizedPath);
    }
    const decision = this.getWordDirtySignatureDecision(normalizedPath, nextSignature);
    if (decision === "clean") {
      this.clearAutoWordBodyDirty(file, editor);
    } else if (decision === "dirty") {
      this.markOpenEditorWordBodyDirty(file, editor, null, { restorable: true });
    }
  }
  async handleReferenceEditorChange(file) {
    for (const wordPath of this.referenceIndex.findWordsReferencing(file.path)) {
      const wordFile = this.managedFiles.getFile(wordPath) ?? this.app.vault.getFileByPath(wordPath);
      if (!wordFile || !this.syncService.canSyncFile(wordFile)) {
        continue;
      }
      await this.markWordDirtyWithAutomaticDeferral(wordFile);
    }
  }
  setWordBodyDirtyFast(file, lastError) {
    const context = this.getDisplayWordContext(file);
    if (!context) {
      return;
    }
    if (context.bodyStatus === "dirty" && context.lastError === lastError) {
      return;
    }
    this.setWordBodyStatusOverride(file, "dirty", lastError);
  }
  async handleManagedObsidianProtocol(params) {
    if (params.op === "preview-root") {
      const request = await readRootPreviewRequest(this.app, params);
      if (!this.pathScope.isReferencePath(request.relative)) throw new Error("Root Entry is outside the Reference folder.");
      const deadline = Date.now() + 8e3;
      let file = null;
      while (!this.isUnloaded && Date.now() < deadline) {
        if (this.app.workspace.layoutReady) file = this.app.vault.getFileByPath(request.relative);
        if (file) break;
        await new Promise((resolve) => window.setTimeout(resolve, 100));
      }
      if (!file || this.isUnloaded) throw new Error(`Open the Root Entry manually \xB7 ${request.relative}`);
      const leaf2 = this.app.workspace.getMostRecentLeaf() ?? this.app.workspace.getLeaf(false);
      await leaf2.openFile(file);
      await this.reconcileRootEntries([file], request.candidate, request.acknowledge);
      return;
    }
    this.managedFiles.rebuild();
    const resolved = resolveManagedFileFromProtocol(
      this.app,
      this.pathScope,
      params,
      (kind) => kind === "word" ? this.managedFiles.getWordFiles() : this.managedFiles.getReferenceFiles()
    );
    if (resolved.error || !resolved.file) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: ${resolved.error ?? "Failed to resolve the managed Obsidian link."}`);
      return;
    }
    const leaf = this.app.workspace.getMostRecentLeaf() ?? this.app.workspace.getLeaf(false);
    await leaf.openFile(resolved.file);
  }
  async handleModify(file) {
    if (isMarkdownFile3(file) && this.pathScope.isWordPath(file.path)) {
      await this.enqueueWordLifecycle(
        file,
        () => this.perf.measure("event.modify", () => this.handleModifyInternal(file))
      );
      return;
    }
    await this.perf.measure("event.modify", () => this.handleModifyInternal(file));
  }
  async handleModifyInternal(file) {
    if (!isMarkdownFile3(file)) {
      return;
    }
    this.managedFiles.update(file);
    if (this.pathScope.isReferencePath(file.path)) this.queueRootIndexUpdate(file);
    if (this.consumeSuppressedWrite(file.path)) {
      this.refreshUi();
      return;
    }
    if (this.pathScope.isWordPath(file.path)) {
      this.syncService.invalidateWordRenderCache(file.path);
      const markdown = await this.app.vault.cachedRead(file);
      const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
      const isOpenWord = this.isMarkdownFileOpen(file);
      const nextWordSyncSignature = getWordSyncSignature(markdown);
      await this.studylistService.handleWordModify(file, markdown);
      const result = await this.managedIndexCoordinator.updateWord(file, markdown);
      this.scheduleReferenceUsageRefresh(result.affectedReferencePaths);
      if (result.disabled) {
        this.clearPendingOpenWordStatusWrite(file.path);
        this.clearWordStatusOverride(file.path);
        this.cancelAutoSyncTimer(file.path);
        this.refreshUi();
        return;
      }
      const dirtyDecision = this.getWordDirtySignatureDecision(normalizedPath, nextWordSyncSignature);
      if (isOpenWord) {
        this.updateOpenWordBodyDirtyState(file, dirtyDecision);
        this.wordSyncSignatures.set(normalizedPath, nextWordSyncSignature);
        this.refreshUi();
        return;
      }
      if (dirtyDecision === "clean") {
        this.clearAutoWordBodyDirty(file);
      } else if (dirtyDecision === "dirty" || this.hasPendingOpenWordBodyWrite(normalizedPath)) {
        await this.markWordDirtyWithAutomaticDeferral(file);
      }
      this.wordSyncSignatures.set(normalizedPath, nextWordSyncSignature);
      this.refreshUi();
      return;
    }
    if (this.pathScope.isReferencePath(file.path)) {
      await this.managedIndexCoordinator.ensureReady();
      const isOpenReference = this.isMarkdownFileOpen(file);
      if (!isOpenReference) {
        await this.ensureReferenceManagedFrontmatter(file);
      }
      const lookup = await this.referenceIndex.findWordsReferencingWithFallback(file.path);
      const blocks = await this.syncService.invalidateChangedReferenceBlocks(file.path);
      const type = getReferenceType(getFrontmatter(this.app, file));
      const unchanged = new Set(type === "root" || type === "affix" ? blocks.unchanged : []);
      await this.markWordsDirtyByPaths(/* @__PURE__ */ new Set([
        ...lookup.wordPaths.filter((wordPath) => !unchanged.has(wordPath)),
        ...blocks.changed
      ]));
      this.invalidateSemanticReferenceCaches(lookup.affectedReferencePaths, unchanged);
      this.refreshUi();
    }
  }
  handleMetadataCacheChanged(file) {
    if (file.extension !== "md") {
      return;
    }
    if (this.pathScope.isWordPath(file.path)) {
      if (this.newRootWords.has(file)) this.scheduleRootOpportunityCheck();
      this.releaseWordStatusOverridesIfMetadataCaughtUp(file);
      this.refreshUi();
      return;
    }
    if (this.pathScope.isReferencePath(file.path)) {
      this.queueRootIndexUpdate(file);
      this.refreshUi();
    }
  }
  async handleCreate(file) {
    try {
      if (isMarkdownFile3(file) && this.pathScope.isWordPath(file.path)) {
        await this.enqueueWordLifecycle(
          file,
          () => this.perf.measure("event.create", () => this.handleCreateInternal(file))
        );
        return;
      }
      await this.perf.measure("event.create", () => this.handleCreateInternal(file));
    } catch (error) {
      if (isMarkdownFile3(file) && this.isStaleMissingWordFileError(file, error)) {
        return;
      }
      if (isMarkdownFile3(file)) {
        this.reportWordReconcileError("create", file, error);
        return;
      }
      throw error;
    }
  }
  async handleCreateInternal(file) {
    if (!isMarkdownFile3(file)) {
      return;
    }
    this.managedFiles.update(file);
    const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
    if (this.startupKnownPaths.delete(normalizedPath)) {
      this.refreshUi();
      return;
    }
    if (this.pathScope.isWordPath(file.path)) {
      this.queueNewRootWord(file);
      this.syncService.invalidateWordRenderCache(file.path);
      const ensured = await this.ensureManagedWordProperties(file, { trigger: "create" });
      if (ensured.skipped) {
        const affectedReferencePaths = await this.managedIndexCoordinator.removeWord(file.path);
        this.scheduleReferenceUsageRefresh(affectedReferencePaths);
        this.refreshUi();
        return;
      }
      const result = await this.managedIndexCoordinator.updateWord(file, ensured.markdown);
      await this.studylistService.handleWordModify(file, ensured.markdown);
      this.scheduleReferenceUsageRefresh(result.affectedReferencePaths);
      await this.syncService.markWordDirty(file);
      this.setWordBodyDirtyOverride(file, null);
      this.wordSyncSignatures.set((0, import_obsidian19.normalizePath)(file.path), getWordSyncSignature(ensured.markdown));
      this.refreshUi();
      return;
    }
    if (this.pathScope.isReferencePath(file.path)) {
      this.queueRootIndexUpdate(file);
      await this.managedIndexCoordinator.ensureReady();
      await this.ensureReferenceManagedFrontmatter(file);
      const lookup = await this.referenceIndex.findWordsReferencingWithFallback(file.path);
      await this.markWordsDirtyByPaths(lookup.wordPaths);
      this.invalidateSemanticReferenceCaches(lookup.affectedReferencePaths);
      this.refreshUi();
    }
  }
  async handleDelete(file) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
    await this.perf.measure("event.delete", () => this.handleDeleteInternal(normalizedPath));
  }
  async handleDeleteInternal(normalizedPath) {
    this.managedFiles.remove(normalizedPath);
    this.rootOpportunities.remove(normalizedPath);
    this.startupKnownPaths.delete(normalizedPath);
    this.cancelAutoSyncTimer(normalizedPath);
    this.studylistService.removeWord(normalizedPath);
    this.wordSyncSignatures.delete(normalizedPath);
    this.wordCleanSyncSignatures.delete(normalizedPath);
    this.clearPendingOpenWordStatusWrite(normalizedPath);
    if (this.pathScope.isReferencePath(normalizedPath)) {
      const lookup = await this.referenceIndex.findWordsReferencingWithFallback(normalizedPath);
      const blocks = await this.syncService.invalidateChangedReferenceBlocks(normalizedPath);
      await this.markWordsDirtyByPaths(/* @__PURE__ */ new Set([...lookup.wordPaths, ...blocks.changed]));
      this.referenceIndex.invalidate([normalizedPath]);
      this.invalidateSemanticReferenceCaches(lookup.affectedReferencePaths);
      this.clearWordStatusOverride(normalizedPath);
      this.refreshUi();
      return;
    }
    if (this.pathScope.isWordPath(normalizedPath)) {
      this.syncService.invalidateWordRenderCache(normalizedPath);
      const affectedReferencePaths = await this.managedIndexCoordinator.removeWord(normalizedPath);
      await this.refreshReferenceUsage(affectedReferencePaths);
      this.clearWordStatusOverride(normalizedPath);
      if (this.lastActiveWordPath === normalizedPath) {
        this.lastActiveWordPath = null;
      }
      this.refreshUi();
    }
  }
  async handleRename(file, oldPath) {
    await this.perf.measure("event.rename", () => this.handleRenameInternal(file, oldPath));
  }
  async handleRenameInternal(file, oldPath) {
    const normalizedOldPath = (0, import_obsidian19.normalizePath)(oldPath);
    const normalizedNewPath = (0, import_obsidian19.normalizePath)(file.path);
    this.managedFiles.rename(file, normalizedOldPath);
    if (isMarkdownFile3(file)) {
      this.rootOpportunities.remove(normalizedOldPath, file);
      if (this.pathScope.isReferencePath(file.path)) this.queueRootIndexUpdate(file);
      if (this.pathScope.isWordPath(file.path) && (!this.pathScope.isWordPath(normalizedOldPath) || this.newRootWords.has(file))) this.queueNewRootWord(file);
    }
    this.startupKnownPaths.delete(normalizedOldPath);
    this.startupKnownPaths.delete(normalizedNewPath);
    const impactedWordPaths = /* @__PURE__ */ new Set();
    const affectedReferencePaths = /* @__PURE__ */ new Set();
    let shouldRepairAffectedReferenceMetadata = false;
    if (this.pathScope.isReferencePath(normalizedOldPath)) {
      const blocks = await this.syncService.invalidateChangedReferenceBlocks(normalizedOldPath);
      for (const wordPath of blocks.changed) impactedWordPaths.add(wordPath);
      await this.managedIndexCoordinator.ensureReady();
      const lookup = await this.referenceIndex.findWordsReferencingWithFallback(normalizedOldPath);
      for (const wordPath of lookup.wordPaths) {
        impactedWordPaths.add(wordPath);
      }
      for (const referencePath of lookup.affectedReferencePaths) {
        affectedReferencePaths.add(referencePath);
      }
    }
    if (this.pathScope.isWordPath(normalizedOldPath)) {
      this.syncService.invalidateWordRenderCache(normalizedOldPath);
      for (const referencePath of await this.managedIndexCoordinator.removeWord(normalizedOldPath)) {
        affectedReferencePaths.add(referencePath);
      }
      shouldRepairAffectedReferenceMetadata = true;
    }
    this.clearWordStatusOverride(normalizedOldPath);
    this.cancelAutoSyncTimer(normalizedOldPath);
    this.studylistService.removeWord(normalizedOldPath);
    this.wordSyncSignatures.delete(normalizedOldPath);
    this.wordCleanSyncSignatures.delete(normalizedOldPath);
    this.clearPendingOpenWordStatusWrite(normalizedOldPath);
    if (isMarkdownFile3(file) && this.pathScope.isWordPath(normalizedNewPath)) {
      this.syncService.invalidateWordRenderCache(normalizedNewPath);
      const openView = this.getOpenMarkdownViewForFile(file);
      const markdown = openView?.editor.getValue() ?? await this.app.vault.cachedRead(file);
      const result = await this.managedIndexCoordinator.updateWord(file, markdown);
      if (!result.disabled) {
        for (const referencePath of result.affectedReferencePaths) {
          affectedReferencePaths.add(referencePath);
        }
        shouldRepairAffectedReferenceMetadata = true;
        this.wordSyncSignatures.set((0, import_obsidian19.normalizePath)(file.path), getWordSyncSignature(markdown));
      } else {
        for (const referencePath of await this.managedIndexCoordinator.removeWord(normalizedNewPath)) {
          affectedReferencePaths.add(referencePath);
        }
        shouldRepairAffectedReferenceMetadata = true;
      }
    }
    if (this.lastActiveWordPath === normalizedOldPath) {
      this.lastActiveWordPath = isMarkdownFile3(file) && this.pathScope.isWordPath(normalizedNewPath) ? normalizedNewPath : null;
    }
    if (this.pathScope.isReferencePath(normalizedNewPath)) {
      await this.managedIndexCoordinator.ensureReady();
      await this.ensureReferenceManagedFrontmatter(file);
      const lookup = await this.referenceIndex.findWordsReferencingWithFallback(normalizedNewPath);
      for (const wordPath of lookup.wordPaths) {
        impactedWordPaths.add(wordPath);
      }
      for (const referencePath of lookup.affectedReferencePaths) {
        affectedReferencePaths.add(referencePath);
      }
      affectedReferencePaths.add(normalizedNewPath);
    }
    await this.markWordsDirtyByPaths(Array.from(impactedWordPaths));
    if (shouldRepairAffectedReferenceMetadata && affectedReferencePaths.size > 0) {
      await this.refreshReferenceUsage(affectedReferencePaths);
    } else if (affectedReferencePaths.size > 0) {
      this.invalidateSemanticReferenceCaches(affectedReferencePaths);
    }
    this.refreshUi();
  }
  async markWordsDirtyByPaths(paths) {
    for (const path of paths) {
      const file = this.managedFiles.getFile(path) ?? this.app.vault.getFileByPath(path);
      if (!file || file.extension !== "md") {
        continue;
      }
      await this.markWordDirtyWithAutomaticDeferral(file);
    }
  }
  async markAllSyncWordsDirty() {
    await this.managedIndexCoordinator.ensureReady();
    let markedCount = 0;
    for (const file of this.managedFiles.getWordFiles()) {
      await this.ensureWordManagedFrontmatterForSync(file);
      if (!this.syncService.canSyncFile(file)) {
        continue;
      }
      if (await this.syncService.markWordDirty(file)) {
        this.setWordBodyDirtyOverride(file, null);
        markedCount += 1;
      }
    }
    return markedCount;
  }
  async syncCurrentWord() {
    const file = this.getActiveMarkdownFile();
    if (!file || !this.pathScope.isWordPath(file.path)) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: open a word note in the configured word notes folder first.`);
      return;
    }
    if (!this.syncService.canSyncFile(file)) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: this word note is disabled for Eudic sync.`);
      return;
    }
    await this.syncFile(file, { force: true, source: "manual" });
  }
  async syncFile(file, options = {}) {
    if (options.source === "manual") {
      await this.saveActiveViewForFile(file);
      if (!this.isMarkdownFileOpen(file)) {
        await this.flushPendingWordStatusWrite(file);
      }
    }
    await this.syncOrchestrator.syncFile(file, options);
    await this.captureWordCleanSignatureIfSynced(file);
  }
  async saveActiveViewForFile(file) {
    const view = this.getActiveMarkdownView();
    if (!view?.file || (0, import_obsidian19.normalizePath)(view.file.path) !== (0, import_obsidian19.normalizePath)(file.path)) {
      return;
    }
    await view.save();
  }
  async resyncAliasesForCurrentWord() {
    const file = this.getActiveMarkdownFile();
    if (!file || !this.syncService.canSyncFile(file)) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: open a word note in the configured word notes folder first.`);
      return;
    }
    if (this.syncOrchestrator.isSyncInFlight(file)) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: "${file.basename}" is already syncing.`);
      return;
    }
    this.syncOrchestrator.beginSync(file);
    try {
      const result = await this.syncService.resyncAliases(file);
      this.setWordStatusOverride(file, result.status, result.error ?? null);
      new import_obsidian19.Notice(getResyncAliasesNoticeText(result));
    } catch (error) {
      const message = toErrorMessage7(error);
      const context = this.getDisplayWordContext(file);
      this.setWordStatusOverride(file, context?.effectiveStatus ?? "dirty", message);
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to resync aliases for "${file.basename}": ${message}`);
    } finally {
      this.syncOrchestrator.endSync(file);
    }
  }
  async deleteCurrentWordNoteInEudic() {
    const file = this.getActiveMarkdownFile();
    if (!file || !this.syncService.canSyncFile(file)) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: open a word note in the configured word notes folder first.`);
      return;
    }
    const context = this.getDisplayWordContext(file);
    if (!context?.lang) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: missing '${FRONTMATTER_KEYS.lang}' in "${file.basename}".`);
      return;
    }
    const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
    if (this.syncOrchestrator.isSyncInFlight(file) || this.inFlightDeletePaths.has(normalizedPath)) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: "${file.basename}" is busy.`);
      return;
    }
    const confirmed = await confirmDeleteEudicNote(
      this.app,
      `Delete Eudic note for "${context.word}"?`,
      [
        "This deletes only the Eudic cloud note.",
        "It does not delete the Obsidian local word note.",
        "A future sync will write the note back to Eudic."
      ],
      "Delete from Eudic"
    );
    if (!confirmed) {
      return;
    }
    this.inFlightDeletePaths.add(normalizedPath);
    try {
      const result = await this.syncService.deleteCurrentWordNote(file);
      this.setWordBodyDirtyOverride(file, null);
      this.refreshUi();
      new import_obsidian19.Notice(getDeleteNoteNoticeText(result));
    } catch (error) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to delete the Eudic note: ${toErrorMessage7(error)}`);
    } finally {
      this.inFlightDeletePaths.delete(normalizedPath);
      this.refreshUi();
    }
  }
  async deleteTypedWordNoteInEudic() {
    if (this.typedDeleteInFlight) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: a typed Eudic note deletion is already in progress.`);
      return;
    }
    const selection = await promptDeleteTypedWordNote(this.app, this.syncService.getAvailableWordLanguages());
    if (!selection) {
      return;
    }
    const confirmed = await confirmDeleteEudicNote(
      this.app,
      `Delete Eudic note for "${selection.word}" (${selection.language})?`,
      [
        "This deletes only the Eudic cloud note.",
        "It does not delete any Obsidian local note.",
        "A future sync will write the note back to Eudic if a local word owns it."
      ],
      "Delete from Eudic"
    );
    if (!confirmed) {
      return;
    }
    this.typedDeleteInFlight = true;
    try {
      const result = await this.syncService.deleteTypedWordNote(selection.word, selection.language);
      for (const file of result.matchedMainFiles) {
        this.setWordBodyDirtyOverride(file, null);
      }
      for (const file of result.matchedAliasOwnerFiles) {
        this.setWordBodyDirtyOverride(file, null);
      }
      this.refreshUi();
      new import_obsidian19.Notice(getDeleteNoteNoticeText(result));
    } catch (error) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to delete the Eudic note: ${toErrorMessage7(error)}`);
    } finally {
      this.typedDeleteInFlight = false;
    }
  }
  async refreshStudylistCatalog() {
    return this.perf.measure("studylist.refreshCatalogFromEudic", () => this.studylistService.refreshCatalogFromEudic());
  }
  async refreshEudicStudylists() {
    try {
      const result = await this.refreshStudylistCatalog();
      new import_obsidian19.Notice(getStudylistCatalogRefreshNoticeText(result), 8e3);
    } catch (error) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to refresh Eudic studylists: ${toErrorMessage7(error)}`, 8e3);
    }
  }
  async pullStudylistAssignmentsFromEudic() {
    try {
      await this.ensureAllWordManagedFrontmatter();
      const result = await this.perf.measure("studylist.pullAssignmentsFromEudic", () => this.studylistService.pullAssignmentsFromEudic());
      await this.reconcileWordSyncStatuses(result.updatedFiles);
      new import_obsidian19.Notice(getStudylistRefreshNoticeText(result), 8e3);
    } catch (error) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to pull studylist assignments from Eudic: ${toErrorMessage7(error)}`, 8e3);
    }
  }
  async pullCurrentWordStudylistAssignmentFromEudic() {
    const file = this.getActiveMarkdownFile();
    if (!file) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: open a word note first.`);
      return;
    }
    try {
      await this.ensureWordManagedFrontmatterForSync(file);
      const status = this.studylistService.getCurrentWordStudylistStatus(file);
      if (status === "dirty") {
        const confirmed = await confirmEudicAction(
          this.app,
          `Pull studylist assignment for "${file.basename}" from Eudic?`,
          [
            "This will replace local studylist properties with the Eudic cloud assignment.",
            "Your local dirty studylist edits for this word will be discarded.",
            "The word note content will not be changed."
          ],
          "Pull from Eudic"
        );
        if (!confirmed) {
          return;
        }
      }
      const result = await this.studylistService.pullCurrentWordAssignmentFromEudic(file, status === "dirty");
      await this.reconcileWordSyncStatuses([file]);
      new import_obsidian19.Notice(
        `${PLUGIN_NAME}: pulled studylist assignment for "${result.word}" (${result.names.length} list(s), ${result.updated ? "updated" : "unchanged"}).`,
        8e3
      );
    } catch (error) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to pull current word studylist assignment from Eudic: ${toErrorMessage7(error)}`, 8e3);
    }
  }
  async pushAllDirtyStudylistAssignmentsToEudic() {
    await this.ensureAllWordManagedFrontmatter();
    const dirtyFiles = this.studylistService.collectDirtyStudylistWords();
    if (dirtyFiles.length === 0) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: no dirty studylist assignments to push.`);
      return;
    }
    await this.pushStudylistAssignmentsWithConfirmation(dirtyFiles, "Push all dirty studylist assignments?");
  }
  async pushCurrentWordStudylistAssignmentToEudic() {
    const file = this.getActiveMarkdownFile();
    if (!file) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: open a word note first.`);
      return;
    }
    await this.ensureWordManagedFrontmatterForSync(file);
    const pushFile = this.studylistService.getCurrentWordForPush(file);
    if (!pushFile) {
      const lastError = this.studylistService.getCurrentWordStudylistLastError(file);
      if (lastError) {
        new import_obsidian19.Notice(`${PLUGIN_NAME}: cannot push studylist assignment: ${lastError}`, 8e3);
        return;
      }
      new import_obsidian19.Notice(`${PLUGIN_NAME}: current word has no pushable studylist assignment.`);
      return;
    }
    await this.pushStudylistAssignmentsWithConfirmation([pushFile], `Push studylist assignment for "${pushFile.basename}"?`);
  }
  async pushStudylistAssignmentsWithConfirmation(files, title) {
    try {
      const preview = await this.studylistService.previewPush(files);
      if (preview.total === 0) {
        new import_obsidian19.Notice(`${PLUGIN_NAME}: no pushable studylist assignments.`);
        return;
      }
      if (preview.added + preview.removed > 0) {
        const confirmed = await confirmEudicAction(
          this.app,
          title,
          [
            `Words: ${preview.total}`,
            `Assignments to add: ${preview.added}`,
            `Assignments to remove: ${preview.removed}`,
            "This changes Eudic cloud studylist membership, but does not modify note content."
          ],
          "Push to Eudic"
        );
        if (!confirmed) {
          return;
        }
      }
      const result = await this.studylistService.pushAssignments(preview.files);
      await this.reconcileWordSyncStatuses(preview.files);
      new import_obsidian19.Notice(getStudylistPushNoticeText(result), 8e3);
    } catch (error) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to push studylist assignments: ${toErrorMessage7(error)}`, 8e3);
    }
  }
  async reconcileWordSyncStatuses(files) {
    for (const file of files) {
      const bodyStatus = await this.syncService.reconcileWordSyncStatus(file);
      const context = this.getDisplayWordContext(file) ?? this.syncService.getWordContext(file);
      this.setWordBodyStatusOverride(file, bodyStatus, bodyStatus === "dirty" ? context?.lastError ?? null : null);
      if (context?.studylistStatus) {
        this.setWordStudylistStatusOverride(
          file,
          context.studylistStatus,
          this.studylistService.getCurrentWordStudylistLastError(file)
        );
      }
      await this.captureWordCleanSignatureIfSynced(file);
    }
  }
  async rebuildLocalStudylistMetadata() {
    try {
      await this.ensureAllWordManagedFrontmatter();
      const updatedWords = await this.perf.measure("studylist.rebuildLocalMetadata", () => this.studylistService.rebuildLocalMetadata());
      new import_obsidian19.Notice(`${PLUGIN_NAME}: repaired word properties and rebuilt local studylist metadata for ${updatedWords} word(s).`);
    } catch (error) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to rebuild local studylist metadata: ${toErrorMessage7(error)}`, 8e3);
    }
  }
  async repairStudylistNamesIdsForAllWordNotes() {
    try {
      await this.ensureAllWordManagedFrontmatter();
      const result = await this.perf.measure("studylist.repairNamesIds", () => this.studylistService.repairNamesIdsForAllWords());
      new import_obsidian19.Notice(
        `${PLUGIN_NAME}: Studylist names/ids repair complete: ${result.updated} updated, ${result.unresolved} unresolved. No Eudic cloud changes were made.`,
        8e3
      );
      this.refreshUi();
    } catch (error) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to repair studylist names/ids: ${toErrorMessage7(error)}`, 8e3);
    }
  }
  async copyManagedUrlForCurrentNote() {
    const file = this.getActiveMarkdownFile();
    if (!file) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: open a managed word or reference note first.`);
      return;
    }
    try {
      const url = await this.getManagedUrlForFile(file);
      if (!url) {
        new import_obsidian19.Notice(`${PLUGIN_NAME}: open a managed word or reference note first.`);
        return;
      }
      await copyTextToClipboard(url);
      new import_obsidian19.Notice(`${PLUGIN_NAME}: copied managed URL for "${file.basename}".`);
    } catch (error) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to copy managed URL: ${toErrorMessage7(error)}`);
    }
  }
  async formatCurrentEudicNoteBoldMarkers() {
    const view = this.getActiveMarkdownView();
    const file = view?.file ?? null;
    if (!view || !file || !this.canFormatBoldMarkers(file)) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: open a managed word or reference note first.`);
      return;
    }
    if (this.settings.boldMarkers.length === 0) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: no bold markers are configured.`);
      return;
    }
    let changedNotes = 0;
    let referenceNotesChanged = 0;
    let replacements = 0;
    const currentMarkdown = view.editor.getValue();
    const currentResult = formatBoldMarkersInMarkdown(currentMarkdown, this.settings.boldMarkers);
    const nextCurrentMarkdown = currentResult.markdown;
    if (currentResult.changed) {
      view.editor.setValue(nextCurrentMarkdown);
      await view.save();
      changedNotes += 1;
      replacements += currentResult.replacements;
    }
    if (this.pathScope.isWordPath(file.path)) {
      const referenceFiles = this.getManagedReferenceFilesForWord(file, nextCurrentMarkdown);
      for (const referenceFile of referenceFiles) {
        const referenceResult = await this.formatBoldMarkersInMarkdownFile(referenceFile);
        if (!referenceResult.changed) {
          continue;
        }
        changedNotes += 1;
        referenceNotesChanged += 1;
        replacements += referenceResult.replacements;
      }
    }
    if (changedNotes === 0) {
      const noChangeTarget = this.pathScope.isWordPath(file.path) ? `"${file.basename}" or its linked references` : `"${file.basename}"`;
      new import_obsidian19.Notice(`${PLUGIN_NAME}: no bold markers to format in ${noChangeTarget}.`);
      return;
    }
    const referenceSummary = this.pathScope.isWordPath(file.path) ? `, including ${referenceNotesChanged} linked reference note(s)` : "";
    new import_obsidian19.Notice(
      `${PLUGIN_NAME}: formatted ${replacements} bold marker(s) in ${changedNotes} note(s)${referenceSummary}.`,
      8e3
    );
    this.refreshUi();
  }
  async formatAllEudicNoteBoldMarkers() {
    if (this.settings.boldMarkers.length === 0) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: no bold markers are configured.`);
      return;
    }
    let changed = 0;
    let skipped = 0;
    let replacements = 0;
    for (const file of [...this.managedFiles.getWordFiles(), ...this.managedFiles.getReferenceFiles()]) {
      if (!this.canFormatBoldMarkers(file)) {
        continue;
      }
      const markdown = await this.app.vault.cachedRead(file);
      const result = formatBoldMarkersInMarkdown(markdown, this.settings.boldMarkers);
      if (!result.changed) {
        skipped += 1;
        continue;
      }
      await this.app.vault.modify(file, result.markdown);
      changed += 1;
      replacements += result.replacements;
    }
    new import_obsidian19.Notice(
      `${PLUGIN_NAME}: formatted ${replacements} bold marker(s) in ${changed} note(s), skipped ${skipped} unchanged note(s).`,
      8e3
    );
    this.refreshUi();
  }
  canFormatBoldMarkers(file) {
    if (!file || file.extension !== "md") {
      return false;
    }
    return this.pathScope.isWordPath(file.path) || this.pathScope.isReferencePath(file.path);
  }
  async formatBoldMarkersInMarkdownFile(file) {
    const markdown = await this.app.vault.cachedRead(file);
    const result = formatBoldMarkersInMarkdown(markdown, this.settings.boldMarkers);
    if (!result.changed) {
      return {
        changed: false,
        replacements: 0
      };
    }
    await this.app.vault.modify(file, result.markdown);
    return {
      changed: true,
      replacements: result.replacements
    };
  }
  getManagedReferenceFilesForWord(file, markdown) {
    const referencePaths = new Set(resolveManagedReferencePaths(this.app, this.pathScope, file, markdown));
    return Array.from(referencePaths).map((referencePath) => this.managedFiles.getFile(referencePath) ?? this.app.vault.getFileByPath(referencePath)).filter((referenceFile) => !!referenceFile && this.pathScope.isReferencePath(referenceFile.path)).sort((left, right) => left.path.localeCompare(right.path));
  }
  async syncCurrentReferenceWords() {
    const file = this.getActiveMarkdownFile();
    if (!file || !this.pathScope.isReferencePath(file.path)) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: open a Reference note in the configured Reference folder first.`);
      return;
    }
    await this.syncWordsReferencingReference(file);
  }
  getReferenceSyncTargetSelection(wordPaths) {
    return selectReferenceSyncTargets(wordPaths, {
      resolveFile: (path) => this.managedFiles.getFile(path) ?? this.app.vault.getFileByPath(path),
      canSyncFile: (file) => this.syncService.canSyncFile(file),
      isSyncInFlight: (file) => this.syncOrchestrator.isSyncInFlight(file)
    });
  }
  async syncWordsReferencingReference(referenceFile) {
    if (referenceFile.extension !== "md" || !this.pathScope.isReferencePath(referenceFile.path)) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: select a Reference note in the configured Reference folder first.`);
      return;
    }
    try {
      const lookup = await this.referenceIndex.findWordsReferencingWithFallback(referenceFile.path, { forceScan: true });
      const selection = this.getReferenceSyncTargetSelection(lookup.wordPaths);
      if (selection.referenced === 0) {
        new import_obsidian19.Notice(`${PLUGIN_NAME}: no word notes reference "${referenceFile.basename}".`);
        return;
      }
      if (selection.runnableFiles.length === 0) {
        new import_obsidian19.Notice(
          `${PLUGIN_NAME}: no available word notes to sync for "${referenceFile.basename}" (unavailable ${selection.unavailable}, already syncing ${selection.alreadySyncing}).`,
          8e3
        );
        return;
      }
      const confirmed = await confirmEudicAction(
        this.app,
        `Sync words referencing "${referenceFile.basename}"?`,
        [
          `Referenced word notes: ${selection.referenced}`,
          `Ready to check: ${selection.runnableFiles.length}`,
          `Unavailable or disabled: ${selection.unavailable}`,
          `Already syncing: ${selection.alreadySyncing}`,
          "Only final Eudic content that has changed will be uploaded.",
          "Unrelated dirty words and studylist assignments will not be processed."
        ],
        `Sync ${selection.runnableFiles.length} words`
      );
      if (!confirmed) {
        return;
      }
      const openView = this.getOpenMarkdownViewForFile(referenceFile);
      if (openView) {
        await openView.save();
      }
      this.invalidateSemanticReferenceCaches([referenceFile.path]);
      const finalSelection = this.getReferenceSyncTargetSelection(lookup.wordPaths);
      const execution = await this.runWordSyncBatch(finalSelection.runnableFiles, "sync.currentReferenceWords");
      const batchResult = execution.batchResult;
      new import_obsidian19.Notice(
        `${getReferenceSyncCompletionNotice({
          checked: batchResult?.total ?? 0,
          uploaded: batchResult?.uploaded ?? 0,
          unchanged: batchResult?.skipped ?? 0,
          failed: batchResult?.failed ?? 0,
          unavailable: finalSelection.unavailable,
          alreadySyncing: finalSelection.alreadySyncing + execution.alreadySyncing
        })}${batchResult?.canceled ? ` Canceled before start: ${batchResult.canceled}.` : ""}`,
        8e3
      );
    } catch (error) {
      const message = toErrorMessage7(error);
      console.error(`${PLUGIN_NAME}: failed to sync words referencing ${referenceFile.path}`, error);
      new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to sync words referencing "${referenceFile.basename}": ${message}`, 8e3);
    }
  }
  async runWordSyncBatch(files, performanceLabel) {
    const batchFiles = [];
    let alreadySyncing = 0;
    for (const file of files) {
      if (this.syncOrchestrator.beginSync(file)) {
        batchFiles.push(file);
      } else {
        alreadySyncing += 1;
      }
    }
    if (batchFiles.length === 0) {
      return { batchResult: null, alreadySyncing };
    }
    this.refreshUi();
    const abortController = new AbortController();
    this.activeBatchAbortController = abortController;
    const progressFragment = document.createDocumentFragment();
    const progressText = document.createElement("span");
    progressText.textContent = `${PLUGIN_NAME}: preparing ${batchFiles.length} word(s)\u2026 `;
    const cancelButton = document.createElement("button");
    cancelButton.textContent = "Cancel remaining";
    cancelButton.addEventListener("click", () => {
      abortController.abort();
      cancelButton.disabled = true;
      progressText.textContent = `${PLUGIN_NAME}: stopping after the current item\u2026 `;
    });
    progressFragment.append(progressText, cancelButton);
    const progressNotice = new import_obsidian19.Notice(progressFragment, 0);
    try {
      const batchResult = await this.perf.measure(performanceLabel, () => this.syncService.syncWords(batchFiles, {
        signal: abortController.signal,
        onProgress: (completed, total) => {
          progressText.textContent = `${PLUGIN_NAME}: synced ${completed}/${total} word(s)\u2026 `;
        }
      }));
      for (const result of batchResult.results) {
        if (result.error) {
          this.setWordBodyDirtyOverride(result.file, result.error);
        } else {
          this.setWordStatusOverride(result.file, "synced", null);
          await this.captureWordCleanSignatureIfSynced(result.file);
        }
      }
      return { batchResult, alreadySyncing };
    } finally {
      progressNotice.hide();
      if (this.activeBatchAbortController === abortController) {
        this.activeBatchAbortController = null;
      }
      for (const file of batchFiles) {
        this.syncOrchestrator.endSync(file);
      }
      this.refreshUi();
    }
  }
  async syncAllDirtyWords() {
    await this.ensureAllWordManagedFrontmatter();
    const collectedDirtyWords = await this.syncService.collectDirtyWords();
    const dirtyWords = collectedDirtyWords.filter((file) => !this.syncOrchestrator.isSyncInFlight(file));
    if (collectedDirtyWords.length === 0) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: no dirty words to sync.`);
      return;
    }
    if (dirtyWords.length === 0) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: all dirty words are already syncing.`);
      return;
    }
    const execution = await this.runWordSyncBatch(dirtyWords, "sync.allDirtyWords");
    const batchResult = execution.batchResult;
    if (!batchResult) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: all dirty words are already syncing.`);
      return;
    }
    const aliasSummary = batchResult.aliasUploaded > 0 ? ` aliases updated ${batchResult.aliasUploaded}.` : " aliases unchanged.";
    const canceledSummary = batchResult.canceled ? ` canceled before start ${batchResult.canceled}.` : "";
    const summary = `${PLUGIN_NAME}: processed ${batchResult.total} dirty word(s), uploaded ${batchResult.uploaded}, unchanged ${batchResult.skipped}, failed ${batchResult.failed}.${aliasSummary}${canceledSummary}`;
    new import_obsidian19.Notice(summary, 8e3);
  }
  queueInitialRootIndex() {
    this.rootOpportunities.clear();
    for (const file of this.getManagedRootEntries()) this.rootIndexUpdates.add(file);
    this.scheduleRootOpportunityCheck();
  }
  queueRootIndexUpdate(file) {
    this.rootIndexUpdates.add(file);
    this.scheduleRootOpportunityCheck();
  }
  queueNewRootWord(file) {
    if (this.rootDetectionReady && this.settings.notifyNewWordRootMatches) {
      this.newRootWords.set(file, Date.now());
      this.scheduleRootOpportunityCheck();
    }
  }
  scheduleRootOpportunityCheck(delay2 = 1e3) {
    if (!this.rootDetectionReady || this.isUnloaded) return;
    window.clearTimeout(this.rootIndexTimer);
    this.rootIndexTimer = window.setTimeout(() => {
      if (this.rootIndexFlush) {
        this.scheduleRootOpportunityCheck();
        return;
      }
      this.rootIndexFlush = this.flushRootOpportunities().catch((error) => console.warn(PLUGIN_NAME, error)).finally(() => {
        this.rootIndexFlush = void 0;
      });
    }, delay2);
  }
  async flushRootOpportunities() {
    while (this.rootIndexUpdates.size && !this.isUnloaded) {
      const updates = [...this.rootIndexUpdates];
      this.rootIndexUpdates.clear();
      for (const file of updates) {
        if (this.app.vault.getFileByPath(file.path) !== file || !this.pathScope.isReferencePath(file.path) || getReferenceType(getFrontmatter(this.app, file)) !== "root") {
          this.rootOpportunities.remove(file.path);
          continue;
        }
        try {
          const markdown = await this.app.vault.cachedRead(file);
          if (this.app.vault.getFileByPath(file.path) === file) this.rootOpportunities.update(file, markdown);
        } catch {
          this.rootOpportunities.remove(file.path);
        }
      }
    }
    const matched = /* @__PURE__ */ new Set();
    let words = 0;
    let retry = false;
    for (const [file, queuedAt] of this.newRootWords) {
      if (this.isUnloaded || !this.settings.notifyNewWordRootMatches || this.app.vault.getFileByPath(file.path) !== file || !this.pathScope.isWordPath(file.path) || isWordSyncExplicitlyDisabled(this.app, file)) {
        this.newRootWords.delete(file);
        continue;
      }
      const key = getConfiguredWord(getFrontmatter(this.app, file), file);
      const found = this.rootOpportunities.find(key);
      if (found.length) {
        for (const root of found) matched.add(root);
        words += 1;
      } else if (Date.now() - queuedAt < 15e3) {
        retry = true;
        continue;
      }
      this.newRootWords.delete(file);
    }
    if (retry) this.scheduleRootOpportunityCheck(2e3);
    if (!matched.size || this.isUnloaded) return;
    const fragment = document.createDocumentFragment();
    fragment.appendText(`${PLUGIN_NAME}: ${words} new Word Entry(s) match ${matched.size} Root Entry(s). `);
    const button = fragment.createEl("button", { text: "Review matches" });
    const notice = new import_obsidian19.Notice(fragment, 12e3);
    button.onclick = () => {
      notice.hide();
      this.chooseRootEntries([...matched].filter((root) => this.app.vault.getFileByPath(root.path) === root));
    };
  }
  openAllRootEntries() {
    this.managedFiles.rebuild();
    this.queueInitialRootIndex();
    this.chooseRootEntries(this.getManagedRootEntries());
  }
  getManagedRootEntries() {
    return this.managedFiles.getReferenceFiles().filter((file) => getReferenceType(getFrontmatter(this.app, file)) === "root");
  }
  chooseRootEntries(files) {
    if (!files.length) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: No managed Root Entries found.`);
      return;
    }
    if (this.reconcilingRootEntry) return;
    const modal = new import_obsidian19.Modal(this.app);
    const selected = new Set(files);
    modal.setTitle("Choose Root Entries to preview");
    const controls = modal.contentEl.createDiv();
    const toggleAll = controls.createEl("button", { text: "Clear selection" });
    const preview = controls.createEl("button", { text: "Preview selected" });
    const inputs = [];
    const list = modal.contentEl.createDiv();
    for (const file of files) {
      const row = list.createEl("label");
      row.style.display = "block";
      const input = row.createEl("input", { type: "checkbox" });
      input.checked = true;
      inputs.push(input);
      row.appendText(file.path);
      input.onchange = () => {
        if (input.checked) selected.add(file);
        else selected.delete(file);
        preview.disabled = !selected.size;
        toggleAll.setText(selected.size ? "Clear selection" : "Select all");
      };
    }
    toggleAll.onclick = () => {
      const checked = !selected.size;
      for (const [index, input] of inputs.entries()) {
        input.checked = checked;
        input.onchange?.(new Event("change"));
      }
    };
    preview.onclick = () => {
      modal.close();
      void this.reconcileRootEntries([...selected]);
    };
    modal.open();
  }
  async reconcileRootEntry(file) {
    await this.reconcileRootEntries([file]);
  }
  async reconcileRootEntries(roots, candidate, acknowledge) {
    if (this.reconcilingRootEntry) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: a Root Entry preview or update is already open.`);
      return;
    }
    this.reconcilingRootEntry = true;
    const changed = [];
    try {
      const wordFiles = this.managedFiles.getWordFiles();
      const wordChanges = /* @__PURE__ */ new Map();
      const rootChanges = [];
      const rootPaths = new Set(roots.map((file) => file.path));
      const batch = roots.length > 1 ? await planRootReconcileBatch(this.app, this.pathScope, roots, wordFiles) : { plans: [await planRootReconcile(this.app, this.pathScope, roots[0], wordFiles, { candidate })], errors: [] };
      const lines = [...batch.errors];
      for (const plan of batch.plans) {
        rootChanges.push(plan.root);
        for (const note of plan.words) {
          const previous = wordChanges.get(note.path);
          wordChanges.set(note.path, { ...note, before: previous?.before ?? note.before });
        }
        lines.push(`${plan.root.file.basename} \xB7 ${plan.addedCog} Cog. links to add, ${plan.deduplicatedCog} duplicates to remove, ${plan.migratedMorph} Morph. blocks to move, ${plan.reusedMorph} to reuse.`);
        if (plan.pending.length) lines.push(`Kept in source or missing Word Entry \xB7 ${plan.pending.join(", ")}`);
        lines.push(...plan.conflicts.map((conflict) => `Skipped \xB7 ${conflict}`));
      }
      const edits = [...wordChanges.values(), ...rootChanges].filter((note) => note.before !== note.after);
      const changes = edits.length;
      const confirmation = confirmEudicAction(
        this.app,
        roots.length === 1 ? `Reconcile ${roots[0].basename}` : "Reconcile Root Entries",
        [`${changes} file(s) to update.`, ...lines],
        changes ? "Apply changes" : "Done",
        (container) => {
          for (const note of edits) {
            const details = container.createEl("details");
            details.createEl("summary", { text: note.path });
            const before = note.before.split(/\r?\n/);
            const after = note.after.split(/\r?\n/);
            let start = 0;
            while (start < before.length && start < after.length && before[start] === after[start]) start += 1;
            let removedEnd = before.length;
            let addedEnd = after.length;
            while (removedEnd > start && addedEnd > start && before[removedEnd - 1] === after[addedEnd - 1]) {
              removedEnd -= 1;
              addedEnd -= 1;
            }
            details.createEl("pre", { text: [
              `@@ Line ${start + 1} @@`,
              ...before.slice(start, removedEnd).map((line) => `- ${line}`),
              ...after.slice(start, addedEnd).map((line) => `+ ${line}`)
            ].join("\n") });
          }
        }
      );
      if (acknowledge) await acknowledge().catch((error) => console.warn(PLUGIN_NAME, error));
      if (!await confirmation || !changes) return;
      const assertAvailable = (target, path, before, after = before) => {
        if (this.isUnloaded || this.app.vault.getFileByPath(path) !== target || !this.pathScope.isWordPath(path) && !this.pathScope.isReferencePath(path)) {
          throw new Error(`File or managed folder changed. Run the preview again \xB7 ${path}`);
        }
        if (this.isSyncInFlight(target)) {
          throw new Error(`Wait for the active word sync before applying \xB7 ${path}`);
        }
        const normalize = (value) => value.replace(/\r\n/g, "\n");
        for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
          const view = leaf.view;
          if (view instanceof import_obsidian19.MarkdownView && view.file?.path === path) {
            const value = normalize(view.editor.getValue());
            if (value !== normalize(before) && value !== normalize(after)) {
              throw new Error(`Save or close the changed editor, then run the preview again \xB7 ${path}`);
            }
          }
        }
      };
      const assertCurrent = async (note, expected) => {
        const disk = await this.app.vault.read(note.file);
        assertAvailable(note.file, note.path, note.before, expected);
        if (disk !== expected) throw new Error(`The file changed. Run the preview again \xB7 ${note.path}`);
      };
      for (const note of [...wordChanges.values(), ...rootChanges]) await assertCurrent(note, note.before);
      if (!this.manifest.dir) throw new Error("Plugin data directory is unavailable for the recovery copy.");
      const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
      const recovery = `${this.manifest.dir}/root-reconcile-${stamp}.json`;
      await this.app.vault.adapter.write(recovery, JSON.stringify(edits.map(({ path, before, after }) => ({ path, before, after }))));
      const result = await applyRootReconcileChanges([...wordChanges.values()], rootChanges, {
        assertCurrent,
        write: async (note) => {
          let suppressed = false;
          try {
            await this.app.vault.process(note.file, (current) => {
              assertAvailable(note.file, note.path, note.before);
              if (current !== note.before) throw new Error(`The file changed. Run the preview again \xB7 ${note.path}`);
              this.suppressPath(note.path);
              suppressed = true;
              return note.after;
            });
          } catch (error) {
            if (suppressed) this.clearSuppression(note.path);
            throw error;
          }
        }
      });
      changed.push(...result.changed);
      const applyError = result.error;
      const maintenanceErrors = [];
      for (const note of changed) {
        try {
          if (rootPaths.has(note.path)) {
            this.queueRootIndexUpdate(note.file);
            this.invalidateSemanticReferenceCaches([note.path]);
            continue;
          }
          await this.enqueueWordLifecycle(note.file, async () => {
            this.syncService.invalidateWordRenderCache(note.path);
            const current = await this.app.vault.read(note.file);
            const update = await this.managedIndexCoordinator.updateWord(note.file, current);
            this.scheduleReferenceUsageRefresh(update.affectedReferencePaths);
            if (!update.disabled) await this.markWordDirtyWithAutomaticDeferral(note.file);
            this.wordSyncSignatures.set((0, import_obsidian19.normalizePath)(note.path), getWordSyncSignature(current));
          });
        } catch (error) {
          maintenanceErrors.push(`${note.path} \xB7 ${toErrorMessage7(error)}`);
        }
      }
      this.refreshUi();
      const remaining = edits.slice(changed.length).map((note) => note.path);
      new import_obsidian19.Notice(`${PLUGIN_NAME}: updated ${changed.length} of ${changes} file(s).` + (applyError ? ` ${applyError} \xB7 Remaining: ${remaining.join(", ")} \xB7 Recovery: ${recovery}` : "") + (maintenanceErrors.length ? ` Index or status refresh incomplete \xB7 ${maintenanceErrors.join(" \xB7 ")}` : ""), 12e3);
    } catch (error) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: ${toErrorMessage7(error)}`);
    } finally {
      this.reconcilingRootEntry = false;
    }
  }
  async createReferenceFromSelection() {
    await this.withActiveWordView(async (view) => {
      const result = await this.referenceNoteService.createReferenceFromSelection(view);
      await view.save();
      new import_obsidian19.Notice(`${PLUGIN_NAME}: created ${result.createdCount} reference from the current selection.`);
      this.refreshUi();
    });
  }
  async createReferenceFromCurrentParagraph() {
    await this.withActiveWordView(async (view) => {
      const result = await this.referenceNoteService.createReferenceFromCurrentParagraph(view);
      await view.save();
      new import_obsidian19.Notice(`${PLUGIN_NAME}: created ${result.createdCount} reference from the current paragraph.`);
      this.refreshUi();
    });
  }
  async extractPendingReferencesInCurrentWord() {
    await this.withActiveWordView(async (view) => {
      const result = await this.referenceNoteService.extractPendingReferences(view);
      if (!result.changed) {
        new import_obsidian19.Notice(`${PLUGIN_NAME}: no pending reference blocks found.`);
        return;
      }
      await view.save();
      new import_obsidian19.Notice(`${PLUGIN_NAME}: extracted ${result.createdCount} pending reference(s).`);
      this.refreshUi();
    });
  }
  async extractCurrentEudicBlockToReference() {
    await this.withActiveWordView(async (view) => {
      const result = await this.referenceNoteService.extractCurrentEudicBlockToReference(view);
      await view.save();
      new import_obsidian19.Notice(`${PLUGIN_NAME}: extracted ${result.createdCount} Eudic block reference.`);
      this.refreshUi();
    });
  }
  async wrapSelectionAsEudicBlock() {
    await this.withActiveManagedNoteView(async (view) => {
      if (!view.editor.somethingSelected()) {
        throw new Error("Select the block content you want to wrap first.");
      }
      const selection = view.editor.getSelection();
      const extracted = extractLeadingPresetKindFromList(selection, this.getSemanticBlockKindPresets());
      const kind = extracted.kind ?? DEFAULT_EUDIC_BLOCK_KIND;
      const body = extracted.markdown;
      if (!body) {
        throw new Error("The selected Eudic block content is empty.");
      }
      view.editor.replaceSelection(buildEudicBlock(kind, body), "eudic-sync");
      await view.save();
      new import_obsidian19.Notice(`${PLUGIN_NAME}: wrapped the current selection as an "${kind}" Eudic block.`);
      this.refreshUi();
    });
  }
  async insertEudicBlock() {
    await this.withActiveManagedNoteView(async (view) => {
      if (view.editor.somethingSelected()) {
        throw new Error('Clear the selection first, or use "Wrap selection as Eudic block".');
      }
      const editor = view.editor;
      const cursor = editor.getCursor();
      const currentLine = editor.getLine(cursor.line);
      const insertion = buildEmptyEudicBlockInsertion(cursor, currentLine);
      editor.replaceRange(insertion.insertText, insertion.from, insertion.to, "eudic-sync");
      editor.setCursor(insertion.cursor);
      editor.focus();
      new import_obsidian19.Notice(`${PLUGIN_NAME}: inserted a new Eudic block. Type the Eudic block kind after kind=.`);
      this.refreshUi();
    });
  }
  getSemanticBlockKindPresets() {
    const seen = /* @__PURE__ */ new Set();
    const presets = [];
    for (const presetKind of this.settings.semanticBlockKindPresets) {
      const trimmed = presetKind.trim();
      if (!trimmed || seen.has(trimmed)) {
        continue;
      }
      seen.add(trimmed);
      presets.push(trimmed);
    }
    return presets;
  }
  async withActiveManagedNoteView(run) {
    const view = this.getActiveMarkdownView();
    const file = view?.file ?? null;
    if (!view || !file || !this.canFormatBoldMarkers(file)) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: open a managed word or reference note first.`);
      return;
    }
    try {
      await run(view, file);
    } catch (error) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: ${toErrorMessage7(error)}`);
    }
  }
  async withActiveWordView(run) {
    const view = this.getActiveMarkdownView();
    const file = view?.file ?? null;
    if (!view || !file || !this.syncService.canSyncFile(file)) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: open a word note in the configured word notes folder first.`);
      return;
    }
    try {
      await run(view, file);
    } catch (error) {
      new import_obsidian19.Notice(`${PLUGIN_NAME}: ${toErrorMessage7(error)}`);
    }
  }
  getActiveMarkdownView() {
    return this.app.workspace.getActiveViewOfType(import_obsidian19.MarkdownView);
  }
  getActiveMarkdownFile() {
    const view = this.getActiveMarkdownView();
    return view?.file ?? null;
  }
  getActiveWordPath() {
    const file = this.getActiveMarkdownFile();
    if (!file || !this.syncService.canSyncFile(file)) {
      return null;
    }
    return (0, import_obsidian19.normalizePath)(file.path);
  }
  handleActiveWordChanged() {
    const activeFile = this.getActiveMarkdownFile();
    if (activeFile && this.pathScope.isWordPath(activeFile.path)) {
      void this.enqueueWordLifecycle(
        activeFile,
        () => this.ensureManagedWordProperties(activeFile, { ensureEudicUri: false, trigger: "touch" })
      ).catch((error) => this.reportWordReconcileError("active-word", activeFile, error));
    }
    const nextActiveWordPath = this.getActiveWordPath();
    if (nextActiveWordPath) {
      this.cancelAutoSyncTimer(nextActiveWordPath);
    }
    if (this.lastActiveWordPath && this.lastActiveWordPath !== nextActiveWordPath) {
      const previousActiveWordPath = this.lastActiveWordPath;
      void this.flushPendingWordStatusWriteByPath(previousActiveWordPath).finally(() => {
        this.scheduleAutoSyncAfterLeavingWord(previousActiveWordPath);
      });
    }
    this.lastActiveWordPath = nextActiveWordPath;
    void this.flushPendingOpenWordStatusWrites();
  }
  getOpenMarkdownFilePaths() {
    const paths = /* @__PURE__ */ new Set();
    for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
      const view = leaf.view;
      if (view instanceof import_obsidian19.MarkdownView && view.file) {
        paths.add((0, import_obsidian19.normalizePath)(view.file.path));
      }
    }
    return paths;
  }
  getOpenMarkdownViewForFile(file) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
    for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
      const view = leaf.view;
      if (view instanceof import_obsidian19.MarkdownView && view.file && (0, import_obsidian19.normalizePath)(view.file.path) === normalizedPath) {
        return view;
      }
    }
    return null;
  }
  isMarkdownFileOpen(file) {
    return this.getOpenMarkdownFilePaths().has((0, import_obsidian19.normalizePath)(file.path));
  }
  refreshUi() {
    this.vaultEventController.refreshUi();
  }
  flushUi() {
    if (this.isUnloaded) {
      return;
    }
    this.saveHookController.refresh();
    this.uiController.refresh();
  }
  isSyncInFlight(file) {
    return this.syncOrchestrator.isSyncInFlight(file);
  }
  getDisplayWordContext(file) {
    return this.wordStatusOverrides.getDisplayContext(file, this.syncService.getWordContext(file));
  }
  setWordStatusOverride(file, status, lastError, bodyStatus, studylistStatus) {
    if (bodyStatus === void 0 && studylistStatus === void 0) {
      this.setWordBodyStatusOverride(file, status, lastError);
      return;
    }
    if (bodyStatus !== void 0) {
      const bodyError = bodyStatus === "dirty" ? lastError : null;
      this.wordStatusOverrides.setBody(file, bodyStatus, bodyError);
    }
    if (studylistStatus !== void 0) {
      const studylistError = bodyStatus === "dirty" && lastError ? null : lastError;
      this.wordStatusOverrides.setStudylist(file, studylistStatus, studylistError);
    }
    this.refreshUi();
  }
  setWordBodyStatusOverride(file, status, lastError) {
    this.wordStatusOverrides.setBody(file, status, lastError);
    this.refreshUi();
  }
  setWordStudylistStatusOverride(file, status, lastError) {
    this.wordStatusOverrides.setStudylist(file, status, lastError);
    this.refreshUi();
  }
  setWordBodyDirtyOverride(file, lastError) {
    this.setWordBodyStatusOverride(file, "dirty", lastError);
  }
  getWordDirtySignatureDecision(path, nextSignature) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(path);
    return resolveWordDirtySignatureDecision({
      cleanSignature: this.wordCleanSyncSignatures.get(normalizedPath),
      previousSignature: this.wordSyncSignatures.get(normalizedPath),
      nextSignature
    });
  }
  markOpenEditorWordBodyDirty(file, editor, lastError, options = {}) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
    const patch = buildSyncStatusPatch(editor.getValue(), "dirty");
    try {
      applySyncStatusPatchToEditor(editor, "dirty");
    } catch (error) {
      console.error(`${PLUGIN_NAME}: failed to patch sync_status in the open editor`, error);
      return false;
    }
    this.autoBodyDirtyPaths.add(normalizedPath);
    if (options.restorable) {
      if (patch.changed) {
        this.restorableEditorBodyDirtyPaths.add(normalizedPath);
      }
    } else {
      this.nonRestorableBodyDirtyPaths.add(normalizedPath);
    }
    this.clearPendingOpenWordBodyWrite(normalizedPath);
    this.setWordBodyDirtyFast(file, lastError);
    return true;
  }
  markOpenWordBodyDirty(file, lastError, options = {}) {
    const view = this.getOpenMarkdownViewForFile(file);
    return view ? this.markOpenEditorWordBodyDirty(file, view.editor, lastError, options) : false;
  }
  updateOpenWordBodyDirtyState(file, decision) {
    if (decision === "clean") {
      this.clearAutoWordBodyDirty(file);
      return;
    }
    if (decision === "dirty") {
      this.markOpenWordBodyDirty(file, null, { restorable: true });
    }
  }
  clearAutoWordBodyDirty(file, editor) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
    this.clearPendingOpenWordBodyWrite(normalizedPath);
    if (this.restorableEditorBodyDirtyPaths.has(normalizedPath)) {
      if (this.nonRestorableBodyDirtyPaths.has(normalizedPath)) {
        this.restorableEditorBodyDirtyPaths.delete(normalizedPath);
        this.setWordBodyDirtyFast(file, null);
        return;
      }
      const targetEditor = editor ?? this.getOpenMarkdownViewForFile(file)?.editor;
      if (targetEditor) {
        try {
          applySyncStatusPatchToEditor(targetEditor, "synced");
          this.autoBodyDirtyPaths.delete(normalizedPath);
          this.restorableEditorBodyDirtyPaths.delete(normalizedPath);
          this.setWordBodyStatusOverride(file, "synced", null);
          return;
        } catch (error) {
          console.error(`${PLUGIN_NAME}: failed to restore sync_status in the open editor`, error);
        }
      }
    }
    const context = this.syncService.getWordContext(file);
    if (context?.bodyStatus === "synced" && !context.lastError) {
      this.wordStatusOverrides.clearBody(normalizedPath);
    }
    this.refreshUi();
  }
  releaseWordStatusOverridesIfMetadataCaughtUp(file) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
    const override = this.wordStatusOverrides.get(normalizedPath);
    const context = this.syncService.getWordContext(file);
    if (!override || !context) {
      return;
    }
    if (override.bodyStatus !== void 0 && !this.hasPendingOpenWordBodyWrite(normalizedPath) && context.bodyStatus === override.bodyStatus) {
      this.wordStatusOverrides.clearBody(normalizedPath);
    }
    if (override.studylistStatus !== void 0 && context.studylistStatus === override.studylistStatus) {
      this.wordStatusOverrides.clearStudylist(normalizedPath);
    }
  }
  clearWordStatusOverride(path) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(path);
    this.autoBodyDirtyPaths.delete(normalizedPath);
    this.restorableEditorBodyDirtyPaths.delete(normalizedPath);
    this.nonRestorableBodyDirtyPaths.delete(normalizedPath);
    this.wordStatusOverrides.clear(normalizedPath);
  }
  async markWordDirtyWithAutomaticDeferral(file) {
    if (this.pathScope.isWordPath(file.path) && this.isMarkdownFileOpen(file)) {
      return this.markOpenWordBodyDirty(file, null);
    }
    const changed = await this.syncService.markWordDirty(file);
    if (changed) {
      this.setWordBodyDirtyOverride(file, null);
    }
    return changed;
  }
  trimPendingOpenWordStatusWrite(path) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(path);
    const pending = this.pendingOpenWordStatusWrites.get(normalizedPath);
    if (!pending) {
      return;
    }
    if (!pending.bodyDirty) {
      this.pendingOpenWordStatusWrites.delete(normalizedPath);
    }
  }
  clearPendingOpenWordBodyWrite(path) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(path);
    const pending = this.pendingOpenWordStatusWrites.get(normalizedPath);
    if (!pending) {
      return;
    }
    delete pending.bodyDirty;
    delete pending.bodyError;
    this.trimPendingOpenWordStatusWrite(normalizedPath);
  }
  clearPendingOpenWordStatusWrite(path) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(path);
    this.pendingOpenWordStatusWrites.delete(normalizedPath);
    this.flushingOpenWordStatusWritePaths.delete(normalizedPath);
  }
  hasPendingOpenWordBodyWrite(path) {
    return this.pendingOpenWordStatusWrites.get((0, import_obsidian19.normalizePath)(path))?.bodyDirty === true;
  }
  clearEditorChangeTimers() {
    for (const timer of this.editorChangeTimers.values()) {
      window.clearTimeout(timer);
    }
    this.editorChangeTimers.clear();
  }
  async flushPendingOpenWordStatusWrites() {
    const openPaths = this.getOpenMarkdownFilePaths();
    for (const path of Array.from(this.pendingOpenWordStatusWrites.keys())) {
      if (!openPaths.has(path)) {
        await this.flushPendingWordStatusWriteByPath(path);
      }
    }
  }
  async flushPendingWordStatusWriteByPath(path) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(path);
    const file = this.managedFiles.getFile(normalizedPath) ?? this.app.vault.getFileByPath(normalizedPath);
    if (!file) {
      this.clearPendingOpenWordStatusWrite(normalizedPath);
      return;
    }
    await this.flushPendingWordStatusWrite(file);
  }
  async flushPendingWordStatusWrite(file) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
    const pending = this.pendingOpenWordStatusWrites.get(normalizedPath);
    if (!pending) {
      return;
    }
    if (this.getOpenMarkdownFilePaths().has(normalizedPath)) {
      return;
    }
    if (this.flushingOpenWordStatusWritePaths.has(normalizedPath)) {
      return;
    }
    if (!file || !this.syncService.canSyncFile(file)) {
      this.clearPendingOpenWordStatusWrite(normalizedPath);
      return;
    }
    this.flushingOpenWordStatusWritePaths.add(normalizedPath);
    try {
      const markdown = await this.app.vault.cachedRead(file);
      const result = await this.managedIndexCoordinator.updateWord(file, markdown);
      this.scheduleReferenceUsageRefresh(result.affectedReferencePaths);
      if (result.disabled) {
        this.clearPendingOpenWordStatusWrite(normalizedPath);
        this.clearWordStatusOverride(normalizedPath);
        this.cancelAutoSyncTimer(normalizedPath);
        return;
      }
      const nextSignature = getWordSyncSignature(markdown);
      const decision = this.getWordDirtySignatureDecision(normalizedPath, nextSignature);
      const shouldWriteBodyDirty = pending.bodyDirty && decision !== "clean";
      if (shouldWriteBodyDirty) {
        await this.writeWordSyncFrontmatter(file, {
          syncStatus: "dirty",
          lastError: pending.bodyError ?? null
        });
      }
      if (decision === "clean") {
        this.clearAutoWordBodyDirty(file);
      } else if (shouldWriteBodyDirty) {
        this.setWordBodyDirtyOverride(file, pending.bodyError ?? null);
      }
      this.clearPendingOpenWordStatusWrite(normalizedPath);
      this.wordSyncSignatures.set(normalizedPath, nextSignature);
    } finally {
      this.flushingOpenWordStatusWritePaths.delete(normalizedPath);
      this.refreshUi();
    }
  }
  scheduleAutoSyncAfterLeavingWord(path) {
    if (!this.settings.enableAutoSyncWordOnLeave) {
      return;
    }
    const normalizedPath = (0, import_obsidian19.normalizePath)(path);
    const file = this.managedFiles.getFile(normalizedPath) ?? this.app.vault.getFileByPath(normalizedPath);
    if (!file || !this.syncService.canSyncFile(file)) {
      return;
    }
    const context = this.getDisplayWordContext(file);
    if (!context || context.bodyStatus !== "dirty") {
      return;
    }
    this.cancelAutoSyncTimer(normalizedPath);
    const timer = window.setTimeout(() => {
      this.leaveAutoSyncTimers.delete(normalizedPath);
      void this.runAutoSyncForLeftWord(normalizedPath);
    }, AUTO_SYNC_AFTER_LEAVE_DELAY_MS);
    this.leaveAutoSyncTimers.set(normalizedPath, timer);
  }
  async runAutoSyncForLeftWord(path) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(path);
    if (!this.settings.enableAutoSyncWordOnLeave || this.getActiveWordPath() === normalizedPath) {
      return;
    }
    const file = this.managedFiles.getFile(normalizedPath) ?? this.app.vault.getFileByPath(normalizedPath);
    if (!file || !this.syncService.canSyncFile(file) || this.isSyncInFlight(file)) {
      return;
    }
    if (this.isMarkdownFileOpen(file)) {
      return;
    }
    const context = this.getDisplayWordContext(file);
    if (!context || context.bodyStatus !== "dirty") {
      return;
    }
    try {
      const markdown = await this.app.vault.cachedRead(file);
      if (hasPendingReferenceBlocks(markdown)) {
        const message = "Pending reference blocks must be extracted before sync.";
        if (context.lastError !== message) {
          await this.writeWordSyncFrontmatter(file, {
            syncStatus: "dirty",
            lastError: message
          });
        }
        this.setWordBodyDirtyOverride(file, message);
        this.refreshUi();
        return;
      }
      const result = await this.managedIndexCoordinator.updateWord(file, markdown);
      await this.refreshReferenceUsage(result.affectedReferencePaths);
      await this.syncService.markWordDirty(file);
      this.setWordBodyDirtyOverride(file, null);
      await this.syncFile(file, { silentIfAlreadySyncing: true, source: "auto" });
    } catch (error) {
      const message = toErrorMessage7(error);
      try {
        await this.writeWordSyncFrontmatter(file, {
          syncStatus: "dirty",
          lastError: message
        });
      } catch {
      }
      this.setWordBodyDirtyOverride(file, message);
      this.refreshUi();
    }
  }
  cancelAutoSyncTimer(path) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(path);
    const timer = this.leaveAutoSyncTimers.get(normalizedPath);
    if (timer === void 0) {
      return;
    }
    window.clearTimeout(timer);
    this.leaveAutoSyncTimers.delete(normalizedPath);
  }
  clearAutoSyncTimers() {
    for (const timer of this.leaveAutoSyncTimers.values()) {
      window.clearTimeout(timer);
    }
    this.leaveAutoSyncTimers.clear();
  }
  scheduleReferenceUsageRefresh(referencePaths) {
    const paths = Array.from(referencePaths);
    this.invalidateSemanticReferenceCaches(paths);
    this.vaultEventController.scheduleReferenceUsageRefresh(paths);
  }
  invalidateSemanticReferenceCaches(referencePaths, preserveWordCache) {
    const paths = referencePaths ? Array.from(referencePaths) : void 0;
    this.semanticBlockAutomation.invalidateReferenceLinkTargets(paths);
    this.syncService?.invalidateSemanticBlockReferenceCache(paths, preserveWordCache);
  }
  async refreshReferenceUsage(referencePaths) {
    const openPaths = this.getOpenMarkdownFilePaths();
    const paths = referencePaths ? Array.from(referencePaths).filter((path) => !openPaths.has((0, import_obsidian19.normalizePath)(path))) : void 0;
    if (paths && paths.length === 0) {
      return;
    }
    this.invalidateSemanticReferenceCaches(paths);
    await this.referenceIndex.refreshReferenceUsage(paths);
  }
  enqueueWordLifecycle(file, task) {
    return this.wordLifecycleQueue.enqueue((0, import_obsidian19.normalizePath)(file.path), task);
  }
  isStaleMissingWordFileError(file, error) {
    return this.app.vault.getAbstractFileByPath(file.path) !== file && /(?:ENOENT|no such file|not found)/i.test(toErrorMessage7(error));
  }
  reportWordReconcileError(label, file, error) {
    if (this.isStaleMissingWordFileError(file, error)) {
      return;
    }
    const message = toErrorMessage7(error);
    console.error(`${PLUGIN_NAME}: managed word reconciliation failed (${label}) for ${file.path}`, error);
    new import_obsidian19.Notice(`${PLUGIN_NAME}: failed to repair properties for ${file.path}: ${message}`, 8e3);
  }
  async ensureWordManagedFrontmatterForSync(file) {
    return this.enqueueWordLifecycle(
      file,
      () => this.ensureWordManagedFrontmatter(file, { ensureEudicUri: true, trigger: "touch" })
    );
  }
  async writeWordSyncFrontmatter(file, data) {
    const eudicUrlToSet = typeof data.eudicUrl === "string" && data.eudicUrl.trim() ? data.eudicUrl.trim() : null;
    const eudicUriToSet = typeof data.eudicUri === "string" && data.eudicUri.trim() ? data.eudicUri.trim() : null;
    const view = this.getOpenMarkdownViewForFile(file);
    if (view) {
      const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
      const currentMarkdown = view.editor.getValue();
      const nextMarkdown = setWordSyncFrontmatterInMarkdown(currentMarkdown, data);
      const nextSignature = getWordSyncSignature(nextMarkdown);
      let savedOpenView = false;
      if (nextMarkdown !== currentMarkdown) {
        this.syncingEditorWordStatusPatchSignatures.set(normalizedPath, nextSignature);
        window.setTimeout(() => {
          if (this.syncingEditorWordStatusPatchSignatures.get(normalizedPath) === nextSignature) {
            this.syncingEditorWordStatusPatchSignatures.delete(normalizedPath);
          }
        }, SUPPRESSED_WRITE_TTL_MS);
        this.suppressPath(file.path);
        try {
          applyWordSyncFrontmatterPatchToEditor(view.editor, data);
          await view.save();
          savedOpenView = true;
        } catch (error) {
          this.clearSuppression(file.path);
          this.syncingEditorWordStatusPatchSignatures.delete(normalizedPath);
          throw error;
        }
      } else if (eudicUrlToSet && readNullableString(getFrontmatter(this.app, file)[FRONTMATTER_KEYS.eudicUrl]) !== eudicUrlToSet || eudicUriToSet && readNullableString(getFrontmatter(this.app, file)[FRONTMATTER_KEYS.eudicUri]) !== eudicUriToSet) {
        this.suppressPath(file.path);
        try {
          await view.save();
          savedOpenView = true;
        } catch (error) {
          this.clearSuppression(file.path);
          throw error;
        }
      }
      if (savedOpenView) {
        try {
          view.editor.refresh();
        } catch (error) {
          console.warn(`${PLUGIN_NAME}: failed to refresh editor after saving frontmatter for ${file.path}.`, error);
        }
      }
      await this.waitForWordFrontmatterStringCacheSettle(file, FRONTMATTER_KEYS.eudicUrl, eudicUrlToSet);
      await this.waitForWordFrontmatterStringCacheSettle(file, FRONTMATTER_KEYS.eudicUri, eudicUriToSet);
      if (data.syncStatus === "synced") {
        this.recordWordBodySyncedFromMarkdown(file, nextMarkdown);
      } else if (data.syncStatus === "dirty") {
        this.setWordBodyStatusOverride(file, "dirty", data.lastError ?? null);
      }
      this.refreshUi();
      return;
    }
    await this.writeFrontmatter(file, (frontmatter) => {
      applyWordSyncFrontmatterToObject(frontmatter, data);
    });
    await this.waitForWordFrontmatterStringCacheSettle(file, FRONTMATTER_KEYS.eudicUrl, eudicUrlToSet);
    await this.waitForWordFrontmatterStringCacheSettle(file, FRONTMATTER_KEYS.eudicUri, eudicUriToSet);
    if (data.syncStatus === "dirty") {
      this.setWordBodyStatusOverride(file, "dirty", data.lastError ?? null);
    } else if (data.syncStatus === "synced") {
      this.setWordBodyStatusOverride(file, "synced", null);
    }
  }
  async waitForWordFrontmatterStringCacheSettle(file, key, value) {
    if (!value) {
      return true;
    }
    const settled = await waitForCachedFrontmatterString(this.app, file, key, value);
    if (!settled) {
      console.warn(`${PLUGIN_NAME}: ${key} was saved for ${file.path}, but Obsidian metadata cache did not refresh before timeout.`);
    }
    this.refreshUi();
    return settled;
  }
  async writeStudylistFrontmatter(file, mutate) {
    await this.writeFrontmatter(file, mutate);
  }
  async ensureManagedWordProperties(file, options = {}) {
    const openView = this.getOpenMarkdownViewForFile(file);
    if (openView) {
      const reconciled2 = reconcileManagedWordMarkdown({
        file,
        markdown: openView.editor.getValue(),
        ensureEudicUri: options.ensureEudicUri,
        trigger: options.trigger,
        defaultStudylists: this.settings.newWordDefaultStudylists,
        studylistCatalog: this.settings.studylistCache.categories
      });
      if (reconciled2.changed) {
        this.suppressPath(file.path);
        try {
          applyWordSyncFrontmatterPatchToEditor(openView.editor, reconciled2.patchData);
          await openView.save();
          openView.editor.refresh();
        } catch (error) {
          this.clearSuppression(file.path);
          throw error;
        }
      }
      await this.waitForManagedWordIdentityCache(file, reconciled2);
      this.refreshUi();
      return {
        ...reconciled2,
        markdown: openView.editor.getValue()
      };
    }
    const reconciled = await ensureManagedWordProperties({
      app: this.app,
      file,
      ensureEudicUri: options.ensureEudicUri,
      trigger: options.trigger,
      defaultStudylists: this.settings.newWordDefaultStudylists,
      studylistCatalog: this.settings.studylistCache.categories,
      markdown: options.markdown,
      writeFrontmatter: async (targetFile, mutate) => {
        await this.writeFrontmatter(targetFile, mutate);
      }
    });
    if (options.trigger !== "startup") {
      await this.waitForManagedWordIdentityCache(file, reconciled);
    }
    return reconciled;
  }
  async waitForManagedWordIdentityCache(file, values) {
    const expectedStrings = [
      [FRONTMATTER_KEYS.lang, values.lang],
      [FRONTMATTER_KEYS.eudicLinkId, values.eudicLinkId],
      [FRONTMATTER_KEYS.eudicUri, values.eudicUri]
    ];
    for (const [key, value] of expectedStrings) {
      if (this.app.vault.getAbstractFileByPath(file.path) !== file) {
        return;
      }
      if (value) {
        await this.waitForWordFrontmatterStringCacheSettle(file, key, value);
      }
    }
  }
  async ensureAllWordManagedFrontmatter() {
    await this.managedIndexCoordinator.ensureReady();
    const openPaths = this.getOpenMarkdownFilePaths();
    const failures = [];
    await forEachIsolated(this.managedFiles.getWordFiles(), async (file) => {
      if (!openPaths.has((0, import_obsidian19.normalizePath)(file.path))) {
        const normalizedPath = (0, import_obsidian19.normalizePath)(file.path);
        const reconciled = await this.ensureManagedWordProperties(file, {
          ensureEudicUri: false,
          trigger: "startup",
          markdown: this.startupWordMarkdown.get(normalizedPath)
        });
        this.startupWordMarkdown.set(normalizedPath, reconciled.markdown);
      }
    }, (file) => {
      failures.push(file.path);
      console.warn(`${PLUGIN_NAME}: skipped startup Word reconciliation for ${file.path}.`);
    }, () => this.isUnloaded);
    if (failures.length > 0 && !this.isUnloaded) {
      new import_obsidian19.Notice(
        `${PLUGIN_NAME}: skipped ${failures.length} Word note(s) with unreadable or malformed properties during startup. First: ${failures[0]}`,
        8e3
      );
    }
  }
  async ensureWordManagedFrontmatter(file, options = {}) {
    const ensured = await this.ensureManagedWordProperties(file, options);
    const linkId = ensured.eudicLinkId ?? readEudicLinkId(getFrontmatter(this.app, file));
    if (linkId) {
      return linkId;
    }
    const nextLinkId = createEudicLinkId("word");
    await this.writeFrontmatter(file, (frontmatter) => {
      frontmatter[FRONTMATTER_KEYS.eudicLinkId] = nextLinkId;
    });
    return nextLinkId;
  }
  async ensureReferenceManagedFrontmatter(file) {
    if (!isMarkdownFile3(file) || !this.pathScope.isReferencePath(file.path)) {
      return null;
    }
    const frontmatter = getFrontmatter(this.app, file);
    const existingLinkId = readEudicLinkId(frontmatter);
    if (existingLinkId && !needsReferenceTypeBackfill(frontmatter)) {
      return existingLinkId;
    }
    const markdown = await this.app.vault.cachedRead(file);
    if (hasYamlFrontmatter(markdown)) {
      let linkId2 = existingLinkId ?? createEudicLinkId("reference");
      await this.writeFrontmatter(file, (nextFrontmatter) => {
        linkId2 = ensureReferenceProperties(nextFrontmatter, linkId2);
      });
      return linkId2;
    }
    const linkId = existingLinkId ?? createEudicLinkId("reference");
    await this.writeMarkdown(file, prependReferenceFrontmatter(markdown, linkId));
    return linkId;
  }
  async ensureAllReferenceManagedFrontmatter() {
    await this.managedIndexCoordinator.ensureReady();
    const openPaths = this.getOpenMarkdownFilePaths();
    const failures = [];
    await forEachIsolated(this.managedFiles.getReferenceFiles(), async (file) => {
      if (!openPaths.has((0, import_obsidian19.normalizePath)(file.path))) {
        await this.ensureReferenceManagedFrontmatter(file);
      }
    }, (file) => {
      failures.push(file.path);
      console.warn(`${PLUGIN_NAME}: skipped startup Reference reconciliation for ${file.path}.`);
    }, () => this.isUnloaded);
    if (failures.length > 0 && !this.isUnloaded) {
      new import_obsidian19.Notice(
        `${PLUGIN_NAME}: skipped ${failures.length} Reference note(s) with unreadable or malformed properties during startup. First: ${failures[0]}`,
        8e3
      );
    }
  }
  async getManagedUrlForFile(file) {
    if (this.pathScope.isWordPath(file.path)) {
      const linkId = await this.ensureWordManagedFrontmatterForSync(file);
      return buildManagedFileProtocolUrl(
        this.app,
        this.pathScope,
        file,
        linkId,
        (kind) => kind === "word" ? this.managedFiles.getWordFiles() : this.managedFiles.getReferenceFiles()
      );
    }
    if (this.pathScope.isReferencePath(file.path)) {
      const linkId = await this.ensureReferenceManagedFrontmatter(file);
      if (!linkId) {
        return null;
      }
      return buildManagedFileProtocolUrl(
        this.app,
        this.pathScope,
        file,
        linkId,
        (kind) => kind === "word" ? this.managedFiles.getWordFiles() : this.managedFiles.getReferenceFiles()
      );
    }
    return null;
  }
  async writeMarkdown(file, markdown) {
    this.suppressPath(file.path);
    try {
      await this.app.vault.modify(file, markdown);
      this.refreshUi();
    } catch (error) {
      this.clearSuppression(file.path);
      throw error;
    }
  }
  async writeFrontmatter(file, mutate) {
    this.suppressPath(file.path);
    try {
      await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
        mutate(frontmatter);
      });
      this.refreshUi();
    } catch (error) {
      this.clearSuppression(file.path);
      throw error;
    }
  }
  suppressPath(path) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(path);
    this.suppressedWrites.set(normalizedPath, {
      expiresAt: Date.now() + SUPPRESSED_WRITE_TTL_MS
    });
  }
  clearSuppression(path) {
    this.suppressedWrites.delete((0, import_obsidian19.normalizePath)(path));
  }
  consumeSuppressedWrite(path) {
    const normalizedPath = (0, import_obsidian19.normalizePath)(path);
    const entry = this.suppressedWrites.get(normalizedPath);
    if (!entry) {
      return false;
    }
    if (entry.expiresAt < Date.now()) {
      this.suppressedWrites.delete(normalizedPath);
      return false;
    }
    this.suppressedWrites.delete(normalizedPath);
    return true;
  }
};
