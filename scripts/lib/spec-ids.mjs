// Reads requirement identifiers (R-, F-, M-, N-, Z-, L-, optionally /AKn) from the
// requirement tables of the application specification.
import { readFileSync } from 'node:fs';

export const SPEC_ID_PATTERN = /[FMRNZL]-\d+(?:\/AK\d+)?/g;
const TABLE_ROW = /^\|\s*([FMRNZL]-\d+(?:\/AK\d+)?)\s*\|\s*(.*?)\s*\|/;

export function readSpecIds(specPath) {
  const text = readFileSync(specPath, 'utf8');
  const ids = new Map();
  const duplicates = [];
  for (const line of text.split(/\r?\n/)) {
    const match = TABLE_ROW.exec(line);
    if (!match) continue;
    const [, id, description] = match;
    if (ids.has(id)) duplicates.push(id);
    ids.set(id, description);
  }
  if (ids.size === 0) {
    throw new Error(`No requirement identifiers found in ${specPath}`);
  }
  return { ids, duplicates };
}
