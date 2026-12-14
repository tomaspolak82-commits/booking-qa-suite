// US-17 AK20: a client with a booking (a cancelled one too) cannot be deleted: the card has no button, the database refuses it for the account
// of the application, and the server refuses the sendings of the form replayed from outside the browser.
// Test cases: docs/test-cases/US-17-poznamky-a-smazani-klienta.md (TC-17-63, TC-17-64).
// The account of the application: the owner's connection switched to the role massage_runtime in a transaction (`set local role`); the run
// checks the switch before it starts (docs/decisions.md, 2026-12-12), so a failing switch stops the run with its cause.
import type { Page } from '@playwright/test';
import { OwnerClientCardPage } from '../../pages/owner-client-card-page';
import { clientAddressOf } from '../../support/audit';
import type { TestClientCards } from '../../support/client-cards';
import { type CapturedDeletions, captureDeleteSubmissions, fingerprintIn } from '../../support/client-delete-replay';
import { expect, test } from '../../support/client-fixtures';
import { dayFromToday } from '../../support/dates';
import type { TestOwner } from '../../support/owner';
import { signInOwner } from '../../support/overview-session';
import { refusedMarkers } from '../../support/replay';
import { type TestServices, uniqueName } from '../../support/services';

// The preparation shared by both test cases: the client has one booking in the given state and no note; a helper client without a booking
// supplies the two captured sendings of the form; the owner is logged in.
async function prepare(
  fixtures: {
    page: Page;
    extraHTTPHeaders: Record<string, string> | undefined;
    ownerPassword: string;
    testOwner: TestOwner;
    testServices: TestServices;
    clientCards: TestClientCards;
  },
  state: 'confirmed' | 'cancelled',
): Promise<{ client: { id: string }; bookingId: string; captured: CapturedDeletions }> {
  const { page, extraHTTPHeaders, ownerPassword, testOwner, testServices, clientCards } = fixtures;
  const service = await testServices.create({ name: uniqueName('QA Smazani sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
  const client = await clientCards.create();
  const helper = await clientCards.create();
  const booking = await clientCards.addBooking({ service, clientId: client.id, isoDay: dayFromToday(260).iso, from: '10:00', to: '11:00', status: state });
  await signInOwner(page, ownerPassword, testOwner);
  const captured = await captureDeleteSubmissions(page, helper.id, clientAddressOf(extraHTTPHeaders));
  return { client, bookingId: booking.id, captured };
}

// TC-17-63
// US-17/AK20: Když má klient aspoň jednu rezervaci (i zrušenou), pak ho smazat nejde, ani přímo v databázi pod účtem aplikace. (zdroj: M-6/AK3, M-6/AK8)
test(
  'a client with a confirmed booking cannot be deleted, not even in the database as the account of the application',
  { tag: ['@US-17', '@US-17/AK20', '@M-6/AK3', '@M-6/AK8', '@TC-17-63', '@core'] },
  async ({ page, request, extraHTTPHeaders, ownerPassword, testOwner, testServices, clientCards }) => {
    // Arrange: the client with one confirmed booking, the captured sendings, the state of the booking before
    const { client, bookingId, captured } = await prepare({ page, extraHTTPHeaders, ownerPassword, testOwner, testServices, clientCards }, 'confirmed');
    const bookingBefore = await clientCards.bookingState(bookingId);
    const mark = await clientCards.auditMark();

    // Step 1: the card of the client has no button "Smazat klienta"
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    await expect(card.historyItems).toHaveCount(1);
    await expect(card.deleteForm).toHaveCount(0);
    await expect(card.deleteButton).toHaveCount(0);

    // Step 2: the database, as the account of the application, refuses the delete because a booking points to the client
    const attempt = await clientCards.deleteAsApplication(client.id);
    expect(attempt).toEqual({ user: 'massage_runtime', deleted: 0, code: '23503', constraint: 'bookings_client_id_clients_id_fk' });

    // Step 3: the first sending of the form with the number of this client: the server asks and deletes nothing (the question does not
    // look at bookings), with 0 notes and a fingerprint
    const asked = await captured.withoutConfirm.withFields({ clientId: client.id }).send(request);
    expect(asked.ok).toBe(true);
    expect(asked.text).toContain('"status":"confirm"');
    expect(asked.text).toContain('"noteCount":0');
    const fingerprint = fingerprintIn(asked.text);
    expect(fingerprint).toContain(client.id);
    expect(await clientCards.countCards([client.id]), 'the client after the first sending').toBe(1);

    // Step 4: the second sending with the fingerprint of step 3: the server refuses with the code of the message "Klient má přiřazenou
    // rezervaci, proto ho smazat nejde ..." (texts.adminErrors.CLIENT_HAS_BOOKINGS; the browser maps the code to the text)
    const refused = await captured.withConfirm.withFields({ clientId: client.id, confirm: fingerprint }).send(request);
    for (const marker of refusedMarkers('CLIENT_HAS_BOOKINGS')) expect(refused.text).toContain(marker);

    // Assert: the client and the booking are there unchanged, and no deletion is in the audit
    expect(await clientCards.countCards([client.id])).toBe(1);
    expect(await clientCards.bookingState(bookingId)).toEqual(bookingBefore);
    expect((await clientCards.auditAfter(mark, client.id)).filter((entry) => entry.action === 'client.deleted')).toEqual([]);
  },
);

// TC-17-64
// US-17/AK20: Když má klient aspoň jednu rezervaci (i zrušenou), pak ho smazat nejde, ani přímo v databázi pod účtem aplikace. (zdroj: M-6/AK3, M-6/AK8)
test(
  'a client with only a cancelled booking cannot be deleted either',
  { tag: ['@US-17', '@US-17/AK20', '@M-6/AK3', '@M-6/AK8', '@TC-17-64'] },
  async ({ page, request, extraHTTPHeaders, ownerPassword, testOwner, testServices, clientCards }) => {
    // Arrange: the client with one cancelled booking, the captured sendings, the state of the booking before
    const { client, bookingId, captured } = await prepare({ page, extraHTTPHeaders, ownerPassword, testOwner, testServices, clientCards }, 'cancelled');
    const bookingBefore = await clientCards.bookingState(bookingId);
    const mark = await clientCards.auditMark();

    // Step 1: the card of the client has no button "Smazat klienta"
    const card = new OwnerClientCardPage(page);
    await card.open(client.id);
    await expect(card.historyItems).toHaveCount(1);
    await expect(card.deleteForm).toHaveCount(0);
    await expect(card.deleteButton).toHaveCount(0);

    // Step 2: the database, as the account of the application, refuses the delete because a booking points to the client
    const attempt = await clientCards.deleteAsApplication(client.id);
    expect(attempt).toEqual({ user: 'massage_runtime', deleted: 0, code: '23503', constraint: 'bookings_client_id_clients_id_fk' });

    // Step 3: the first sending of the form with the number of this client: the question with 0 notes and a fingerprint, nothing deleted
    const asked = await captured.withoutConfirm.withFields({ clientId: client.id }).send(request);
    expect(asked.ok).toBe(true);
    expect(asked.text).toContain('"status":"confirm"');
    expect(asked.text).toContain('"noteCount":0');
    const fingerprint = fingerprintIn(asked.text);
    expect(fingerprint).toContain(client.id);
    expect(await clientCards.countCards([client.id]), 'the client after the first sending').toBe(1);

    // Step 4: the second sending with the fingerprint of step 3: the server refuses with the code of the message "Klient má přiřazenou
    // rezervaci, proto ho smazat nejde ..." (texts.adminErrors.CLIENT_HAS_BOOKINGS)
    const refused = await captured.withConfirm.withFields({ clientId: client.id, confirm: fingerprint }).send(request);
    for (const marker of refusedMarkers('CLIENT_HAS_BOOKINGS')) expect(refused.text).toContain(marker);

    // Assert: the client and the cancelled booking are there unchanged, and no deletion is in the audit
    expect(await clientCards.countCards([client.id])).toBe(1);
    expect(await clientCards.bookingState(bookingId)).toEqual(bookingBefore);
    expect((await clientCards.auditAfter(mark, client.id)).filter((entry) => entry.action === 'client.deleted')).toEqual([]);
  },
);
