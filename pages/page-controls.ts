// The buttons and links of a part of a page, as the client's accessibility tree has them (visible elements only):
// their role, accessible name and, for a link, the target. For tests that compare the whole list of controls
// (US-07/AK6), not one control. Reads the ARIA snapshot of the scope (Locator.ariaSnapshot), so a control with another
// name, or one hidden from view, is seen the way a person or a screen reader sees it.
import type { Locator, Page } from '@playwright/test';
import type { Control } from '../data/page-controls';

// "- button "Odeslat rezervaci" [disabled]" and "- link "+420 602 111 222":" (name quoted, `\"` inside).
const CONTROL_LINE = /^\s*- (button|link)(?: "((?:[^"\\]|\\.)*)")?/;
const TARGET_LINE = /^\s*- \/url: "?([^"]*)"?\s*$/;

export class PageControls {
  constructor(private readonly scope: Locator) {}

  // The whole page: its body.
  static ofPage(page: Page): PageControls {
    return new PageControls(page.locator('body'));
  }

  async list(): Promise<Control[]> {
    const snapshot = await this.scope.ariaSnapshot();
    const controls: Control[] = [];
    for (const line of snapshot.split('\n')) {
      const control = CONTROL_LINE.exec(line);
      if (control) {
        controls.push({ role: control[1] === 'link' ? 'link' : 'button', name: (control[2] ?? '').replaceAll('\\"', '"') });
        continue;
      }
      const target = TARGET_LINE.exec(line)?.[1];
      const previous = controls.at(-1);
      if (target !== undefined && previous?.role === 'link') previous.target = target;
    }
    return controls;
  }

  // Anything the client could fill in or send inside the scope: forms, fields and buttons (by element, not by role).
  get formElements(): Locator {
    return this.scope.locator('form, input, select, textarea, button');
  }
}

// One line per control, sorted, so two lists compare without regard to their order and a failure shows the difference.
export function describeControls(controls: Control[]): string[] {
  return controls.map((control) => `${control.role} "${control.name}"${control.target === undefined ? '' : ` -> ${control.target}`}`).sort();
}
