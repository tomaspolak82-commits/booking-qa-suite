// A walk through a page with the key Tab (TC-07-67, TC-07-68, TC-07-69): every stop with the outline the browser draws round it, and the
// list of the controls the page has, so the test can say that no control was skipped. Only keys are pressed; nothing is clicked or focused
// by a method of the script. A group of radio buttons (the same name) is one stop of Tab; the other choices of the group are reached with
// the arrow key, as a keyboard user does.
import type { Page } from '@playwright/test';
import type { Rgba } from '../support/tk07-contrast';

export type Stop = {
  key: string;
  label: string;
  // Reached with an arrow key inside a group of radio buttons, not with Tab.
  byArrow: boolean;
  outlineStyle: string;
  outlineWidth: number;
  outline: Rgba;
  focusVisible: boolean;
  // The layers of background round the element (the first is the lowest), for the contrast of the outline.
  layers: Rgba[];
};

export type Walk = { stops: Stop[]; expected: { key: string; label: string }[] };

const MAX_STOPS = 300;

type RawStop = {
  key: string;
  label: string;
  radioName: string | null;
  groupSize: number;
  outlineStyle: string;
  outlineWidth: number;
  outline: number[];
  focusVisible: boolean;
  layers: number[][];
};

export class TabWalk {
  constructor(private readonly page: Page) {}

  // Marks the controls of the page and returns them: visible links, buttons, fields and elements with a tabindex that are not switched off.
  private async markControls(): Promise<{ key: string; label: string }[]> {
    return this.page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      active?.blur();
      window.scrollTo(0, 0);
      const found: { key: string; label: string }[] = [];
      const selector = 'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]';
      let counter = 0;
      for (const element of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
        if (element.matches(':disabled') || (element.tabIndex < 0 && !element.matches('a[href], button, input, select, textarea'))) continue;
        if (!element.checkVisibility({ checkVisibilityCSS: true })) continue;
        const box = element.getBoundingClientRect();
        if (box.width <= 1.5 || box.height <= 1.5) continue;
        counter += 1;
        const own = element.getAttribute('aria-label') ?? element.getAttribute('name') ?? (element.textContent ?? '').trim().slice(0, 30);
        const label = `${element.tagName.toLowerCase()} ${own}`;
        element.setAttribute('data-qa-ctl', `ctl:${counter}`);
        const radio = element instanceof HTMLInputElement && element.type === 'radio';
        found.push({ key: radio ? `radio:${(element as HTMLInputElement).name}` : `ctl:${counter}`, label });
      }
      return found;
    });
  }

  // The stop the focus is on now, or null when the focus has left the page.
  private async readActive(): Promise<RawStop | null> {
    return this.page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element || element === document.body || element === document.documentElement) return null;
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('the browser gives no canvas to normalise colours with');
      const rgba = (css: string): number[] => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = '#010203';
        context.fillStyle = css;
        if (context.fillStyle === '#010203' && css.replace(/\s/g, '').toLowerCase() !== '#010203') throw new Error(`the colour ${css} is not understood by the canvas`);
        context.fillRect(0, 0, 1, 1);
        return Array.from(context.getImageData(0, 0, 1, 1).data);
      };
      const nameOf = (node: HTMLElement): string => {
        const own = node.getAttribute('aria-label') ?? node.getAttribute('name') ?? (node.textContent ?? '').trim().slice(0, 30);
        return `${node.tagName.toLowerCase()} ${own}`;
      };
      if (!element.hasAttribute('data-qa-ctl')) {
        element.setAttribute('data-qa-ctl', `extra:${element.tagName.toLowerCase()}:${Math.random().toString(36).slice(2)}`);
      }
      const radio = element instanceof HTMLInputElement && element.type === 'radio' ? element : null;
      const style = getComputedStyle(element);
      const layers: number[][] = [];
      for (let node = element.parentElement; node; node = node.parentElement) {
        const colour = rgba(getComputedStyle(node).backgroundColor);
        if (colour[3] > 0) layers.unshift(colour);
        if (colour[3] === 255) break;
      }
      const radios = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
      const group = radio ? radios.filter((other) => other.name === radio.name && other.form === radio.form) : [];
      return {
        key: radio ? `radio:${radio.name}` : (element.getAttribute('data-qa-ctl') ?? ''),
        label: `${nameOf(element)}${radio ? ` = ${radio.value}` : ''}`,
        radioName: radio ? radio.name : null,
        groupSize: group.length,
        outlineStyle: style.outlineStyle,
        outlineWidth: parseFloat(style.outlineWidth),
        outline: rgba(style.outlineColor),
        focusVisible: element.matches(':focus-visible'),
        layers,
      };
    });
  }

  private toStop(raw: RawStop, byArrow: boolean): Stop {
    return {
      key: raw.key,
      label: raw.label,
      byArrow,
      outlineStyle: raw.outlineStyle,
      outlineWidth: raw.outlineWidth,
      outline: [raw.outline[0], raw.outline[1], raw.outline[2], raw.outline[3]],
      focusVisible: raw.focusVisible,
      layers: raw.layers.map((layer): Rgba => [layer[0], layer[1], layer[2], layer[3]]),
    };
  }

  // Presses Tab until the focus comes back to the first stop or leaves the page; in every group of radio buttons it presses the arrow key
  // once less than the group has choices.
  async walk(): Promise<Walk> {
    const expected = await this.markControls();
    const stops: Stop[] = [];
    const seen = new Set<string>();
    for (let step = 0; step < MAX_STOPS; step += 1) {
      await this.page.keyboard.press('Tab');
      const raw = await this.readActive();
      if (raw === null || (stops.length > 1 && raw.key === stops[0].key)) return { stops, expected };
      // Native date/time fields have several internal Tab stops with the same activeElement.
      if (seen.has(raw.key)) continue;
      seen.add(raw.key);
      stops.push(this.toStop(raw, false));
      for (let choice = 1; choice < raw.groupSize; choice += 1) {
        await this.page.keyboard.press('ArrowDown');
        const next = await this.readActive();
        if (next === null || next.radioName !== raw.radioName) throw new Error(`the arrow key left the group of radio buttons "${raw.radioName}" at the choice ${choice}`);
        stops.push(this.toStop(next, true));
      }
    }
    throw new Error(`BLOKOVÁNO: the walk with Tab did not come back to the first stop in ${MAX_STOPS} steps`);
  }
}

// What a visible outline is: drawn (not "none"), at least 2 px wide, not transparent, and reported as :focus-visible.
export function outlineProblem(stop: Stop): string | null {
  if (stop.outlineStyle === 'none') return `${stop.label}: outline-style is none`;
  if (stop.outlineWidth < 2) return `${stop.label}: outline is ${stop.outlineWidth} px wide`;
  if (stop.outline[3] === 0) return `${stop.label}: outline is transparent`;
  if (!stop.focusVisible) return `${stop.label}: the browser does not report :focus-visible`;
  return null;
}

// The controls the page has that Tab did not reach, and the stops that are no control of the list.
export function skippedAndExtra(walk: Walk): { skipped: string[]; extra: string[] } {
  const reached = new Set(walk.stops.map((stop) => stop.key));
  const listed = new Set(walk.expected.map((control) => control.key));
  return {
    skipped: [...new Set(walk.expected.filter((control) => !reached.has(control.key)).map((control) => control.key))].map(
      (key) => `${key} ${walk.expected.find((control) => control.key === key)?.label ?? ''}`,
    ),
    extra: walk.stops.filter((stop) => !stop.byArrow && !listed.has(stop.key)).map((stop) => `${stop.key} ${stop.label}`),
  };
}
