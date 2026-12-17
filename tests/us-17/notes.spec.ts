// US-17 AK12 to AK16: the notes on the card: the date of a new note (today in Prague), the limits of the text, no link to a booking, editing,
// deleting and the order newest first. The audit of the notes is in note-audit.spec.ts.
// Test cases: docs/test-cases/US-17-poznamky-a-smazani-klienta.md (TC-17-51 to TC-17-58).
import { clientTexts } from '../../data/client-texts';
import { OwnerBookingDetailPage } from '../../pages/owner-booking-detail-page';
import { OwnerClientCardPage } from '../../pages/owner-client-card-page';
import { expect, test } from '../../support/client-fixtures';
import { textOfLength } from '../../support/client-text';
import { dayFromToday, pragueInstant } from '../../support/dates';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';

// TC-17-51
// US-17/AK12: Když majitelka začne přidávat poznámku, pak je datum masáže předvyplněné dnešním dnem. (zdroj: M-6/AK5)
test(
  'the date of a new note is today',
  { tag: ['@US-17', '@US-17/AK12', '@M-6/AK5', '@TC-17-51'] },
  async ({ page, ownerPassword, testOwner, serverClock, clientCards }) => {
    // Arrange: a client; the owner logs in first and the server's clock is set after it (the login is judged by the database's clock),
    // to today's noon in Prague
    const client = await clientCards.create();
    await signInOwner(page, ownerPassword, testOwner);
    const today = dayFromToday(0).iso;
    await serverClock.set(pragueInstant(today, '12:00'));

    // Act
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);

    // Assert: the day computed in the test in the time zone of Prague
    await expect(card.newNoteDateField).toHaveValue(today);
  },
);

// TC-17-52
// US-17/AK12: Když majitelka začne přidávat poznámku, pak je datum masáže předvyplněné dnešním dnem. (zdroj: M-6/AK5)
test(
  'half an hour after midnight in Prague the date of a new note is the new day',
  { tag: ['@US-17', '@US-17/AK12', '@M-6/AK5', '@TC-17-52'] },
  async ({ page, ownerPassword, testOwner, serverClock, clientCards }) => {
    // Arrange: the first of January after today, 00:30 in Prague (winter time), which is 23:30 UTC of the day before; the server runs
    // in UTC, so a day taken from the server's local time would be the 31st of December
    const client = await clientCards.create();
    await signInOwner(page, ownerPassword, testOwner);
    const year = dayFromToday(0).year + 1;
    await serverClock.set(new Date(Date.UTC(year - 1, 11, 31, 23, 30)));

    // Act
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);

    // Assert: the day that is now in Prague, not the day before
    await expect(card.newNoteDateField).toHaveValue(`${year}-01-01`);
  },
);

