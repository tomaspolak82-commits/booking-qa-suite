// US-16 AK5: the same booking confirmed again, from another tab or at the same moment, with another choice of the client: no second card
// and the assignment does not change. Test cases: docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md (TC-16-07, TC-16-08).
// The race (TC-16-08) is made as in TK-04: the test holds the lock of bookings (key 4210001), sends both clicks, waits until the database shows
// two waiting requests, lets the lock go and compares the end with the allowed ends (the test does not decide which click wins).
import type { Page } from '@playwright/test';
import { us16Texts } from '../../data/us16';
import { Us16Bar, Us16Detail } from '../../pages/us16-owner-pages';
import { signInOwner } from '../../support/overview-session';
import { cardLabel, type Us16Data } from '../../support/us16-data';
import { expect, test } from '../../support/us16-fixtures';
import { createService, farDay } from '../../support/us16-start';

// TC-16-07
// US-16/AK5: Když se tatáž rezervace potvrdí opakovaně nebo souběžně (i s jinou volbou klienta), pak se nezaloží druhý klient a přiřazení se nezmění. (zdroj: M-6/AK1)
test(
  'confirming again from other tabs with another choice neither creates a second card nor changes the client',
  { tag: ['@US-16', '@US-16/AK5', '@M-6/AK1', '@TC-16-07'] },
  async ({ page, ownerPassword, testOwner, testServices, assignData }) => {
    // Arrange: R pending without a match; client E exists; three tabs show R as pending: the bar and two details
    const service = await createService(testServices);
    const booking = await assignData.addBooking({ service, isoDay: farDay(7), from: '10:00', to: '11:00', status: 'pending' });
    assignData.trackCardPhone(booking.phone);
    const clientE = await assignData.createCard();
    await signInOwner(page, ownerPassword, testOwner);
    const bar = new Us16Bar(page);
    await bar.open();
    await expect(bar.row(booking.name)).toBeVisible();
    const firstTab = await page.context().newPage();
    const secondTab = await page.context().newPage();
    const firstDetail = new Us16Detail(firstTab);
    const secondDetail = new Us16Detail(secondTab);
    await firstDetail.open(booking.id);
    await secondDetail.open(booking.id);

    // Step 1: the first detail confirms with "Nový klient"
    expect((await firstDetail.confirm(booking.name)).status).toBe(200);
    await expect(firstDetail.status).toHaveText(us16Texts.status.confirmed);
    const cards = await assignData.cardsByPhone(booking.phone);
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ name: booking.name, phone: booking.phone });
    const expectUnchanged = async (): Promise<void> => {
      expect(await assignData.cardsByPhone(booking.phone)).toEqual(cards);
      expect(await assignData.booking(booking.id)).toMatchObject({ status: 'confirmed', version: 2, clientId: cards[0].id });
      const confirmed = await assignData.auditActions(booking.id, 'booking.confirmed');
      expect(confirmed).toHaveLength(1);
      expect(confirmed[0].after).toEqual({ status: 'confirmed', clientId: cards[0].id });
      expect(await assignData.bookingsOfCard(clientE.id)).toEqual([]);
      expect(await assignData.audit(clientE.id)).toEqual([]);
    };
    await expectUnchanged();

    // Step 2: the second detail (still showing R as pending) confirms with E: refused, the message says the booking no longer waits
    await secondDetail.choice(booking.name).choose(cardLabel(clientE));
    const refused = await secondDetail.confirm(booking.name);
    expect(refused.status).toBe(200);
    expect(await refused.state()).toEqual({ status: 'error', code: 'NOT_PENDING' });
    await expect(secondDetail.alertWith(us16Texts.errors.notPending)).toBeVisible();
    await expectUnchanged();

    // Step 3: the bar (still showing R as pending) confirms with "Nový klient": it has no effect
    expect((await bar.confirm(booking.name)).status).toBe(200);
    await expect(bar.row(booking.name)).toHaveCount(0);
    await expectUnchanged();
  },
);

