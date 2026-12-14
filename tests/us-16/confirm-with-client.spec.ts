// US-16 AK2 and AK3: confirming a pending booking with the client chosen in the bar or in the detail: "Nový klient" is chosen beforehand when
// nobody matches, nothing is chosen when somebody does, and the server refuses a confirmation without a client that exists.
// Test cases: docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md (TC-16-03, TC-16-04, TC-16-05).
import { randomUUID } from 'node:crypto';
import { us16Texts } from '../../data/us16';
import { Us16Bar, Us16Detail } from '../../pages/us16-owner-pages';
import { clientAddressOf } from '../../support/audit';
import { signInOwner } from '../../support/overview-session';
import { ActionCopy, replyState } from '../../support/us16-copies';
import { cardLabel } from '../../support/us16-data';
import { expect, test } from '../../support/us16-fixtures';
import { createService, farDay } from '../../support/us16-start';

// TC-16-03
// US-16/AK2: Když pro potvrzovanou rezervaci neexistuje žádný klient se stejným telefonem nebo jménem, pak je předvybraný „Nový klient“. (zdroj: M-6/AK1)
test(
  'without a match "Nový klient" is chosen beforehand and confirming from the bar and from the detail creates a card from the booking',
  { tag: ['@US-16', '@US-16/AK2', '@M-6/AK1', '@TC-16-03', '@core'] },
  async ({ page, ownerPassword, testOwner, testServices, assignData }) => {
    // Arrange: R1 at the studio and R2 at the client's home (with an address), both with a unique name and phone; other clients exist
    const service = await createService(testServices);
    await assignData.createCard();
    const r1 = await assignData.addBooking({ service, isoDay: farDay(3), from: '10:00', to: '11:00', status: 'pending' });
    const r2 = await assignData.addBooking({ service, isoDay: farDay(3), from: '12:00', to: '13:00', status: 'pending', location: 'client_home', address: 'Dlouhá 12, Praha' });
    assignData.trackCardPhone(r1.phone);
    assignData.trackCardPhone(r2.phone);
    await signInOwner(page, ownerPassword, testOwner);

    // Act: R1 in the bar, "Potvrdit" without touching the choice
    const bar = new Us16Bar(page);
    await bar.open();
    await expect(bar.row(r1.name)).toBeVisible();
    expect(await bar.choice(r1.name).chosenLabel()).toBe(`${us16Texts.newClient}: ${r1.name}`);
    expect((await bar.confirm(r1.name)).status).toBe(200);
    await expect(bar.row(r1.name)).toHaveCount(0);

    // Assert: R1 is confirmed and belongs to one new card with its name and phone and no address
    const cards1 = await assignData.cardsByPhone(r1.phone);
    expect(cards1).toHaveLength(1);
    expect(cards1[0]).toMatchObject({ name: r1.name, phone: r1.phone, address: null });
    expect(await assignData.booking(r1.id)).toMatchObject({ status: 'confirmed', clientId: cards1[0].id });
    const confirmed1 = await assignData.auditActions(r1.id, 'booking.confirmed');
    expect(confirmed1).toHaveLength(1);
    expect(confirmed1[0].after).toEqual({ status: 'confirmed', clientId: cards1[0].id });

    // Act: R2 in the detail, "Potvrdit" without touching the choice
    const detail = new Us16Detail(page);
    await detail.open(r2.id);
    expect(await detail.choice(r2.name).chosenLabel()).toBe(`${us16Texts.newClient}: ${r2.name}`);
    expect((await detail.confirm(r2.name)).status).toBe(200);

    // Assert: the detail shows the confirmed booking and its client; R2 has a new card with the address of the booking
    await expect(detail.status).toHaveText(us16Texts.status.confirmed);
    await expect(detail.client).toHaveText(`${r2.name} · ${r2.phone}`);
    const cards2 = await assignData.cardsByPhone(r2.phone);
    expect(cards2).toHaveLength(1);
    expect(cards2[0]).toMatchObject({ name: r2.name, phone: r2.phone, address: r2.address });
    expect(await assignData.booking(r2.id)).toMatchObject({ status: 'confirmed', clientId: cards2[0].id });
    const confirmed2 = await assignData.auditActions(r2.id, 'booking.confirmed');
    expect(confirmed2).toHaveLength(1);
    expect(confirmed2[0].after).toEqual({ status: 'confirmed', clientId: cards2[0].id });
  },
);

