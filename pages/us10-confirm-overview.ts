// The overview of one day (/sprava?pohled=den&den=<D>) as the batch US-10 uses it: the bar "Čeká na potvrzení", the row of a booking with
// its status and the button "Potvrdit: <name>" in the bar and in the row. The locators are those of pages/owner-overview-page.ts (US-09),
// used here unchanged; this class only adds the click on the button with the answer of the server action of that click.
// The overview sends a plain form without a message (app_src/src/app/actions.ts:99-110), so the answer carries no state: the result is read
// from the database and from the page.
import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/fixtures';
import { ActionAnswer } from './action-answer';
import { isSubmission } from './booking-submission';
import { OwnerOverviewPage } from './owner-overview-page';

export class Us10ConfirmOverview {
  private readonly overview: OwnerOverviewPage;

  constructor(private readonly page: Page) {
    this.overview = new OwnerOverviewPage(page);
  }

  // Opens the day with a full load and waits until the section of the day is drawn.
  async openDay(isoDay: string): Promise<void> {
    await this.overview.open(`/sprava?pohled=den&den=${isoDay}`);
    await expect(this.overview.day(isoDay)).toBeVisible();
  }

  // The row of a booking in the bar "Čeká na potvrzení".
  pendingRow(customerName: string): Locator {
    return this.overview.pendingRow(customerName);
  }

  // The row of a booking in the shown day.
  dayRow(isoDay: string, customerName: string): Locator {
    return this.overview.bookingRowIn(isoDay, customerName);
  }

  dayStatus(isoDay: string, customerName: string): Locator {
    return this.dayRow(isoDay, customerName).getByTestId('booking-status');
  }

  // "Potvrdit: <name>" in the row of the day (not the one of the bar).
  confirmInDay(customerName: string): Locator {
    return this.overview.confirmInDay(customerName);
  }

  // Clicks "Potvrdit" in the row of the day and returns the answer of the server to this click.
  async confirmInDayRow(customerName: string): Promise<ActionAnswer> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), this.confirmInDay(customerName).click()]);
    return ActionAnswer.of(response);
  }

  // The same click for a race: returns at once, the promise resolves with the answer of the server when it comes.
  async startConfirmInDayRow(customerName: string): Promise<{ answer: Promise<ActionAnswer> }> {
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    await this.confirmInDay(customerName).click();
    return { answer: answered.then((response) => ActionAnswer.of(response)) };
  }
}
