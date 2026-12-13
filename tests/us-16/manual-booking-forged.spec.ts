// US-16 AK9 (API layer): a booking written by hand with a match in the card file cannot be completed without a choice and cannot be forced
// through by a request the form does not make. Test case: docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md (TC-16-14).
// The request of the valid form is captured and never sent; its copies are sent from outside the browser through the request context of the
// page (it carries the login of the owner); every copy has a form token of its own, the other values stay.
import { randomUUID } from 'node:crypto';
import { us16Texts } from '../../data/us16';
import { Us16Manual } from '../../pages/us16-owner-pages';
import { clientAddressOf } from '../../support/audit';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { ActionCopy, replyState } from '../../support/us16-copies';
import { expect, test } from '../../support/us16-fixtures';
import { startManual } from '../../support/us16-start';

// TC-16-14
// US-16/AK9: Když majitelka zapíše rezervaci ručně a existuje klient se stejným telefonem nebo jménem, pak se rezervace neuloží, dokud majitelka klienta nezvolí. (zdroj: M-6/AK6)
test(
  'a booking with a match in the card file is not saved by a copy without a choice, with a wrong confirmation of the offer or with a wrong client',
  { tag: ['@US-16', '@US-16/AK9', '@M-6/AK6', '@TC-16-14'] },
  async ({ page, extraHTTPHeaders, db, ownerPassword, testOwner, serverClock, testServices, testSettings, assignData }) => {
    // Arrange: client M has the phone of the written booking; the form is filled and its request captured (nothing is sent)
    const { service, day } = await startManual({ page, db, ownerPassword, testOwner, serverClock, testServices, testSettings });
    const phone = uniquePhone();
    const clientM = await assignData.createCard({ phone });
    const name = uniqueName('QA Zapis');
    assignData.trackBookingName(name);
    assignData.trackCardName(name);
    const manual = new Us16Manual(page);
    await manual.open();
    await manual.fill({ serviceName: service.name, place: 'u nás', isoDay: day, time: '10:00', name, phone });
    const original = await ActionCopy.of(await manual.captureSubmitRequest(), clientAddressOf(extraHTTPHeaders));
    expect(original.fieldValue('client')).toBe('new');
    const send = (copy: ActionCopy) => copy.withFields({ formToken: randomUUID() }).send(page.context().request);
    const nothingSaved = async (step: string): Promise<void> => {
      expect(await assignData.bookingsByName(name), `${step}: no booking`).toEqual([]);
      expect(await assignData.cardsByPhone(phone), `${step}: no new card`).toEqual([clientM]);
      expect(await assignData.cardsByName(name), `${step}: no card with the name of the booking`).toEqual([]);
    };

    // Step 1: "Nový klient" and no confirmation of the offer: the server offers the match again
    const withoutCheck = await send(original);
    expect(withoutCheck.httpStatus).toBe(200);
    expect(replyState(withoutCheck.text)).toEqual({ status: 'confirm', hasClients: true });
    await nothingSaved('step 1');

    // Step 2: "Nový klient" and a wrong confirmation of the offer: the same
    const wrongCheck = await send(original.withAddedField('clientChecked', randomUUID()));
    expect(wrongCheck.httpStatus).toBe(200);
    expect(replyState(wrongCheck.text)).toEqual({ status: 'confirm', hasClients: true });
    await nothingSaved('step 2');

    // Step 3: an empty choice of the client: refused with the request to choose
    const emptyChoice = await send(original.withFields({ client: '' }));
    expect(emptyChoice.httpStatus).toBe(200);
    expect(replyState(emptyChoice.text)).toMatchObject({ status: 'error', code: us16Texts.codes.clientNotFound });
    await nothingSaved('step 3');

    // Step 4: a client that does not exist: refused with the request to choose
    const unknownClient = await send(original.withFields({ client: randomUUID() }));
    expect(unknownClient.httpStatus).toBe(200);
    expect(replyState(unknownClient.text)).toMatchObject({ status: 'error', code: us16Texts.codes.clientNotFound });
    await nothingSaved('step 4');
  },
);
