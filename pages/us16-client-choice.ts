// The choice of the client of the card file (app_src/src/app/sprava/client-select.tsx): a select with the groups "Stejný telefon nebo jméno" and
// "Ostatní klienti" (optgroup) and the options "Vyberte klienta" (disabled), "Nový klient" and one option per client. The text of an option is its
// attribute `label` ("<name> · <phone>"), not its content, so the options are read as DOM properties of the select, not by accessible name.
// The select is found by the owner's pages (bar, detail, manual form) with row 2 of the locator order (role combobox with a name, label).
import type { Locator } from '@playwright/test';

export type ChoiceOption = { group: string | null; label: string; value: string; disabled: boolean };

export class ClientChoice {
  constructor(readonly select: Locator) {}

  // Every option in the order of the page, with the label of its group (null for an option outside a group).
  async options(): Promise<ChoiceOption[]> {
    return this.select.evaluate((element) =>
      Array.from((element as HTMLSelectElement).options).map((option) => ({
        group: option.parentElement instanceof HTMLOptGroupElement ? option.parentElement.label : null,
        label: option.label,
        value: option.value,
        disabled: option.disabled,
      })),
    );
  }

  async labels(): Promise<string[]> {
    return (await this.options()).map((option) => option.label);
  }

  // The labels of one group, in the order of the page.
  async labelsOfGroup(group: string): Promise<string[]> {
    return (await this.options()).filter((option) => option.group === group).map((option) => option.label);
  }

  // The label of the chosen option, or undefined when nothing is chosen (the select shows the placeholder "Vyberte klienta" or has no option).
  async chosenLabel(): Promise<string | undefined> {
    const chosen = await this.select.evaluate((element) => {
      const select = element as HTMLSelectElement;
      const option = select.selectedOptions.item(0);
      return option ? { label: option.label, value: option.value, disabled: option.disabled } : null;
    });
    if (chosen === null || chosen.disabled || chosen.value === '') return undefined;
    return chosen.label;
  }

  // The label of the option that is selected even when it is the placeholder (for the check that the prompt "Vyberte klienta" is shown).
  async shownLabel(): Promise<string> {
    return this.select.evaluate((element) => (element as HTMLSelectElement).selectedOptions.item(0)?.label ?? '');
  }

  // The browser's own check of the field (it is `required`): false while the placeholder is selected.
  async isValid(): Promise<boolean> {
    return this.select.evaluate((element) => (element as HTMLSelectElement).checkValidity());
  }

  async choose(label: string): Promise<void> {
    await this.select.selectOption({ label });
  }

  async chooseValue(value: string): Promise<void> {
    await this.select.selectOption({ value });
  }

  // The form of the select, with the checks of the browser switched off (the application is not changed): a request the browser would
  // stop (an empty choice) goes to the server.
  async switchOffBrowserChecksOfForm(): Promise<void> {
    await this.select.evaluate((element) => {
      const form = element.closest('form');
      if (form === null) throw new Error('the choice of the client is not in a form');
      form.noValidate = true;
    });
  }
}
