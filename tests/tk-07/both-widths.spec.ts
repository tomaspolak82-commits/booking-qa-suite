// TK-07 AK3 to AK7: the main actions of the client and of the owner work at the width 360 px and then at 1280 px. The rules of these actions are
// tested by the batches US-05, US-10, US-12, US-16 and US-17; here only the width changes. After every change of the width the page is loaded again.
// Test cases: docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md (TC-07-88 to TC-07-92).
import { PLACE_STUDIO } from '../../data/tk07-texts';
import { BookingPage } from '../../pages/booking-page';
import { OwnerBookings } from '../../pages/owner-bookings';
import { OwnerClientCardPage } from '../../pages/owner-client-card-page';
import { OwnerOverviewPage } from '../../pages/owner-overview-page';
import { Tk07OwnerSaved } from '../../pages/tk07-owner-saved';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { expect, prepareClientDay, prepareOwnerData, test } from '../../support/tk07-fixtures';

// TC-07-88
// TK-07/AK3: Když klient projde celou rezervaci (výběr služby, místa, dne a času, vyplnění formuláře, odeslání) na šířce 360 px a potom na
// šířce 1280 px, pak se rezervace na obou šířkách dokončí a ukáže se potvrzení. (zdroj: N-1/AK2)
test(
  'the client finishes a booking at 360 px and then at 1280 px',
  { tag: ['@TK-07', '@TK-07/AK3', '@N-1/AK2', '@TC-07-88'] },
  async ({ page, db, testServices, testBookings }) => {
    // Arrange: own service and free day D with at least two free times; two names and two phones
    const { service, day } = await prepareClientDay({ db, testServices });
    const people = [1, 2].map(() => ({ name: uniqueName('QA Klient'), phone: uniquePhone(), time: '' }));
    for (const person of people) testBookings.track(person.name);
    const booking = new BookingPage(page);

    for (const [index, width] of [360, 1280].entries()) {
      // Act: the window has the width, the page is loaded again, the client chooses the offer and finishes the booking
      await page.setViewportSize({ width, height: 800 });
      await booking.open();
      await booking.showOffer(PLACE_STUDIO, service.name, day.iso);
      await expect.poll(() => booking.timeOptions.count(), { message: 'free times of the day D' }).toBeGreaterThanOrEqual(2);
      // The first part takes the first time, the second part another one, so the two bookings do not overlap
      people[index].time = index === 0 ? await booking.chooseFirstTime() : await booking.chooseLastTime();
      await booking.fillClient(people[index].name, people[index].phone);
      await booking.submit();

      // Assert: the confirmation shows the name and the chosen time
      await expect(booking.confirmationHeading).toBeVisible();
      await expect(booking.confirmationValue('Jméno')).toHaveText(people[index].name);
      await expect(booking.confirmationValue('Termín')).toContainText(people[index].time);
    }

    // Assert: the database holds two bookings, each with its own name, phone and time, both waiting for confirmation
    expect(people[0].time).not.toBe(people[1].time);
    for (const person of people) {
      const stored = await testBookings.findByCustomerName(person.name);
      expect(stored).toHaveLength(1);
      expect(stored[0]).toMatchObject({ customerPhone: person.phone, startsOnDay: day.iso, startsAtTime: person.time, status: 'pending' });
    }
  },
);

// TC-07-89
// TK-07/AK4: Když majitelka na šířce 360 px a potom na šířce 1280 px potvrdí čekající rezervaci tlačítkem v liště čekajících, pak rezervace
// z lišty zmizí a v přehledu je potvrzená. (zdroj: N-1/AK2)
test(
  'the owner confirms a pending booking from the bar at 360 px and then at 1280 px',
  { tag: ['@TK-07', '@TK-07/AK4', '@N-1/AK2', '@TC-07-89'] },
  async ({ page, db, testServices, testBookings, tk07Cards, ownerPassword, testOwner }) => {
    // Arrange: two pending bookings A and B of the test on the empty day D; the owner is logged in
    const data = await prepareOwnerData({ db, testServices, testBookings }, { emptyDay: true });
    const [a, b] = [data.pending, data.second];
    tk07Cards.trackName(a.name);
    tk07Cards.trackName(b.name);
    await signInOwner(page, ownerPassword, testOwner);
    const overview = new OwnerOverviewPage(page);
    const dayPath = `/sprava?pohled=den&den=${data.day.iso}`;

    // Act and assert 1: at 360 px the owner confirms A; A leaves the bar and is confirmed in the overview, B still waits
    await page.setViewportSize({ width: 360, height: 800 });
    await overview.open(dayPath);
    await expect(overview.pendingRow(a.name)).toHaveCount(1);
    await overview.confirmFromBar(a.name);
    await expect(overview.pendingRow(a.name)).toHaveCount(0);
    await expect(overview.bookingStatus(a.name)).toHaveText('potvrzená');
    await expect(overview.pendingRow(b.name)).toHaveCount(1);
    expect((await testBookings.stateOf(a.id)).status).toBe('confirmed');
    expect((await testBookings.stateOf(b.id)).status).toBe('pending');

    // Act and assert 2: at 1280 px the owner confirms B
    await page.setViewportSize({ width: 1280, height: 720 });
    await overview.open(dayPath);
    await expect(overview.pendingRow(b.name)).toHaveCount(1);
    await overview.confirmFromBar(b.name);
    await expect(overview.pendingRow(b.name)).toHaveCount(0);
    await expect(overview.bookingStatus(b.name)).toHaveText('potvrzená');
    expect((await testBookings.stateOf(a.id)).status).toBe('confirmed');
    expect((await testBookings.stateOf(b.id)).status).toBe('confirmed');
  },
);