// TC-16-04
// US-16/AK3: Když pro potvrzovanou rezervaci existuje klient se stejným telefonem nebo jménem, pak není nic předvybráno a majitelka musí klienta zvolit, aby potvrzení proběhlo. (zdroj: M-6/AK1)
test(
  'with a match nothing is chosen, confirming does not go without a choice and goes with the matching client',
  { tag: ['@US-16', '@US-16/AK3', '@M-6/AK1', '@TC-16-04'] },
  async ({ page, ownerPassword, testOwner, testServices, assignData }) => {
    // Arrange: R pending; M has the phone of R and another name
    const service = await createService(testServices);
    const booking = await assignData.addBooking({ service, isoDay: farDay(4), from: '10:00', to: '11:00', status: 'pending' });
    const clientM = await assignData.createCard({ phone: booking.phone });
    await signInOwner(page, ownerPassword, testOwner);
    const bar = new Us16Bar(page);
    await bar.open();
    await expect(bar.row(booking.name)).toBeVisible();
    const choice = bar.choice(booking.name);

    // Step 1: nobody is chosen, the prompt is shown
    expect(await choice.chosenLabel()).toBeUndefined();
    expect(await choice.shownLabel()).toBe(us16Texts.choose);

    // Step 2: "Potvrdit" without a choice: the browser stops the form, nothing is sent, the field is invalid, the booking stays pending
    expect(await bar.clickConfirmCountingSubmits(booking.name)).toBe(0);
    expect(await choice.isValid()).toBe(false);
    expect(await assignData.booking(booking.id)).toMatchObject({ status: 'pending', clientId: null, version: 1 });

    // Steps 3 and 4: M chosen, "Potvrdit"
    await choice.choose(cardLabel(clientM));
    expect((await bar.confirm(booking.name)).status).toBe(200);
    await expect(bar.row(booking.name)).toHaveCount(0);

    // Assert: confirmed, it belongs to M, no new card, M unchanged and without an audit row, the confirmation names M
    expect(await assignData.booking(booking.id)).toMatchObject({ status: 'confirmed', clientId: clientM.id });
    expect(await assignData.cardsByPhone(booking.phone)).toEqual([clientM]);
    expect(await assignData.audit(clientM.id)).toEqual([]);
    const confirmed = await assignData.auditActions(booking.id, 'booking.confirmed');
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0].after).toEqual({ status: 'confirmed', clientId: clientM.id });
  },
);

// TC-16-05
// US-16/AK3: Když pro potvrzovanou rezervaci existuje klient se stejným telefonem nebo jménem, pak není nic předvybráno a majitelka musí klienta zvolit, aby potvrzení proběhlo. (zdroj: M-6/AK1)
test(
  'the server refuses a confirmation without a client and with a client that does not exist, then confirms with the chosen client',
  { tag: ['@US-16', '@US-16/AK3', '@M-6/AK1', '@TC-16-05', '@core'] },
  async ({ page, extraHTTPHeaders, ownerPassword, testOwner, testServices, assignData }) => {
    // Arrange: R pending; M has the phone of R
    const service = await createService(testServices);
    const booking = await assignData.addBooking({ service, isoDay: farDay(5), from: '10:00', to: '11:00', status: 'pending' });
    const clientM = await assignData.createCard({ phone: booking.phone });
    await signInOwner(page, ownerPassword, testOwner);
    const nothingChanged = async (): Promise<void> => {
      expect(await assignData.booking(booking.id)).toMatchObject({ status: 'pending', clientId: null, version: 1 });
      expect(await assignData.cardsByPhone(booking.phone)).toEqual([clientM]);
      expect(await assignData.auditActions(booking.id, 'booking.confirmed')).toEqual([]);
    };

    // Preparation: the request of the confirmation with M chosen is captured in another tab and never sent (its copy is step 4)
    const sampleTab = await page.context().newPage();
    const sampleDetail = new Us16Detail(sampleTab);
    await sampleDetail.open(booking.id);
    await sampleDetail.choice(booking.name).choose(cardLabel(clientM));
    const copy = await ActionCopy.of(await sampleDetail.captureConfirmRequest(booking.name), clientAddressOf(extraHTTPHeaders));
    await sampleTab.close();
    await nothingChanged();

    // Steps 1 to 3: the detail, the checks of the browser switched off, "Potvrdit" without a choice
    const detail = new Us16Detail(page);
    await detail.open(booking.id);
    await detail.choice(booking.name).switchOffBrowserChecksOfForm();
    const answer = await detail.confirm(booking.name);
    expect(answer.status).toBe(200);
    expect(await answer.state()).toEqual({ status: 'error', code: 'CLIENT_NOT_FOUND' });
    await expect(detail.alertWith(us16Texts.errors.clientNotFound)).toBeVisible();
    await nothingChanged();

    // Step 4: the same confirmation with the number of a client that does not exist
    const reply = await copy.withFields({ client: randomUUID() }).send(page.context().request);
    expect(reply.httpStatus).toBe(200);
    expect(replyState(reply.text)).toMatchObject({ status: 'error', code: 'CLIENT_NOT_FOUND' });
    await nothingChanged();

    // Step 5: the detail opened again, M chosen, "Potvrdit"
    await detail.open(booking.id);
    await detail.choice(booking.name).choose(cardLabel(clientM));
    expect((await detail.confirm(booking.name)).status).toBe(200);
    await expect(detail.client).toHaveText(cardLabel(clientM));
    expect(await assignData.booking(booking.id)).toMatchObject({ status: 'confirmed', clientId: clientM.id });
    expect(await assignData.cardsByPhone(booking.phone)).toEqual([clientM]);
    const confirmed = await assignData.auditActions(booking.id, 'booking.confirmed');
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0].after).toEqual({ status: 'confirmed', clientId: clientM.id });
  },
);
