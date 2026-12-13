// The owner's audit log (/sprava/audit) for the batch US-13: the filter by the type of the entry ("Typ záznamu", the button "Zobrazit") and the
// rows of the list, newest first. The only place with the locators of this page for this batch.
import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/fixtures';
import { dayPattern } from './us13-block-form';

export class AuditPage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto('/sprava/audit');
    await expect(this.showButton).toBeVisible();
  }

  // Row 2: the select by its label and the button by its name.
  get typeSelect(): Locator {
    return this.page.getByLabel('Typ záznamu', { exact: true });
  }

  get showButton(): Locator {
    return this.page.getByRole('button', { name: 'Zobrazit', exact: true });
  }

  // Chooses the type of the entry by the text the select shows and asks for the list; returns when the filtered list has replaced the open one
  // (the form is a GET form, its answer is a new document with the type in the address).
  async filterByType(action: { code: string; label: string }): Promise<void> {
    await this.typeSelect.selectOption({ label: action.label });
    await this.showButton.click();
    await expect(this.page).toHaveURL(new RegExp(`typ=${action.code.replace('.', '\\.')}`));
    await expect(this.rows.first()).toBeVisible();
  }

  // Row 1: the test id of a row of the list. The list runs from the newest entry down, so "the first row" is the newest one.
  get rows(): Locator {
    return this.page.getByTestId('audit-row');
  }

  get newestRow(): Locator {
    return this.rows.first();
  }
}

// The text a row of a block shows: "<begin or end>: <day> <time>" (audit-text.ts: "začátek: …", "konec: …").
export function auditChange(label: 'začátek' | 'konec', isoDay: string, time: string): RegExp {
  return new RegExp(`${label}:[^:]*?${dayPattern(isoDay)}\\D+${time}`);
}
