// US-16 AK11 and AK12: in the detail of a pending or a cancelled booking the client cannot be assigned or changed: there is no "Uložit klienta"
// and the server refuses a copy of that form. Test cases: docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md (TC-16-17, TC-16-18).
// The copy comes from the detail of a helper booking X (confirmed): the click on "Uložit klienta" is captured and never sent; in the copy the
// booking, the version and the client are replaced.
import { us16Texts } from '../../data/us16';
import { Us16Detail } from '../../pages/us16-owner-pages';
import { clientAddressOf } from '../../support/audit';
import { signInOwner } from '../../support/overview-session';
import { ActionCopy, replyState } from '../../support/us16-copies';
import { cardLabel, type Us16Data } from '../../support/us16-data';
import { expect, test } from '../../support/us16-fixtures';
import { createService, farDay } from '../../support/us16-start';
import type { PreparedService } from '../../support/services';
import type { APIRequestContext, Page } from '@playwright/test';

// Opens the detail of the helper booking X in another tab, chooses `clientLabel` and captures the request of "Uložit klienta" without sending it.
async function captureAssignCopy(
  page: Page,
  data: Us16Data,
  input: { service: PreparedService; isoDay: string; clientLabel: string; clientAddress: string },
): Promise<ActionCopy> {
  const helper = await data.addBooking({ service: input.service, isoDay: input.isoDay, from: '14:00', to: '15:00', status: 'confirmed' });
  const tab = await page.context().newPage();
  const detail = new Us16Detail(tab);
  await detail.open(helper.id);
  await detail.choice(helper.name).choose(input.clientLabel);
  const copy = await ActionCopy.of(await detail.captureAssignRequest(), input.clientAddress);
  await tab.close();
  return copy;
}

async function sendRefusedCopy(
  api: APIRequestContext,
  copy: ActionCopy,
  target: { bookingId: string; version: number; clientId: string },
): Promise<void> {
  const reply = await copy.withFields({ bookingId: target.bookingId, version: String(target.version), client: target.clientId }).send(api);
  expect(reply.httpStatus).toBe(200);
  expect(replyState(reply.text)).toMatchObject({ status: 'error', code: us16Texts.codes.notConfirmed });
}

// TC-16-17
// US-16/AK11: Když majitelka otevře detail čekající rezervace, pak v něm nejde klienta přiřadit ani změnit. (zdroj: M-6/AK6)
test(
  'in the detail of a pending booking there is no "Uložit klienta" and the server refuses its copy',
  { tag: ['@US-16', '@US-16/AK11', '@M-6/AK6', '@TC-16-17'] },
  async ({ page, extraHTTPHeaders, ownerPassword, testOwner, testServices, assignData }) => {
    // Arrange: a pending booking R; client E; the copy of "Uložit klienta" of a confirmed booking X
    const service = await createService(testServices);
    const booking = await assignData.addBooking({ service, isoDay: farDay(17), from: '10:00', to: '11:00', status: 'pending' });
    const clientE = await assignData.createCard();
    await signInOwner(page, ownerPassword, testOwner);
    const copy = await captureAssignCopy(page, assignData, {
      service,
      isoDay: farDay(17),
      clientLabel: cardLabel(clientE),
      clientAddress: clientAddressOf(extraHTTPHeaders),
    });

    // Steps 1 and 2: the detail of R has the choice as a part of the confirmation, but no "Uložit klienta"
    const detail = new Us16Detail(page);
    await detail.open(booking.id);
    await expect(detail.confirmButton(booking.name)).toBeVisible();
    await expect(detail.choice(booking.name).select).toBeVisible();
    await expect(detail.assignButton).toHaveCount(0);
    await expect(detail.assignForm).toHaveCount(0);

    // Step 3: the copy with R and E: refused as "not confirmed"; R stays pending in the same version without a client and without a record
    await sendRefusedCopy(page.context().request, copy, { bookingId: booking.id, version: 1, clientId: clientE.id });
    expect(await assignData.booking(booking.id)).toMatchObject({ status: 'pending', version: 1, clientId: null });
    expect(await assignData.auditActions(booking.id, 'booking.client_assigned')).toEqual([]);
  },
);

// TC-16-18
// US-16/AK12: Když majitelka otevře detail zrušené rezervace, pak v něm nejde klienta přiřadit ani změnit. (zdroj: M-6/AK6)
test(
  'in the detail of a cancelled booking there is no "Uložit klienta" and the server refuses its copy',
  { tag: ['@US-16', '@US-16/AK12', '@M-6/AK6', '@TC-16-18'] },
  async ({ page, extraHTTPHeaders, ownerPassword, testOwner, testServices, assignData }) => {
    // Arrange: a cancelled booking R that belongs to client C; client E; the copy of "Uložit klienta" of a confirmed booking X
    const service = await createService(testServices);
    const clientC = await assignData.createCard();
    const clientE = await assignData.createCard();
    const booking = await assignData.addBooking({ service, isoDay: farDay(18), from: '10:00', to: '11:00', status: 'cancelled', clientId: clientC.id });
    await signInOwner(page, ownerPassword, testOwner);
    const copy = await captureAssignCopy(page, assignData, {
      service,
      isoDay: farDay(18),
      clientLabel: cardLabel(clientE),
      clientAddress: clientAddressOf(extraHTTPHeaders),
    });
    const before = await assignData.booking(booking.id);

    // Steps 1 and 2: the detail shows C, no "Uložit klienta"
    const detail = new Us16Detail(page);
    await detail.open(booking.id);
    await expect(detail.client).toHaveText(cardLabel(clientC));
    await expect(detail.assignButton).toHaveCount(0);
    await expect(detail.assignForm).toHaveCount(0);

    // Step 3: the copy with R and E: refused as "not confirmed"; R stays cancelled and with C, in the same version, without a record
    await sendRefusedCopy(page.context().request, copy, { bookingId: booking.id, version: before.version, clientId: clientE.id });
    expect(await assignData.booking(booking.id)).toEqual(before);
    expect(before).toMatchObject({ status: 'cancelled', cancelledBy: 'owner', clientId: clientC.id });
    expect(await assignData.auditActions(booking.id, 'booking.client_assigned')).toEqual([]);
  },
);
