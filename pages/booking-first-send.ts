// "Postup B, krok (1)" of docs/test-cases/US-03-lhuty-pro-rezervaci.md: with the server clock at 12:00 of today the client books
// 09:00 of day D in the browser; the request of that send is kept, so the copies of it can go out for other days and times.
// With `home` the client chooses "U vás doma" and types that address, so the kept request carries location = client_home and
// the address (TC-03-23).
import type { APIRequestContext, Page } from '@playwright/test';
import { CLIENT_HOME_PLACE } from '../data/booking-data';
import { BookingCopies } from '../support/copies';
import { clientAddressOf } from '../support/audit';
import { newClient } from '../support/clients';
import { pragueInstant, type CalendarDay } from '../support/dates';
import { expect, type ServerClock } from '../support/fixtures';
import type { TestBookings } from '../support/bookings';
import type { PreparedService } from '../support/services';
import { bookInBrowser } from './booking-capture';
import { BookingPage } from './booking-page';

export async function firstSendAtNoon(
  tools: { page: Page; request: APIRequestContext; extraHTTPHeaders: Record<string, string> | undefined; serverClock: ServerClock; testBookings: TestBookings },
  input: { today: CalendarDay; dayD: CalendarDay; service: PreparedService; home?: { address: string } },
): Promise<BookingCopies> {
  const client = newClient(tools.testBookings);
  await tools.serverClock.set(pragueInstant(input.today.iso, '12:00'));
  await new BookingPage(tools.page).open();
  const { captured } = await bookInBrowser(tools.page, {
    serviceName: input.service.name,
    isoDay: input.dayD.iso,
    time: '09:00',
    client,
    clientAddress: clientAddressOf(tools.extraHTTPHeaders),
    ...(input.home ? { place: CLIENT_HOME_PLACE, address: input.home.address } : {}),
  });
  // The first send is a precondition of the copies: exactly one row of this client, on day D at 09:00 (otherwise BLOKOVÁNO).
  const stored = await tools.testBookings.findByCustomerName(client.name);
  const first = `${stored.length} rows, ${stored[0]?.startsOnDay} ${stored[0]?.startsAtTime}`;
  expect(stored.length === 1 && stored[0].startsOnDay === input.dayD.iso && stored[0].startsAtTime === '09:00', `BLOKOVÁNO: the first send is not stored as expected (${first})`).toBe(true);
  return new BookingCopies(tools.request, captured, tools.testBookings, input.service.name);
}
