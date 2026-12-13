// The owner's page "Nastavení" for the batch TK-06: the existing page object (pages/owner-settings-page.ts) and the error of the
// working hours form, which that class has only for a known text. Each form is a landmark with its own name, so every locator is
// narrowed to its form (row 2 of the order).
import type { Locator, Page } from '@playwright/test';
import { OwnerSettingsPage } from './owner-settings-page';

export class Tk06SettingsPage {
  readonly base: OwnerSettingsPage;

  constructor(page: Page) {
    this.base = new OwnerSettingsPage(page);
  }

  // Any alert of the working hours form: the error of a failed save (the warning about bookings is an alert too).
  get scheduleAlert(): Locator {
    return this.base.scheduleForm.getByRole('alert');
  }
}
