// US-10 AK4: a cancellation sent without the choice of the reason ("Na přání klienta" or "Ruším já") cancels nothing, in the browser and at
// the server. Test cases: docs/test-cases/US-10-potvrzeni-a-zruseni.md (TC-10-07, TC-10-08).
import { codes, us10Texts } from '../../data/us10-confirm';
import { SubmissionTraffic } from '../../pages/booking-submission';
import { Us10ConfirmDetail } from '../../pages/us10-confirm-detail';
import { Us10ConfirmCopy } from '../../support/us10-confirm-copy';
import { expect, test } from '../../support/us10-confirm-fixtures';
import { startUs10 } from '../../support/us10-confirm-start';
import { replyState } from '../../support/us16-copies';

// TC-10-07
// US-10/AK4: Když majitelka odešle zrušení bez volby „Na přání klienta“ nebo „Ruším já“, pak se rezervace nezruší. (zdroj: M-3/AK5)
test(
  'a cancellation without a chosen reason is not sent by the browser and the booking stays pending',
  { tag: ['@US-10', '@US-10/AK4', '@M-3/AK5', '@TC-10-07'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: a pending booking R; the detail shows both reasons, none chosen
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });
    const detail = new Us10ConfirmDetail(page);
    await detail.open(booking.id);
    await expect(detail.reasonRadio('client')).not.toBeChecked();
    await expect(detail.reasonRadio('owner')).not.toBeChecked();

    // Act: "Zrušit rezervaci" without a choice; the count of requests and of submit events is read after the click (the browser decides
    // about its own check during the click, so a zero is final)
    const traffic = await new SubmissionTraffic(page).watchSubmissions();
    await detail.clickCancelWithoutReason();

    // Assert: nothing went to the server, the form was not even submitted, the browser marks the choice as required and missing
    expect(traffic.requests()).toBe(0);
    expect(await traffic.submitEvents()).toBe(0);
    expect(await detail.reasonIsRequiredAndMissing()).toBe(true);
    await expect(detail.status).toHaveText(us10Texts.status.pending);
    const after = await confirmData.snapshot(booking.id);
    expect(after.row).toMatchObject({ status: 'pending', cancelledBy: null, version: 1 });
    expect(after.audit).toEqual([]);
  },
);

// TC-10-08
// US-10/AK4: Když majitelka odešle zrušení bez volby „Na přání klienta“ nebo „Ruším já“, pak se rezervace nezruší. (zdroj: M-3/AK5)
// Server hlídá totéž zvlášť: kopie požadavku bez volby, s prázdnou volbou a s neznámou volbou se odmítnou, nezměněná kopie projde.
test(
  'the server refuses copies of the cancellation with a missing, empty or unknown reason and accepts the unchanged copy',
  { tag: ['@US-10', '@US-10/AK4', '@M-3/AK5', '@TC-10-08', '@core'] },
  async ({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings, confirmData }) => {
    // Arrange: a pending booking R
    const { service, day } = await startUs10({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const booking = await confirmData.addBooking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });
    const detail = new Us10ConfirmDetail(page);
    await detail.open(booking.id);

    // Step 1: the owner chooses "Ruším já" and clicks; the request is captured and its sending from the browser is cancelled
    const captured = await detail.captureCancelRequest('owner');
    const original = await Us10ConfirmCopy.of(captured, testOwner.address);
    expect(original.fieldValue('cancelledBy')).toBe('owner');
    expect((await confirmData.row(booking.id)).status).toBe('pending');

    // Steps 2 to 4: three copies, each refused with CANCEL_REASON_MISSING and each leaving the booking as it was
    const wrongCopies = {
      missing: original.withoutField('cancelledBy'),
      empty: original.withFields({ cancelledBy: '' }),
      unknown: original.withFields({ cancelledBy: 'nikdo' }),
    };
    for (const [kind, copy] of Object.entries(wrongCopies)) {
      const reply = await copy.send(page.context().request);
      expect(reply.httpStatus, kind).toBe(200);
      expect(replyState(reply.text), kind).toMatchObject({ status: 'error', code: codes.cancelReasonMissing });
      const unchanged = await confirmData.snapshot(booking.id);
      expect(unchanged.row, kind).toMatchObject({ status: 'pending', cancelledBy: null, version: 1 });
      expect(unchanged.audit, kind).toEqual([]);
    }

    // Step 5: the unchanged copy cancels the booking, so only the reason made the others fail
    const control = await original.send(page.context().request);
    expect(control.httpStatus).toBe(200);
    expect(replyState(control.text)).toMatchObject({ status: 'saved' });
    const after = await confirmData.snapshot(booking.id);
    expect(after.row).toMatchObject({ status: 'cancelled', cancelledBy: 'owner', version: 2 });
    expect(after.audit).toHaveLength(1);
    expect(after.audit[0]).toMatchObject({ action: 'booking.cancelled', actor: 'owner' });
  },
);
