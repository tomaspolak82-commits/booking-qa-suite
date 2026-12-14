// Checks shared by the tests of TK-07 that measure the look of a page (contrast, outline of the focus). Each writes how many things it
// measured, so a measurement of nothing cannot pass as a success.
import type { Page } from '@playwright/test';
import { MIN_CLIENT_CHOICE_PX, MIN_LARGE_RATIO, MIN_NORMAL_RATIO, MIN_TARGET_PX } from '../data/tk07-texts';
import { OwnerOverviewPage } from '../pages/owner-overview-page';
import type { Look } from '../pages/tk07-look';
import type { Tk07Measure } from '../pages/tk07-measure';
import { outlineProblem, skippedAndExtra, type Walk } from '../pages/tk07-tab-walk';
import { ratioOnLayers, round2 } from './tk07-contrast';
import { expect, test } from './fixtures';
import type { OwnerData, Tk07Cards } from './tk07-fixtures';

async function note(label: string, lines: string[]): Promise<void> {
  console.log(`${label}\n  ${lines.join('\n  ')}`);
  await test.info().attach(label, { body: lines.join('\n'), contentType: 'text/plain' });
}

// Normal text (not large) of the page: every one has at least 4.5 : 1 against its background.
export async function expectNormalTextContrast(look: Look, label: string): Promise<void> {
  await note(`${label}: normal text`, [
    `measured ${look.normal.length} texts; disabled controls left out: ${look.disabled.length}`,
    ...look.normal.map((item) => `${round2(item.ratio)} : 1  ${item.label} ${item.fontPx}px/${item.weight} "${item.text}"`),
    ...look.disabled.map((item) => `left out (disabled): ${item}`),
  ]);
  expect(look.unmeasurable, `${label}: texts that cannot be measured`).toEqual([]);
  expect(look.normal.length, `${label}: no normal text was measured`).toBeGreaterThan(0);
  const weak = look.normal.filter((item) => item.ratio < MIN_NORMAL_RATIO).map((item) => `${round2(item.ratio)} : 1  ${item.label} "${item.text}"`);
  expect(weak, `${label}: normal texts under ${MIN_NORMAL_RATIO} : 1`).toEqual([]);
}

// Large text and the borders of fields and choices: at least 3 : 1.
export async function expectLargeTextAndBorders(look: Look, label: string): Promise<void> {
  await note(`${label}: large text and borders`, [
    `measured ${look.large.length} large texts and ${look.borders.length} borders`,
    ...look.large.map((item) => `${round2(item.ratio)} : 1  ${item.label} ${item.fontPx}px/${item.weight} "${item.text}"`),
    ...look.borders.map((item) => `${round2(item.ratio)} : 1  border ${item.width}px ${item.label}`),
  ]);
  expect(look.unmeasurable, `${label}: things that cannot be measured`).toEqual([]);
  expect(look.large.length, `${label}: no large text was measured`).toBeGreaterThan(0);
  expect(look.borders.length, `${label}: no border was measured`).toBeGreaterThan(0);
  const weakText = look.large.filter((item) => item.ratio < MIN_LARGE_RATIO).map((item) => `${round2(item.ratio)} : 1  ${item.label} "${item.text}"`);
  const weakBorders = look.borders.filter((item) => item.ratio < MIN_LARGE_RATIO).map((item) => `${round2(item.ratio)} : 1  ${item.label}`);
  expect(weakText, `${label}: large texts under ${MIN_LARGE_RATIO} : 1`).toEqual([]);
  expect(weakBorders, `${label}: borders under ${MIN_LARGE_RATIO} : 1`).toEqual([]);
}

// Every stop of the walk with Tab has a visible outline and none of the controls of the page was skipped.
export async function expectVisibleOutlines(walk: Walk, label: string): Promise<void> {
  await note(
    `${label}: stops of Tab`,
    walk.stops.map((stop) => `${stop.byArrow ? 'arrow' : 'Tab  '} ${stop.label}: ${stop.outlineStyle} ${stop.outlineWidth}px rgba(${stop.outline.join(',')})`),
  );
  expect(walk.stops.length, `${label}: Tab reached no control`).toBeGreaterThan(0);
  const problems = walk.stops.map(outlineProblem).filter((problem): problem is string => problem !== null);
  expect(problems, `${label}: stops without a visible outline`).toEqual([]);
  const { skipped, extra } = skippedAndExtra(walk);
  expect(skipped, `${label}: controls Tab did not reach`).toEqual([]);
  expect(extra, `${label}: stops that are no control of the list`).toEqual([]);
}

