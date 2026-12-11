// Everything the browser got from the application while a test used the home page (batch US-02-pracovni-doba-a-soukromi,
// "Co všechno prohlížeč dostane"): the document as the server sent it, the data for React inside it, the rendered page, the
// data of components the server gives for the same address (request with the header RSC: 1) and the body of every response
// of the application. Nothing here is a locator: it reads traffic and the page as a whole.
import type { APIRequestContext, Page, Response } from '@playwright/test';
import { reactDataIn } from '../support/exposure';
import type { Content } from '../support/exposure';

export type Received = { url: string; status: number; contentType: string; isDocument: boolean; text: string };

export class PageContents {
  private readonly pending: Promise<Received>[] = [];
  private readonly origin: string;

  constructor(
    private readonly page: Page,
    private readonly request: APIRequestContext,
    appUrl: string | undefined,
  ) {
    if (!appUrl) throw new Error('BLOKOVÁNO: the base URL of the application is not set');
    this.origin = new URL(appUrl).origin;
  }

  // Starts collecting the responses of the application. Call it before the page is opened.
  start(): void {
    this.page.on('response', (response: Response) => {
      if (new URL(response.url()).origin === this.origin) this.pending.push(this.read(response));
    });
  }

  private async read(response: Response): Promise<Received> {
    const request = response.request();
    const status = response.status();
    // A redirect has no body to read; every other body is read to the end.
    const text = status >= 300 && status < 400 ? '' : (await response.body()).toString('utf8');
    return {
      url: response.url(),
      status,
      contentType: response.headers()['content-type'] ?? '',
      // The page has no frames of its own, so a navigation request for a document is the page's own document.
      isDocument: request.isNavigationRequest() && request.resourceType() === 'document',
      text,
    };
  }

  // What the browser got, once the page has loaded and every body has been read: the four contents every test of privacy
  // must search (`mandatory`) and, in `all`, those and the body of every response of the application.
  async contents(): Promise<{ mandatory: Content[]; all: Content[]; documentUrl: string }> {
    await this.page.waitForLoadState('load');
    const received = await Promise.all(this.pending);
    const documents = received.filter((item) => item.isDocument && item.status === 200 && item.contentType.includes('text/html'));
    const document = documents.at(-1);
    if (!document) throw new Error('BLOKOVÁNO: the page received no HTML document');
    const rendered = await this.page.content();
    const components = await this.componentData(this.page.url());
    const mandatory: Content[] = [
      { name: 'HTML document', text: document.text },
      { name: 'data for React in the document', text: reactDataIn(document.text) },
      { name: 'rendered page', text: rendered },
      { name: 'data of components (RSC: 1)', text: components },
    ];
    const others = received.map((item) => ({ name: `response ${item.status} ${new URL(item.url).pathname}${new URL(item.url).search}`, text: item.text }));
    return { mandatory, all: [...mandatory, ...others], documentUrl: document.url };
  }

  // The same GET request as the page's own, with the header RSC: 1: the server answers with the data of components only.
  // Any other type of answer means the server did not give them, and a search in it would prove nothing.
  private async componentData(url: string): Promise<string> {
    const response = await this.request.get(url, { headers: { RSC: '1' } });
    const type = response.headers()['content-type'] ?? '';
    if (!response.ok() || !type.startsWith('text/x-component')) {
      throw new Error(`BLOKOVÁNO: the request with RSC: 1 got ${response.status()} ${type}, not the data of components`);
    }
    return response.text();
  }
}
