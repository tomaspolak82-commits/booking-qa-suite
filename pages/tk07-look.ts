// What the page looks like, read in the browser from the real colours of the elements (TC-07-66 and TC-07-67): every visible text with its
// colour, size and the layers of background under it, and every border of a field. The ratios are computed in the test (support/tk07-contrast.ts).
// Every colour goes through a canvas, so whatever notation the browser reports (rgb, oklch, color-mix) arrives as eight-bit values.
// The band with the photo (header[data-look="hero"]) is left out: a text over a photo has no colour to read, TC-07-93 measures it.
import type { Page } from '@playwright/test';
import { isLargeText, ratioOnLayers, type Rgba } from '../support/tk07-contrast';

type RawText = { label: string; text: string; fontPx: number; weight: number; fg: number[]; layers: number[][]; image: boolean; disabled: boolean };
type RawBorder = { label: string; width: number; style: string; colour: number[]; layers: number[][]; image: boolean };
type RawLook = { texts: RawText[]; borders: RawBorder[] };

export type TextMeasure = { label: string; text: string; fontPx: number; weight: number; large: boolean; ratio: number };
export type BorderMeasure = { label: string; width: number; ratio: number };
export type Look = {
  normal: TextMeasure[];
  large: TextMeasure[];
  borders: BorderMeasure[];
  // Disabled controls WCAG leaves out of the contrast rule: listed, not measured.
  disabled: string[];
  // Texts and borders over a background image: nothing can be computed from the colours, so the test stops on them.
  unmeasurable: string[];
};

const asRgba = (values: number[]): Rgba => [values[0], values[1], values[2], values[3]];

export async function readLook(page: Page): Promise<Look> {
  const raw: RawLook = await page.evaluate(() => {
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
    const describe = (element: Element): string => `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}`;
    const hidden = (element: Element): boolean => {
      if (!element.checkVisibility({ checkVisibilityCSS: true })) return true;
      for (let node: Element | null = element; node; node = node.parentElement) {
        const box = node.getBoundingClientRect();
        if ((box.width <= 1.5 || box.height <= 1.5) && getComputedStyle(node).overflow !== 'visible') return true;
      }
      return false;
    };
    // The layers of background from the lowest to the element: up to the first fully opaque one.
    const layersOf = (start: Element | null): { layers: number[][]; image: boolean } => {
      const layers: number[][] = [];
      let image = false;
      for (let node = start; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.backgroundImage !== 'none') image = true;
        const colour = rgba(style.backgroundColor);
        if (colour[3] > 0) layers.unshift(colour);
        if (colour[3] === 255) break;
      }
      return { layers, image };
    };
    const texts = new Map<Element, string>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = (walker.currentNode.textContent ?? '').trim();
      const element = walker.currentNode.parentElement;
      if (text === '' || !element) continue;
      if (element.closest('script, style, noscript, option, optgroup, header[data-look="hero"]')) continue;
      texts.set(element, `${texts.get(element) ?? ''} ${text}`.trim());
    }
    for (const field of Array.from(document.querySelectorAll('input:not([type="hidden"], [type="radio"], [type="checkbox"]), select, textarea'))) {
      if (field.closest('header[data-look="hero"]')) continue;
      const select = field as HTMLSelectElement;
      const value = field instanceof HTMLSelectElement ? (select.selectedOptions[0]?.textContent ?? '') : (field as HTMLInputElement).value;
      if (value.trim() !== '') texts.set(field, `[${describe(field)}] ${value.trim()}`);
    }
    const resultTexts: RawText[] = [];
    for (const [element, text] of texts) {
      if (hidden(element)) continue;
      const style = getComputedStyle(element);
      const { layers, image } = layersOf(element);
      resultTexts.push({
        label: describe(element),
        text: text.slice(0, 60),
        fontPx: parseFloat(style.fontSize),
        weight: Number(style.fontWeight),
        fg: rgba(style.color),
        layers,
        image,
        disabled: element.closest(':disabled') !== null,
      });
    }
    const borders: RawBorder[] = [];
    const bordered = 'input:not([type="hidden"], [type="radio"], [type="checkbox"]), select, textarea, fieldset, label:has(> input[name="time"])';
    for (const element of Array.from(document.querySelectorAll(bordered))) {
      if (hidden(element) || element.closest('header[data-look="hero"]')) continue;
      const style = getComputedStyle(element);
      const { layers, image } = layersOf(element.parentElement);
      borders.push({
        label: `${describe(element)} ${(element.getAttribute('name') ?? element.getAttribute('aria-label') ?? '').slice(0, 30)}`.trim(),
        width: parseFloat(style.borderTopWidth),
        style: style.borderTopStyle,
        colour: rgba(style.borderTopColor),
        layers,
        image,
      });
    }
    return { texts: resultTexts, borders };
  });

  const look: Look = { normal: [], large: [], borders: [], disabled: [], unmeasurable: [] };
  for (const item of raw.texts) {
    if (item.disabled) {
      look.disabled.push(`${item.label} "${item.text}"`);
      continue;
    }
    if (item.image) {
      look.unmeasurable.push(`${item.label} "${item.text}" lies over a background image`);
      continue;
    }
    const large = isLargeText(item.fontPx, item.weight);
    const measure: TextMeasure = {
      label: item.label,
      text: item.text,
      fontPx: item.fontPx,
      weight: item.weight,
      large,
      ratio: ratioOnLayers(asRgba(item.fg), item.layers.map(asRgba)),
    };
    (large ? look.large : look.normal).push(measure);
  }
  for (const item of raw.borders) {
    if (item.image) {
      look.unmeasurable.push(`${item.label} border lies over a background image`);
      continue;
    }
    if (item.width <= 0 || item.style === 'none') {
      look.unmeasurable.push(`${item.label} has no border (width ${item.width}, style ${item.style})`);
      continue;
    }
    look.borders.push({ label: item.label, width: item.width, ratio: ratioOnLayers(asRgba(item.colour), item.layers.map(asRgba)) });
  }
  return look;
}
