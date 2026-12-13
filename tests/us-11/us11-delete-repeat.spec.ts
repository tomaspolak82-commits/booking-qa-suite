// US-11 AK17: the same confirmation of the deletion sent a second time (from outside the browser, from a second tab, or at the same moment) deletes
// nothing more and the application does not fall. Test cases: docs/test-cases/US-11-hromadne-smazani.md (TC-11-43 to TC-11-45). The race is made as in
// TK-04: the test holds the lock of the writes of bookings, sends both copies, waits until two connections wait for it and lets the lock go.
import { DeleteRangePage } from '../../pages/us11-delete-page';
import { requiredIds } from '../../support/us11-delete-answer';
import { deleted, fingerprintOf, idsOf, span, unchanged } from '../../support/us11-delete-data';
import { expect, test } from '../../support/us11-delete-fixtures';
import { copyOf, firstDayOf, startDelete } from '../../support/us11-delete-start';

// TC-11-43
// US-11/AK17: Když se totéž potvrzení smazání odešle podruhé, pak se nesmaže nic dalšího a aplikace nespadne. (zdroj: M-12/AK4)
test(
  'the same confirmation sent a second time deletes nothing more and the application does not fall',
  { tag: ['@US-11', '@US-11/AK17', '@M-12/AK4', '@TC-11-43'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: Z1 and Z2 on X; the list is shown and the request of "Smazat natrvalo" is captured and not sent
    const x = firstDayOf(43);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(x, '11:00', '12:00') });
    const both = [z1, z2];
    await deletePage.fill(x);
    const shown = await deletePage.show();
    expect(shown.status).toBe('confirm');
    expect(await deleteData.listed(shown.affected, x, x)).toEqual(idsOf(both));
    await expect(deletePage.deleteButton).toBeVisible();
    const original = await copyOf({ extraHTTPHeaders }, await deletePage.captureConfirm());
    const api = page.context().request;

    // Act 2: the first sending
    const first = await original.send(api);

    // Assert 2: both are deleted, each with one record
    expect(first.httpStatus).toBe(200);
    expect(first.status).toBe('saved');
    expect(await deleteData.listed(first.done, x, x)).toEqual(idsOf(both));
    expect(await deleteData.states(both)).toEqual(deleted(both));

    // Act 3: the same sending again
    const second = await original.send(api);

    // Assert 3: an empty result without an error, the same records as before (their number did not grow)
    expect(second.httpStatus).toBe(200);
    expect(second.status).toBe('saved');
    expect(second.code).toBeUndefined();
    expect(second.done).toEqual([]);
    expect(await deleteData.states(both)).toEqual(deleted(both));

    // Act 4: the owner reloads the page and shows the cancelled bookings of the day X again
    await deletePage.stopCapturing();
    await deletePage.reload();
    await deletePage.fill(x);
    const reloaded = await deletePage.show();

    // Assert 4: the application works and says that no cancelled booking is left
    expect(reloaded.httpStatus).toBe(200);
    expect(reloaded.status).toBe('saved');
    expect(reloaded.done).toEqual([]);
    await expect(deletePage.nothingMessage).toBeVisible();

    // Act 5: Z3 is written and the same confirmation is sent the third time
    const z3 = await deleteData.add({ label: 'Z3', service, status: 'cancelled', ...span(x, '14:00', '15:00') });
    const third = await original.send(api);

    // Assert 5: the old confirmation does not delete Z3: the answer asks for a new confirmation with Z3; Z3 is cancelled, in version 1, without a record
    expect(third.httpStatus).toBe(200);
    expect(third.status).toBe('confirm');
    expect(third.fingerprint).toBe(fingerprintOf(x, x, [z3]));
    expect(await deleteData.listed(third.affected, x, x)).toEqual(idsOf([z3]));
    expect(await deleteData.states([z3])).toEqual(unchanged([z3]));
  },
);

