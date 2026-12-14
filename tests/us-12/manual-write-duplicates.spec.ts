// US-12 AK6: the same form of the owner's booking sent twice (a double click, the same request again, two requests at once, the confirmation
// of a warning twice) saves one booking, one audit record and one card of the card file; the second sending answers with the booking
// that was saved. Test cases: docs/test-cases/US-12-rucni-zapis-nove-rezervace.md (TC-12-12, TC-12-13, TC-12-14, TC-12-15).
// The answer of every sending is read before the database (a sending that was started but not read could still save something).
import { PLACE, VIOLATION } from '../../data/us12';
import { clientAddressOf } from '../../support/audit';
import { pragueInstant } from '../../support/dates';
import { captureOwnerForm } from '../../support/us12-capture';
import { ActionCopy, type Reply } from '../../support/us12-copies';
import { expect, test } from '../../support/us12-fixtures';
import { detailPath, newWritten, startOwnerDay } from '../../support/us12-start';

const MINUTE = 60_000;

// TC-12-12
// US-12/AK6: Když majitelka odešle týž formulář ručního zápisu dvakrát (dvojklik), pak se uloží jediná rezervace. (zdroj: M-4/AK1)
test(
  'a double click on "Zapsat rezervaci" saves a single booking',
  { tag: ['@US-12', '@US-12/AK6', '@M-4/AK1', '@TC-12-12'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 }) => {
    // Arrange: a valid form at the studio
    const { day, service, form } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const written = newWritten(us12);
    await form.open();
    await form.fill({ serviceName: service.name, place: 'u nás', isoDay: day.iso, time: '10:00', ...written });

    // Act: step 2, two quick clicks; the page ends on the detail
    const { replies } = await form.submitTwice('save');

    // Assert: at least one sending went out and every sending that did was answered with a move to the same detail, never with an error
    expect(replies.length).toBeGreaterThanOrEqual(1);
    const row = await us12.onlyBookingNamed(written.name);
    for (const reply of replies) {
      expect(reply.state?.status).not.toBe('error');
      expect(reply.redirect).toBe(detailPath(row.id));
    }
    await expect(page).toHaveURL(new RegExp(`${detailPath(row.id)}$`));

    // Assert: one booking, one record of its creation, one card with the phone
    const audit = await us12.auditOf(row.id);
    expect(audit.filter((entry) => entry.action === 'booking.created')).toHaveLength(1);
    expect(await us12.cardsWithPhone(written.phone)).toHaveLength(1);
  },
);

// TC-12-13
// US-12/AK6: Když majitelka odešle týž formulář ručního zápisu dvakrát (dvojklik), pak se uloží jediná rezervace. (zdroj: M-4/AK1)
test(
  'the same request sent twice in a row answers with the same booking and adds nothing',
  { tag: ['@US-12', '@US-12/AK6', '@M-4/AK1', '@TC-12-13'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12, extraHTTPHeaders }) => {
    // Arrange: step 1, the form is filled and the sending cancelled
    const start = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const copies = await captureOwnerForm({ page, us12, extraHTTPHeaders }, start, { place: 'u nás', time: '10:00' });
    const createdBefore = await us12.auditCount('booking.created');

    // Act: steps 2 and 3, the captured request twice, unchanged
    const first = await copies.sendUnchanged();
    const second = await copies.sendUnchanged();

    // Assert: both lead to the detail of the same booking, which is the only one
    const row = await us12.onlyBookingNamed(copies.original.name);
    expect(first.state).toBeUndefined();
    expect(first.redirect).toBe(detailPath(row.id));
    expect(second.state).toBeUndefined();
    expect(second.redirect).toBe(detailPath(row.id));
    expect(await us12.auditCount('booking.created')).toBe(createdBefore + 1);
    expect(await us12.cardsWithPhone(copies.original.phone)).toHaveLength(1);
  },
);

