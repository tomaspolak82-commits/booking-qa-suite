// The offer part of the booking section on the home page ("/"): choosing place, service and day (a GET form).
// The only place with locators for this part (plan, section 2). Texts are from app_src/src/texts/cs.ts.
import type { Locator, Page } from '@playwright/test';

export type PlaceLabel = 'U nás' | 'U vás doma (přijedeme za vámi)';

export class BookingOffer {
  constructor(private readonly page: Page) {}

  // --- choosing place, service and day (GET form, no label of its own, so reached through its fields) ---

  async chooseOffer(place: PlaceLabel, serviceName: string, isoDay: string): Promise<void> {
    // Radio with the place name: role + name (row 2). The name "U nás" is unique among radios of the page (times are "09:00").
    await this.page.getByRole('radio', { name: place, exact: true }).check();
    await this.page.getByRole('combobox', { name: 'Služba', exact: true }).selectOption({ label: serviceName });
    await this.page.getByRole('combobox', { name: 'Den', exact: true }).selectOption({ value: isoDay });
    await this.page.getByRole('button', { name: 'Zobrazit volné časy' }).click();
  }

  // Like chooseOffer, and returns only when the answer page has replaced the one that was open. "Zobrazit volné časy" is
  // a GET form, so the answer is a new document, also when the address stays the same (the same offer asked twice after the
  // data changed). The old document is marked first; the new one has no mark. The wait is for that state, not for time.
  async showOffer(place: PlaceLabel, serviceName: string, isoDay: string): Promise<void> {
    await this.page.evaluate(() => {
      document.documentElement.dataset.qaOffer = 'old';
    });
    await this.chooseOffer(place, serviceName, isoDay);
    // The root element of the document without the mark: CSS on a tag, no role or label exists for the document (row 5).
    await this.page.locator('html:not([data-qa-offer])').waitFor({ state: 'attached' });
  }

  // --- the offered times (the group "Čas" of the booking form, a radio with the time as its name) ---

  get timeGroup(): Locator {
    return this.page.getByRole('group', { name: 'Čas', exact: true });
  }

  get timeOptions(): Locator {
    return this.timeGroup.getByRole('radio');
  }

  timeOption(time: string): Locator {
    return this.timeGroup.getByRole('radio', { name: time, exact: true });
  }

  // The times on offer now, in the order of the page ("09:00", "09:30" ...). Waits until the group of times is on the page,
  // which is when the offer has been rendered; reads the trimmed text of the label of every radio, which is what the client
  // sees (AK1: "zobrazí se"), not the value attribute. A radio without a label is not replaced by its value or by an empty
  // string: it appears as "<bez popisku: VALUE>", so the comparison with the expected times fails visibly.
  async offeredTimes(): Promise<string[]> {
    await this.timeGroup.waitFor();
    return this.timeOptions.evaluateAll((radios) =>
      radios.map((radio) => {
        const input = radio as HTMLInputElement;
        const text = Array.from(input.labels ?? [])
          .map((label) => (label.textContent ?? '').trim())
          .join(' ')
          .trim();
        return text === '' ? `<bez popisku: ${input.value}>` : text;
      }),
    );
  }

  async chooseTime(time: string): Promise<void> {
    await this.timeOption(time).check();
  }

  // Adds a radio with this time to the group of times and nothing else, so a time the application did not offer travels
  // with the form (batch US-02-nabidka-a-obsazenost, "Podvržený čas"). Only the page in the browser of the test changes,
  // like in addHiddenAddress of booking-page.ts; the radio looks like the form's own (a label with the time).
  async addTimeOption(time: string): Promise<void> {
    await this.timeGroup.evaluate((group, value) => {
      const label = group.ownerDocument.createElement('label');
      const input = group.ownerDocument.createElement('input');
      input.type = 'radio';
      input.name = 'time';
      input.value = value;
      label.append(input, ` ${value}`);
      group.appendChild(label);
    }, time);
  }
}
