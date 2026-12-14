// US-11 AK7 and AK8: the bookings of the chosen days that are pending or confirmed are listed in a warning (their count, the list and the reason) and
// stay, the cancelled ones are deleted anyway; the sentence that only cancelled bookings can be deleted stands on the page. Test cases:
// docs/test-cases/US-11-hromadne-smazani.md (TC-11-26 to TC-11-30 and TC-11-50).
import { deleteTexts } from '../../data/us11-delete';
import { requiredIds } from '../../support/us11-delete-answer';
import { deleted, fingerprintOf, idsOf, labelsOf, type Own, span, unchanged } from '../../support/us11-delete-data';
import { expect, test } from '../../support/us11-delete-fixtures';
import { addDays, firstDayOf, startDelete } from '../../support/us11-delete-start';

// TC-11-26
// US-11/AK7: Když ve vybraných dnech zůstaly čekající nebo potvrzené rezervace, pak aplikace k seznamu mazaných přidá varování s jejich počtem a seznamem a s důvodem, že se musí nejdřív zrušit; zrušené ze stejných dnů jde smazat i tak a nezrušené zůstanou. (zdroj: M-12/AK3)
test(
  'the bookings that are not cancelled are listed in a warning with their count and the reason and stay, the cancelled one is deleted',
  { tag: ['@US-11', '@US-11/AK7', '@M-12/AK3', '@TC-11-26', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: day X with the cancelled Z1, the pending P and the confirmed C
    const x = firstDayOf(26);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const p = await deleteData.add({ label: 'P', service, status: 'pending', ...span(x, '11:00', '12:00') });
    const c = await deleteData.add({ label: 'C', service, status: 'confirmed', ...span(x, '13:00', '14:00') });
    const all = [z1, p, c];

    // Act 1: "Ukázat zrušené rezervace" for the day X
    await deletePage.fill(x);
    const asked = await deletePage.show();

    // Assert 1: the list to delete holds only Z1 (the fingerprint too), the warning holds P and C with the reason and the closing sentence
    expect(asked.httpStatus).toBe(200);
    expect(asked.status).toBe('confirm');
    expect(asked.fingerprint).toBe(fingerprintOf(x, x, [z1]));
    expect(await deleteData.listed(asked.affected, x, x)).toEqual(idsOf([z1]));
    expect(requiredIds(asked.kept, 'kept')).toEqual(idsOf([p, c]));
    await expect(deletePage.count(1)).toBeVisible();
    await expect(deletePage.keptList(2)).toBeVisible();
    await expect(deletePage.keptHint(2)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), all)).toEqual(['Z1']);
    expect(labelsOf(await deletePage.itemTexts(deletePage.keptList(2)), all)).toEqual(['P', 'C']);

    // Act 2: "Smazat natrvalo"
    const confirmed = await deletePage.confirmDelete();

    // Assert 2: Z1 is deleted with one record, the warning with P and C stays on the page
    expect(confirmed.httpStatus).toBe(200);
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, x, x)).toEqual(idsOf([z1]));
    expect(requiredIds(confirmed.kept, 'kept')).toEqual(idsOf([p, c]));
    await expect(deletePage.listDone).toBeVisible();
    await expect(deletePage.keptList(2)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.keptList(2)), all)).toEqual(['P', 'C']);
    expect(await deleteData.states(all)).toEqual({ ...deleted([z1]), ...unchanged([p, c]) });
  },
);