// TC-11-44
// US-11/AK17: Když se totéž potvrzení smazání odešle podruhé, pak se nesmaže nic dalšího a aplikace nespadne. (zdroj: M-12/AK4)
test(
  'the confirmation sent from a second tab after the first tab deleted nothing more and the page does not fall',
  { tag: ['@US-11', '@US-11/AK17', '@M-12/AK4', '@TC-11-44'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }) => {
    // Arrange: Z1 and Z2 on X; the owner is in two tabs, both show the list with the same confirmation
    const x = firstDayOf(44);
    const { deletePage: tabA, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(x, '11:00', '12:00') });
    const both = [z1, z2];
    const tabB = new DeleteRangePage(await page.context().newPage());
    await tabB.open();
    await tabA.fill(x);
    const shownA = await tabA.show();
    await tabB.fill(x);
    const shownB = await tabB.show();
    expect(shownA.status).toBe('confirm');
    expect(shownB.status).toBe('confirm');
    expect(shownB.fingerprint).toBe(shownA.fingerprint);
    await expect(tabA.deleteButton).toBeVisible();
    await expect(tabB.deleteButton).toBeVisible();

    // Act 2: the tab A deletes
    const first = await tabA.confirmDelete();

    // Assert 2: both are deleted, each with one record
    expect(first.httpStatus).toBe(200);
    expect(first.status).toBe('saved');
    expect(await deleteData.listed(first.done, x, x)).toEqual(idsOf(both));
    expect(await deleteData.states(both)).toEqual(deleted(both));

    // Act 3: the tab B sends the same confirmation
    const second = await tabB.confirmDelete();

    // Assert 3: nothing more is deleted, the answer is an empty result, the tab B says that no cancelled booking is left, no error, the form works
    expect(second.httpStatus).toBe(200);
    expect(second.status).toBe('saved');
    expect(second.done).toEqual([]);
    await expect(tabB.nothingMessage).toBeVisible();
    await expect(tabB.unexpectedAlert).toHaveCount(0);
    await expect(tabB.showButton).toBeEnabled();
    expect(await deleteData.states(both)).toEqual(deleted(both));
  },
);

// TC-11-45
// US-11/AK17: Když se totéž potvrzení smazání odešle podruhé, pak se nesmaže nic dalšího a aplikace nespadne. (zdroj: M-12/AK4)
test(
  'two identical confirmations sent at the same moment delete the bookings only once and neither answer is an error',
  { tag: ['@US-11', '@US-11/AK17', '@M-12/AK4', '@TC-11-45'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, writeLock, extraHTTPHeaders }) => {
    // Arrange: Z1 and Z2 on X; the list is shown and the request of "Smazat natrvalo" is captured and not sent
    const x = firstDayOf(45);
    const { deletePage, service } = await startDelete({ page, db, ownerPassword, testOwner, serverClock, testServices, deleteData, extraHTTPHeaders }, { x });
    const z1 = await deleteData.add({ label: 'Z1', service, status: 'cancelled', ...span(x, '09:00', '10:00') });
    const z2 = await deleteData.add({ label: 'Z2', service, status: 'cancelled', ...span(x, '11:00', '12:00') });
    const both = [z1, z2];
    await deletePage.fill(x);
    const shown = await deletePage.show();
    expect(shown.status).toBe('confirm');
    expect(await deleteData.listed(shown.affected, x, x)).toEqual(idsOf(both));
    await expect(deletePage.deleteButton).toBeVisible();
    const original = await copyOf({ extraHTTPHeaders }, await deletePage.captureConfirm());
    const api = page.context().request;

    // Act: the test holds the lock of the writes, sends two identical copies, waits until two connections wait for the lock and lets it go
    let answered = 0;
    await writeLock.hold();
    const sent = [original.send(api), original.send(api)].map((sending) =>
      sending.then((answer) => {
        answered += 1;
        return answer;
      }),
    );
    await writeLock.releaseWhenTwoWait(() => answered);
    const answers = await Promise.all(sent);

    // Assert: neither answer is an error; exactly one deleted both bookings (each id once), the other deleted nothing
    for (const answer of answers) {
      expect(answer.httpStatus).toBe(200);
      expect(answer.status).toBe('saved');
      expect(answer.code).toBeUndefined();
    }
    const lists = answers.map((answer) => requiredIds(answer.done, 'done').join(','));
    expect([...lists].sort()).toEqual(['', idsOf(both).join(',')].sort());

    // Assert: both bookings are gone, each with exactly one record
    expect(await deleteData.states(both)).toEqual(deleted(both));
  },
);
