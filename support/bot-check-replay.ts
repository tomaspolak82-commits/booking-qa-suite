// Changes of a captured booking request that only the batch TK-03 needs (docs/test-cases/TK-03-ochrana-proti-robotum.md, "Co chybí
// v support/"): a copy without a field, with a field moved first, and from another client address. Standalone functions, so
// support/replay.ts (used by closed batches) stays as it is. CapturedSubmission keeps its url, headers and body private and its
// constructor private; the batch reads them with bracket access and builds the copy through the constructor, which TypeScript
// allows for a class member that is only private by declaration (not a hard `#` field).
import { CapturedSubmission } from './replay';

type Parts = { url: string; headers: Record<string, string>; body: string };
type Make = new (url: string, headers: Record<string, string>, body: string) => CapturedSubmission;

const partsOf = (captured: CapturedSubmission): Parts => ({ url: captured['url'], headers: captured['headers'], body: captured['body'] });
const make = (parts: Parts): CapturedSubmission => new (CapturedSubmission as unknown as Make)(parts.url, parts.headers, parts.body);

// React names the fields "<n>_<name>" (and "_<n>_<name>"); the form's own name is what remains (as in replay.ts).
const ownName = (fieldName: string): string => fieldName.replace(/^_?\d+_/, '');

// The body cut at its delimiter: `delimiter + part` repeated, then `delimiter + closing` (closing is "--" and the line end).
function splitParts(body: string): { delimiter: string; parts: string[]; closing: string } {
  const lineEnd = body.indexOf('\n');
  const delimiter = (lineEnd < 0 ? body : body.slice(0, lineEnd)).replace(/\r$/, '');
  if (!delimiter.startsWith('--') || delimiter.length < 4) throw new Error('BLOKOVÁNO: the captured body does not begin with a multipart delimiter');
  const pieces = body.split(delimiter);
  const closing = pieces[pieces.length - 1];
  if (pieces[0] !== '' || pieces.length < 3 || !closing.startsWith('--')) throw new Error('BLOKOVÁNO: the captured body is not a multipart body that ends with its closing delimiter');
  return { delimiter, parts: pieces.slice(1, -1), closing };
}

const joinParts = (delimiter: string, parts: string[], closing: string): string => parts.map((part) => `${delimiter}${part}`).join('') + delimiter + closing;

function partIndex(parts: string[], name: string): number {
  const found: number[] = [];
  parts.forEach((part, index) => {
    const fieldName = /name="([^"]*)"/.exec(part)?.[1];
    if (fieldName !== undefined && ownName(fieldName) === name) found.push(index);
  });
  if (found.length !== 1) throw new Error(`BLOKOVÁNO: the captured body has ${found.length} fields "${name}", expected exactly 1`);
  return found[0];
}

// A copy without the named field (the whole part of the body is left out, not only its value); exactly one such field must exist.
export function withoutField(captured: CapturedSubmission, name: string): CapturedSubmission {
  const parts = partsOf(captured);
  const cut = splitParts(parts.body);
  const index = partIndex(cut.parts, name);
  return make({ ...parts, body: joinParts(cut.delimiter, cut.parts.filter((_, at) => at !== index), cut.closing) });
}

// A copy with the named field moved to the first place of the body; its value and the other fields stay as they are.
export function withFieldFirst(captured: CapturedSubmission, name: string): CapturedSubmission {
  const parts = partsOf(captured);
  const cut = splitParts(parts.body);
  const index = partIndex(cut.parts, name);
  return make({ ...parts, body: joinParts(cut.delimiter, [cut.parts[index], ...cut.parts.filter((_, at) => at !== index)], cut.closing) });
}

// A copy that comes from another client address (the first value of x-forwarded-for, which the server counts by).
export function fromAddress(captured: CapturedSubmission, clientAddress: string): CapturedSubmission {
  const parts = partsOf(captured);
  return make({ ...parts, headers: { ...parts.headers, 'x-forwarded-for': clientAddress } });
}