// TC-11-27
// US-11/AK7: Když ve vybraných dnech zůstaly čekající nebo potvrzené rezervace, pak aplikace k seznamu mazaných přidá varování s jejich počtem a seznamem a s důvodem, že se musí nejdřív zrušit; zrušené ze stejných dnů jde smazat i tak a nezrušené zůstanou. (zdroj: M-12/AK3)
test(
  'the warning shows the right count of the bookings that are not cancelled: one, four and five',
  { tag: ['@US-11', '@US-11/AK7', '@M-12/AK3', '@TC-11-27'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: nothing yet; every round has its own day and its own data
    const x = firstDayOf(27);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });

    // Three rounds: one, four and five bookings that are not cancelled besides the cancelled Z
    let round = 0;
    for (const count of [1, 4, 5] as const) {
      const day = addDays(x, 4 * round);
      round += 1;
      const z = await deleteData.add({ label: 'Z', service, status: 'cancelled', ...span(day, '08:00', '09:00') });
      const kept: Own[] = [];
      for (let index = 0; index < count; index += 1) {
        const from = `${String(9 + index).padStart(2, '0')}:00`;
        const to = `${String(10 + index).padStart(2, '0')}:00`;
        kept.push(await deleteData.add({ label: `K${index + 1}`, service, status: index % 2 === 0 ? 'pending' : 'confirmed', ...span(day, from, to) }));
      }
      const all = [z, ...kept];

      // Act: "Ukázat zrušené rezervace" for the day of the round
      await deletePage.fill(day);
      const asked = await deletePage.show();

      // Assert: the form shows one booking (Z), the warning has the heading for this count with all the bookings and the reason
      expect(asked.httpStatus, `round ${round}`).toBe(200);
      expect(asked.status, `round ${round}`).toBe('confirm');
      expect(asked.fingerprint, `round ${round}`).toBe(fingerprintOf(day, day, [z]));
      expect(await deleteData.listed(asked.affected, day, day), `round ${round}`).toEqual(idsOf([z]));
      expect(requiredIds(asked.kept, 'kept'), `round ${round}`).toEqual(idsOf(kept));
      await expect(deletePage.count(1)).toBeVisible();
      await expect(deletePage.keptList(count)).toBeVisible();
      await expect(deletePage.keptHint(count)).toBeVisible();
      expect(labelsOf(await deletePage.itemTexts(deletePage.keptList(count)), all), `round ${round}`).toEqual(kept.map((own) => own.label));
      expect(await deleteData.states(all), `round ${round}`).toEqual(unchanged(all));

      // The round is tidied before the next one
      await deleteData.removeAll();
    }
  },
);

// TC-11-28
// US-11/AK7: Když ve vybraných dnech zůstaly čekající nebo potvrzené rezervace, pak aplikace k seznamu mazaných přidá varování s jejich počtem a seznamem a s důvodem, že se musí nejdřív zrušit; zrušené ze stejných dnů jde smazat i tak a nezrušené zůstanou. (zdroj: M-12/AK3)
test(
  'a pending and a confirmed booking can be deleted only after they are cancelled',
  { tag: ['@US-11', '@US-11/AK7', '@M-12/AK3', '@TC-11-28'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: day X with the cancelled Z, the pending P and the confirmed C
    const x = firstDayOf(28);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z = await deleteData.add({ label: 'Z', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const p = await deleteData.add({ label: 'P', service, status: 'pending', ...span(x, '11:00', '12:00') });
    const c = await deleteData.add({ label: 'C', service, status: 'confirmed', ...span(x, '13:00', '14:00') });
    const all = [z, p, c];

    // Act 1: the form of the deletion shows the cancelled bookings of the day X
    await deletePage.fill(x);
    const first = await deletePage.show();

    // Assert 1: the warning holds P and C
    expect(first.status).toBe('confirm');
    expect(requiredIds(first.kept, 'kept')).toEqual(idsOf([p, c]));
    await expect(deletePage.keptList(2)).toBeVisible();

    // Act 2: the form "Zrušit rezervace ve dnech" shows the bookings of the day X and "Zrušit vše" cancels P and C
    const toCancel = await deletePage.showToCancel(x);
    expect(toCancel.status).toBe('confirm');
    expect(requiredIds(toCancel.affected, 'affected')).toEqual(idsOf([p, c]));
    const cancelled = await deletePage.cancelAll();
    expect(cancelled.status).toBe('saved');
    expect(requiredIds(cancelled.done, 'done')).toEqual(idsOf([p, c]));

    // Assert 2: P and C are cancelled by the owner in version 2, each with one record "booking.cancelled"; Z is untouched
    const cancelledState = { exists: true, status: 'cancelled', cancelledBy: 'owner', version: 2, audit: ['booking.cancelled'] };
    expect(await deleteData.states(all)).toEqual({ ...unchanged([z]), P: cancelledState, C: cancelledState });

    // Act 3: the form of the deletion shows the cancelled bookings of the day X again
    await deletePage.fill(x);
    const again = await deletePage.show();

    // Assert 3: three bookings Z, P, C in the order of the start and no warning
    expect(again.status).toBe('confirm');
    expect(await deleteData.listed(again.affected, x, x)).toEqual(idsOf(all));
    expect(again.kept).toEqual([]);
    await expect(deletePage.count(3)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.listToDelete), all)).toEqual(['Z', 'P', 'C']);
    await expect(deletePage.keptWarnings).toHaveCount(0);

    // Act 4: "Smazat natrvalo"
    const confirmed = await deletePage.confirmDelete();

    // Assert 4: all three are deleted; Z has one record, P and C keep their record of the cancelling and have one of the deletion (as cancelled)
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, x, x)).toEqual(idsOf(all));
    expect(await deleteData.states(all)).toEqual({
      Z: { exists: false, audit: ['booking.deleted'] },
      P: { exists: false, audit: ['booking.cancelled', 'booking.deleted'] },
      C: { exists: false, audit: ['booking.cancelled', 'booking.deleted'] },
    });
    expect((await deleteData.auditRows(p))[1].before).toMatchObject({ status: 'cancelled' });
  },
);