// TC-12-14
// US-12/AK6: Když majitelka odešle týž formulář ručního zápisu dvakrát (dvojklik), pak se uloží jediná rezervace. (zdroj: M-4/AK1)
test(
  'two simultaneous sendings of the same request save a single booking',
  { tag: ['@US-12', '@US-12/AK6', '@M-4/AK1', '@TC-12-14', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12, extraHTTPHeaders, writeLock }) => {
    // Arrange: step 1, the form is filled and the sending cancelled
    const start = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const copies = await captureOwnerForm({ page, us12, extraHTTPHeaders }, start, { place: 'u nás', time: '10:00' });
    const createdBefore = await us12.auditCount('booking.created');
    const replies: Reply[] = [];

    // Act: steps 2 to 4, the lock of the writes is held, both copies are sent at once, the lock is released when two requests wait for it
    await writeLock.sendTogether(
      [0, 1].map((index) => async () => {
        const reply = await copies.sendUnchanged();
        replies[index] = reply;
        return reply;
      }),
    );

    // Assert: one booking; both answers lead to it, whichever copy won
    const row = await us12.onlyBookingNamed(copies.original.name);
    expect(replies).toHaveLength(2);
    for (const reply of replies) {
      expect(reply.state).toBeUndefined();
      expect(reply.redirect).toBe(detailPath(row.id));
    }
    expect(await us12.auditCount('booking.created')).toBe(createdBefore + 1);
    expect(await us12.cardsWithPhone(copies.original.phone)).toHaveLength(1);
  },
);

// TC-12-15
// US-12/AK6: Když majitelka odešle týž formulář ručního zápisu dvakrát (dvojklik), pak se uloží jediná rezervace. (zdroj: M-4/AK1)
test(
  'the confirmation of a warning sent twice saves a single booking',
  { tag: ['@US-12', '@US-12/AK6', '@M-4/AK1', '@TC-12-15'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12, extraHTTPHeaders }) => {
    // Arrange: day D, 9:15 is off the grid (the only broken rule)
    const { day, service, form } = await startOwnerDay({ page, db, ownerPassword, testOwner, serverClock, rules, testServices, us12 });
    const written = newWritten(us12);
    const createdBefore = await us12.auditCount('booking.created');

    // Act: step 1, the first sending warns about the grid and saves nothing
    await form.open();
    await form.fill({ serviceName: service.name, place: 'u nás', isoDay: day.iso, time: '09:15', ...written });
    const warned = await form.submit();
    expect(warned.state).toMatchObject({ status: 'confirm', violations: [VIOLATION.notOnGrid] });
    expect(warned.state?.fingerprint).toBeTruthy();
    await expect(form.saveAnywayButton).toBeVisible();
    expect(await us12.bookingsNamed(written.name)).toEqual([]);
    expect(await us12.cardsNamed(written.name)).toEqual([]);

    // Act: step 2, two quick clicks on "Přesto uložit"
    const { replies, requests } = await form.submitTwice('saveAnyway');
    expect(replies.length).toBeGreaterThanOrEqual(1);

    // Act: step 3, the request of the confirmation sent once more from outside the browser
    const again = await (await ActionCopy.of(requests[0], clientAddressOf(extraHTTPHeaders))).send(page.context().request);

    // Assert: one booking from 9:15 to 10:15, one record of its creation, one card; every sending leads to this booking
    const row = await us12.onlyBookingNamed(written.name);
    for (const reply of replies) {
      expect(reply.state?.status).not.toBe('error');
      expect(reply.redirect).toBe(detailPath(row.id));
    }
    expect(again.state).toBeUndefined();
    expect(again.redirect).toBe(detailPath(row.id));
    expect(row).toMatchObject({ status: 'confirmed', source: 'owner', location: PLACE.studio });
    expect(row.startsAtMs).toBe(pragueInstant(day.iso, '09:15').getTime());
    expect(row.endsAtMs).toBe(pragueInstant(day.iso, '09:15').getTime() + 60 * MINUTE);
    expect(await us12.auditCount('booking.created')).toBe(createdBefore + 1);
    expect((await us12.auditOf(row.id)).filter((entry) => entry.action === 'booking.created')).toHaveLength(1);
    expect(await us12.cardsWithPhone(written.phone)).toHaveLength(1);
  },
);
