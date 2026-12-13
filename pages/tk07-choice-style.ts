// How a choice (a radio button with its label row) looks: checked or not, the weight of its text, the width of the border of its label.
// TC-07-77: a chosen place and a chosen time differ from the others by shape or weight, not only by colour.
import type { Locator, Page } from '@playwright/test';

// The radio button of a place by its label (the exact label of the form).
export const placeRadio = (page: Page, label: string): Locator => page.getByRole('radio', { name: label, exact: true });

export type ChoiceStyle = { checked: boolean; fontWeight: number; borderWidth: number };

export async function choiceStyle(radio: Locator): Promise<ChoiceStyle> {
  return radio.evaluate((element) => {
    const input = element as HTMLInputElement;
    const label = input.labels?.[0];
    if (!label) throw new Error(`the radio button ${input.name}=${input.value} has no label`);
    const style = getComputedStyle(label);
    return { checked: input.checked, fontWeight: Number(style.fontWeight), borderWidth: parseFloat(style.borderTopWidth) };
  });
}
