// Checks of the overview shared by several test cases of the batch US-09 (they hold ordinary `expect`, no locators).
import { type StatusColours, textDiffersFromBackground } from '../pages/owner-overview-page';
import { expect } from './fixtures';

export type StatusFacts = { text: string; visible: boolean; colours: StatusColours };

const pairOf = (colours: StatusColours): string => `${colours.background} | ${colours.text}`;

// The three states have three different colour pairs (effective background and text colour), each label is visible, has text and
// is not written in the colour of its own background. The specification names no colour, so nothing more is asked
// (docs/test-cases/US-09-prehled-rezervaci.md, "Lokátory").
export function expectStatusesTold(facts: { pending: StatusFacts; confirmed: StatusFacts; cancelled: StatusFacts }, where: string): void {
  for (const [state, fact] of Object.entries(facts)) {
    expect(fact.visible, `${where}: the label of ${state} is visible`).toBe(true);
    expect(fact.text, `${where}: the label of ${state} has text`).not.toBe('');
    expect(textDiffersFromBackground(fact.colours), `${where}: the text of the label of ${state} is in the colour of its own background`).toBe(true);
  }
  const pairs = new Set([pairOf(facts.pending.colours), pairOf(facts.confirmed.colours), pairOf(facts.cancelled.colours)]);
  expect(pairs.size, `${where}: three states need three different colour pairs, got: ${[...pairs].join(' / ')}`).toBe(3);
}
