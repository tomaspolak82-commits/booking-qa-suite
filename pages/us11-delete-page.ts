// The page "Zrušit nebo smazat rezervace" (/sprava/zrusit-dny) with its two forms: "Zrušit rezervace ve dnech" and "Smazat zrušené rezervace
// natrvalo". The fields and headings repeat on the page, so every element is looked up inside its form by the name of the form
// (aria-labelledby). The only place with these locators for the batch US-11 deletion (plan, section 2). Texts: data/us11-delete.ts.
// Every action that sends the form returns the answer of the server to this very click (the waiting starts together with the click),
// read as a structured result (support/us11-delete-answer.ts); the page is read only after it (the forms are useActionState: the message and
// the list of the last sending stay until a new answer arrives).
// Locators of the owner's pages mean "the visible one": with Cache Components a page the owner came from stays in the DOM, hidden.
import type { Locator, Page, Request } from '@playwright/test';
import { deleteTexts } from '../data/us11-delete';
import { expect } from '../support/fixtures';
import { type Answer, answerOfResponse } from '../support/us11-delete-answer';
import { isSubmission, SubmissionTraffic } from './booking-submission';

export type KeptCount = keyof typeof deleteTexts.keptHeadings;

export class DeleteRangePage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto('/sprava/zrusit-dny');
    await expect(this.deleteForm).toBeVisible();
  }

  async reload(): Promise<void> {
    await this.page.reload();
    await expect(this.deleteForm).toBeVisible();
  }

  // --- forms and fields (row 2: role form with its name, labelled fields, buttons) ---

  private get deleteForm(): Locator {
    return this.page.getByRole('form', { name: deleteTexts.deleteFormName, exact: true }).filter({ visible: true });
  }

  private get cancelForm(): Locator {
    return this.page.getByRole('form', { name: deleteTexts.cancelFormName, exact: true }).filter({ visible: true });
  }

  get firstDay(): Locator {
    return this.deleteForm.getByLabel(deleteTexts.firstDay, { exact: true });
  }

  get lastDay(): Locator {
    return this.deleteForm.getByLabel(deleteTexts.lastDay, { exact: true });
  }

  get showButton(): Locator {
    return this.deleteForm.getByRole('button', { name: deleteTexts.showButton, exact: true });
  }

  get deleteButton(): Locator {
    return this.deleteForm.getByRole('button', { name: deleteTexts.deleteButton, exact: true });
  }

  // Fills the first day and the last day ("YYYY-MM-DD"); an empty last day is the one-day choice.
  async fill(firstDay: string, lastDay = ''): Promise<void> {
    await this.firstDay.fill(firstDay);
    await this.lastDay.fill(lastDay);
  }

  async changeLastDay(lastDay: string): Promise<void> {
    await this.lastDay.fill(lastDay);
  }

  // --- the clicks, each with the answer of the server to it ---

  private async send(button: Locator): Promise<Answer> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), button.click()]);
    return answerOfResponse(response);
  }

  // "Ukázat zrušené rezervace".
  show(): Promise<Answer> {
    return this.send(this.showButton);
  }

  // "Smazat natrvalo".
  confirmDelete(): Promise<Answer> {
    return this.send(this.deleteButton);
  }

  // The same click, but the sending is cancelled before it reaches the server (nothing happens) and its request is kept for copies.
  async captureShow(): Promise<Request> {
    const cancelled = await new SubmissionTraffic(this.page).abortSubmissions();
    await this.showButton.click();
    return cancelled.request;
  }

  async captureConfirm(): Promise<Request> {
    const cancelled = await new SubmissionTraffic(this.page).abortSubmissions();
    await this.deleteButton.click();
    return cancelled.request;
  }

  // Sendings of the page go to the server again (after a capture).
  async stopCapturing(): Promise<void> {
    await this.page.unroute('**/*');
  }

  // --- what the page shows ---

  // The sentence about deleting only cancelled bookings: a paragraph inside the form of the deletion (row 4: the exact static text).
  get safetySentence(): Locator {
    return this.deleteForm.getByText(deleteTexts.safety, { exact: true });
  }

  // The element of the sentence is a plain paragraph, not an icon with a help text.
  async safetySentenceIsParagraph(): Promise<boolean> {
    return this.safetySentence.evaluate((element) => element.tagName === 'P' && !element.hasAttribute('title') && !element.hasAttribute('aria-label'));
  }

  // "Počet rezervací: N" as a paragraph of its own.
  count(count: number): Locator {
    return this.deleteForm.getByText(deleteTexts.count(count), { exact: true });
  }

  private listWith(heading: string): Locator {
    return this.deleteForm.getByTestId('affected').filter({ has: this.page.getByText(heading, { exact: true }) });
  }

  // The list of the cancelled bookings that will be deleted.
  get listToDelete(): Locator {
    return this.listWith(deleteTexts.listHeading);
  }

  // The list "Smazáno natrvalo:" after the deletion.
  get listDone(): Locator {
    return this.listWith(deleteTexts.doneHeading);
  }

  // The warning about the bookings that are not cancelled and stay (its heading depends on their count).
  keptList(count: KeptCount): Locator {
    return this.listWith(deleteTexts.keptHeadings[count]);
  }

  get keptWarnings(): Locator {
    return this.deleteForm.getByTestId('affected').filter({ has: this.page.getByText(deleteTexts.keptHint, { exact: true }) });
  }

  // The sentence "Tyto rezervace smazání nezmění." closing the warning about the bookings that are not cancelled.
  keptHint(count: KeptCount): Locator {
    return this.keptList(count).getByText(deleteTexts.keptHint, { exact: true });
  }

  // The texts of the items of a list (date and time, name, phone), in the order shown.
  itemTexts(list: Locator): Promise<string[]> {
    return list.getByRole('listitem').allInnerTexts();
  }

  get nothingMessage(): Locator {
    return this.deleteForm.getByRole('status').filter({ hasText: deleteTexts.nothing });
  }

  get unexpectedAlert(): Locator {
    return this.deleteForm.getByRole('alert').filter({ hasText: deleteTexts.unexpected });
  }

  // --- the navigation away and back ---

  private navigationLink(name: string): Locator {
    return this.page.getByRole('navigation', { name: deleteTexts.navigationName, exact: true }).filter({ visible: true }).getByRole('link', { name, exact: true });
  }

  // The owner goes to the overview and back to the page by the links of the administration.
  async leaveAndReturn(): Promise<void> {
    await this.navigationLink(deleteTexts.navigationOverview).click();
    await expect(this.page).toHaveURL(/\/sprava$/);
    await this.navigationLink(deleteTexts.navigationCancelDays).click();
    await expect(this.page).toHaveURL(/\/sprava\/zrusit-dny$/);
    await expect(this.deleteForm).toBeVisible();
  }

  // --- the form of the cancelling (TC-11-28: the owner cancels first, then deletes) ---

  // Fills the days of the form "Zrušit rezervace ve dnech" and clicks "Ukázat rezervace".
  async showToCancel(firstDay: string, lastDay = ''): Promise<Answer> {
    await this.cancelForm.getByLabel(deleteTexts.firstDay, { exact: true }).fill(firstDay);
    await this.cancelForm.getByLabel(deleteTexts.lastDay, { exact: true }).fill(lastDay);
    return this.send(this.cancelForm.getByRole('button', { name: deleteTexts.cancelShowButton, exact: true }));
  }

  // "Zrušit vše".
  cancelAll(): Promise<Answer> {
    return this.send(this.cancelForm.getByRole('button', { name: deleteTexts.cancelAllButton, exact: true }));
  }
}
