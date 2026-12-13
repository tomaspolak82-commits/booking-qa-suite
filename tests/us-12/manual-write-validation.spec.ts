// US-12 AK2 to AK5: the owner's form refuses a wrong phone, a wrong address and a time off the 5-minute step; nothing is saved (no booking and
// no card of the card file) and the form keeps what the owner typed. Test cases: docs/test-cases/US-12-rucni-zapis-nove-rezervace.md
// (TC-12-04, TC-12-05, TC-12-06, TC-12-07, TC-12-09, TC-12-10, TC-12-11, TC-12-18).
// The check of the values is made by the application (INVALID_PHONE, INVALID_ADDRESS, INVALID_INPUT), not by the database: another code fails the test.
import { ADMIN_TEXT, CODE, PLACE, repeated, VIOLATION } from '../../data/us12';
import { captureOwnerForm } from '../../support/us12-capture';
import { expect, test } from '../../support/us12-fixtures';
import { detailPath, newWritten, startOwnerDay, withCountryCode } from '../../support/us12-start';

// TC-12-04
// US-12/AK2: Když majitelka zapíše rezervaci s telefonem o 8 číslicích, nebo u místa „U klienta“ s prázdnou adresou, pak se rezervace neuloží. (zdroj: M-4/AK1)
test(
  'a phone of eight digits is refused, nothing is saved and the form keeps the typed values',
  { tag: ['@US-12', '@US-12/AK2', '@M-4/AK1', '@TC-12-04'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: all fields valid except the phone
    const { day, service, form } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const written = newWritten(us12);
    const createdBefore = await us12.auditCount('booking.created');

    // Act: steps 1 to 3
    await form.open();
    await form.fill({ serviceName: service.name, place: 'u nás', isoDay: day.iso, time: '10:00', ...written, phone: '77712345' });
    const reply = await form.submit();

    // Assert: the application refused the phone, the form shows the message and keeps the values, the page stays on the form
    expect(reply.state).toMatchObject({ status: 'error', code: CODE.invalidPhone });
    await expect(form.alertWith(ADMIN_TEXT.invalidPhone)).toBeVisible();
    await expect(form.nameField).toHaveValue(written.name);
    await expect(form.phoneField).toHaveValue('77712345');
    await expect(page).toHaveURL(/\/sprava\/rezervace\/nova$/);

    // Assert: nothing is saved
    expect(await us12.bookingsNamed(written.name)).toEqual([]);
    expect(await us12.cardsNamed(written.name)).toEqual([]);
    expect(await us12.auditCount('booking.created')).toBe(createdBefore);
  },
);

// TC-12-05
// US-12/AK2: Když majitelka zapíše rezervaci s telefonem o 8 číslicích, nebo u místa „U klienta“ s prázdnou adresou, pak se rezervace neuloží. (zdroj: M-4/AK1)
test(
  'a booking at the client with an empty address is refused by the server',
  { tag: ['@US-12', '@US-12/AK2', '@M-4/AK1', '@TC-12-05'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: place "u klienta", address left empty (the field is not required for the browser)
    const { day, service, form } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const written = newWritten(us12);
    const createdBefore = await us12.auditCount('booking.created');

    // Act: steps 1 to 3
    await form.open();
    await form.fill({ serviceName: service.name, place: 'u klienta', isoDay: day.iso, time: '10:00', ...written });
    const reply = await form.submit();

    // Assert: the application refused the address and shows its message; nothing is saved
    expect(reply.state).toMatchObject({ status: 'error', code: CODE.invalidAddress });
    await expect(form.alertWith(ADMIN_TEXT.invalidAddress)).toBeVisible();
    expect(await us12.bookingsNamed(written.name)).toEqual([]);
    expect(await us12.cardsNamed(written.name)).toEqual([]);
    expect(await us12.auditCount('booking.created')).toBe(createdBefore);
  },
);

// TC-12-06
// US-12/AK3: Když majitelka zapíše rezervaci s telefonem 8 číslic, 10 číslic, s předvolbou `00420…`, s předvolbou `+421…`, s první číslicí 0 nebo s písmeny, pak se každá z těchto rezervací neuloží (stejná kontrola jako u klienta). (zdroj: M-4/AK1, R-08/AK1)
test(
  'six wrong phones are refused as for the client and a phone with +420 is saved in the one stored form',
  { tag: ['@US-12', '@US-12/AK3', '@R-08/AK1', '@TC-12-06'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12, extraHTTPHeaders }) => {
    // Arrange: step 1, the form is filled and the sending cancelled; its request is the pattern of the copies
    const start = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const copies = await captureOwnerForm({ page, us12, extraHTTPHeaders }, start, { place: 'u nás', time: '10:00' });
    const createdBefore = await us12.auditCount('booking.created');
    const wrongPhones = ['77712345', '7771234567', '00420777123456', '+421777123456', '077123456', '777 12A 456'];

    // Act and assert: steps 2 and 3, every wrong phone is refused with the code of the phone and leaves nothing behind
    for (const phone of wrongPhones) {
      const client = copies.next();
      const reply = await copies.send(client, { phone });
      expect(reply.status, `phone ${phone}`).toBe(200);
      expect(reply.state, `phone ${phone}`).toMatchObject({ status: 'error', code: CODE.invalidPhone });
      expect(await us12.bookingsNamed(client.name), `phone ${phone}`).toEqual([]);
      expect(await us12.cardsNamed(client.name), `phone ${phone}`).toEqual([]);
    }
    expect(await us12.auditCount('booking.created')).toBe(createdBefore);

    // Act: step 4, the same phone written with +420 and nine digits without spaces
    const valid = copies.next();
    const saved = await copies.send(valid, { phone: withCountryCode(valid.phone) });

    // Assert: saved, and stored as NNN NNN NNN
    const row = await us12.onlyBookingNamed(valid.name);
    expect(saved.state).toBeUndefined();
    expect(saved.redirect).toBe(detailPath(row.id));
    expect(row.customerPhone).toBe(valid.phone);
    expect(row.customerPhone).toMatch(/^\d{3} \d{3} \d{3}$/);
    expect(await us12.auditCount('booking.created')).toBe(createdBefore + 1);
  },
);

// TC-12-07
// US-12/AK4: Když majitelka zapíše rezervaci u místa „U klienta“ s prázdnou adresou, adresou jen z mezer, adresou o 4 znacích nebo o 201 znacích, pak se každá z těchto rezervací neuloží; adresa o 200 znacích se uloží. (zdroj: M-4/AK1, R-09/AK1)
test(
  'at the client an empty, blank, four-character and 201-character address is refused; five characters after trimming are saved',
  { tag: ['@US-12', '@US-12/AK2', '@US-12/AK4', '@R-09/AK1', '@TC-12-07'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12, extraHTTPHeaders }) => {
    // Arrange: step 1, a valid form at the client, the sending cancelled
    const start = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const copies = await captureOwnerForm({ page, us12, extraHTTPHeaders }, start, { place: 'u klienta', time: '10:00', address: 'QA Ulice 12, Praha' });
    const createdBefore = await us12.auditCount('booking.created');
    const wrongAddresses = ['', ' '.repeat(8), 'Dom1', '  Dom1  ', repeated(201)];

    // Act and assert: steps 2 and 3, the length after trimming decides
    for (const address of wrongAddresses) {
      const client = copies.next();
      const reply = await copies.send(client, { address });
      expect(reply.status, `address of ${address.length} characters`).toBe(200);
      expect(reply.state, `address of ${address.length} characters`).toMatchObject({ status: 'error', code: CODE.invalidAddress });
      expect(await us12.bookingsNamed(client.name), `address of ${address.length} characters`).toEqual([]);
      expect(await us12.cardsNamed(client.name), `address of ${address.length} characters`).toEqual([]);
    }
    expect(await us12.auditCount('booking.created')).toBe(createdBefore);

    // Act: step 4, five characters after trimming the spaces
    const control = copies.next();
    const saved = await copies.send(control, { address: '  Dom 1  ' });

    // Assert: saved without the spaces on the edges
    const row = await us12.onlyBookingNamed(control.name);
    expect(saved.state).toBeUndefined();
    expect(saved.redirect).toBe(detailPath(row.id));
    expect(row.customerAddress).toBe('Dom 1');
  },
);

// TC-12-09
// US-12/AK4: Když majitelka zapíše rezervaci u místa „U klienta“ s prázdnou adresou, adresou jen z mezer, adresou o 4 znacích nebo o 201 znacích, pak se každá z těchto rezervací neuloží; adresa o 200 znacích se uloží. (zdroj: M-4/AK1, R-09/AK1)
test(
  'at the studio the address is not checked and not stored, even a short or a too long one',
  { tag: ['@US-12', '@US-12/AK4', '@R-09/AK1', '@TC-12-09'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12, extraHTTPHeaders }) => {
    // Arrange: step 1, a valid form at the studio, the sending cancelled
    const start = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const copies = await captureOwnerForm({ page, us12, extraHTTPHeaders }, start, { place: 'u nás', time: '10:00' });
    const cases = [
      { address: 'Dom1', time: '10:00' },
      { address: repeated(201), time: '12:00' },
    ];

    // Act and assert: steps 2 and 3, both are saved and the address is dropped
    for (const { address, time } of cases) {
      const client = copies.next();
      const reply = await copies.send(client, { address, time });
      const row = await us12.onlyBookingNamed(client.name);
      expect(reply.state, `address of ${address.length} characters`).toBeUndefined();
      expect(reply.redirect, `address of ${address.length} characters`).toBe(detailPath(row.id));
      expect(row.location).toBe(PLACE.studio);
      expect(row.customerAddress).toBeNull();
    }
  },
);

// TC-12-10
// US-12/AK5: Když majitelka zapíše rezervaci s časem, který není na 5minutovém kroku (např. 9:03), pak se rezervace neuloží. (zdroj: M-4/AK1)
test(
  'a time off the 5-minute step is refused; 09:05 passes the step and only warns about the grid',
  { tag: ['@US-12', '@US-12/AK5', '@M-4/AK1', '@TC-12-10'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12, extraHTTPHeaders }) => {
    // Arrange: step 1, a valid form at the studio, the sending cancelled
    const start = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const copies = await captureOwnerForm({ page, us12, extraHTTPHeaders }, start, { place: 'u nás', time: '10:00' });
    const createdBefore = await us12.auditCount('booking.created');
    const wrongTimes = ['09:01', '09:03', '09:04', '09:06', '09:59', '9:03', '24:00'];

    // Act and assert: steps 2 and 3, the form of the time decides
    for (const time of wrongTimes) {
      const client = copies.next();
      const reply = await copies.send(client, { time });
      expect(reply.status, `time ${time}`).toBe(200);
      expect(reply.state, `time ${time}`).toMatchObject({ status: 'error', code: CODE.invalidInput });
      expect(await us12.bookingsNamed(client.name), `time ${time}`).toEqual([]);
      expect(await us12.cardsNamed(client.name), `time ${time}`).toEqual([]);
    }

    // Act: step 4, 09:05 is on the step of 5 minutes
    const control = copies.next();
    const warned = await copies.send(control, { time: '09:05' });

    // Assert: only the warning about the grid, nothing saved (AK7 is the subject of another batch)
    expect(warned.state).toMatchObject({ status: 'confirm', violations: [VIOLATION.notOnGrid] });
    expect(warned.state?.fingerprint).toBeTruthy();
    expect(await us12.bookingsNamed(control.name)).toEqual([]);
    expect(await us12.cardsNamed(control.name)).toEqual([]);
    expect(await us12.auditCount('booking.created')).toBe(createdBefore);
  },
);

// TC-12-11
// US-12/AK5: Když majitelka zapíše rezervaci s časem, který není na 5minutovém kroku (např. 9:03), pak se rezervace neuloží. (zdroj: M-4/AK1)
test(
  'the browser does not let the time 09:03 go to the server',
  { tag: ['@US-12', '@US-12/AK5', '@M-4/AK1', '@TC-12-11'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: a valid form except the time
    const { day, service, form } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const written = newWritten(us12);
    const sent = form.watchStarted();

    // Act: steps 1 to 3
    await form.open();
    await form.fill({ serviceName: service.name, place: 'u nás', isoDay: day.iso, time: '09:03', ...written });
    await form.clickSave();

    // Assert: the field of the time does not fit its step, no sending went to the server, the page is still the form, nothing is saved
    await expect.poll(() => form.timeStepMismatch()).toBe(true);
    expect(sent).toHaveLength(0);
    await expect(page).toHaveURL(/\/sprava\/rezervace\/nova$/);
    expect(await us12.bookingsNamed(written.name)).toEqual([]);
    expect(await us12.cardsNamed(written.name)).toEqual([]);
  },
);

// TC-12-18
// US-12/AK4: Když majitelka zapíše rezervaci u místa „U klienta“ s prázdnou adresou, adresou jen z mezer, adresou o 4 znacích nebo o 201 znacích, pak se každá z těchto rezervací neuloží; adresa o 200 znacích se uloží. (zdroj: M-4/AK1, R-09/AK1)
test(
  'the length of the address is counted in characters, so an emoji counts as one',
  { tag: ['@US-12', '@US-12/AK4', '@R-09/AK1', '@TC-12-18'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12, extraHTTPHeaders }) => {
    // Arrange: step 1; address 1 has 199 letters and an emoji (200 characters), address 2 has 4 characters (Dom and an emoji)
    const start = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const copies = await captureOwnerForm({ page, us12, extraHTTPHeaders }, start, { place: 'u klienta', time: '10:00', address: 'QA Ulice 12, Praha' });
    const house = '\u{1F3E0}';
    const longAddress = `${repeated(199)}${house}`;
    const shortAddress = `Dom${house}`;
    expect([...longAddress]).toHaveLength(200);
    expect([...shortAddress]).toHaveLength(4);

    // Act: step 2, address 1 at 10:00
    const first = copies.next();
    const savedReply = await copies.send(first, { address: longAddress, time: '10:00' });

    // Assert: saved whole and unchanged, 200 characters in the database
    const row = await us12.onlyBookingNamed(first.name);
    expect(savedReply.state).toBeUndefined();
    expect(row.customerAddress).toBe(longAddress);
    expect(row.addressLength).toBe(200);

    // Act: step 3, address 2 at 12:00
    const second = copies.next();
    const refusedReply = await copies.send(second, { address: shortAddress, time: '12:00' });

    // Assert: refused because of the address, nothing saved
    expect(refusedReply.state).toMatchObject({ status: 'error', code: CODE.invalidAddress });
    expect(await us12.bookingsNamed(second.name)).toEqual([]);
    expect(await us12.cardsNamed(second.name)).toEqual([]);
  },
);
