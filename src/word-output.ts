import { MORPHOLOGY_BLOCK_KIND } from "./constants";
import { isClosingEudicBlockFenceLine, parseEudicBlockFenceLine } from "./eudic-block";
import { prepareSyncBodyMarkdown, trimBoundaryBlankLines } from "./word-body";

const ANCHOR_LINE = /^\s*\^[A-Za-z0-9][A-Za-z0-9_-]*\s*$/;
const DIVIDER_LINE = /^ {0,3}---[ \t]*$/;

export function prepareWordOutputMarkdown(markdown: string, includeMorphology: boolean): string {
  const body = prepareSyncBodyMarkdown(markdown);
  const lines = body.split("\n");
  const output: string[] = [];
  let fence: string | null = null;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    if (fence) {
      output.push(line);
      if (isClosingEudicBlockFenceLine(line, fence)) fence = null;
      continue;
    }

    const opening = parseEudicBlockFenceLine(line);
    if (opening?.kind !== MORPHOLOGY_BLOCK_KIND) {
      fence = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1] ?? null;
      output.push(line);
      continue;
    }

    let closing = index + 1;
    while (closing < lines.length && !isClosingEudicBlockFenceLine(lines[closing] ?? "", opening.fenceToken)) {
      closing += 1;
    }
    if (closing === lines.length) {
      output.push(...lines.slice(index));
      break;
    }

    if (includeMorphology) {
      output.push(...lines.slice(index, closing + 1));
    } else {
      // Remove the block's preceding divider and the blank lines between them.
      let divider = output.length - 1;
      while (divider >= 0 && !output[divider]?.trim()) divider -= 1;
      if (divider >= 0 && DIVIDER_LINE.test(output[divider] ?? "") &&
          (divider === 0 || !output[divider - 1]?.trim())) {
        output.length = divider;
        // The following section supplies its own spacing.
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

  // At this point frontmatter is already absent. A leading divider belongs to the body.
  return trimBoundaryBlankLines(output.join("\n"));
}
