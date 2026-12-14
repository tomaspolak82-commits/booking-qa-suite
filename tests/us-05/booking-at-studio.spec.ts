// US-05 AK2, AK11, AK15 and US-07 AK1: a client books "U nás" without an address; the booking is saved as pending.
// Test cases: docs/test-cases/US-05-rezervace-u-nas.md (TC-05-01 to TC-05-04).
import { SHORT_ADDRESS, TEST_SERVICE, VALID_ADDRESS } from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { expect, test } from '../../support/fixtures';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';

// TC-05-01
// US-05/AK11: Když klient zvolí místo „U nás“, pak se adresa nevyžaduje a prázdná adresa odeslání nebrání. (zdroj: R-09, R-09/AK1)
// US-05/AK15: Když klient odešle formulář a uložení se potvrdí, pak se klientovi ukáže hláška o přijetí rezervace. (zdroj: R-11, R-11/AK1)
// US-07/AK1: Když klient odešle platnou rezervaci, pak se uloží ve stavu čeká na potvrzení. (zdroj: F-6, F-6/AK1)
test(
  'booking at the studio without an address is saved as pending and confirmed to the client',
  { tag: ['@US-05', '@US-07', '@US-05/AK11', '@US-05/AK15', '@US-07/AK1', '@R-09/AK1', '@R-11/AK1', '@F-6/AK1', '@TC-05-01', '@core'] },
  async ({ page, testServices, testBookings }) => {
    // Arrange: own service, own client, first open day from the day after tomorrow
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    // Act
    const booking = new BookingPage(page);
    await booking.open();
    await booking.showOffer('U nás', service.name, day.iso);
    await expect(booking.confirmation).toBeHidden();
    const time = await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    await booking.submit();

    // Assert: the confirmation, then exactly one pending booking at the studio without address and note
    await expect(booking.confirmationHeading).toBeVisible();
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      status: 'pending',
      location: 'studio',
      serviceName: service.name,
      customerAddress: null,
      note: null,
      startsOnDay: day.iso,
      startsAtTime: time,
    });
  },
);

// TC-05-02
// US-05/AK2: Když klient zvolí místo „U nás“, pak se adresa ve formuláři nezobrazí a aplikace ji neuloží, ani když přijde
// v odeslaných datech. (zdroj: F-4/AK1) Tady jen část o zobrazení.
test(
  'the address field is not shown at the studio and is shown at the client home',
  { tag: ['@US-05', '@US-05/AK2', '@F-4/AK1', '@TC-05-02'] },
  async ({ page, testServices }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);

    await expect(booking.nameField).toBeVisible();
    await expect(booking.phoneField).toBeVisible();
    await expect(booking.noteField).toBeVisible();
    await expect(booking.addressField).toHaveCount(0);

    await booking.chooseOffer('U vás doma (přijedeme za vámi)', service.name, day.iso);
    await expect(booking.addressField).toBeVisible();
  },
);

// TC-05-03
// US-05/AK2: Když klient zvolí místo „U nás“, pak se adresa ve formuláři nezobrazí a aplikace ji neuloží, ani když přijde
// v odeslaných datech. (zdroj: F-4/AK1) Tady část o neuložení platné adresy.
test(
  'a valid address sent with the form at the studio is dropped by the server',
  { tag: ['@US-05', '@US-05/AK2', '@F-4/AK1', '@TC-05-03'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await booking.addHiddenAddress(VALID_ADDRESS);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    const sent = await booking.submit();

    // Proof the address really travelled: the submitted request contains the field and its value.
    expect(sent.fieldValue('address')).toBe(VALID_ADDRESS);
    await expect(booking.confirmationHeading).toBeVisible();
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0].customerAddress).toBeNull();
    expect(stored[0].customerName).not.toContain(VALID_ADDRESS);
    expect(stored[0].note ?? '').not.toContain(VALID_ADDRESS);
  },
);

// TC-05-04
// US-05/AK2 (zdroj: F-4/AK1) a US-05/AK11: Když klient zvolí místo „U nás“, pak se adresa nevyžaduje a prázdná adresa
// odeslání nebrání. (zdroj: R-09, R-09/AK1) Tady neplatná adresa „ab“ odeslání nebrání.
test(
  'an invalid address sent with the form at the studio neither blocks the booking nor is saved',
  { tag: ['@US-05', '@US-05/AK2', '@US-05/AK11', '@F-4/AK1', '@R-09/AK1', '@TC-05-04'] },
  async ({ page, testServices, testBookings }) => {
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();

    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await booking.addHiddenAddress(SHORT_ADDRESS);
    await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    const sent = await booking.submit();

    expect(sent.fieldValue('address')).toBe(SHORT_ADDRESS);
    await expect(booking.confirmationHeading).toBeVisible();
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', customerAddress: null, note: null });
  },
);
