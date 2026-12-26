import { FRONTMATTER_KEYS } from "./constants";
import { createEudicLinkId, readEudicLinkId } from "./eudic-link";
import type { ReferenceType } from "./types";

export function getReferenceType(frontmatter: Record<string, unknown>): ReferenceType | null {
  const explicitType = frontmatter[FRONTMATTER_KEYS.referenceType];
  if (explicitType !== undefined) {
    return explicitType === "block" || explicitType === "root" || explicitType === "affix" ? explicitType : null;
  }

  const legacyType = frontmatter.type;
  return legacyType === "root" || legacyType === "affix" ? legacyType : "block";
}

export function needsReferenceTypeBackfill(frontmatter: Record<string, unknown>): boolean {
  if (frontmatter[FRONTMATTER_KEYS.referenceType] !== undefined) {
    return false;
  }

  const type = getReferenceType(frontmatter);
  return type === "root" || type === "affix";
}

export function ensureReferenceProperties(frontmatter: Record<string, unknown>, fallbackLinkId?: string): string {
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

export function prependReferenceFrontmatter(markdown: string, linkId: string, type?: ReferenceType): string {
  const body = markdown.replace(/^\uFEFF/, "");
  const properties = [`${FRONTMATTER_KEYS.eudicLinkId}: ${linkId}`];
  if (type) {
    properties.push(`${FRONTMATTER_KEYS.referenceType}: ${type}`);
  }
  const frontmatter = ["---", ...properties, "---"].join("\n");
  return body.trim() ? `${frontmatter}\n\n${body}` : `${frontmatter}\n`;
}
