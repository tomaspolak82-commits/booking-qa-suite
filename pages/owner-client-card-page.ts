// The card of one client (/sprava/klienti/<id>): contacts, history of bookings, notes and deleting (spec M-6/AK4 to AK9). Texts are from
// app_src/src/texts/cs.ts (texts.admin.clients). The list of the clients is in owner-clients-page.ts.
// Sending a form: the click and the waiting for the answer of the server action start together; the answer counts as shown when the
// button of the form is enabled again (the button is disabled while the action runs, and the message of the answer is drawn in the same
// step), so a message left from an earlier sending is never read as the new one.
import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/fixtures';
import { ActionAnswer } from './action-answer';
import { isSubmission } from './booking-submission';

export class OwnerClientCardPage {
  constructor(private readonly page: Page) {}

  async open(clientId: string): Promise<void> {
    await this.page.goto(`/sprava/klienti/${clientId}`);
    await expect(this.heading).toBeVisible();
  }

  // Row 1: name and phone at the top of the card ("Jméno · 777 123 456").
  get heading(): Locator {
    return this.page.getByTestId('client-heading').filter({ visible: true });
  }

  // A button or a link that would create a client ("Nový klient", "Založit klienta", "Přidat klienta" ...).
  get creatingControls(): Locator {
    const creating = /(založit|přidat|vytvořit|nový|nového|nová)\s.*klient/i;
    return this.page.getByRole('button', { name: creating }).or(this.page.getByRole('link', { name: creating })).filter({ visible: true });
  }

  // --- the contacts (the form "Kontakty") ---

  get contactsForm(): Locator {
    return this.page.getByRole('form', { name: 'Kontakty', exact: true });
  }

  get nameField(): Locator {
    return this.contactsForm.getByLabel('Jméno', { exact: true });
  }

  get phoneField(): Locator {
    return this.contactsForm.getByLabel('Telefon', { exact: true });
  }

  get addressField(): Locator {
    return this.contactsForm.getByLabel('Adresa', { exact: true });
  }

  get saveContactsButton(): Locator {
    return this.contactsForm.getByRole('button', { name: 'Uložit kontakty', exact: true });
  }

  // "Uloženo." and the error of the form: only the ones inside the form (Next.js has a route announcer with the role alert of its own).
  get contactsSaved(): Locator {
    return this.contactsForm.getByRole('status');
  }

  get contactsError(): Locator {
    return this.contactsForm.getByRole('alert');
  }

  // Fills the three fields; `address` left out keeps the field as it is.
  async fillContacts(values: { name?: string; phone?: string; address?: string }): Promise<void> {
    if (values.name !== undefined) await this.nameField.fill(values.name);
    if (values.phone !== undefined) await this.phoneField.fill(values.phone);
    if (values.address !== undefined) await this.addressField.fill(values.address);
  }

  async saveContacts(): Promise<ActionAnswer> {
    return this.send(this.saveContactsButton);
  }

  // The browser's own checks of the form (required, maxlength) would stop a refused value before it reaches the server, so a test that
  // sends such a value switches them off in this page only (the application is not changed). What the browser fill() would cut at
  // maxlength is then sent whole; the test reads the field back (toHaveValue) before it sends.
  async switchOffBrowserChecksOfContacts(): Promise<void> {
    await this.switchOffBrowserChecks(this.contactsForm);
  }

  // --- the history of the bookings ---

  get history(): Locator {
    return this.page.getByTestId('client-history').filter({ visible: true });
  }

  get historyItems(): Locator {
    return this.history.getByRole('listitem');
  }

  // The link "Detail" of the item of one booking; its accessible name is "Detail: <term>".
  detailLinksOf(item: Locator): Locator {
    return item.getByRole('link', { name: /^Detail: / });
  }

  // --- the notes ---

  get newNoteForm(): Locator {
    return this.page.getByRole('form', { name: 'Nová poznámka', exact: true });
  }

  get newNoteDateField(): Locator {
    return this.newNoteForm.getByLabel('Datum masáže', { exact: true });
  }

