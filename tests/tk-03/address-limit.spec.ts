// TK-03 AK8, AK10, AK12: one address saves at most 10 bookings within an hour. The eleventh is refused with the contact of the owner;
// refused submissions do not count; another address is not stopped by the limit of the first.
// Test cases: docs/test-cases/TK-03-ochrana-proti-robotum.md (TC-03-68, TC-03-70, TC-03-72).
// The first send is made in the browser and cancelled before it reaches the server; its request is copied and sent from outside the
// browser, one form after another, each with a solution of its own. The rows of the address are counted as a difference to the state before.
import { OWNER_CONTACT_PHONE } from '../../data/booking-data';
import {
  INVALID_PHONE,
  IP_LIMIT,
  ipLimitAlertText,
  IP_LIMIT_COUNT,
  PHONE_LIMIT,
  refusedBy,
  SAVED,
  SLOT_TAKEN,
  START_TIMES,
} from '../../data/bot-check';
import { BookingPage } from '../../pages/booking-page';
import { captureFormCopies } from '../../pages/bot-check-capture';
import { altchaSolutionOf } from '../../pages/tk03-submission';
import { prepareBotDay } from '../../support/bot-check';
import { fromAddress } from '../../support/bot-check-replay';
import { expect, test } from '../../support/bot-check-fixtures';
import { newClient } from '../../support/clients';
import { requirePhoneLimit } from '../../support/phone-limit';
import { DEFAULT_PHONE_LIMIT } from '../../data/phone-limit';
import { uniquePhone } from '../../support/phones';
import { secondClientAddress } from '../../support/second-client';

// TC-03-68
// TK-03/AK8: Když se z jedné IP adresy během hodiny uloží 10 rezervací (každé s novým řešením ALTCHA), pak se jedenácté odeslání odmítne s hláškou obsahující kontakt na majitelku a rezervace se neuloží. (zdroj: R-18/AK3)
test(
  'the eleventh booking from one address within an hour is refused and the message shows the owner phone',
  { tag: ['@TK-03', '@TK-03/AK8', '@R-18/AK3', '@TC-03-68', '@core'] },
  async ({ page, request, db, testServices, testSettings, testBookings, testContact, testAudit, botRows, extraHTTPHeaders }) => {
    // Arrange: own service, day D, the owner's phone is a value of our own (the fixture puts the original back)
    await testContact.set(OWNER_CONTACT_PHONE);
    const ownerPhone = await testContact.current();
    expect(ownerPhone).toBe(OWNER_CONTACT_PHONE);
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const { copies, address } = await captureFormCopies({ page, request, extraHTTPHeaders, testBookings, botRows }, { serviceName: service.name, isoDay: day.iso });
    const submissionsBefore = await testAudit.submissionsFor(address);

    // Steps 3 and 4: ten forms one after another, each with its own name, phone, time and solution; all are saved
    const tenForms = await copies.saveOneByOne(START_TIMES.slice(0, IP_LIMIT_COUNT));
    const tenNames = tenForms.map((copy) => copy.client.name);
    expect(await testBookings.namesStored(tenNames)).toHaveLength(IP_LIMIT_COUNT);
    expect(await testAudit.submissionsFor(address)).toBe(submissionsBefore + IP_LIMIT_COUNT);

    // Steps 5 and 6: the client opens the page again (in a page of the same browser, so with the same address) and sends the eleventh form
    const clientPage = await page.context().newPage();
    const booking = new BookingPage(clientPage);
    const eleventh = newClient(testBookings);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    const chosenTime = await booking.chooseFirstTime();
    expect(START_TIMES.slice(0, IP_LIMIT_COUNT), 'the times of the ten saved bookings are not offered any more').not.toContain(chosenTime);
    await booking.fillClient(eleventh.name, eleventh.phone);
    const sentForm = await booking.submitAndWaitForReply();
    botRows.trackChallengeOf(altchaSolutionOf(sentForm)); // the solution of the widget is spent (or refused): its row is removed after the test

    // Step 7: the message is the one of the limit of the address, with the sentence that asks for a call and the owner's phone as a link
    await expect(booking.errorAlert).toHaveText(ipLimitAlertText(ownerPhone));
    await expect(booking.errorContactLink).toHaveText(ownerPhone);
    await expect(booking.errorContactLink).toHaveAttribute('href', `tel:${ownerPhone.replaceAll(' ', '')}`);

    // Step 8: nothing is saved for the eleventh name and the address still has ten records
    expect(await testBookings.findByCustomerName(eleventh.name)).toEqual([]);
    expect(await testAudit.submissionsFor(address)).toBe(submissionsBefore + IP_LIMIT_COUNT);
  },
);

