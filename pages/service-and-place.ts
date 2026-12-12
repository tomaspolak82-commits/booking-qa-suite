// The choice of the service and the place on the home page ("/"): the list of services, the group of places, the selects
// "Služba" and "Den" and the sentence of a page without services (batch US-01). The only place with these locators (plan, section 2).
// Texts are from data/service-place-data.ts (app_src/src/texts/cs.ts).
import type { Locator, Page } from '@playwright/test';
import { NO_SERVICES_TEXT, PLACE_QUESTION } from '../data/service-place-data';

export class ServiceAndPlace {
  constructor(private readonly page: Page) {}

  // Opens the home page with the given parameters of the address (a link the client could follow): misto, sluzba, den.
  async openWith(parameters: Record<string, string>): Promise<void> {
    const query = new URLSearchParams(parameters).toString();
    await this.page.goto(query === '' ? '/' : `/?${query}`);
  }

  // --- the list of services ---

  // The cards of the offered services (data-testid="service", row 1).
  get serviceCards(): Locator {
    return this.page.getByTestId('service');
  }

  // The name of the first card of the list: "the first offered service" is the wording of the scenario (TC-01-12).
  async firstOfferedServiceName(): Promise<string> {
    const heading = this.serviceCards.first().getByRole('heading', { level: 3 });
    await heading.waitFor();
    return (await heading.innerText()).trim();
  }

  // --- the choice of the place ---

  // The fieldset with the legend "Kde masáž proběhne" (role group, row 2).
  get placeGroup(): Locator {
    return this.page.getByRole('group', { name: PLACE_QUESTION, exact: true });
  }

  placeRadio(label: string): Locator {
    return this.placeGroup.getByRole('radio', { name: label, exact: true });
  }

  get chosenPlaceRadios(): Locator {
    return this.placeGroup.getByRole('radio', { checked: true });
  }

  // The labels of the choices of the place, as the client reads them (trimmed text of the label), in the order of the page.
  async placeLabels(): Promise<string[]> {
    await this.placeGroup.waitFor();
    return this.placeGroup.getByRole('radio').evaluateAll((radios) =>
      radios.map((radio) =>
        Array.from((radio as HTMLInputElement).labels ?? [])
          .map((label) => (label.textContent ?? '').trim())
          .join(' ')
          .trim(),
      ),
    );
  }

  // Any radio of the page: a place or a time.
  get anyRadio(): Locator {
    return this.page.getByRole('radio');
  }

  // --- the selects ---

  get serviceSelect(): Locator {
    return this.page.getByRole('combobox', { name: 'Služba', exact: true });
  }

  serviceOption(name: string): Locator {
    return this.serviceSelect.getByRole('option', { name, exact: true });
  }

  get daySelect(): Locator {
    return this.page.getByRole('combobox', { name: 'Den', exact: true });
  }

  // --- what appears only with a place chosen or with a service on offer ---

  // The sentence of a page without any offered service.
  get noServicesSentence(): Locator {
    return this.page.getByText(NO_SERVICES_TEXT, { exact: true });
  }

  get bookingForm(): Locator {
    return this.page.getByRole('form', { name: 'Objednat masáž', exact: true });
  }

  get timeGroup(): Locator {
    return this.page.getByRole('group', { name: 'Čas', exact: true });
  }

  get submitButton(): Locator {
    return this.page.getByRole('button', { name: 'Odeslat rezervaci', exact: true });
  }

  get showTimesButton(): Locator {
    return this.page.getByRole('button', { name: 'Zobrazit volné časy', exact: true });
  }
}
