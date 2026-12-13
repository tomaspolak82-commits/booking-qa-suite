// Measurements of TK-07 made in the browser: the sideways scroll of a page, the size of the text, the size of the controls, a text that is
// cut off or lies over another, and the label of every field. Each method only reads (the labels check clicks the labels); the test decides.
// The only place with these selectors (plan, section 2).
import type { Page } from '@playwright/test';

export type Scroll = { windowWidth: number; contentWidth: number; bodyWidth: number };

// Text of the page doubled: the base size 112.5 % becomes 225 % (36 px instead of 18 px); everything in the app is in rem, so the text and the
// controls grow like with the setting "font size" of a browser. The style is put in before every load of a page (TC-07-72, TC-07-73).
export async function doubleTheText(page: Page): Promise<void> {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = 'html { font-size: 225%; }';
      document.head.appendChild(style);
    });
  });
}

export class Tk07Measure {
  constructor(private readonly page: Page) {}

  // The width of the content against the width of the window (a page that can be moved sideways has the content wider).
  async scroll(): Promise<Scroll> {
    return this.page.evaluate(() => ({
      windowWidth: window.innerWidth,
      contentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
    }));
  }

  // The font size in px of the body and of every visible text element of the kinds the test case names; the smallest one with its element.
  async fontSizes(): Promise<{ base: number; smallest: { size: number; label: string }; count: number; sizes: string[] }> {
    return this.page.evaluate(() => {
      const found: { size: number; label: string }[] = [];
      const selector = 'p, label, legend, input:not([type="hidden"], [type="radio"], [type="checkbox"]), select, textarea, button, li, dd, dt, td, th, small, a';
      for (const element of Array.from(document.querySelectorAll(selector))) {
        if (!element.checkVisibility({ checkVisibilityCSS: true })) continue;
        const box = element.getBoundingClientRect();
        if (box.width <= 1.5 || box.height <= 1.5) continue;
        const text = (element.textContent ?? '').trim() || (element as HTMLInputElement).value || '';
        if (text === '' && !(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement)) continue;
        found.push({ size: parseFloat(getComputedStyle(element).fontSize), label: `${element.tagName.toLowerCase()} ${text.slice(0, 25)}` });
      }
      const smallest = found.reduce((least, item) => (item.size < least.size ? item : least), { size: Number.POSITIVE_INFINITY, label: '' });
      const sizes = [...new Set(found.map((item) => `${item.size}px`))];
      return { base: parseFloat(getComputedStyle(document.body).fontSize), smallest, count: found.length, sizes };
    });
  }

  // Every visible control with its size. `choices` are the rows of a radio button or a checkbox (the label round it), which are bigger than the
  // little circle. The region of the audit list has a tabindex only for the keyboard; it is listed as an exception, not measured.
  async controls(): Promise<{ measured: { label: string; kind: string; width: number; height: number }[]; skipped: string[] }> {
    return this.page.evaluate(() => {
      const measured: { label: string; kind: string; width: number; height: number }[] = [];
      const skipped: string[] = [];
      const selector = 'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [tabindex]';
      const nameOf = (element: Element): string => {
        const own = element.getAttribute('aria-label') ?? element.getAttribute('name') ?? (element.textContent ?? '').trim().slice(0, 30);
        return `${element.tagName.toLowerCase()} ${own}`;
      };
      for (const element of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
        if (element.getAttribute('tabindex') === '-1' && !element.matches('input, button, select, textarea, a')) continue;
        const visible = element.checkVisibility({ checkVisibilityCSS: true });
        const box = element.getBoundingClientRect();
        if (!visible || box.width === 0 || box.height === 0) {
          skipped.push(`${nameOf(element)}: not visible`);
          continue;
        }
        if (element.matches('[role="region"][tabindex]')) {
          skipped.push(`${nameOf(element)}: area of a list that scrolls, the tabindex is only for the keyboard (${Math.round(box.width)} x ${Math.round(box.height)})`);
          continue;
        }
        const radioOrBox = element instanceof HTMLInputElement && (element.type === 'radio' || element.type === 'checkbox');
        measured.push({ label: nameOf(element), kind: radioOrBox ? 'choice-input' : element.tagName.toLowerCase(), width: box.width, height: box.height });
        if (radioOrBox) {
          const label = (element as HTMLInputElement).labels?.[0];
          const row = label?.getBoundingClientRect();
          if (label && row) measured.push({ label: `row of ${nameOf(element)} = ${(element as HTMLInputElement).value}`, kind: 'choice-row', width: row.width, height: row.height });
        }
      }
      return { measured, skipped };
    });
  }