// TC-03-70
// TK-03/AK10: Když z jedné IP adresy proběhnou odmítnutá odeslání (obsazený čas, limit na telefon, chyba ve formuláři) a uloží se 9 rezervací, pak desáté platné odeslání z téže adresy projde, protože odmítnutá odeslání se do limitu nepočítají. (zdroj: R-18/AK3)
test(
  'submissions refused for a taken time, the limit per phone and a wrong phone do not count to the limit of the address',
  { tag: ['@TK-03', '@TK-03/AK10', '@R-18/AK3', '@TC-03-70'] },
  async ({ page, request, db, testServices, testSettings, testBookings, testAudit, botRows, extraHTTPHeaders }) => {
    // Arrange: the limit per phone is the default 2; own service, day D
    await requirePhoneLimit(db, DEFAULT_PHONE_LIMIT);
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const { copies, address } = await captureFormCopies({ page, request, extraHTTPHeaders, testBookings, botRows }, { serviceName: service.name, isoDay: day.iso });
    const submissionsBefore = await testAudit.submissionsFor(address);

    // Step 3: nine forms one after another, each with a time and a solution of its own; two of them have the same phone P
    const phoneP = uniquePhone();
    const nine = await copies.saveOneByOne(START_TIMES.slice(0, 9), { 0: phoneP, 1: phoneP });
    const nineNames = nine.map((copy) => copy.client.name);

    // Step 4: a form for a time that is taken (the first of the nine)
    const forTaken = await copies.prepare({ time: START_TIMES[0] });
    expect(await copies.attempt(forTaken)).toBe(refusedBy(SLOT_TAKEN));

    // Step 5: a form with phone P (two bookings are allowed on a phone) for a free time
    const forPhoneP = await copies.prepare({ time: START_TIMES[9], phone: phoneP });
    expect(await copies.attempt(forPhoneP)).toBe(refusedBy(PHONE_LIMIT));

    // Step 6: a form with a wrong phone (3 digits) for a free time
    const forWrongPhone = await copies.prepare({ time: START_TIMES[9], phone: '123' });
    expect(await copies.attempt(forWrongPhone)).toBe(refusedBy(INVALID_PHONE));

    // Step 7: still nine bookings and nine records of the address, none for the refused forms
    expect(await testBookings.namesStored(nineNames)).toHaveLength(9);
    expect(await testBookings.namesStored([forTaken, forPhoneP, forWrongPhone].map((copy) => copy.client.name))).toEqual([]);
    expect(await testAudit.submissionsFor(address)).toBe(submissionsBefore + 9);

    // Steps 8 and 9: the tenth valid form from the same address is saved
    const tenth = await copies.prepare({ time: START_TIMES[9] });
    expect(await copies.attempt(tenth)).toBe(SAVED);
    expect(await testBookings.namesStored([...nineNames, tenth.client.name])).toHaveLength(10);
    expect(await testAudit.submissionsFor(address)).toBe(submissionsBefore + 10);
  },
);

// TC-03-72
// TK-03/AK12: Když z jedné IP adresy už bylo uloženo 10 rezervací, pak odeslání z jiné IP adresy projde. (zdroj: R-18/AK3)
test(
  'another address can save a booking although the first address has reached the limit',
  { tag: ['@TK-03', '@TK-03/AK12', '@R-18/AK3', '@TC-03-72'] },
  async ({ page, request, db, testServices, testSettings, testBookings, testAudit, botRows, extraHTTPHeaders }) => {
    // Arrange: own service, day D; address A is the address of the test, address B is another one (its records are removed after the test)
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const { copies, address: addressA } = await captureFormCopies({ page, request, extraHTTPHeaders, testBookings, botRows }, { serviceName: service.name, isoDay: day.iso });
    const addressB = secondClientAddress();
    botRows.trackAddress(addressB);
    const submissionsBeforeA = await testAudit.submissionsFor(addressA);
    const submissionsBeforeB = await testAudit.submissionsFor(addressB);

    // Step 3: ten forms from the address A one after another
    const ten = await copies.saveOneByOne(START_TIMES.slice(0, IP_LIMIT_COUNT));

    // Step 4: the eleventh form from the address A is refused (the limit is in force)
    const eleventh = await copies.prepare({ time: START_TIMES[10] });
    expect(await copies.attempt(eleventh)).toBe(refusedBy(IP_LIMIT));

    // Step 5: the twelfth form (another name, phone, time and a new solution) from the address B is saved
    const twelfth = await copies.prepare({ time: START_TIMES[11] });
    expect(await copies.attempt(twelfth, fromAddress(twelfth.submission, addressB))).toBe(SAVED);

    // Step 6: eleven bookings (ten from A, one from B), none for the eleventh form; the records are ten for A and one for B
    expect(await testBookings.namesStored([...ten, eleventh, twelfth].map((copy) => copy.client.name))).toHaveLength(IP_LIMIT_COUNT + 1);
    expect(await testBookings.findByCustomerName(eleventh.client.name)).toEqual([]);
    expect(await testBookings.findByCustomerName(twelfth.client.name)).toHaveLength(1);
    expect(await testAudit.submissionsFor(addressA)).toBe(submissionsBeforeA + IP_LIMIT_COUNT);
    expect(await testAudit.submissionsFor(addressB)).toBe(submissionsBeforeB + 1);
  },
);
