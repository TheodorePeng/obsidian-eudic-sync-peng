import type { TFile } from "obsidian";
import { getRootReconcileWordKeys } from "./root-reconcile";

export class RootOpportunityIndex {
  private readonly keysByRoot = new Map<string, Set<string>>();
  private readonly rootsByKey = new Map<string, Set<TFile>>();

  update(file: TFile, markdown: string): void {
    this.remove(file.path);
    let keys: Set<string>;
    try {
      keys = new Set(getRootReconcileWordKeys(markdown));
    } catch {
      return;
    }
    this.keysByRoot.set(file.path, keys);
    for (const key of keys) {
      const files = this.rootsByKey.get(key) ?? new Set<TFile>();
      files.add(file);
      this.rootsByKey.set(key, files);
    }
  }

  remove(path: string, renamed?: TFile): void {
    for (const key of this.keysByRoot.get(path) ?? []) {
      const files = this.rootsByKey.get(key)!;
      for (const file of files) if (file.path === path || file === renamed) files.delete(file);
      if (!files.size) this.rootsByKey.delete(key);
    }
    this.keysByRoot.delete(path);
  }

  find(word: string): readonly TFile[] {
    return [...this.rootsByKey.get(word.normalize("NFC").trim().toLowerCase()) ?? []];
  }

  clear(): void {
    this.keysByRoot.clear();
    this.rootsByKey.clear();
  }
}