  // A text that is cut off (a box that hides what is outside it and holds a text longer than the box) and texts that lie over each other
  // (the lines of two elements that are not one inside the other). Boxes of 2 px and less (text only for a screen reader) are left out.
  async textProblems(): Promise<{ cutOff: string[]; overlapping: string[]; texts: number }> {
    return this.page.evaluate(() => {
      const cutOff: string[] = [];
      const nameOf = (element: Element): string => `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}`;
      for (const element of Array.from(document.querySelectorAll<HTMLElement>('body *'))) {
        const style = getComputedStyle(element);
        const hides = ['hidden', 'clip'].includes(style.overflowX) || ['hidden', 'clip'].includes(style.overflowY);
        if (!hides || !element.checkVisibility({ checkVisibilityCSS: true })) continue;
        if (element.clientWidth <= 2 || element.clientHeight <= 2) continue;
        if ((element.textContent ?? '').trim() === '') continue;
        if (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1) {
          cutOff.push(`${nameOf(element)}: content ${element.scrollWidth} x ${element.scrollHeight}, box ${element.clientWidth} x ${element.clientHeight}`);
        }
      }
      const lines: { element: Element; rect: DOMRect }[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const element = node.parentElement;
        if (!element || (node.textContent ?? '').trim() === '') continue;
        if (element.closest('script, style, noscript, option') || !element.checkVisibility({ checkVisibilityCSS: true })) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of Array.from(range.getClientRects())) {
          if (rect.width > 2 && rect.height > 2) lines.push({ element, rect });
        }
      }
      const overlapping: string[] = [];
      for (let i = 0; i < lines.length; i += 1) {
        for (let j = i + 1; j < lines.length; j += 1) {
          const a = lines[i];
          const b = lines[j];
          if (a.element === b.element || a.element.contains(b.element) || b.element.contains(a.element)) continue;
          const width = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
          const height = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
          if (width > 2 && height > 2) overlapping.push(`${nameOf(a.element)} over ${nameOf(b.element)} (${Math.round(width)} x ${Math.round(height)} px)`);
        }
      }
      return { cutOff, overlapping, texts: lines.length };
    });
  }

  // The label of every field (input of any type but hidden, select, textarea): the text of the visible label tied to the field, and what
  // a click on that label does (the field gets the focus, or the choice is made). The label is clicked as the browser does it for a click.
  async fieldLabels(): Promise<{ label: string; type: string; labelText: string; labelVisible: boolean; reacted: boolean }[]> {
    return this.page.evaluate(() => {
      const result: { label: string; type: string; labelText: string; labelVisible: boolean; reacted: boolean }[] = [];
      const fields = Array.from(document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input:not([type="hidden"]), select, textarea'));
      for (const field of fields) {
        if (!field.checkVisibility({ checkVisibilityCSS: true })) continue;
        const box = field.getBoundingClientRect();
        if (box.width <= 1.5 || box.height <= 1.5) continue;
        const type = field instanceof HTMLInputElement ? field.type : field.tagName.toLowerCase();
        const label = field.labels?.[0];
        const labelText = (label?.textContent ?? '').trim();
        const labelVisible = label ? label.checkVisibility({ checkVisibilityCSS: true }) && label.getBoundingClientRect().width > 1.5 : false;
        let reacted = false;
        if (label && labelVisible) {
          const before = field instanceof HTMLInputElement ? field.checked : false;
          label.click();
          const choice = field instanceof HTMLInputElement && (field.type === 'radio' || field.type === 'checkbox');
          reacted = choice ? (field as HTMLInputElement).checked !== before || (field as HTMLInputElement).checked : document.activeElement === field;
        }
        result.push({ label: `${field.tagName.toLowerCase()}[${type}] ${field.name || field.id}`, type, labelText, labelVisible, reacted });
      }
      return result;
    });
  }
}
