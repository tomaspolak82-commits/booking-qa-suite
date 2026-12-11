// US-05 AK16: the booking is not saved when the audit record cannot be written, and the client gets a message with the phone.
// Test case: docs/test-cases/US-05-odolnost-odeslani.md (TC-05-32). A real database outage is not automated (TC-05-33, code review).
import { ERROR_CONTACT_TEXT, ERROR_TEXT, OWNER_CONTACT_PHONE, TEST_SERVICE } from '../../data/booking-data';
import { BookingPage } from '../../pages/booking-page';
import { clientAddressOf } from '../../support/audit';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';

// TC-05-32
// US-05/AK16: Když se uložení vrátí zpět (výpadek před potvrzením uložení nebo selhání zápisu do auditního záznamu), pak klient uvidí
// srozumitelnou hlášku s kontaktním telefonem a rezervace není uložena. (zdroj: R-11/AK1)
test(
  'a failed audit write saves nothing and shows the message with the owner phone, then the same form is saved',
  { tag: ['@US-05', '@US-05/AK16', '@R-11/AK1', '@TC-05-32'] },
  async ({ page, extraHTTPHeaders, testServices, testBookings, testContact, testAudit, auditFailure }) => {
    // Arrange: own service and client, the owner's phone of our own, a rule that makes the audit write of this client fail
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const clientName = uniqueName('QA Klient');
    const phone = uniquePhone();
    testBookings.track(clientName);
    const day = firstOpenDayFromDayAfterTomorrow();
    const clientAddress = clientAddressOf(extraHTTPHeaders);
    await testContact.set(OWNER_CONTACT_PHONE);
    await auditFailure.arm('booking.created', clientName);
    const auditBefore = await testAudit.bookingCreatedCount();
    const submissionsBefore = await testAudit.submissionsFor(clientAddress);

    // Act: the first send, while the audit write fails
    const booking = new BookingPage(page);
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    const time = await booking.chooseFirstTime();
    await booking.fillClient(clientName, phone);
    await booking.submitAndWaitForReply();

    // Precondition: the failure rule fired. When the booking went through, the rule is not installed and the test cannot
    // say anything about AK16 (BLOKOVÁNO), which is not a failure of the application.
    expect(await testBookings.findByCustomerName(clientName), 'BLOKOVÁNO: the audit failure rule did not fire').toHaveLength(0);

    // Assert: the message, the phone from the table and the form kept as the client filled it
    const ownerPhone = await testContact.current();
    await expect(booking.errorAlert).toContainText(ERROR_TEXT.UNEXPECTED);
    await expect(booking.errorAlert).toContainText(ERROR_CONTACT_TEXT);
    await expect(booking.errorContactLink).toHaveText(ownerPhone);
    await expect(booking.errorContactLink).toHaveAttribute('href', `tel:${ownerPhone.replaceAll(' ', '')}`);
    await expect(booking.confirmation).toBeHidden();
    await expect(booking.nameField).toHaveValue(clientName);
    await expect(booking.phoneField).toHaveValue(phone);
    await expect(booking.selectedTimeOption).toHaveValue(time);

    // Assert: nothing is left behind, neither the booking nor the audit record nor the count for the client's address
    expect(await testBookings.findByCustomerName(clientName)).toHaveLength(0);
    expect(await testAudit.bookingCreatedCount()).toBe(auditBefore);
    expect(await testAudit.submissionsFor(clientAddress)).toBe(submissionsBefore);

    // Act: the cause is removed and the same form is sent again on the same page
    await auditFailure.disarm();
    await booking.submitAndWaitForReply();

    // Assert: now it is saved, with its own audit record and its own count
    await expect(booking.confirmationHeading).toBeVisible();
    const stored = await testBookings.findByCustomerName(clientName);
    expect(stored).toHaveLength(1);
    expect(await testAudit.bookingCreatedFor(stored[0].id)).toBe(1);
    expect(await testAudit.submissionsFor(clientAddress)).toBe(submissionsBefore + 1);
  },
);