  get newNoteTextField(): Locator {
    return this.newNoteForm.getByLabel(/^Poznámka \(nejvýš/);
  }

  get addNoteButton(): Locator {
    return this.newNoteForm.getByRole('button', { name: 'Přidat poznámku', exact: true });
  }

  get newNoteError(): Locator {
    return this.newNoteForm.getByRole('alert');
  }

  get newNoteSaved(): Locator {
    return this.newNoteForm.getByRole('status');
  }

  async switchOffBrowserChecksOfNewNote(): Promise<void> {
    await this.switchOffBrowserChecks(this.newNoteForm);
  }

  async addNote(text: string): Promise<ActionAnswer> {
    await this.newNoteTextField.fill(text);
    return this.send(this.addNoteButton);
  }

  // All notes of the card, in the order the page shows them.
  get notes(): Locator {
    return this.page.getByTestId('client-note').filter({ visible: true });
  }

  // One note, found by its ID in the database: the fields of a note have the id "note-<id>-date" and "note-<id>-text", which the
  // title of the note ("Poznámka: <date>") does not give (it changes with the date).
  note(noteId: string): Locator {
    return this.notes.filter({ has: this.page.locator(`[id="note-${noteId}-text"]`) });
  }

  noteDateField(noteId: string): Locator {
    return this.note(noteId).getByLabel('Datum masáže', { exact: true });
  }

  noteTextField(noteId: string): Locator {
    return this.note(noteId).getByLabel(/^Poznámka \(nejvýš/);
  }

  saveNoteButton(noteId: string): Locator {
    return this.note(noteId).getByRole('button', { name: 'Uložit poznámku', exact: true });
  }

  deleteNoteButton(noteId: string): Locator {
    return this.note(noteId).getByRole('button', { name: 'Smazat poznámku', exact: true });
  }

  noteSaved(noteId: string): Locator {
    return this.note(noteId).getByRole('form', { name: 'Uložit poznámku', exact: true }).getByRole('status');
  }

  async saveNote(noteId: string, changes: { text?: string; date?: string }): Promise<ActionAnswer> {
    if (changes.text !== undefined) await this.noteTextField(noteId).fill(changes.text);
    if (changes.date !== undefined) await this.noteDateField(noteId).fill(changes.date);
    return this.send(this.saveNoteButton(noteId));
  }

  async deleteNote(noteId: string): Promise<ActionAnswer> {
    // The form of the deleted note disappears with the answer, so there is no button to wait for.
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), this.deleteNoteButton(noteId).click()]);
    return ActionAnswer.of(response);
  }

  // The texts of the notes in the order of the page, and their dates ("YYYY-MM-DD", the value of the date field).
  async noteTextsInOrder(): Promise<string[]> {
    return this.notes.getByLabel(/^Poznámka \(nejvýš/).evaluateAll((fields) => fields.map((field) => (field as HTMLTextAreaElement).value));
  }

  async noteDatesInOrder(): Promise<string[]> {
    return this.notes.getByLabel('Datum masáže', { exact: true }).evaluateAll((fields) => fields.map((field) => (field as HTMLInputElement).value));
  }

  // --- deleting the client ---

  get deleteForm(): Locator {
    return this.page.getByRole('form', { name: 'Smazat klienta', exact: true });
  }

  get deleteButton(): Locator {
    return this.deleteForm.getByRole('button', { name: 'Smazat klienta', exact: true });
  }

  get deleteForGoodButton(): Locator {
    return this.deleteForm.getByRole('button', { name: 'Smazat natrvalo', exact: true });
  }

  // The question after the first click: the only alert of the form (the error of an answer is a paragraph with the role alert too, so a
  // test that waits for the question gives the text it expects).
  get deleteAlert(): Locator {
    return this.deleteForm.getByRole('alert');
  }

  // First click: asks (nothing is deleted yet).
  async askToDelete(): Promise<ActionAnswer> {
    return this.send(this.deleteButton);
  }

  // Second click: "Smazat natrvalo". The answer of a deletion is a move to the list, so the page is not waited for to be enabled again.
  async confirmDelete(): Promise<ActionAnswer> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), this.deleteForGoodButton.click()]);
    return ActionAnswer.of(response);
  }

  // The same click for a race (TC-17-65 to TC-17-68): returns at once, the promise resolves with the answer when the server gives it.
  // The answer is wrapped in an object, so the async function does not wait for it.
  async startConfirmDelete(): Promise<{ answer: Promise<ActionAnswer> }> {
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    await this.deleteForGoodButton.click();
    return { answer: answered.then((response) => ActionAnswer.of(response)) };
  }

  // Fills the new note and clicks "Přidat poznámku" for a race: returns at once, the answer resolves when the server gives it.
  async startAddNote(text: string): Promise<{ answer: Promise<ActionAnswer> }> {
    await this.newNoteTextField.fill(text);
    const answered = this.page.waitForResponse((response) => isSubmission(response.request()));
    await this.addNoteButton.click();
    return { answer: answered.then((response) => ActionAnswer.of(response)) };
  }

  // The button "Smazat natrvalo" of the form now, with the fingerprint it sends (the value of the button, the card and its notes in their versions).
  async fingerprintOfConfirmation(): Promise<string> {
    const value = await this.deleteForGoodButton.getAttribute('value');
    if (value === null) throw new Error('the button "Smazat natrvalo" has no value (the fingerprint of the question)');
    return value;
  }

  // --- common ---

  // Clicks the button of a form and returns the answer of the server action once the page shows it (see the top of the file).
  private async send(button: Locator): Promise<ActionAnswer> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), button.click()]);
    const answer = await ActionAnswer.of(response);
    await expect(button).toBeEnabled();
    return answer;
  }

  private async switchOffBrowserChecks(form: Locator): Promise<void> {
    await form.evaluate((element) => {
      const formElement = element as HTMLFormElement;
      formElement.noValidate = true;
      for (const field of formElement.querySelectorAll('[maxlength]')) field.removeAttribute('maxlength');
    });
  }
}
