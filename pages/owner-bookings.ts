// The owner's pages for bookings under /sprava: the login, the detail of a booking with its edit form (M-3) and the form
// "Zapsat rezervaci" (M-4). Used by the batch US-06 only to prepare data through the owner's own forms (what the owner writes
// and edits does not count to the limit per phone); the behaviour of these pages is tested by US-08, US-09, US-12.
// The only place with locators for these pages (plan, section 2). Texts are from app_src/src/texts/cs.ts.
import type { Locator, Page } from '@playwright/test';
import { ActionAnswer, SESSION_COOKIE_NAME } from './action-answer';
import { isSubmission } from './booking-submission';

// The labels of the place in the owner's form (texts.admin.places).
export type OwnerPlaceLabel = 'u nás' | 'u klienta';

export type OwnerBookingValues = {
  serviceName: string;
  place: OwnerPlaceLabel;
  isoDay: string;
  // Prague "HH:MM".
  time: string;
  name: string;
  phone: string;
  address?: string;
};

export class OwnerBookings {
  constructor(private readonly page: Page) {}

  // --- the login (the form appears on /sprava while nobody is logged in) ---

  // Logs in with the password and returns the value of the cookie of the session, so the test can register it for the cleanup
  // (fixture testOwner). A browser that does not keep the cookie is the environment (a Secure cookie over http://127.0.0.1).
  async logIn(password: string): Promise<string> {
    await this.page.goto('/sprava');
    await this.page.getByLabel('Heslo', { exact: true }).fill(password);
    await this.page.getByRole('button', { name: 'Přihlásit', exact: true }).click();
    await this.navigation.waitFor();
    const cookie = (await this.page.context().cookies()).find((stored) => stored.name === SESSION_COOKIE_NAME);
    if (!cookie) throw new Error(`BLOKOVÁNO: the browser does not keep the cookie ${SESSION_COOKIE_NAME} of the login`);
    return cookie.value;
  }

  // The links between the owner's pages: shown only after the login.
  get navigation(): Locator {
    return this.page.getByRole('navigation', { name: 'Správa', exact: true });
  }

  // --- the detail of a booking and its edit form ---

  async openDetail(bookingId: string): Promise<void> {
    await this.page.goto(`/sprava/rezervace/${bookingId}`);
    await this.editForm.waitFor();
  }

  get editForm(): Locator {
    return this.page.getByRole('form', { name: 'Upravit rezervaci', exact: true });
  }

  async changeNote(note: string): Promise<void> {
    await this.editForm.getByLabel('Poznámka', { exact: true }).fill(note);
  }

  async changePhone(phone: string): Promise<void> {
    await this.editForm.getByLabel('Telefon', { exact: true }).fill(phone);
  }

  // Clicks "Uložit změny" and returns the answer of the server action as text (the state "saved" is in it as `"status":"saved"`).
  // The edit form is drawn again after the save, so a message in the page would be gone before it could be read.
  async saveChanges(): Promise<ActionAnswer> {
    return this.clickAndReadAnswer(this.editForm.getByRole('button', { name: 'Uložit změny', exact: true }));
  }

  // --- the form "Zapsat rezervaci" ---

  async openManualForm(): Promise<void> {
    await this.page.goto('/sprava/rezervace/nova');
    await this.manualForm.waitFor();
  }

  get manualForm(): Locator {
    return this.page.getByRole('form', { name: 'Zapsat rezervaci', exact: true });
  }

  async fillManualForm(values: OwnerBookingValues): Promise<void> {
    const form = this.manualForm;
    await form.getByLabel('Služba', { exact: true }).selectOption({ label: values.serviceName });
    await form.getByRole('radio', { name: values.place, exact: true }).check();
    await form.getByLabel('Den', { exact: true }).fill(values.isoDay);
    await form.getByLabel('Čas (po 5 minutách)', { exact: true }).fill(values.time);
    await form.getByLabel('Jméno', { exact: true }).fill(values.name);
    await form.getByLabel('Telefon', { exact: true }).fill(values.phone);
    if (values.address !== undefined) await form.getByLabel('Adresa', { exact: true }).fill(values.address);
  }

  // Clicks "Zapsat rezervaci" and returns the answer of the server action as text. A saved booking ends with a move to its
  // detail (waitForSavedBooking), so its answer is the page of the detail, not a state.
  async submitManualForm(): Promise<ActionAnswer> {
    return this.clickAndReadAnswer(this.manualForm.getByRole('button', { name: 'Zapsat rezervaci', exact: true }));
  }

  // The sentence with which the form asks for the client of the card file when a card with the same phone or name exists
  // (texts.admin.client.suggestedHeading, M-6/AK6).
  get clientChoiceAlert(): Locator {
    return this.manualForm.getByRole('alert').filter({ hasText: 'V kartotéce je klient se stejným telefonem nebo jménem' });
  }

  // Chooses "Nový klient" in the choice of the client (the value of the option is "new").
  async chooseNewClient(): Promise<void> {
    await this.manualForm.getByLabel('Klient', { exact: true }).selectOption({ value: 'new' });
  }

  // Waits until the saved booking is open in its detail and returns its ID (from the address).
  async waitForSavedBooking(): Promise<string> {
    await this.page.waitForURL(/\/sprava\/rezervace\/[0-9a-f-]{36}$/);
    const id = /\/sprava\/rezervace\/([0-9a-f-]{36})$/.exec(this.page.url())?.[1];
    if (id === undefined) throw new Error(`the address ${this.page.url()} holds no ID of a booking`);
    return id;
  }

  private async clickAndReadAnswer(button: Locator): Promise<ActionAnswer> {
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    await button.click();
    return ActionAnswer.of(await answered);
  }
}
