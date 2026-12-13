// A captured request of the form "Smazat zrušené rezervace natrvalo" and its copies sent from outside the browser
// (docs/test-cases/US-11-hromadne-zruseni.md, "Zachycení a kopie požadavku"). The same idea as support/us12-copies.ts, with one more
// operation: a field of the body can be taken out (a copy without the confirmation). Nothing here is a locator.
import type { APIRequestContext, Request } from '@playwright/test';
import { type Answer, answerOfApi } from './us11-delete-answer';

const COMPUTED_HEADERS = new Set(['content-length', 'host', 'connection']);
// One field of a multipart body: its header line (with the name), then the value up to the next boundary.
const FIELD = /(Content-Disposition: form-data; name="([^"]*)"\r?\n\r?\n)([\s\S]*?)(\r?\n--)/g;
// React names the fields "<n>_<name>" (and "_<n>_<name>"); the form's own name is what remains.
const ownName = (fieldName: string): string => fieldName.replace(/^_?\d+_/, '');

export class DeleteCopy {
  private constructor(
    private readonly url: string,
    private readonly headers: Record<string, string>,
    private readonly body: string,
  ) {}

  // `clientAddress` is the x-forwarded-for of this test (support/fixtures.ts, extraHTTPHeaders).
  static async of(request: Request, clientAddress: string): Promise<DeleteCopy> {
    const headers: Record<string, string> = {};
    for (const [name, value] of Object.entries(await request.allHeaders())) {
      if (!COMPUTED_HEADERS.has(name)) headers[name] = value;
    }
    for (const name of ['next-action', 'content-type', 'origin']) {
      if (!headers[name]) throw new Error(`BLOKOVÁNO: the captured request has no header "${name}", its copy would not be the same request`);
    }
    headers['x-forwarded-for'] = clientAddress;
    const data = request.postDataBuffer();
    if (data === null) throw new Error('BLOKOVÁNO: the captured request has no body');
    return new DeleteCopy(request.url(), headers, data.toString('utf8'));
  }

  // The value of a field of the body, or undefined when the body does not carry it.
  fieldValue(name: string): string | undefined {
    for (const [, , fieldName, value] of this.body.matchAll(FIELD)) {
      if (ownName(fieldName) === name) return value;
    }
    return undefined;
  }

  // A copy with new values of fields the body carries. A field the body does not carry is an error, never added silently.
  withFields(values: Record<string, string>): DeleteCopy {
    let body = this.body;
    for (const [name, newValue] of Object.entries(values)) {
      let found = 0;
      body = body.replace(FIELD, (whole: string, head: string, fieldName: string, _value: string, tail: string) => {
        if (ownName(fieldName) !== name) return whole;
        found += 1;
        return `${head}${newValue}${tail}`;
      });
      if (found !== 1) throw new Error(`BLOKOVÁNO: the captured body has ${found} fields "${name}", expected exactly 1`);
    }
    return new DeleteCopy(this.url, this.headers, body);
  }

  // A copy without the whole field (its part of the multipart body is removed). A body that does not carry the field exactly once is an error.
  withoutField(name: string): DeleteCopy {
    const boundary = this.body.slice(0, this.body.indexOf('\r\n'));
    if (!boundary.startsWith('--')) throw new Error('BLOKOVÁNO: the captured body is not a multipart body');
    const parts = this.body.split(boundary);
    const kept = parts.filter((part) => {
      const named = /name="([^"]*)"/.exec(part);
      return !(named && ownName(named[1]) === name);
    });
    if (parts.length - kept.length !== 1) throw new Error(`BLOKOVÁNO: the captured body has ${parts.length - kept.length} fields "${name}", expected exactly 1`);
    return new DeleteCopy(this.url, this.headers, kept.join(boundary));
  }

  // Sent from outside the browser through the request context of the page (it carries the login). No redirect is followed.
  async send(api: APIRequestContext): Promise<Answer> {
    const response = await api.post(this.url, { headers: this.headers, data: Buffer.from(this.body, 'utf8'), maxRedirects: 0 });
    return answerOfApi(response);
  }
}
