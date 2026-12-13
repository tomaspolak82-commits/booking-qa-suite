// The page /sprava/zrusit-dny, its first form "Zrušit rezervace ve dnech" (batch US-11, cancelling): the fields, "Ukázat rezervace",
// "Zrušit vše", the count, the list, the messages. The only place with these locators (plan, section 2). The second form of the page
// ("Smazat zrušené rezervace natrvalo") has the same fields, so everything here is narrowed to the first form by its name.
// Every click that sends the form returns the answer of the server to that very click (the waiting starts together with the click): the form
// keeps the list and the message of the previous answer until a new one comes (useActionState), so what the page shows is read only after it
// (docs/test-cases/US-11-hromadne-zruseni.md, "Čekání na odpověď"). Texts are in data/us11-cancel.ts.
import type { Locator, Page, Request } from '@playwright/test';
import { cancelTexts } from '../data/us11-cancel';
import { CancelReply } from '../support/us11-cancel-reply';
import { expect } from '../support/fixtures';
import { isSubmission, SubmissionTraffic } from './booking-submission';

export class CancelRangePage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto(cancelTexts.path);
    await expect(this.showButton).toBeVisible();
  }

  // Row 2: the form by its name (the heading it is labelled by), fields by their labels, buttons by their names.
  get form(): Locator {
    return this.page.getByRole('form', { name: cancelTexts.formName, exact: true }).filter({ visible: true });
  }

  get firstDayField(): Locator {
    return this.form.getByLabel(cancelTexts.firstDay, { exact: true });
  }

  get lastDayField(): Locator {
    return this.form.getByLabel(cancelTexts.lastDay, { exact: true });
  }

  get showButton(): Locator {
    return this.form.getByRole('button', { name: cancelTexts.show, exact: true });
  }

  get cancelAllButton(): Locator {
    return this.form.getByRole('button', { name: cancelTexts.cancelAll, exact: true });
  }

  // Row 1: the app's own test id of the list; its lines are list items "<day and time>–<end>, <name>, <phone>" (affected-bookings.tsx).
  get list(): Locator {
    return this.form.getByTestId('affected');
  }

  get lines(): Locator {
    return this.list.getByRole('listitem');
  }

  // The line of the list that carries this name (a unique name of the test).
  lineOf(customerName: string): Locator {
    return this.lines.filter({ hasText: customerName });
  }

  // The count paragraph "Počet rezervací: N" (before the list when asking, under the heading of the list after the cancelling).
  count(count: number): Locator {
    return this.form.getByText(cancelTexts.count(count), { exact: true });
  }

  // The heading of the list after the cancelling: "Rezervace jsou zrušené. Ozvěte se prosím těmto klientům:".
  get doneHeading(): Locator {
    return this.form.getByText(cancelTexts.doneHeading, { exact: true });
  }

  // The sentence "V těchto dnech není žádná čekající ani potvrzená rezervace." (a paragraph with the role status).
  get nothing(): Locator {
    return this.form.getByRole('status');
  }

  // The message of an error: the paragraph with the role alert. The list has the role alert too, so a paragraph is picked by its tag (row 5).
  get errorMessage(): Locator {
    return this.form.locator('p[role="alert"]');
  }

  // Fills the days (the last one stays empty for one day) and clicks "Ukázat rezervace".
  async show(firstDay: string, lastDay = ''): Promise<CancelReply> {
    await this.firstDayField.fill(firstDay);
    await this.lastDayField.fill(lastDay);
    return this.send(this.showButton);
  }

  // Clicks "Zrušit vše" (the fingerprint of the list goes with it).
  async cancelAll(): Promise<CancelReply> {
    return this.send(this.cancelAllButton);
  }

  // Clicks "Zrušit vše", cancels the sending before it reaches the server and hands over its request (nothing is cancelled).
  async captureCancelAll(): Promise<Request> {
    const held = await new SubmissionTraffic(this.page).abortSubmissions();
    await this.cancelAllButton.click();
    return held.request;
  }

  // The button is disabled while the action runs and enabled again when the answer is on the page, so the next fill never meets
  // fields that the page is about to replace with the values of the answer.
  private async send(button: Locator): Promise<CancelReply> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), button.click()]);
    const reply = await CancelReply.of(response);
    await expect(this.showButton).toBeEnabled();
    return reply;
  }

  // --- leaving the page and coming back (TC-11-01): by the links of the navigation, as the owner does ---

  private get navigation(): Locator {
    return this.page.getByRole('navigation', { name: cancelTexts.navLabel, exact: true }).filter({ visible: true });
  }

  async leaveAndComeBack(): Promise<void> {
    await this.navigation.getByRole('link', { name: cancelTexts.navOverview, exact: true }).click();
    await expect(this.page).toHaveURL(/\/sprava$/);
    await this.navigation.getByRole('link', { name: cancelTexts.navCancelRange, exact: true }).click();
    await expect(this.page).toHaveURL(/\/sprava\/zrusit-dny$/);
    await expect(this.showButton).toBeVisible();
  }
}
