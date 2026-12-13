// A copy of a captured request of the owner's action without one field (TC-10-24: the second request of the deletion without the field
// "confirm"). support/us12-copies.ts can only replace the value of a field it finds; a missing field is another request, so the part of
// the body is cut out here. Same technique as support/bot-check-replay.ts for the form of the client: ActionCopy keeps its url, headers and
// body private and its constructor private, the file reads them with bracket access and builds the copy through the constructor.
import { ActionCopy } from './us12-copies';

type Parts = { url: string; headers: Record<string, string>; body: string };
type Make = new (url: string, headers: Record<string, string>, body: string) => ActionCopy;

const partsOf = (copy: ActionCopy): Parts => ({ url: copy['url'], headers: copy['headers'], body: copy['body'] });
const make = (parts: Parts): ActionCopy => new (ActionCopy as unknown as Make)(parts.url, parts.headers, parts.body);

// React names the fields "<n>_<name>" (and "_<n>_<name>"); the form's own name is what remains.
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

// A copy without the named field (the whole part of the body is left out, not only its value); exactly one such field must exist.
export function withoutFieldOf(copy: ActionCopy, name: string): ActionCopy {
  const parts = partsOf(copy);
  const cut = splitParts(parts.body);
  const found: number[] = [];
  cut.parts.forEach((part, index) => {
    const fieldName = /name="([^"]*)"/.exec(part)?.[1];
    if (fieldName !== undefined && ownName(fieldName) === name) found.push(index);
  });
  if (found.length !== 1) throw new Error(`BLOKOVÁNO: the captured body has ${found.length} fields "${name}", expected exactly 1`);
  const kept = cut.parts.filter((_, at) => at !== found[0]);
  return make({ ...parts, body: kept.map((part) => `${cut.delimiter}${part}`).join('') + cut.delimiter + cut.closing });
}