// TC-11-29
// US-11/AK7: Když ve vybraných dnech zůstaly čekající nebo potvrzené rezervace, pak aplikace k seznamu mazaných přidá varování s jejich počtem a seznamem a s důvodem, že se musí nejdřív zrušit; zrušené ze stejných dnů jde smazat i tak a nezrušené zůstanou. (zdroj: M-12/AK3)
test(
  'a pending booking that appeared after the list was shown is never deleted',
  { tag: ['@US-11', '@US-11/AK7', '@M-12/AK3', '@TC-11-29'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: day X with the cancelled Z; the list is shown
    const x = firstDayOf(29);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z = await deleteData.add({ label: 'Z', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    await deletePage.fill(x);
    const asked = await deletePage.show();
    expect(asked.status).toBe('confirm');
    expect(await deleteData.listed(asked.affected, x, x)).toEqual(idsOf([z]));
    await expect(deletePage.deleteButton).toBeVisible();

    // Act: the test writes the pending Pn and the owner clicks "Smazat natrvalo"
    const pn = await deleteData.add({ label: 'Pn', service, status: 'pending', ...span(x, '14:00', '15:00') });
    const confirmed = await deletePage.confirmDelete();

    // Assert: Z is deleted at once, the page shows the deletion and the warning with Pn; Pn stays pending in version 1, without a record
    expect(confirmed.httpStatus).toBe(200);
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, x, x)).toEqual(idsOf([z]));
    expect(requiredIds(confirmed.kept, 'kept')).toEqual(idsOf([pn]));
    await expect(deletePage.listDone).toBeVisible();
    await expect(deletePage.keptList(1)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.keptList(1)), [z, pn])).toEqual(['Pn']);
    expect(await deleteData.states([z, pn])).toEqual({ ...deleted([z]), ...unchanged([pn]) });
  },
);

