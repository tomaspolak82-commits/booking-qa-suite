// US-10 AK16: the second cancellation of the same booking is refused, overwrites nothing and writes no audit record, whether the owner
// chooses another or the same reason. Test case: docs/test-cases/US-10-potvrzeni-a-zruseni.md (TC-10-20).
import { codes, us10Texts } from '../../data/us10-confirm';
import { Us10ConfirmDetail } from '../../pages/us10-confirm-detail';
import { expect, test } from '../../support/us10-confirm-fixtures';
import { startUs10 } from '../../support/us10-confirm-start';

// TC-10-20
// US-10/AK16: Když majitelka zruší rezervaci, která už je zrušená, pak se druhé zrušení odmítne a nezapíše se další auditní záznam. (zdroj: M-3/AK5)
// US-10/AK5 and TC-10-10: step 2 (tab A cancels at the wish of the client) is the former test of TC-10-10, removed as a duplicate on 2026-12-14.
test(
  'a second and third cancellation of a cancelled booking are refused and keep the first reason and the one audit record',
  { tag: ['@US-10', '@US-10/AK16', '@US-10/AK5', '@M-3/AK5', '@TC-10-10', '@TC-10-20'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: a pending booking R; three tabs A, B and C show its detail with the form "Zrušit rezervaci"
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });
    const tabA = new Us10ConfirmDetail(page);
    const tabB = new Us10ConfirmDetail(await page.context().newPage());
    const tabC = new Us10ConfirmDetail(await page.context().newPage());
    for (const tab of [tabA, tabB, tabC]) {
      await tab.open(booking.id);
      await expect(tab.cancelForm).toBeVisible();
    }

    // Step 2: tab A cancels with "Na přání klienta"; the booking is cancelled by the client in version 2 with one record
    const first = await tabA.cancel('client');
    expect(first.status).toBe(200);
    expect(await first.state()).toEqual({ status: 'saved' });
    await expect(tabA.status).toHaveText(us10Texts.status.cancelled);
    const afterFirst = await confirmData.snapshot(booking.id);
    expect(afterFirst.row).toMatchObject({ status: 'cancelled', cancelledBy: 'client', version: 2 });
    expect(afterFirst.audit).toHaveLength(1);
    expect(afterFirst.audit[0]).toMatchObject({ action: 'booking.cancelled', before: { status: 'pending' }, after: { status: 'cancelled', cancelledBy: 'client' } });

    // Steps 3 and 4: tab B cancels with the other reason "Ruším já": refused, nothing changes
    const second = await tabB.cancel('owner');
    expect(second.status).toBe(200);
    expect(await second.state()).toEqual({ status: 'error', code: codes.alreadyCancelled });
    expect(await confirmData.snapshot(booking.id)).toEqual(afterFirst);

    // Steps 5 and 6: tab C cancels with the same reason "Na přání klienta": refused as well, nothing changes
    const third = await tabC.cancel('client');
    expect(third.status).toBe(200);
    expect(await third.state()).toEqual({ status: 'error', code: codes.alreadyCancelled });
    expect(await confirmData.snapshot(booking.id)).toEqual(afterFirst);
  },
);
