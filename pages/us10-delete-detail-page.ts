// The detail of one booking in the owner's administration (/sprava/rezervace/<id>) as far as the batch US-10 "Smazání rezervace" needs it:
// the delete form in its two steps, and the other forms the batch uses as preparation (confirm, cancel with "Ruším já", the note of the
// edit form). Every action that sends a form returns the answer of the server to this click: the waiting starts together with the click, so
// the answer of an older click is never taken for it (docs/decisions.md, 2026-12-12, useActionState). The only place with these locators
// for the batch (plan, section 2). Texts are from data/us10-delete.ts (app_src/src/texts/cs.ts).
// With Cache Components Next.js keeps pages the owner came from in the document, hidden, after a client-side navigation, so every locator
// here means "the one that is visible"; the batch opens pages with a full load.
import type { Locator, Page, Request } from '@playwright/test';
import {
  DELETE_ASK_TEXT,
  DELETE_FOR_GOOD_TEXT,
  DELETE_WARNING_TEXT,
  NOT_FOUND_HEADING_TEXT,
} from '../data/us10-delete';
import { expect } from '../support/fixtures';
import { replyOfResponse, type Reply } from '../support/us12-copies';
import { isSubmission } from './booking-submission';

export type SentForm = { reply: Reply; request: Request };

export class Us10DeleteDetailPage {
  constructor(private readonly page: Page) {}

  // A full load of the detail, so every form carries the version the page shows now.
  async open(bookingId: string): Promise<void> {
    await this.page.goto(`/sprava/rezervace/${bookingId}`);
    await expect(this.detail).toBeVisible();
  }

  // The address of a booking that is gone: only loads it, the test looks at what the page shows.
  async openMissing(bookingId: string): Promise<void> {
    await this.page.goto(`/sprava/rezervace/${bookingId}`);
  }

  // Row 1: the app's own test ids.
  get detail(): Locator {
    return this.page.getByTestId('booking-detail').filter({ visible: true });
  }

  get status(): Locator {
    return this.detail.getByTestId('booking-status');
  }

  // Row 2: the title of the page of an address without a booking is a heading of level 1.
  get notFoundHeading(): Locator {
    return this.page.getByRole('heading', { name: NOT_FOUND_HEADING_TEXT, level: 1, exact: true });
  }

  // Row 2: every form of the detail is a landmark named by its heading (aria-labelledby).
  private form(name: string): Locator {
    return this.page.getByRole('form', { name, exact: true }).filter({ visible: true });
  }

  // --- the delete form ---

  get deleteButton(): Locator {
    return this.form(DELETE_ASK_TEXT).getByRole('button', { name: DELETE_ASK_TEXT, exact: true });
  }

  get deleteForGoodButton(): Locator {
    return this.form(DELETE_ASK_TEXT).getByRole('button', { name: DELETE_FOR_GOOD_TEXT, exact: true });
  }

  // The warning after the first click. Next.js has a route announcer with the role alert of its own, so the text picks the form's message.
  get deleteWarning(): Locator {
    return this.form(DELETE_ASK_TEXT).getByRole('alert').filter({ hasText: DELETE_WARNING_TEXT });
  }

  // The message of the delete form with this text (a refusal: "Rezervace se mezitím změnila ...", "Něco se pokazilo ...").
  deleteAlertWith(text: string): Locator {
    return this.form(DELETE_ASK_TEXT).getByRole('alert').filter({ hasText: text });
  }

  // The first click: deletes nothing and asks.
  async askToDelete(): Promise<Reply> {
    return (await this.send(this.deleteButton)).reply;
  }

  // The same, with the request of the click, so a test can send a copy of it.
  async askToDeleteKeepingRequest(): Promise<SentForm> {
    return this.send(this.deleteButton);
  }

  // The second click: deletes (or is refused) and the owner goes to the overview.
  async deleteForGood(): Promise<Reply> {
    return (await this.send(this.deleteForGoodButton)).reply;
  }

  // The second click whose sending is cancelled in the browser: nothing reaches the server and the request is handed over. Only the first
  // submission after the call is cancelled, later ones go on unchanged.
  async clickDeleteForGoodWithoutSending(): Promise<Request> {
    let taken = false;
    let seen: (request: Request) => void = () => undefined;
    const request = new Promise<Request>((resolve) => {
      seen = resolve;
    });
    await this.page.route('**/*', async (route) => {
      if (taken || !isSubmission(route.request())) {
        await route.fallback();
        return;
      }
      taken = true;
      seen(route.request());
      await route.abort();
    });
    await this.deleteForGoodButton.click();
    return request;
  }

  // --- the other forms, as preparation ---

  // "Potvrdit: <name>" (the name of the button is its aria-label).
  async confirm(customerName: string): Promise<Reply> {
    return (await this.send(this.page.getByRole('button', { name: `Potvrdit: ${customerName}`, exact: true }).filter({ visible: true }))).reply;
  }

  // "Zrušit rezervaci" with the reason "Ruším já".
  async cancelByOwner(): Promise<Reply> {
    const form = this.form('Zrušit rezervaci');
    await form.getByRole('radio', { name: 'Ruším já', exact: true }).check();
    return (await this.send(form.getByRole('button', { name: 'Zrušit rezervaci', exact: true }))).reply;
  }

  // Writes a new note into the edit form and clicks "Uložit změny"; every other field stays as the page shows it.
  async editNote(note: string): Promise<Reply> {
    const form = this.form('Upravit rezervaci');
    await form.getByLabel('Poznámka', { exact: true }).fill(note);
    return (await this.send(form.getByRole('button', { name: 'Uložit změny', exact: true }))).reply;
  }

  // Clicks the button and returns the answer of the server to this click and its request.
  private async send(button: Locator): Promise<SentForm> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), button.click()]);
    return { reply: await replyOfResponse(response), request: response.request() };
  }
}
