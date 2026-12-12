// The owner's page "Nastavení" (/sprava/nastaveni): three forms, each with its own button "Uložit": the working hours of the seven days,
// the rules of booking and the contact phone. The only place with locators of this page (plan, section 2).
// Each form is a landmark with the role form and the name of its heading (aria-labelledby), so every locator is narrowed to
// its form: the button "Uložit" and the messages exist in all three (docs/test-cases/US-15-pracovni-doba.md, "Společné").
import type { Locator, Page } from '@playwright/test';
import { WEEKDAY_NAMES } from '../data/us15';
import { expect } from '../support/fixtures';
import { isSubmission } from './booking-submission';

// The labels of the fields of the rules (texts.settings in app_src/src/texts/cs.ts:273-282).
const LABEL = {
  travelPause: 'Pauza na přesun ke klientovi (0–60 minut)',
  homePause: 'Pauza mezi masážemi u nás (0–60 minut)',
  interval: 'Masáž může začínat každých',
  cutoff: 'Uzávěrka: rezervace nejpozději den předem do',
  maxDays: 'Nejdál dopředu (1–365 dní)',
  maxPerPhone: 'Nejvýš budoucích rezervací přes web na jeden telefon (1–10)',
  contactPhone: 'Telefon pro zrušení nebo změnu termínu',
} as const;

export type RulesInputs = {
  homePause?: string;
  travelPause?: string;
  maxDays?: string;
  maxPerPhone?: string;
};

export class OwnerSettingsPage {
  constructor(private readonly page: Page) {}

  // Opens the page as a new document and waits until the working hours are drawn (the page streams in).
  async open(): Promise<void> {
    await this.page.goto('/sprava/nastaveni');
    await expect(this.scheduleForm).toBeVisible();
    await expect(this.rulesForm).toBeVisible();
    await expect(this.contactForm).toBeVisible();
  }

  // --- the three forms (row 2: role form with the name of the heading) ---

  get scheduleForm(): Locator {
    return this.page.getByRole('form', { name: 'Pracovní doba', exact: true });
  }

  get rulesForm(): Locator {
    return this.page.getByRole('form', { name: 'Pravidla rezervací', exact: true });
  }

  get contactForm(): Locator {
    return this.page.getByRole('form', { name: 'Kontakt pro klienty', exact: true });
  }

  // --- the working hours ---

  // The fieldset of one day with the legend of its name; `isoWeekday` 1 = Monday ... 7 = Sunday.
  day(isoWeekday: number): Locator {
    return this.scheduleForm.getByRole('group', { name: WEEKDAY_NAMES[isoWeekday - 1], exact: true });
  }

  closedCheckbox(isoWeekday: number): Locator {
    return this.day(isoWeekday).getByRole('checkbox', { name: 'Zavřeno', exact: true });
  }

  opensAt(isoWeekday: number): Locator {
    return this.day(isoWeekday).getByLabel('Od', { exact: true });
  }

  closesAt(isoWeekday: number): Locator {
    return this.day(isoWeekday).getByLabel('Do', { exact: true });
  }

  // Row 1: the test id the application gives to the message at a wrong day.
  dayError(isoWeekday: number): Locator {
    return this.day(isoWeekday).getByTestId('day-error');
  }

  get allDayErrors(): Locator {
    return this.scheduleForm.getByTestId('day-error');
  }

  // Writes both times of a day; an empty text empties the field.
  async fillDay(isoWeekday: number, times: { from?: string; to?: string }): Promise<void> {
    if (times.from !== undefined) await this.opensAt(isoWeekday).fill(times.from);
    if (times.to !== undefined) await this.closesAt(isoWeekday).fill(times.to);
  }

  // The fields allow 5 characters; a test that sends a longer time removes the limit in this page only (the application is not changed).
  async allowLongTimes(isoWeekday: number): Promise<void> {
    await this.opensAt(isoWeekday).evaluate((field) => field.removeAttribute('maxlength'));
    await this.closesAt(isoWeekday).evaluate((field) => field.removeAttribute('maxlength'));
  }

  get scheduleSaveButton(): Locator {
    return this.scheduleForm.getByRole('button', { name: 'Uložit', exact: true });
  }

  get saveAnywayButton(): Locator {
    return this.scheduleForm.getByRole('button', { name: 'Přesto uložit', exact: true });
  }

  // "Uloženo." of the working hours (row 2: role status).
  get scheduleStatus(): Locator {
    return this.scheduleForm.getByRole('status');
  }