// TC-07-90
// TK-07/AK5: Když majitelka na šířce 360 px a potom na šířce 1280 px otevře detail rezervace a upraví v něm telefon klienta a uloží, pak detail
// ukazuje novou hodnotu. (zdroj: N-1/AK2)
test(
  'the owner changes the phone in the detail of a booking at 360 px and then at 1280 px',
  { tag: ['@TK-07', '@TK-07/AK5', '@N-1/AK2', '@TC-07-90'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange: two bookings A and B of the test on the empty day D, at times that meet the rules; the owner is logged in
    const data = await prepareOwnerData({ db, testServices, testBookings }, { emptyDay: true });
    await signInOwner(page, ownerPassword, testOwner);
    const owner = new OwnerBookings(page);
    const saved = new Tk07OwnerSaved(page);

    for (const [booking, width] of [
      [data.pending, 360],
      [data.second, 1280],
    ] as const) {
      // Act: the window has the width, the owner opens the detail, writes a new phone and saves
      const before = (await testBookings.findByCustomerName(booking.name))[0];
      const newPhone = uniquePhone();
      await page.setViewportSize({ width, height: 800 });
      await owner.openDetail(booking.id);
      await owner.changePhone(newPhone);
      await owner.saveChanges();
      await expect(saved.bookingSaved).toBeVisible();

      // Assert: the detail opened again shows the new phone; the database changed only the phone
      await owner.openDetail(booking.id);
      await expect(saved.bookingDetail).toContainText(newPhone);
      const after = (await testBookings.findByCustomerName(booking.name))[0];
      expect(after.customerPhone).toBe(newPhone);
      expect({ ...after, customerPhone: '' }).toEqual({ ...before, customerPhone: '' });
    }
  },
);

// TC-07-91
// TK-07/AK6: Když majitelka na šířce 360 px a potom na šířce 1280 px vyplní a uloží ruční zápis rezervace, pak se rezervace objeví v přehledu
// jako potvrzená. (zdroj: N-1/AK2)
test(
  'the owner writes a manual booking at 360 px and then at 1280 px',
  { tag: ['@TK-07', '@TK-07/AK6', '@N-1/AK2', '@TC-07-91'] },
  async ({ page, db, testServices, testBookings, tk07Cards, ownerPassword, testOwner }) => {
    // Arrange: own service and empty day D; two names and two phones; two times that meet the rules
    const { service, day } = await prepareClientDay({ db, testServices });
    await signInOwner(page, ownerPassword, testOwner);
    const owner = new OwnerBookings(page);
    const overview = new OwnerOverviewPage(page);

    for (const [index, width] of [360, 1280].entries()) {
      const person = { name: uniqueName('QA Zapsana'), phone: uniquePhone(), time: index === 0 ? '09:00' : '13:00' };
      testBookings.track(person.name);
      tk07Cards.trackName(person.name);

      // Act: the window has the width; the owner fills the form, saves, and opens the overview of the day D
      await page.setViewportSize({ width, height: 800 });
      await owner.openManualForm();
      await owner.fillManualForm({ serviceName: service.name, place: 'u nás', isoDay: day.iso, time: person.time, name: person.name, phone: person.phone });
      await owner.submitManualForm();
      const bookingId = await owner.waitForSavedBooking();
      await overview.open(`/sprava?pohled=den&den=${day.iso}`);

      // Assert: the booking is in the overview and is confirmed; the database holds it with its data
      await expect(overview.bookingRow(person.name)).toBeVisible();
      await expect(overview.bookingStatus(person.name)).toHaveText('potvrzená');
      const stored = await testBookings.findByCustomerName(person.name);
      expect(stored).toHaveLength(1);
      expect(stored[0]).toMatchObject({ id: bookingId, customerPhone: person.phone, startsOnDay: day.iso, startsAtTime: person.time, status: 'confirmed' });
    }
  },
);

// TC-07-92
// TK-07/AK7: Když majitelka na šířce 360 px a potom na šířce 1280 px upraví na kartě klienta jeho údaj (např. telefon) a uloží, pak karta
// ukazuje novou hodnotu. (zdroj: N-1/AK2)
test(
  'the owner changes the phone on the card of a client at 360 px and then at 1280 px',
  { tag: ['@TK-07', '@TK-07/AK7', '@N-1/AK2', '@TC-07-92'] },
  async ({ page, tk07Cards, ownerPassword, testOwner }) => {
    // Arrange: two cards K1 and K2 with different names and phones; the owner is logged in
    const cards = [
      { name: uniqueName('QA Karta'), id: '' },
      { name: uniqueName('QA Karta'), id: '' },
    ];
    for (const card of cards) card.id = await tk07Cards.create(card.name, uniquePhone());
    await signInOwner(page, ownerPassword, testOwner);
    const cardPage = new OwnerClientCardPage(page);

    for (const [index, width] of [360, 1280].entries()) {
      // Act: the window has the width; the owner opens the card, writes a new phone and saves
      const card = cards[index];
      const newPhone = uniquePhone();
      await page.setViewportSize({ width, height: 800 });
      await cardPage.open(card.id);
      await cardPage.fillContacts({ phone: newPhone });
      await cardPage.saveContacts();
      await expect(cardPage.contactsSaved).toHaveText('Uloženo.');

      // Assert: the card opened again shows the new phone; the database changed the phone and not the name
      await cardPage.open(card.id);
      await expect(cardPage.phoneField).toHaveValue(newPhone);
      expect(await tk07Cards.row(card.id)).toEqual({ name: card.name, phone: newPhone });
    }
  },
);
