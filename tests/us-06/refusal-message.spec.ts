// US-06 AK7, AK8: the refusal by the limit tells the client nothing about the other bookings on the phone (name, time, service)
// and holds the contact phone of the owner from her settings.
// Test cases: docs/test-cases/US-06-limit-na-telefon.md (TC-06-15, TC-06-16).
import { MIGRATION_CONTACT_PHONE, OWNER_CONTACT_PHONE } from '../../data/booking-data';
import { otherNumberThan, phoneLimitAlertText } from '../../data/phone-limit';
import { BookingAttempt } from '../../pages/booking-attempt';
import { requireSearchableTexts, scan } from '../../support/exposure';
import { expect, test } from '../../support/fixtures';
import { newForeignData, timeNeedlesOf } from '../../support/foreign';
import { uniquePhone } from '../../support/phones';
import {
  expectRefusedByLimit,
  expectSavedAnswer,
  foreignNeedlesWithoutPhone,
  insertBooking,
  occupyPhone,
  prepareLimitDay,
  rowsByNames,
  trackedName,
} from '../../support/phone-limit';

// TC-06-15
// US-06/AK7: Když klient narazí na limit, pak rezervace neprojde a hláška neprozradí jméno, čas ani službu jiných rezervací na toto číslo. (zdroj: R-06/AK1)
test(
  'the refusal by the limit holds no name, time, service, note or address of the other bookings on the phone',
  { tag: ['@US-06', '@US-06/AK7', '@R-06/AK1', '@TC-06-15', '@core'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: two foreign bookings on phone P: one at the client home 11:10-12:10 and one at the studio 13:25-14:25, each with its
    // own switched off service (its name is not on the page), with a name and a note of its own; the times are off the grid of 30 minutes
    const { service, dayD, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    const phone = uniquePhone();
    const control = otherNumberThan(phone);
    const home = newForeignData('client_home');
    const studio = newForeignData('studio');
    requireSearchableTexts([home.name, home.note, home.serviceName, studio.name, studio.note, studio.serviceName, ...(home.address === null ? [] : [home.address])]);
    const homeService = await testServices.create({ name: home.serviceName, description: 'Cizi sluzba pro test soukromi.', durationMinutes: 60, priceCzk: 700, active: false });
    const studioService = await testServices.create({ name: studio.serviceName, description: 'Cizi sluzba pro test soukromi.', durationMinutes: 60, priceCzk: 700, active: false });
    const homeId = await insertBooking(db, testBookings, {
      service: homeService,
      isoDay: dayD.iso,
      from: '11:10',
      to: '12:10',
      status: 'pending',
      location: 'client_home',
      address: home.address,
      note: home.note,
      customerName: home.name,
      customerPhone: phone,
    });
    const studioId = await insertBooking(db, testBookings, {
      service: studioService,
      isoDay: dayD.iso,
      from: '13:25',
      to: '14:25',
      status: 'confirmed',
      location: 'studio',
      address: null,
      note: studio.note,
      customerName: studio.name,
      customerPhone: phone,
    });

    // Step 1: what is stored equals what was prepared; these read values are the values the search looks for
    const [homeRow] = await testBookings.findByCustomerName(home.name);
    const [studioRow] = await testBookings.findByCustomerName(studio.name);
    expect(homeRow).toMatchObject({
      id: homeId,
      status: 'pending',
      location: 'client_home',
      serviceName: home.serviceName,
      note: home.note,
      customerAddress: home.address,
      startsOnDay: dayD.iso,
      startsAtTime: '11:10',
      endsAtTime: '12:10',
    });
    expect(studioRow).toMatchObject({
      id: studioId,
      status: 'confirmed',
      location: 'studio',
      serviceName: studio.serviceName,
      note: studio.note,
      customerAddress: null,
      startsOnDay: dayD.iso,
      startsAtTime: '13:25',
      endsAtTime: '14:25',
    });
    const homeTimes = await timeNeedlesOf(testBookings, { data: { ...home, phone }, bookingId: homeId, from: '11:10', to: '12:10' });
    const studioTimes = await timeNeedlesOf(testBookings, { data: { ...studio, phone }, bookingId: studioId, from: '13:25', to: '14:25' });
    const needles = [...foreignNeedlesWithoutPhone({ ...home, phone }), ...foreignNeedlesWithoutPhone({ ...studio, phone }), ...homeTimes.needles, ...studioTimes.needles];

    // Steps 2 and 3: the client sends a third booking on phone P
    const clientName = trackedName(testBookings);
    const client = new BookingAttempt(page);
    const refused = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, name: clientName, phone });
    expect(refused.status).toBe(200);
    expectRefusedByLimit(refused.answer, 'the third booking');

    // Step 4: the text of the alert (whole) and the rendered page
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    const alertText = await client.alertText();
    const rendered = await client.renderedPage();

    // Control branch: the answer holds the name of the client and the page the service of the client, so a search there proves something
    expect(refused.answer, 'the answer does not carry the name of the client, a search in it proves nothing').toContain(clientName);
    expect(rendered, 'the page does not carry the service of the client, a search in it proves nothing').toContain(service.name);

    // Step 5: no value of the other bookings in the alert, in the rendered page and in the answer of the server action
    const contents = [
      { name: 'text of the alert', text: alertText },
      { name: 'rendered page', text: rendered },
      { name: 'answer of the server action', text: refused.answer },
    ];
    expect(scan(contents, needles)).toEqual([]);

    // Step 6: nothing stored for the client
    expect(await rowsByNames(db, [clientName])).toEqual([]);

    // Steps 7 and 8: the time T was free, another phone gets it
    const controlName = trackedName(testBookings);
    const saved = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, time: refused.time, name: controlName, phone: control });
    expectSavedAnswer(saved.answer, { service: service.name, name: controlName, phone: control }, 'the control booking');
    const rows = await rowsByNames(db, [controlName]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerPhone: control, status: 'pending', startsOnDay: dayD.iso, startsAtTime: refused.time });
  },
);

