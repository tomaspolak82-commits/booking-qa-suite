// US-16 AK4: confirming with a new card is all or nothing: when the audit record cannot be written, neither the confirmation nor the card is saved.
// Test case: docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md (TC-16-06). The failure is made on the audit record of the confirmation
// (the last part of the transaction, after the card is inserted and the booking is changed); the first part cannot be made to fail (the
// id of the new card is not known beforehand), so AK4 is proved here only for the last part.
import { us16Texts } from '../../data/us16';
import { Us16Detail } from '../../pages/us16-owner-pages';
import { signInOwner } from '../../support/overview-session';
import { expect, test } from '../../support/us16-fixtures';
import { createService, farDay } from '../../support/us16-start';

// TC-16-06
// US-16/AK4: Když majitelka potvrdí rezervaci, pak se potvrzení, založení nebo přiřazení klienta a auditní záznam uloží buď všechno, nebo nic: když selže jedna část, neuloží se nic. (zdroj: M-6/AK1)
test(
  'when the audit record of the confirmation cannot be written neither the confirmation nor the new card is saved',
  { tag: ['@US-16', '@US-16/AK4', '@M-6/AK1', '@TC-16-06'] },
  async ({ page, ownerPassword, testOwner, testServices, assignData, bookingAuditFailure }) => {
    // Arrange: R pending without a match (so "Nový klient" is chosen); the audit record "booking.confirmed" of R is ready to fail
    const service = await createService(testServices);
    const booking = await assignData.addBooking({ service, isoDay: farDay(6), from: '10:00', to: '11:00', status: 'pending' });
    assignData.trackCardPhone(booking.phone);
    assignData.trackCardName(booking.name);
    await bookingAuditFailure.arm('booking.confirmed', booking.id);
    await signInOwner(page, ownerPassword, testOwner);
    const detail = new Us16Detail(page);
    await detail.open(booking.id);
    expect(await detail.choice(booking.name).chosenLabel()).toBe(`${us16Texts.newClient}: ${booking.name}`);
    const createdBefore = await assignData.auditCount('client.created');

    // Step 2: "Potvrdit": the answer is the error, the page shows the message
    const failed = await detail.confirm(booking.name);
    expect(failed.status).toBe(200);
    expect(await failed.state()).toEqual({ status: 'error', code: 'UNEXPECTED' });
    await expect(detail.alertWith(us16Texts.errors.unexpected)).toBeVisible();

    // Assert: nothing was saved: still pending in version 1, no card, no record of the card and none of the confirmation
    expect(await assignData.booking(booking.id)).toMatchObject({ status: 'pending', version: 1, clientId: null });
    expect(await assignData.cardsByPhone(booking.phone)).toEqual([]);
    expect(await assignData.cardsByName(booking.name)).toEqual([]);
    expect(await assignData.auditCount('client.created')).toBe(createdBefore);
    expect(await assignData.audit(booking.id)).toEqual([]);

    // Step 3 and 4: the cause removed, "Potvrdit" once more: now it is saved
    await bookingAuditFailure.disarm();
    const saved = await detail.confirm(booking.name);
    expect(saved.status).toBe(200);
    expect(await saved.state()).toMatchObject({ status: 'saved' });
    await expect(detail.status).toHaveText(us16Texts.status.confirmed);
    const cards = await assignData.cardsByPhone(booking.phone);
    expect(cards).toHaveLength(1);
    expect(await assignData.booking(booking.id)).toMatchObject({ status: 'confirmed', clientId: cards[0].id });
    expect(await assignData.auditActions(booking.id, 'booking.confirmed')).toHaveLength(1);
    expect(await assignData.auditActions(cards[0].id, 'client.created')).toHaveLength(1);
    expect(await assignData.auditCount('client.created')).toBe(createdBefore + 1);
  },
);
