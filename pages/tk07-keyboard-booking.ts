// The home page of the client used with the keyboard only (TC-07-68): the keys Tab, Shift+Tab, Enter, Space and the arrows. Nothing is clicked,
// nothing gets the focus by a method of the script. The only place with these locators (plan, section 2).
import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/fixtures';

// What the focused element must be: its tag, its name or id, or the text of a button.
export type FocusTarget = { tag?: string; name?: string; id?: string; text?: string };

const MAX_TABS = 40;

export class KeyboardBooking {
  constructor(private readonly page: Page) {}

  // The element that has the focus now (the page's own pseudo-class :focus, row 5).
  get focused(): Locator {
    return this.page.locator(':focus');
  }

  private async describeFocus(): Promise<{ tag: string; name: string; id: string; text: string }> {
    return this.page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element) return { tag: '', name: '', id: '', text: '' };
      return {
        tag: element.tagName.toLowerCase(),
        name: element.getAttribute('name') ?? '',
        id: element.id,
        text: (element.textContent ?? '').trim(),
      };
    });
  }

  // Presses Tab (or Shift+Tab) until the focus is on the target; a target that is not reached in MAX_TABS presses stops the test.
  async tabTo(target: FocusTarget, backwards = false): Promise<void> {
    const seen: string[] = [];
    for (let press = 0; press < MAX_TABS; press += 1) {
      await this.page.keyboard.press(backwards ? 'Shift+Tab' : 'Tab');
      const now = await this.describeFocus();
      seen.push(`${now.tag}${now.id ? `#${now.id}` : ''}${now.name ? `[${now.name}]` : ''}`);
      const matches =
        (target.tag === undefined || now.tag === target.tag) &&
        (target.name === undefined || now.name === target.name) &&
        (target.id === undefined || now.id === target.id) &&
        (target.text === undefined || now.text === target.text);
      if (matches) return;
    }
    throw new Error(`Tab did not reach ${JSON.stringify(target)} in ${MAX_TABS} presses; it visited ${seen.join(', ')}`);
  }

  // One press of a key.
  async press(key: string): Promise<void> {
    await this.page.keyboard.press(key);
  }

  // Writes text into the field that has the focus, key by key; `replace` first selects what the field holds.
  async type(text: string, replace = false): Promise<void> {
    if (replace) await this.page.keyboard.press('Control+A');
    await this.page.keyboard.type(text);
  }

  // --- the parts of the page the keyboard reaches ---

  placeRadio(value: 'studio' | 'client_home'): Locator {
    return this.page.locator(`input[type="radio"][name="misto"][value="${value}"]`);
  }

  get daySelect(): Locator {
    return this.page.getByRole('combobox', { name: 'Den', exact: true });
  }

  // The days the select offers, in the order of the page.
  async dayValues(): Promise<string[]> {
    await expect(this.daySelect).toBeVisible();
    return this.daySelect.getByRole('option').evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
  }

  // The hidden field "date" of the booking form: the day the form sends.
  get formDate(): Locator {
    return this.page.getByRole('form', { name: 'Objednat masáž', exact: true }).locator('input[name="date"]');
  }

  // The time radio button that has the focus now: its value.
  async focusedTimeValue(): Promise<string> {
    return this.focused.inputValue();
  }
}
