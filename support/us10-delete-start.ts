// The start of every test of the batch US-10 "Smazání rezervace" (docs/test-cases/US-10-smazani-rezervace.md, "Pro automatizaci"): day D,
// a service of the test ("A", 60 minutes), the owner signed in and the clock of the server on today 12:00; and the writing of a booking
// of somebody else straight into the table (a precondition, not the behaviour under test).
// The login comes first and the clock after it: the login is judged by the clock of the database, the pages by the clock of the server.
import type { Page } from '@playwright/test';
import type pg from 'pg';
import { TEST_SERVICE } from '../data/booking-data';
import { type CalendarDay, dayFromToday, firstOpenDayFromDayAfterTomorrow, pragueInstant } from './dates';
import { requireEmptyDays } from './empty-days';
import type { ServerClock } from './fixtures';
import type { TestBookings } from './bookings';
import type { TestOwner } from './owner';
import { signInOwner } from './overview-session';
import { uniquePhone } from './phones';
import { uniqueName, type PreparedService, type TestServices } from './services';
import type { TestSettings } from './settings';
import type { DeleteData } from './us10-delete-data';

export type DeleteDay = { service: PreparedService; day: CalendarDay };

// Day D is the first open day from the day after tomorrow, empty (also its neighbours, which the offer reads), with the default rules and
// the default hours 9:00 to 17:00. Anything else is BLOKOVÁNO, never a silent change. `signIn` is the page of the owner; with `realClock`
// the clock of the server stays real (AK15: the challenge of ALTCHA is issued by the server and checked by the real clock of the browser).
export async function startDeleteDay(
  env: { signIn: Page; db: pg.Pool; ownerPassword: string; testOwner: TestOwner; serverClock: ServerClock; testServices: TestServices; testSettings: TestSettings },
  options: { realClock?: boolean } = {},
): Promise<DeleteDay> {
  const day = firstOpenDayFromDayAfterTomorrow();
  await env.testSettings.useRules();
  await env.testSettings.requireOpeningHours(day.iso, '09:00', '17:00');
  await requireEmptyDays(env.db, [day.iso]);
  const service = await env.testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
  await signInOwner(env.signIn, env.ownerPassword, env.testOwner);
  if (!options.realClock) await env.serverClock.set(pragueInstant(dayFromToday(0).iso, '12:00'));
  return { service, day };
}

export type WrittenBooking = { id: string; name: string; phone: string; note: string; address: string | null };

// A booking of somebody else with a unique name, phone and note (so a search for personal data in a page or a record finds only this one).
// A booking at the client's home gets a unique address. The id is registered for the cleanup of its audit records.
export async function writeBooking(
  env: { testBookings: TestBookings; deleteData: DeleteData },
  input: {
    service: PreparedService;
    isoDay: string;
    from: string;
    to: string;
    status: 'pending' | 'confirmed' | 'cancelled';
    location: 'studio' | 'client_home';
    // The note the test case names; a unique one when left out.
    note?: string;
  },
): Promise<WrittenBooking> {
  const name = uniqueName('QA Klient');
  const phone = uniquePhone();
  const note = input.note ?? uniqueName('QA Poznamka');
  const address = input.location === 'client_home' ? uniqueName('QA Adresa') : null;
  const id = await env.testBookings.insertOccupying({ ...input, address, customerName: name, customerPhone: phone, note });
  env.deleteData.trackBooking(id);
  return { id, name, phone, note, address };
}