// TC-11-50
// US-11/AK7: Když ve vybraných dnech zůstaly čekající nebo potvrzené rezervace, pak aplikace k seznamu mazaných přidá varování s jejich počtem a seznamem a s důvodem, že se musí nejdřív zrušit; zrušené ze stejných dnů jde smazat i tak a nezrušené zůstanou. (zdroj: M-12/AK3)
test(
  'the warning shows only the bookings that start in the days',
  { tag: ['@US-11', '@US-11/AK7', '@M-12/AK3', '@TC-11-50'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: day X with the cancelled Z and the pending Pin; Pv starts the day before at 23:30 and ends on X, Cn starts right after midnight of X
    const x = firstDayOf(50);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z = await deleteData.add({ label: 'Z', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const pin = await deleteData.add({ label: 'Pin', service, status: 'pending', ...span(x, '11:00', '12:00') });
    const pv = await deleteData.add({ label: 'Pv', service, status: 'pending', ...span(addDays(x, -1), '23:30', '00:30', true) });
    const cn = await deleteData.add({ label: 'Cn', service, status: 'confirmed', ...span(addDays(x, 1), '00:00', '01:00') });
    const all = [z, pin, pv, cn];

    // Act 1: only the day X, "Ukázat zrušené rezervace"
    await deletePage.fill(x);
    const asked = await deletePage.show();

    // Assert 1: the warning is about one booking, Pin; Pv and Cn are not in it
    expect(asked.status).toBe('confirm');
    expect(asked.fingerprint).toBe(fingerprintOf(x, x, [z]));
    expect(await deleteData.listed(asked.affected, x, x)).toEqual(idsOf([z]));
    expect(requiredIds(asked.kept, 'kept')).toEqual(idsOf([pin]));
    await expect(deletePage.keptList(1)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.keptList(1)), all)).toEqual(['Pin']);

    // Act 2: "Smazat natrvalo"
    const confirmed = await deletePage.confirmDelete();

    // Assert 2: Z is deleted with one record; the warning still holds only Pin; Pin, Pv and Cn are untouched
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, x, x)).toEqual(idsOf([z]));
    expect(requiredIds(confirmed.kept, 'kept')).toEqual(idsOf([pin]));
    await expect(deletePage.listDone).toBeVisible();
    await expect(deletePage.keptList(1)).toBeVisible();
    expect(labelsOf(await deletePage.itemTexts(deletePage.keptList(1)), all)).toEqual(['Pin']);
    expect(await deleteData.states(all)).toEqual({ ...deleted([z]), ...unchanged([pin, pv, cn]) });
  },
);

// TC-11-30
// US-11/AK8: Když majitelka otevře stránku zrušení dnů, pak je u tlačítka smazání viditelně napsáno, že z bezpečnostních důvodů jde smazat jen zrušené rezervace a že čekající nebo potvrzenou je nutné nejdřív zrušit (text na stránce, ne jen ikona s nápovědou). (zdroj: M-12/AK3)
test(
  'the sentence that only cancelled bookings can be deleted is written on the page in the form of the deletion at all three moments',
  { tag: ['@US-11', '@US-11/AK8', '@M-12/AK3', '@TC-11-30'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: the page is open; day X has one cancelled Z so that "Smazat natrvalo" appears after the first step
    const x = firstDayOf(30);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z = await deleteData.add({ label: 'Z', service, status: 'cancelled', ...span(x, '09:00', '10:00') });

    // Assert 1: right after the page is opened the sentence is in the form, as a plain paragraph with the full text
    await expect(deletePage.safetySentence).toBeVisible();
    await expect(deletePage.safetySentence).toHaveText(deleteTexts.safety);
    expect(await deletePage.safetySentenceIsParagraph()).toBe(true);

    // Act 2: the first step
    await deletePage.fill(x);
    const asked = await deletePage.show();
    expect(asked.status).toBe('confirm');

    // Assert 2: the sentence stands in the same form as the button "Smazat natrvalo"
    await expect(deletePage.deleteButton).toBeVisible();
    await expect(deletePage.safetySentence).toBeVisible();
    await expect(deletePage.safetySentence).toHaveText(deleteTexts.safety);
    expect(await deletePage.safetySentenceIsParagraph()).toBe(true);

    // Act 3: the deletion
    const confirmed = await deletePage.confirmDelete();
    expect(confirmed.status).toBe('saved');
    expect(await deleteData.listed(confirmed.done, x, x)).toEqual(idsOf([z]));

    // Assert 3: after the deletion the sentence is still there
    await expect(deletePage.listDone).toBeVisible();
    await expect(deletePage.safetySentence).toBeVisible();
    await expect(deletePage.safetySentence).toHaveText(deleteTexts.safety);
    expect(await deletePage.safetySentenceIsParagraph()).toBe(true);
  },
);