// TC-06-16
// US-06/AK8: Když klient narazí na limit, pak hláška obsahuje kontaktní telefon majitelky. (zdroj: R-06/AK1)
test(
  'the refusal by the limit shows the contact phone from the settings of the owner, as text and as a link',
  { tag: ['@US-06', '@US-06/AK8', '@R-06/AK1', '@TC-06-16'] },
  async ({ page, db, serverClock, testServices, testBookings, testSettings, testContact }) => {
    // Arrange: the owner's phone is a value of our own, different from the migration default (the fixture puts the original back);
    // two future pending bookings on phone P
    await testContact.set(OWNER_CONTACT_PHONE);
    const { service, dayD, ownerPhone } = await prepareLimitDay({ db, serverClock, testServices, testSettings, testContact });
    expect(ownerPhone).toBe(OWNER_CONTACT_PHONE);
    expect(ownerPhone).not.toBe(MIGRATION_CONTACT_PHONE);
    const phone = uniquePhone();
    const control = otherNumberThan(phone);
    await occupyPhone(db, testBookings, {
      service,
      isoDay: dayD.iso,
      phone,
      slots: [
        { from: '09:00', to: '10:00', status: 'pending' },
        { from: '10:00', to: '11:00', status: 'pending' },
      ],
    });

    // Steps 2 to 4: the third booking is refused; the alert holds the owner's phone as the text and as a link that dials it
    const clientName = trackedName(testBookings);
    const client = new BookingAttempt(page);
    const refused = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, name: clientName, phone });
    expect(refused.status).toBe(200);
    expectRefusedByLimit(refused.answer, 'the third booking');
    await expect(client.booking.errorAlert).toHaveText(phoneLimitAlertText(ownerPhone));
    await expect(client.booking.errorContactLink).toHaveText(ownerPhone);
    await expect(client.booking.errorContactLink).toHaveAttribute('href', `tel:${ownerPhone.replaceAll(' ', '')}`);
    await expect(client.booking.errorContactLink).not.toHaveText(MIGRATION_CONTACT_PHONE);

    // Step 5: nothing stored for the client, under any phone
    expect(await rowsByNames(db, [clientName])).toEqual([]);

    // Steps 6 and 7: the time T was free, another phone gets it
    const controlName = trackedName(testBookings);
    const saved = await client.send({ place: 'U nás', serviceName: service.name, isoDay: dayD.iso, time: refused.time, name: controlName, phone: control });
    expectSavedAnswer(saved.answer, { service: service.name, name: controlName, phone: control }, 'the control booking');
    const rows = await rowsByNames(db, [controlName]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customerPhone: control, status: 'pending', startsOnDay: dayD.iso, startsAtTime: refused.time });
  },
);
