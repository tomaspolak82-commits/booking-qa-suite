// What a client can see to click, fill in or choose in the booking form and on the page around it (TC-03-73, TK-03/AK13: no puzzle,
// no pictures to choose from, no tick box "I am not a robot"). Reads the page by kind of element, not by meaning, so it also
// finds a thing the application should not have; only visible elements count, as only those are on the client's screen.
// The only place with these locators (plan, section 2). The form is the one of booking-page.ts (bookingForm).
import type { Locator, Page } from '@playwright/test';

// Everything in a form that could be filled in, clicked or looked at as a picture or a frame. `altcha-widget` is the widget of
// the check itself (display="invisible": it must not be visible).
const FORM_THINGS = 'input, select, textarea, button, a, img, svg, canvas, iframe, object, embed, video, audio, altcha-widget, [role], [tabindex]';
// A picture the client could click or choose: in a link, a button or a label, or a picture button, or a picture with its own handler.
const CLICKABLE_PICTURES = 'a img, button img, label img, [role="button"] img, [role="link"] img, input[type="image"], img[onclick], img[tabindex]';
// A tick box or a frame with foreign content anywhere on the page.
const TICK_BOXES_AND_FRAMES = 'input[type="checkbox"], [role="checkbox"], iframe, canvas';

export class BookingFormContents {
  constructor(private readonly page: Page) {}

  private get form(): Locator {
    return this.page.getByRole('form', { name: 'Objednat masáž' });
  }

  // One line for every kind of visible element in the form: the tag, for an input and a button its type, then its name and role
  // when it has them ("input[type=tel][name=phone]"). The times are one kind (a radio named "time"). Sorted, so lists compare.
  async inventory(): Promise<string[]> {
    const lines = await this.form
      .locator(FORM_THINGS)
      .filter({ visible: true })
      .evaluateAll((elements) =>
        elements.map((element) => {
          const type = element instanceof HTMLInputElement || element instanceof HTMLButtonElement ? `[type=${element.type}]` : '';
          const name = element.getAttribute('name');
          const role = element.getAttribute('role');
          return `${element.tagName.toLowerCase()}${type}${name ? `[name=${name}]` : ''}${role ? `[role=${role}]` : ''}`;
        }),
      );
    return [...new Set(lines)].sort();
  }

  // The pictures anywhere on the page that the client could click or choose (their alternative text and source), none expected.
  async clickablePictures(): Promise<string[]> {
    return this.page
      .locator(CLICKABLE_PICTURES)
      .filter({ visible: true })
      .evaluateAll((elements) => elements.map((element) => `${element.tagName.toLowerCase()} alt="${element.getAttribute('alt') ?? ''}" src="${element.getAttribute('src') ?? ''}"`));
  }

  // Tick boxes and frames with foreign content anywhere on the page, none expected.
  async tickBoxesAndFrames(): Promise<string[]> {
    return this.page
      .locator(TICK_BOXES_AND_FRAMES)
      .filter({ visible: true })
      .evaluateAll((elements) => elements.map((element) => element.tagName.toLowerCase()));
  }
}