// TC-17-53
// US-17/AK13, US-17/AK14: poznámka o 2 000 znacích se uloží (AK13); poznámka o 1 znaku se uloží (AK14). (zdroj: M-6/AK5)
test(
  'a note of 2000 characters and a note of one character are saved',
  { tag: ['@US-17', '@US-17/AK13', '@US-17/AK14', '@M-6/AK5', '@TC-17-53'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client without notes
    const client = await clientCards.create();
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    const today = dayFromToday(0).iso;
    const long = textOfLength(uniqueName('QA Poznamka'), 2000);

    // Step 2: 2 000 characters on one line
    await card.addNote(long);
    await expect(card.newNoteSaved).toHaveText(clientTexts.saved);
    await expect(card.newNoteTextField).toHaveValue('');
    expect((await clientCards.notes(client.id)).map((note) => note.text)).toEqual([long]);

    // Step 3: one character
    await card.addNote('Z');
    await expect(card.newNoteSaved).toHaveText(clientTexts.saved);
    await expect(card.notes).toHaveCount(2);

    // Assert: two notes in the database, the first with exactly 2 000 characters, the second with one; both dated today; both on the card
    const stored = await clientCards.notes(client.id);
    expect(stored).toHaveLength(2);
    const storedLong = stored.find((note) => note.text === long);
    const storedShort = stored.find((note) => note.text === 'Z');
    expect(storedLong?.text).toHaveLength(2000);
    expect(storedShort?.text).toHaveLength(1);
    for (const note of stored) {
      expect(note.noteDate).toBe(today);
      await expect(card.noteDateField(note.id)).toHaveValue(today);
    }
    if (!storedLong || !storedShort) throw new Error('the notes of the test are not in the database');
    await expect(card.noteTextField(storedLong.id)).toHaveValue(long);
    await expect(card.noteTextField(storedShort.id)).toHaveValue('Z');
  },
);

// TC-17-54
// US-17/AK13: poznámka o 2 001 znacích nebo prázdná se neuloží. (zdroj: M-6/AK5)
test(
  'a note of 2001 characters, a note of spaces and an empty note are not saved',
  { tag: ['@US-17', '@US-17/AK13', '@M-6/AK5', '@TC-17-54'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client without notes
    const client = await clientCards.create();
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);

    // The three texts: too long, spaces only, nothing. The browser's own checks (the limit of the field, "required") are switched
    // off, so the refusal comes from the application, whose error is INVALID_INPUT (not "Něco se pokazilo" of the database).
    const tooLong = textOfLength(uniqueName('QA Poznamka'), 2001);
    for (const text of [tooLong, '   ', '']) {
      await card.switchOffBrowserChecksOfNewNote();
      await card.newNoteTextField.fill(text);
      await expect(card.newNoteTextField).toHaveValue(text);
      await card.addNote(text);
      await expect(card.newNoteError, `the answer to a note of ${text.length} characters`).toHaveText(clientTexts.errors.invalidInput);
      expect(await clientCards.noteCount(client.id), `notes after a note of ${text.length} characters`).toBe(0);
    }
  },
);

// TC-17-55
// US-17/AK15: Když majitelka přidá poznámku, pak se uloží bez vazby na rezervaci. (zdroj: M-6/AK5)
test(
  'a note belongs to the client, not to a booking',
  { tag: ['@US-17', '@US-17/AK15', '@M-6/AK5', '@TC-17-55'] },
  async ({ page, ownerPassword, testOwner, testServices, clientCards }) => {
    // Arrange: a client with one confirmed booking and no notes
    const service = await testServices.create({ name: uniqueName('QA Poznamka sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
    const client = await clientCards.create();
    const booking = await clientCards.addBooking({ service, clientId: client.id, isoDay: dayFromToday(250).iso, from: '10:00', to: '11:00', status: 'confirmed' });
    const bookingBefore = await clientCards.bookingState(booking.id);
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    await expect(card.historyItems).toHaveCount(1);
    const historyBefore = await card.historyItems.allTextContents();

    // Act: a note with a unique text
    const text = uniqueName('QA Poznamka text');
    await card.addNote(text);

    // Assert 1: the note is on the card, the history of the bookings is as before
    await expect(card.newNoteSaved).toHaveText(clientTexts.saved);
    const stored = await clientCards.notes(client.id);
    expect(stored).toHaveLength(1);
    await expect(card.noteTextField(stored[0].id)).toHaveValue(text);
    await expect(card.historyItems).toHaveCount(1);
    expect(await card.historyItems.allTextContents()).toEqual(historyBefore);

    // Assert 2: the database: the note belongs to the client and the table has no column that would link it to a booking; the booking is as before
    expect(stored[0].text).toBe(text);
    expect([...(await clientCards.noteColumns())].sort()).toEqual(['client_id', 'created_at', 'id', 'note_date', 'text', 'version']);
    expect(await clientCards.bookingState(booking.id)).toEqual(bookingBefore);

    // Assert 3: the detail of the booking does not show the text anywhere
    const detail = new OwnerBookingDetailPage(page);
    await detail.open(booking.id);
    await expect(detail.status).toHaveText(clientTexts.status.confirmed);
    await expect(detail.wholePage).not.toContainText(text);
  },
);

// TC-17-56
// US-17/AK16: Když majitelka poznámku upraví nebo smaže, pak se změna na kartě projeví. (zdroj: M-6/AK5)
test(
  'editing a note shows the new text and date on the card',
  { tag: ['@US-17', '@US-17/AK16', '@M-6/AK5', '@TC-17-56'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with one note dated a week ago
    const client = await clientCards.create();
    const oldText = uniqueName('QA Stara poznamka');
    const noteId = await clientCards.addNote(client.id, { noteDate: dayFromToday(-7).iso, text: oldText });
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    const newText = uniqueName('QA Nova poznamka');
    const yesterday = dayFromToday(-1).iso;

    // Act: the new text and yesterday's date, one click on "Uložit poznámku"
    await card.saveNote(noteId, { text: newText, date: yesterday });

    // Assert: the message, then the card opened again shows the new text and date and not the old ones
    await expect(card.noteSaved(noteId)).toHaveText(clientTexts.saved);
    await card.open(client.id);
    await expect(card.notes).toHaveCount(1);
    await expect(card.noteTextField(noteId)).toHaveValue(newText);
    await expect(card.noteDateField(noteId)).toHaveValue(yesterday);
    expect(await clientCards.notes(client.id)).toMatchObject([{ id: noteId, text: newText, noteDate: yesterday }]);
  },
);

// TC-17-57
// US-17/AK16: Když majitelka poznámku upraví nebo smaže, pak se změna na kartě projeví. (zdroj: M-6/AK5)
test(
  'deleting a note removes it from the card and leaves the other one',
  { tag: ['@US-17', '@US-17/AK16', '@M-6/AK5', '@TC-17-57'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with two notes with different texts; the newer one is the first on the card
    const client = await clientCards.create();
    const firstText = uniqueName('QA Prvni poznamka');
    const secondText = uniqueName('QA Druha poznamka');
    const firstId = await clientCards.addNote(client.id, { noteDate: dayFromToday(-10).iso, text: firstText });
    const secondId = await clientCards.addNote(client.id, { noteDate: dayFromToday(-20).iso, text: secondText });
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    await expect(card.notes).toHaveCount(2);
    await expect.poll(() => card.noteTextsInOrder()).toEqual([firstText, secondText]);

    // Act: "Smazat poznámku" of the first note
    await card.deleteNote(firstId);

    // Assert 1: it disappears from the card; the owner stays on the card and the other note is on it (an empty or another page does not pass)
    await expect(card.notes).toHaveCount(1);
    await expect(card.note(firstId)).toHaveCount(0);
    await expect(card.noteTextField(secondId)).toHaveValue(secondText);
    await expect(card.heading).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/sprava/klienti/${client.id}$`));

    // Assert 2: it stays away after the card is opened again; the other note is as it was
    await card.open(client.id);
    await expect(card.notes).toHaveCount(1);
    await expect(card.note(firstId)).toHaveCount(0);
    await expect(card.noteTextField(secondId)).toHaveValue(secondText);

    // Assert 3: the database
    expect((await clientCards.notes(client.id)).map((note) => ({ id: note.id, text: note.text }))).toEqual([{ id: secondId, text: secondText }]);
  },
);

// TC-17-58
// US-17/AK16: poznámky jsou na kartě seřazené od nejnovější. (zdroj: M-6/AK5)
test(
  'the notes are on the card newest first and a changed date changes the order',
  { tag: ['@US-17', '@US-17/AK16', '@M-6/AK5', '@TC-17-58'] },
  async ({ page, ownerPassword, testOwner, clientCards }) => {
    // Arrange: a client with three notes dated 100, 5 and 30 days ago, written in this order
    const client = await clientCards.create();
    const prefix = uniqueName('QA Poradi');
    const hundred = { date: dayFromToday(-100).iso, text: `${prefix} pred 100 dny` };
    const five = { date: dayFromToday(-5).iso, text: `${prefix} pred 5 dny` };
    const thirty = { date: dayFromToday(-30).iso, text: `${prefix} pred 30 dny` };
    const hundredId = await clientCards.addNote(client.id, { noteDate: hundred.date, text: hundred.text });
    await clientCards.addNote(client.id, { noteDate: five.date, text: five.text });
    await clientCards.addNote(client.id, { noteDate: thirty.date, text: thirty.text });
    await signInOwner(page, ownerPassword, testOwner);
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);

    // Assert 1: newest first: 5 days, 30 days, 100 days
    await expect(card.notes).toHaveCount(3);
    await expect.poll(() => card.noteTextsInOrder()).toEqual([five.text, thirty.text, hundred.text]);
    await expect.poll(() => card.noteDatesInOrder()).toEqual([five.date, thirty.date, hundred.date]);

    // Act: the date of the oldest note becomes 2 days ago
    const twoDaysAgo = dayFromToday(-2).iso;
    await card.saveNote(hundredId, { date: twoDaysAgo });
    await expect(card.noteSaved(hundredId)).toHaveText(clientTexts.saved);
    await card.open(client.id);

    // Assert 2: the former oldest note is now the first one
    await expect(card.notes).toHaveCount(3);
    await expect.poll(() => card.noteTextsInOrder()).toEqual([hundred.text, five.text, thirty.text]);
    await expect.poll(() => card.noteDatesInOrder()).toEqual([twoDaysAgo, five.date, thirty.date]);
    expect((await clientCards.notes(client.id)).map((note) => note.noteDate)).toEqual([twoDaysAgo, five.date, thirty.date]);
  },
);