// The two confirmations of one round are sent while the test holds the lock; the first click is on the first tab, the second on the second one.
// Returns which of the two was saved (the other must have been refused as "not pending").
async function confirmTogether(
  fixtures: { writeLock: { hold: () => Promise<void>; releaseWhenTwoWait: () => Promise<void> } },
  tabs: { first: Us16Detail; second: Us16Detail },
  name: string,
): Promise<'first' | 'second'> {
  await fixtures.writeLock.hold();
  const first = await tabs.first.startConfirm(name);
  const second = await tabs.second.startConfirm(name);
  await fixtures.writeLock.releaseWhenTwoWait();
  const answers = await Promise.all([first.answer, second.answer]);
  for (const answer of answers) expect(answer.status).toBe(200);
  const states = await Promise.all(answers.map((answer) => answer.state()));
  const verdicts = states.map((state) => (state?.status === 'saved' ? 'saved' : `${state?.status} ${state?.code}`));
  expect([...verdicts].sort()).toEqual(['error NOT_PENDING', 'saved']);
  return verdicts[0] === 'saved' ? 'first' : 'second';
}

async function openTwoTabs(page: Page, bookingId: string): Promise<{ first: Us16Detail; second: Us16Detail }> {
  const first = new Us16Detail(page);
  const second = new Us16Detail(await page.context().newPage());
  await first.open(bookingId);
  await second.open(bookingId);
  return { first, second };
}

// The end of one round: confirmed in version 2, one confirmation record, the booking belongs to the client of the winning choice.
async function expectRoundEnd(data: Us16Data, booking: { id: string; phone: string }, expectedClient: 'new' | string): Promise<void> {
  const row = await data.booking(booking.id);
  const cards = await data.cardsByPhone(booking.phone);
  expect(row).toMatchObject({ status: 'confirmed', version: 2 });
  if (expectedClient === 'new') {
    expect(cards, 'exactly one new card').toHaveLength(1);
    expect(row.clientId).toBe(cards[0].id);
  } else {
    expect(cards, 'no new card').toEqual([]);
    expect(row.clientId).toBe(expectedClient);
  }
  const confirmed = await data.auditActions(booking.id, 'booking.confirmed');
  expect(confirmed).toHaveLength(1);
  expect(confirmed[0].after).toEqual({ status: 'confirmed', clientId: row.clientId });
}

// TC-16-08
// US-16/AK5: Když se tatáž rezervace potvrdí opakovaně nebo souběžně (i s jinou volbou klienta), pak se nezaloží druhý klient a přiřazení se nezmění. (zdroj: M-6/AK1)
test(
  'two simultaneous confirmations of one booking confirm it once and create at most one card',
  { tag: ['@US-16', '@US-16/AK5', '@M-6/AK1', '@TC-16-08'] },
  async ({ page, ownerPassword, testOwner, testServices, assignData, writeLock }) => {
    // Arrange: client E exists; the owner is logged in
    const service = await createService(testServices);
    const clientE = await assignData.createCard();
    await signInOwner(page, ownerPassword, testOwner);

    // Round 1 (steps 1 and 2): both tabs keep "Nový klient"
    const round1 = await assignData.addBooking({ service, isoDay: farDay(8), from: '10:00', to: '11:00', status: 'pending' });
    assignData.trackCardPhone(round1.phone);
    const tabs1 = await openTwoTabs(page, round1.id);
    await confirmTogether({ writeLock }, tabs1, round1.name);
    await expect(expectRoundEnd(assignData, round1, 'new')).resolves.toBeUndefined();

    // Round 2 (steps 3 and 4): the first tab keeps "Nový klient", the second one chooses E; the winner decides the end
    const round2 = await assignData.addBooking({ service, isoDay: farDay(8), from: '12:00', to: '13:00', status: 'pending' });
    assignData.trackCardPhone(round2.phone);
    const secondPage = await page.context().newPage();
    const first = new Us16Detail(secondPage);
    const second = new Us16Detail(await page.context().newPage());
    await first.open(round2.id);
    await second.open(round2.id);
    await second.choice(round2.name).choose(cardLabel(clientE));
    const winner = await confirmTogether({ writeLock }, { first, second }, round2.name);
    await expectRoundEnd(assignData, round2, winner === 'first' ? 'new' : clientE.id);
  },
);
