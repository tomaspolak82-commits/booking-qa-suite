// US-10 AK7: when the audit record of a cancellation cannot be written, the booking stays as it was and its time stays taken; after the
// cause is gone, the same cancellation goes through. Test case: docs/test-cases/US-10-potvrzeni-a-zruseni.md (TC-10-13).
// The failure is made by a rule in qa.audit_fail_rules for the action and the id of the booking (docs/decisions.md, "Vyvolání chyby zápisu auditu").
import { codes, OFFER_STUDIO, us10Texts } from '../../data/us10-confirm';
import { Us10ConfirmClientOffer } from '../../pages/us10-confirm-client-offer';
import { Us10ConfirmDetail } from '../../pages/us10-confirm-detail';
import { newClientContext, secondClientAddress } from '../../support/second-client';
import { expect, test } from '../../support/us10-confirm-fixtures';
import { startUs10 } from '../../support/us10-confirm-start';

// TC-10-13
// US-10/AK7: Když při zrušení rezervace selže zápis auditu, pak rezervace zůstane nezrušená. (zdroj: M-3/AK5)
test(
  'a failing audit write keeps the booking pending and its time taken, and the cancellation goes through when the cause is gone',
  { tag: ['@US-10', '@US-10/AK7', '@M-3/AK5', '@TC-10-13'] },
  async ({ page, browser, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData, bookingAuditFailure }) => {
    // Arrange: a pending booking R; the audit record "booking.cancelled" of R fails to be written (proved without the application)
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });
    await bookingAuditFailure.arm('booking.cancelled', booking.id);
    await bookingAuditFailure.proveFires('booking.cancelled', booking.id);
    const before = await confirmData.snapshot(booking.id);
    const detail = new Us10ConfirmDetail(page);
    await detail.open(booking.id);

    // Steps 2 and 3: the cancellation with "Ruším já" ends with an unexpected error and the form shows the message
    const refused = await detail.cancel('owner');
    expect(refused.status).toBe(200);
    expect(await refused.state()).toEqual({ status: 'error', code: codes.unexpected });
    await expect(detail.alertWith(us10Texts.unexpected)).toBeVisible();

    // Assert: R and its records are as before (nothing was cancelled, the write was rolled back); the client is still not offered 10:00
    expect(await confirmData.snapshot(booking.id)).toEqual(before);
    expect(before.row).toMatchObject({ status: 'pending', cancelledBy: null, version: 1 });
    const clientContext = await newClientContext(browser, secondClientAddress());
    try {
      const client = new Us10ConfirmClientOffer(await clientContext.newPage());
      expect(await client.timesFor(OFFER_STUDIO, service.name, day)).not.toContain('10:00');
    } finally {
      await clientContext.close();
    }

    // Steps 4 to 6: the rule is removed, the detail is loaded anew and the same cancellation goes through
    await bookingAuditFailure.disarm();
    await detail.open(booking.id);
    const accepted = await detail.cancel('owner');
    expect(accepted.status).toBe(200);
    expect(await accepted.state()).toEqual({ status: 'saved' });
    await expect(detail.status).toHaveText(us10Texts.status.cancelled);
    const after = await confirmData.snapshot(booking.id);
    expect(after.row).toMatchObject({ status: 'cancelled', cancelledBy: 'owner', version: 2 });
    expect(after.audit).toHaveLength(1);
    expect(after.audit[0]).toMatchObject({ action: 'booking.cancelled', before: { status: 'pending' } });
  },
);
