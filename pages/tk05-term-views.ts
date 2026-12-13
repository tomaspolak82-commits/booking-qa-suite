// The places where the batch TK-05 reads a booking's term: the detail, the audit entry of the creation, the overview of a day (rendered
// and as the server answers it) and the time zone of the browser. The confirmation of the client and the rows of the overview are
// in booking-confirmation.ts and owner-overview-page.ts. The only place with these locators (plan, section 2).
import type { Locator, Page } from '@playwright/test';
import { czechDatePattern, type CalendarDay } from '../support/dates';
import { expect } from '../support/fixtures';
import { bookingRowTexts } from '../support/tk05-overview-html';
import { OwnerOverviewPage } from './owner-overview-page';

export class TermViews {
  constructor(private readonly page: Page) {}

  // The time zone the browser of the test really runs in (zone name and offset from UTC in minutes, 300 or 240 for New York).
  async browserTimeZone(): Promise<{ zone: string; offsetMinutes: number }> {
    return this.page.evaluate(() => ({ zone: Intl.DateTimeFormat().resolvedOptions().timeZone, offsetMinutes: new Date().getTimezoneOffset() }));
  }

  // Proves the term in a value: the day as the confirmation writes it and exactly these times (no other time anywhere in it).
  async expectTerm(value: Locator, day: CalendarDay, times: string[]): Promise<void> {
    await expect(value).toHaveText(czechDatePattern(day));
    expect((await value.innerText()).match(/\d{2}:\d{2}/g)).toEqual(times);
  }

  // --- the overview of a day, drawn ---

  // Opens the overview of one day with a full load (HTTP 200) and waits until exactly that day is drawn.
  async openOverview(isoDay: string): Promise<OwnerOverviewPage> {
    const overview = new OwnerOverviewPage(this.page);
    expect(await overview.open(`/sprava?pohled=den&den=${isoDay}`)).toBe(200);
    await overview.expectDays([isoDay]);
    return overview;
  }

  // --- the overview of a day, as the server answers it (TC-05-68, TC-05-69): the owner's cookie, no page drawn ---

  // The texts of the rows of the day that belong to this client name; the answer must be HTTP 200.
  async overviewRowTexts(isoDay: string, customerName: string): Promise<string[]> {
    const response = await this.page.context().request.get(`/sprava?pohled=den&den=${isoDay}`);
    expect(response.status()).toBe(200);
    return bookingRowTexts(await response.text(), customerName);
  }

  // --- the detail of a booking (/sprava/rezervace/<id>) ---

  // Row 1 and row 5: the app's test id of the list, the value after the term "Termín" (a dd next to its dt).
  get detailTerm(): Locator {
    return this.page.getByTestId('booking-detail').filter({ visible: true }).locator('dt:text-is("Termín") + dd');
  }

  // --- the audit log of one booking (/sprava/audit?rezervace=<id>) ---

  async openAudit(bookingId: string): Promise<void> {
    const response = await this.page.goto(`/sprava/audit?rezervace=${bookingId}`);
    expect(response?.status()).toBe(200);
  }

  // Row 1 and row 2: the app's test id of a log row, narrowed by the text of its action.
  get createdEntry(): Locator {
    return this.page.getByTestId('audit-row').filter({ hasText: 'Nová rezervace' });
  }

  // The line "začátek: <day> <time>" of the entry; the column "Kdy" (the moment of writing) is not read.
  get createdStart(): Locator {
    return this.createdEntry.getByRole('listitem').filter({ hasText: /^začátek:/ });
  }
}