  // The message with an error of the working hours that has this text. The warning about bookings has the role alert too, so the
  // text picks the message of the form.
  scheduleError(text: string): Locator {
    return this.scheduleForm.getByRole('alert').filter({ hasText: text });
  }

  // The warning that lists the bookings outside the new hours (row 1: its test id).
  get affected(): Locator {
    return this.scheduleForm.getByTestId('affected');
  }

  // The line of the warning of one booking: it holds the time, the name and the phone of the client.
  affectedItem(customerName: string): Locator {
    return this.affected.getByRole('listitem').filter({ hasText: customerName });
  }

  // Clicks "Uložit" of the working hours and waits for the answer of the server to this click (the waiting starts together with
  // the click), then for the button to be usable again, which is when the form shows the answer. A message from an earlier
  // click is therefore never taken for the result.
  async saveSchedule(): Promise<void> {
    await this.send(this.scheduleSaveButton, this.scheduleSaveButton);
  }

  async saveScheduleAnyway(): Promise<void> {
    await this.send(this.saveAnywayButton, this.scheduleSaveButton);
  }

  // --- the rules ---

  get travelPause(): Locator {
    return this.rulesForm.getByLabel(LABEL.travelPause, { exact: true });
  }

  get homePause(): Locator {
    return this.rulesForm.getByLabel(LABEL.homePause, { exact: true });
  }

  get interval(): Locator {
    return this.rulesForm.getByLabel(LABEL.interval, { exact: true });
  }

  get cutoff(): Locator {
    return this.rulesForm.getByLabel(LABEL.cutoff, { exact: true });
  }

  get maxDays(): Locator {
    return this.rulesForm.getByLabel(LABEL.maxDays, { exact: true });
  }

  get maxPerPhone(): Locator {
    return this.rulesForm.getByLabel(LABEL.maxPerPhone, { exact: true });
  }

  // The sentence with an example under the cutoff (row 3: its own id).
  get cutoffExample(): Locator {
    return this.rulesForm.locator('#cutoff-example');
  }

  // The values of the options of a select, in the order of the page.
  async optionValues(select: Locator): Promise<string[]> {
    return select.getByRole('option').evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
  }

  // The select offers only valid values, so a test that sends another one adds an option to this page (the application is not
  // changed) and chooses it. The value of the select is checked afterwards, so the value that was meant is the one that is sent.
  async chooseAddedOption(select: Locator, value: string): Promise<void> {
    await select.evaluate((element, added) => {
      const option = element.ownerDocument.createElement('option');
      option.value = added;
      option.textContent = added;
      element.appendChild(option);
    }, value);
    await select.selectOption({ value });
    await expect(select).toHaveValue(value);
  }

  // Chooses one of the offered intervals by its value ("15") and the cutoff hour by its value ("0" is the option "0:00").
  async chooseInterval(minutes: string): Promise<void> {
    await this.interval.selectOption({ value: minutes });
  }

  async chooseCutoff(hour: string): Promise<void> {
    await this.cutoff.selectOption({ value: hour });
  }

  async fillRules(inputs: RulesInputs): Promise<void> {
    if (inputs.homePause !== undefined) await this.homePause.fill(inputs.homePause);
    if (inputs.travelPause !== undefined) await this.travelPause.fill(inputs.travelPause);
    if (inputs.maxDays !== undefined) await this.maxDays.fill(inputs.maxDays);
    if (inputs.maxPerPhone !== undefined) await this.maxPerPhone.fill(inputs.maxPerPhone);
  }

  get rulesSaveButton(): Locator {
    return this.rulesForm.getByRole('button', { name: 'Uložit', exact: true });
  }

  get rulesStatus(): Locator {
    return this.rulesForm.getByRole('status');
  }

  get rulesError(): Locator {
    return this.rulesForm.getByRole('alert');
  }

  async saveRules(): Promise<void> {
    await this.send(this.rulesSaveButton, this.rulesSaveButton);
  }

  // --- the contact ---

  get contactPhone(): Locator {
    return this.contactForm.getByLabel(LABEL.contactPhone, { exact: true });
  }

  get contactSaveButton(): Locator {
    return this.contactForm.getByRole('button', { name: 'Uložit', exact: true });
  }

  get contactStatus(): Locator {
    return this.contactForm.getByRole('status');
  }

  get contactError(): Locator {
    return this.contactForm.getByRole('alert');
  }

  async saveContact(): Promise<void> {
    await this.send(this.contactSaveButton, this.contactSaveButton);
  }

  private async send(click: Locator, settled: Locator): Promise<void> {
    await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), click.click()]);
    await expect(settled).toBeEnabled();
  }
}
