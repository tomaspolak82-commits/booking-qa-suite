// A captured server action request of the owner (the cancellation from the detail) and its copies sent from outside the browser
// (docs/test-cases/US-10-potvrzeni-a-zruseni.md, "Zachycení a opakování požadavku"; the same idea as support/us16-copies.ts, which cannot
// take a field out). A copy keeps the URL, all headers (next-action, origin, content-type with its boundary, the cookie of the login) and
// the body; it may replace the value of a field or leave a field out. A field the body does not carry is an error, never added silently.
// Nothing here is a locator: it works on the request, not on the page.
import type { APIRequestContext, Request } from '@playwright/test';
import type { ActionReply } from './us16-copies';

const COMPUTED_HEADERS = new Set(['content-length', 'host', 'connection']);
// One field of a multipart body: its header line (with the name), then the value up to the next boundary.
const FIELD = /(Content-Disposition: form-data; name="([^"]*)"\r?\n\r?\n)([\s\S]*?)(\r?\n--)/g;
const ownName = (fieldName: string): string => fieldName.replace(/^_?\d+_/, '');

export class Us10ConfirmCopy {
  private constructor(
    private readonly url: string,
    private readonly headers: Record<string, string>,
    private readonly body: string,
  ) {}

  // `clientAddress` is the x-forwarded-for of this test (testOwner.address): the copy comes from the same address as the original.
  static async of(request: Request, clientAddress: string): Promise<Us10ConfirmCopy> {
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
    return new Us10ConfirmCopy(request.url(), headers, data.toString('utf8'));
  }

  // The value of a field of the form, or undefined when the body does not carry it.
  fieldValue(name: string): string | undefined {
    for (const [, , fieldName, value] of this.body.matchAll(FIELD)) {
      if (ownName(fieldName) === name) return value;
    }
    return undefined;
  }

  // A copy with new values of fields the body carries (exactly one field of each name).
  withFields(values: Record<string, string>): Us10ConfirmCopy {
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
    return new Us10ConfirmCopy(this.url, this.headers, body);
  }

  // A copy without one field: the whole part of the multipart body (its boundary line, header and value) is taken out.
  withoutField(name: string): Us10ConfirmCopy {
    const boundary = /boundary=(.+)$/.exec(this.headers['content-type'])?.[1];
    if (boundary === undefined) throw new Error('BLOKOVÁNO: the content type of the captured request has no boundary');
    const delimiter = `--${boundary}`;
    const parts = this.body.split(delimiter);
    const kept = parts.filter((part) => {
      const own = /^\r?\nContent-Disposition: form-data; name="([^"]*)"/.exec(part);
      return !(own !== null && ownName(own[1]) === name);
    });
    if (parts.length - kept.length !== 1) throw new Error(`BLOKOVÁNO: the captured body has ${parts.length - kept.length} fields "${name}", expected exactly 1`);
    return new Us10ConfirmCopy(this.url, this.headers, kept.join(delimiter));
  }

  // Sent from outside the browser through the request context of the page (it carries the login). No redirect is followed.
  async send(api: APIRequestContext): Promise<ActionReply> {
    const response = await api.post(this.url, { headers: this.headers, data: Buffer.from(this.body, 'utf8'), maxRedirects: 0 });
    const redirect = response.headers()['x-action-redirect']?.split(';')[0];
    return { httpStatus: response.status(), redirect, text: (await response.body()).toString('utf8') };
  }
}