// Every stop has a visible outline, no control was skipped, and the outline has at least 3 : 1 against the background round the element.
export async function expectOutlineContrast(walk: Walk, label: string): Promise<void> {
  await expectVisibleOutlines(walk, label);
  const rows = walk.stops.map((stop) => ({ stop, ratio: ratioOnLayers(stop.outline, stop.layers) }));
  await note(`${label}: contrast of the outline`, [`stops ${rows.length}`, ...rows.map((row) => `${round2(row.ratio)} : 1  ${row.stop.label}`)]);
  expect(rows.length, `${label}: no stop was measured`).toBeGreaterThan(0);
  expect(rows.filter((row) => row.ratio < MIN_LARGE_RATIO).map((row) => `${round2(row.ratio)} : 1  ${row.stop.label}`), `${label}: outlines under 3 : 1`).toEqual([]);
}

// The page cannot be moved sideways: the content is not wider than the window (the document and the body). Writes the width of the content.
export async function expectNoSideScroll(measure: Tk07Measure, label: string): Promise<void> {
  const scroll = await measure.scroll();
  console.log(`${label}: content ${scroll.contentWidth} px (body ${scroll.bodyWidth} px), window ${scroll.windowWidth} px`);
  expect(scroll.windowWidth, `${label}: the window has a width`).toBeGreaterThan(0);
  expect(scroll.contentWidth, `${label}: the content of the page is wider than the window`).toBeLessThanOrEqual(scroll.windowWidth);
  expect(scroll.bodyWidth, `${label}: the body is wider than the window`).toBeLessThanOrEqual(scroll.windowWidth);
}

// The controls of the page are at least 24 x 24 px; on a page of the client the buttons, fields, selects and the rows of the choices are at
// least 44 px high. The list of what was measured is written, and a page with no control stops the test.
export async function expectControlSizes(measure: Tk07Measure, label: string, clientPage: boolean): Promise<void> {
  const { measured, skipped } = await measure.controls();
  const rows = measured.map((item) => `${Math.round(item.width * 10) / 10} x ${Math.round(item.height * 10) / 10}  ${item.kind}  ${item.label}`);
  await note(`${label}: controls`, [`measured ${measured.length}; not measured ${skipped.length}`, ...rows, ...skipped.map((item) => `not measured: ${item}`)]);
  expect(measured.length, `${label}: no control was measured`).toBeGreaterThan(0);
  const small = measured.filter((item) => item.width < MIN_TARGET_PX || item.height < MIN_TARGET_PX).map((item) => `${item.width} x ${item.height} ${item.label}`);
  expect(small, `${label}: controls under 24 x 24 px`).toEqual([]);
  if (!clientPage) return;
  const tall = ['button', 'input', 'select', 'textarea', 'choice-row'];
  const low = measured.filter((item) => tall.includes(item.kind) && item.height < MIN_CLIENT_CHOICE_PX).map((item) => `${item.height} px ${item.label}`);
  expect(low, `${label}: buttons, fields and choices of the client under 44 px`).toEqual([]);
}

// The owner confirms the second booking of the data with "Nový klient": a card of the card file and a record of the audit are written by the
// application. Returns the ID of the card. The page must be logged in.
export async function confirmForCardAndAudit(page: Page, data: OwnerData, cards: Tk07Cards): Promise<string> {
  cards.trackName(data.second.name);
  const overview = new OwnerOverviewPage(page);
  await overview.open('/sprava');
  await expect(overview.pendingRow(data.second.name)).toHaveCount(1);
  await overview.confirmFromBar(data.second.name);
  await expect(overview.pendingRow(data.second.name)).toHaveCount(0);
  return cards.idOf(data.second.name);
}
