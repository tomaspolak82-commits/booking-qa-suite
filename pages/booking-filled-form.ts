// A booking form the client has filled in but not sent yet: "Postup A" of docs/test-cases/US-03-lhuty-pro-rezervaci.md. The
// test sets the server clock around it (the form is read at one time and sent at another), so the page object only brings
// the page to this state; sending is BookingPage.submitAndWaitForReply(). The two parts are separate so the test can check
// in its own line that the time is offered before it is chosen (a time that is not offered must be a failure at that line,
// not a wait until the test times out).
import type { Page } from '@playwright/test';
import { BookingOffer } from './booking-offer';
import { BookingPage } from './booking-page';

// Opens the home page and asks for the times of the day at "U nás" for the service.
export async function showBookingOffer(
  page: Page,
  input: { serviceName: string; isoDay: string },
): Promise<{ booking: BookingPage; offer: BookingOffer }> {
  const booking = new BookingPage(page);
  const offer = new BookingOffer(page);
  await booking.open();
  await offer.showOffer('U nás', input.serviceName, input.isoDay);
  return { booking, offer };
}

// Chooses the time and fills in the client; the time must already be on the page.
export async function chooseTimeAndFill(
  booking: BookingPage,
  offer: BookingOffer,
  input: { time: string; client: { name: string; phone: string } },
): Promise<void> {
  await offer.chooseTime(input.time);
  await booking.fillClient(input.client.name, input.client.phone);
}
