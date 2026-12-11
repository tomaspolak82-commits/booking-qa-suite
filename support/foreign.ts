// Data of somebody else's bookings and blocks, written straight into the _test database as a precondition of the tests of
// privacy (batch US-02-pracovni-doba-a-soukromi): what the client's page must never show. The values are unique per
// call and ASCII only, so a search for them finds them written exactly like this (support/exposure.ts).
import type { TestBlocks } from './blocks';
import type { TestBookings } from './bookings';
import { instantNeedles, requireSearchableTexts, textNeedle, type Needle } from './exposure';
import { ACCEPTED_PHONE_SPELLINGS, uniquePhone } from './phones';
import { uniqueName, type PreparedService, type TestServices } from './services';

export type ForeignData = {
  name: string;
  // The phone in the stored form "777 123 456".
  phone: string;
  // Only at the client's home: a booking at the studio has no address (table check bookings_address_by_location).
  address: string | null;
  note: string;
  serviceName: string;
};

export function newForeignData(place: 'studio' | 'client_home'): ForeignData {
  return {
    name: uniqueName('QA Cizi jmeno'),
    phone: uniquePhone(),
    address: place === 'client_home' ? uniqueName('QA Cizi adresa') : null,
    note: uniqueName('QA Cizi poznamka'),
    serviceName: uniqueName('QA Cizi sluzba'),
  };
}

// The services of foreign bookings are switched off, so their names are not in the list of services of the page.
async function foreignService(testServices: TestServices, data: ForeignData, durationMinutes: number): Promise<PreparedService> {
  return testServices.create({ name: data.serviceName, description: 'Cizi sluzba pro test soukromi.', durationMinutes, priceCzk: 700, active: false });
}

export type ForeignBooking = {
  data: ForeignData;
  bookingId: string;
  from: string;
  to: string;
};

// One booking of somebody else: its own switched off service of `durationMinutes` (the length that is stored with the booking),
// start and end as the test chooses (Prague "HH:MM" of `isoDay`).
export async function writeForeignBooking(
  env: { testServices: TestServices; testBookings: TestBookings },
  input: { isoDay: string; from: string; to: string; durationMinutes: number; status: 'pending' | 'confirmed'; place: 'studio' | 'client_home' },
): Promise<ForeignBooking> {
  const data = newForeignData(input.place);
  requireSearchableTexts([data.name, data.note, data.serviceName, ...(data.address === null ? [] : [data.address])]);
  const service = await foreignService(env.testServices, data, input.durationMinutes);
  const bookingId = await env.testBookings.insertOccupying({
    service,
    isoDay: input.isoDay,
    from: input.from,
    to: input.to,
    status: input.status,
    location: input.place,
    address: data.address,
    customerName: data.name,
    customerPhone: data.phone,
    note: data.note,
  });
  return { data, bookingId, from: input.from, to: input.to };
}

// What a search must look for to find a foreign booking: the name, the phone in the four ways a person writes it (nine
// digits, groups of three, with +420 without and with spaces), the address, the note and the name of the service.
export function dataNeedles(data: ForeignData): Needle[] {
  const needles = [
    textNeedle(`name ${data.name}`, data.name),
    ...ACCEPTED_PHONE_SPELLINGS.map((spelling) => textNeedle(`phone ${spelling.write(data.phone)}`, spelling.write(data.phone))),
    textNeedle(`note ${data.note}`, data.note),
    textNeedle(`service ${data.serviceName}`, data.serviceName),
  ];
  if (data.address !== null) needles.push(textNeedle(`address ${data.address}`, data.address));
  return needles;
}

// The start and the end of the booking, in every way an instant is written (support/exposure.ts, instantNeedles).
export async function timeNeedlesOf(testBookings: TestBookings, booking: ForeignBooking): Promise<{ needles: Needle[]; instantsMs: number[] }> {
  const { startsAtMs, endsAtMs } = await testBookings.instantsOf(booking.bookingId);
  return {
    needles: [...instantNeedles(`booking ${booking.from} start`, startsAtMs), ...instantNeedles(`booking ${booking.to} end`, endsAtMs)],
    instantsMs: [startsAtMs, endsAtMs],
  };
}

// The same for a block (it has no text, so its time is all there is to find).
export async function blockNeedlesOf(testBlocks: TestBlocks, blockId: string, label: string): Promise<{ needles: Needle[]; instantsMs: number[] }> {
  const { startsAtMs, endsAtMs } = await testBlocks.instantsOf(blockId);
  return {
    needles: [...instantNeedles(`${label} start`, startsAtMs), ...instantNeedles(`${label} end`, endsAtMs)],
    instantsMs: [startsAtMs, endsAtMs],
  };
}

// Foreign data of the first three test cases of privacy (TC-02-41 to TC-02-43): on day `isoDay` a pending booking at the
// client's home 11:10-12:20, a confirmed booking at the studio 13:25-14:35 (both of 70 minutes) and a block 15:25-15:55; all
// times are off the grid of 30 minutes, so none equals an offered time. The remaining free times are 09:00, 09:30 and 16:00.
export async function writeForeignDay(
  env: { testServices: TestServices; testBookings: TestBookings; testBlocks: TestBlocks },
  isoDay: string,
): Promise<{ bookings: ForeignBooking[]; blockId: string; needles: Needle[]; instantsMs: number[] }> {
  const first = await writeForeignBooking(env, { isoDay, from: '11:10', to: '12:20', durationMinutes: 70, status: 'pending', place: 'client_home' });
  const second = await writeForeignBooking(env, { isoDay, from: '13:25', to: '14:35', durationMinutes: 70, status: 'confirmed', place: 'studio' });
  const blockId = await env.testBlocks.insert({ isoDay, from: '15:25', to: '15:55' });
  const bookings = [first, second];
  const times = [await timeNeedlesOf(env.testBookings, first), await timeNeedlesOf(env.testBookings, second), await blockNeedlesOf(env.testBlocks, blockId, 'block 15:25-15:55')];
  return {
    bookings,
    blockId,
    needles: [...bookings.flatMap((booking) => dataNeedles(booking.data)), ...times.flatMap((time) => time.needles)],
    instantsMs: times.flatMap((time) => time.instantsMs),
  };
}
