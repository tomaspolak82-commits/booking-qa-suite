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

  // --- the choice in two steps (batch US-02-pracovni-doba-a-soukromi, TC-02-58, TC-02-59: the days are looked at before one is chosen) ---

  async choosePlaceAndService(place: PlaceLabel, serviceName: string): Promise<void> {
    await this.page.getByRole('radio', { name: place, exact: true }).check();
    await this.page.getByRole('combobox', { name: 'Služba', exact: true }).selectOption({ label: serviceName });
  }

  // Chooses the day and asks for the times (the place and the service are already chosen); returns when the answer page has
  // replaced the open one, like showOffer.
  async showOfferForDay(isoDay: string): Promise<void> {
    await this.page.evaluate(() => {
      document.documentElement.dataset.qaOffer = 'old';
    });
    await this.daySelect.selectOption({ value: isoDay });
    await this.page.getByRole('button', { name: 'Zobrazit volné časy' }).click();
    // The root element of the document without the mark: CSS on a tag, no role or label exists for the document (row 5).
    await this.page.locator('html:not([data-qa-offer])').waitFor({ state: 'attached' });
  }

  // --- the choice of the day (the select "Den") ---

  get daySelect(): Locator {
    return this.page.getByRole('combobox', { name: 'Den', exact: true });
  }

  // The days the select offers, as their values ("YYYY-MM-DD"), in the order of the page.
  async dayValues(): Promise<string[]> {
    await this.daySelect.waitFor();
    return this.daySelect.getByRole('option').evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
  }

  // The day the select shows as chosen ("YYYY-MM-DD").
  async selectedDay(): Promise<string> {
    return this.daySelect.inputValue();
  }

  // Opens the home page with the service and the day in the address and no place (a link the client could follow): the page asks
  // for the place and shows no times.
  async openWithoutPlace(serviceId: string, isoDay: string): Promise<void> {
    await this.page.goto(`/?sluzba=${serviceId}&den=${isoDay}`);
  }

  // Opens the home page with place "U nás", the service and the day in the address (a link the client could follow). A day the
  // page does not offer is replaced by the first offered day (app_src/src/modules/bookings/api.ts:144).
  async openStudioOffer(serviceId: string, isoDay: string): Promise<void> {
    await this.page.goto(`/?misto=studio&sluzba=${serviceId}&den=${isoDay}`);
  }

  // The hidden field "date" of the booking form: the day the form sends (booking-form.tsx:74). Found by its name (row 3).
  get formDateField(): Locator {
    return this.page.getByRole('form', { name: 'Objednat masáž' }).locator('input[name="date"]');
  }

  // The sentence that asks for the place while none is chosen (texts.booking.choosePlace).
  choosePlaceSentence(text: string): Locator {
    return this.page.getByText(text, { exact: true });
  }

  // --- a day without a free time ---

  // The sentence the form is replaced with when a day has no free time (texts.booking.noFreeTime).
  noFreeTimeSentence(text: string): Locator {
    return this.page.getByText(text, { exact: true });
  }

  // What follows the choice of place, service and day in the booking section: the elements after the GET form, each as its
  // tag and trimmed text ("p" with the sentence when nothing can be booked). The GET form is the one the select "Den" is in.
  async partAfterTheChoice(): Promise<{ tag: string; text: string }[]> {
    await this.daySelect.waitFor();
    return this.daySelect.evaluate((select) => {
      const following: { tag: string; text: string }[] = [];
      for (let element = select.closest('form')?.nextElementSibling ?? null; element; element = element.nextElementSibling) {
        following.push({ tag: element.tagName.toLowerCase(), text: (element.textContent ?? '').trim() });
      }
      return following;
    });
  }

  // --- no reason for a day without a free time (AK10: "bez důvodu") ---

  // The whole booking section: the heading "Objednat masáž" and everything under it (section with aria-labelledby = role region).
  bookingSection(headingText: string): Locator {
    return this.page.getByRole('region', { name: headingText, exact: true });
  }

  // The words of `words` (any letter case) that the text of the whole booking section, or the label of one of the days of the
  // select "Den", contains: one readable line per place. An empty list means no reason is given anywhere in the section.
  // A section without its heading or a select without days is BLOKOVÁNO: a search there would prove nothing.
  async reasonWordsInSection(headingText: string, words: readonly string[]): Promise<string[]> {
    const section = this.bookingSection(headingText);
    await section.waitFor();
    const sectionText = (await section.textContent()) ?? '';
    if (!sectionText.includes(headingText)) throw new Error(`BLOKOVÁNO: the text of the booking section lacks its heading "${headingText}", a search there proves nothing`);
    await this.daySelect.waitFor();
    const dayLabels = await this.daySelect.getByRole('option').evaluateAll((options) => options.map((option) => (option.textContent ?? '').trim()));
    if (dayLabels.length === 0) throw new Error('BLOKOVÁNO: the select "Den" has no days, a search in the labels proves nothing');
    const found: string[] = [];
    for (const word of words) {
      const lower = word.toLowerCase();
      const at = sectionText.toLowerCase().indexOf(lower);
      if (at >= 0) found.push(`booking section: "${word}" at ${at}: …${JSON.stringify(sectionText.slice(Math.max(0, at - 40), at + 60))}…`);
      for (const label of dayLabels) if (label.toLowerCase().includes(lower)) found.push(`label of a day: "${word}" in ${JSON.stringify(label)}`);
    }
    return found;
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
