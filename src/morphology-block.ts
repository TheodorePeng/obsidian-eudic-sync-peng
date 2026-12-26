import { MORPHOLOGY_BLOCK_KIND } from "./constants";
import { trimBoundaryBlankLines } from "./word-body";

const FIELD_LINE = /^(Prefix:|Root:|Base:|Suffix:|Mnemonic:|e\.g\.(?:[：:])?)(?=\s|$)/;
const PLAIN_HEADWORD = /^[\p{L}\p{M}][\p{L}\p{M}'’ -]*$/u;

export function renderMorphologyBlockToMarkdown(rawBody: string): string {
  const body = trimBoundaryBlankLines(rawBody);
  const lines = body.split("\n");
  const headword = lines[0]?.trim() ?? "";
  const title = `**${MORPHOLOGY_BLOCK_KIND}**`;
  if (!headword) {
    return title;
  }

  const plainHeadword = PLAIN_HEADWORD.test(headword);
  const output = [plainHeadword ? `${title} **${headword}**` : title];
  for (const line of plainHeadword ? lines.slice(1) : lines) {
    const field = line.match(FIELD_LINE);
    if (field && output[output.length - 1] !== "") {
      output.push("");
    }
    output.push(field ? `**${field[0]}**${line.slice(field[0].length)}` : line);
  }
  return output.join("\n");
}
