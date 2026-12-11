// A client of its own for one submission: a unique name (registered for cleanup before the form is sent) and a unique phone.
import type { TestBookings } from './bookings';
import { uniquePhone } from './phones';
import { uniqueName } from './services';

export function newClient(bookings: TestBookings): { name: string; phone: string } {
  const name = uniqueName('QA Klient');
  bookings.track(name);
  return { name, phone: uniquePhone() };
}

// A foreign client (somebody else's booking written by the test): unique name and phone, name registered by the insert.
export function foreignClient(): { name: string; phone: string } {
  return { name: uniqueName('QA Cizí'), phone: uniquePhone() };
}
