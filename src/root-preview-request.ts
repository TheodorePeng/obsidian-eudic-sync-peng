import { FileSystemAdapter, Platform, type App, type ObsidianProtocolData } from "obsidian";

const MAX_BYTES = 2_000_000;
const MAX_AGE_SECONDS = 1800;

export interface RootPreviewRequest {
  relative: string;
  candidate?: string;
  acknowledge: () => Promise<void>;
}

export async function readRootPreviewRequest(app: App, params: ObsidianProtocolData): Promise<RootPreviewRequest> {
  const request = params.request;
  const adapter = app.vault.adapter;
  if (!Platform.isDesktopApp || !(adapter instanceof FileSystemAdapter) || !/^[a-f0-9]{32}$/.test(request ?? "")) {
    throw new Error("Invalid desktop Root Entry preview request.");
  }
  const fs = require("node:fs/promises") as typeof import("node:fs/promises");
  const { homedir } = require("node:os") as typeof import("node:os");
  const { join } = require("node:path") as typeof import("node:path");
  const directory = join(homedir(), "Library", "Caches", "bubei-capture-peng", "root-preview-v1");
  const info = await fs.lstat(directory);
  if (!info.isDirectory() || info.uid !== process.getuid?.() || (info.mode & 0o077)) {
    throw new Error("Root Entry preview cache is not private.");
  }
  const requestPath = join(directory, `${request}.json`);
  const { constants } = require("node:fs") as typeof import("node:fs");
  const handle = await fs.open(requestPath, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  let data;
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.uid !== info.uid || (stat.mode & 0o077) || stat.size > MAX_BYTES) throw new Error("Invalid preview request file.");
    data = JSON.parse(await handle.readFile("utf8"));
  } finally {
    await handle.close();
  }
  const age = Date.now() / 1000 - data?.created;
  if (data?.version !== 1 || typeof data.created !== "number" || age < -10 || age > MAX_AGE_SECONDS ||
      typeof data.vault !== "string" || await fs.realpath(adapter.getBasePath()) !== data.vault ||
      typeof data.relative !== "string" || !data.relative.endsWith(".md") || /[\\:#\[\]\x00-\x1f]/.test(data.relative) ||
      data.relative.split("/").some((part: string) => !part || part === "." || part === "..") ||
      (data.candidate !== null && typeof data.candidate !== "string")) {
    throw new Error("Expired or invalid Root Entry request, or the Vault does not match.");
  }
  const receipt = join(directory, `${request}.ready`);
  try {
    await fs.lstat(receipt);
    throw new Error("This Root Entry request has already been opened.");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  return {
    relative: data.relative,
    candidate: data.candidate ?? undefined,
    acknowledge: async () => { await fs.writeFile(receipt, "", { flag: "wx", mode: 0o600 }); },
  };
}
