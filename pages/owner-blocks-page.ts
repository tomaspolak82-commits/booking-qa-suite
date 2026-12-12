// The owner's page of blocked times (/sprava/blokace): adding a whole-day block and removing it. In the batch of the login
// (US-08, TC-08-13) this is only the work the owner does while logged in; the behaviour of the blocks itself belongs to other batches.
import type { Locator, Page } from '@playwright/test';
import { ActionAnswer } from './action-answer';
import { isSubmission } from './booking-submission';

// How the list writes a day (weekday, day, month, year in Czech), built here from the day the test chose, not read from the page.
const dayFormat = new Intl.DateTimeFormat('cs-CZ', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric' });

export function wholeDayLabel(isoDay: string): string {
  return `${dayFormat.format(new Date(`${isoDay}T12:00:00Z`))}, celý den`;
}

export class OwnerBlocksPage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto('/sprava/blokace');
  }

  // Row 2: fields by their labels (texts.admin.blocks.date, .wholeDay) and the button by its name (.save).
  get dateField(): Locator {
    return this.page.getByLabel('Den', { exact: true });
  }

  get wholeDayCheckbox(): Locator {
    return this.page.getByRole('checkbox', { name: 'Celý den', exact: true });
  }

  get saveButton(): Locator {
    return this.page.getByRole('button', { name: 'Zablokovat', exact: true });
  }

  // Row 6: the row of the list (row 1: the app's own test id) narrowed to the whole-day block of one day.
  rowOfWholeDay(isoDay: string): Locator {
    // Visible only: a page left by a client-side navigation stays in the DOM, hidden (Cache Components).
    return this.page.getByTestId('block-row').filter({ hasText: wholeDayLabel(isoDay) }).filter({ visible: true });
  }

  // Blocks the whole day and returns the answer of the action (the click and the waiting start together).
  async blockWholeDay(isoDay: string): Promise<ActionAnswer> {
    await this.wholeDayCheckbox.check();
    await this.dateField.fill(isoDay);
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), this.saveButton.click()]);
    return ActionAnswer.of(response);
  }

  // Removes the whole-day block of the day and returns the answer of the action.
  async removeWholeDay(isoDay: string): Promise<ActionAnswer> {
    const button = this.rowOfWholeDay(isoDay).getByRole('button', { name: 'Odstranit' });
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), button.click()]);
    return ActionAnswer.of(response);
  }
}
