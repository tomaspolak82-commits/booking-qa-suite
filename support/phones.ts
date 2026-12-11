// A phone number no other booking has: the client's phone is part of the booking's identity (limit of two future
// bookings per phone, R-06). Written in the form the app stores, so it is valid input (R-08) and equals what the
// confirmation shows. Mobile-like: starts with 6 or 7, then eight random digits.
import { randomInt } from 'node:crypto';

// The ways a client may write a phone the form accepts (US-05/AK5): from the stored form "777 123 456".
export const ACCEPTED_PHONE_SPELLINGS: { title: string; write: (stored: string) => string }[] = [
  { title: 'as nine digits without spaces', write: (stored) => stored.replaceAll(' ', '') },
  { title: 'in groups of three', write: (stored) => stored },
  { title: 'with +420 and no spaces', write: (stored) => `+420${stored.replaceAll(' ', '')}` },
  { title: 'with +420 and groups of three', write: (stored) => `+420 ${stored}` },
];

// Other ways to write the same phone that the form accepts (US-05/AK20, code: contracts.ts, CzechPhone): another
// grouping, and spaces around the number. Written from the stored form "777 123 456".
export const OTHER_ACCEPTED_PHONE_SPELLINGS: { title: string; write: (stored: string) => string }[] = [
  { title: 'grouped 3 and 6', write: (stored) => `${stored.slice(0, 3)} ${stored.slice(4).replaceAll(' ', '')}` },
  { title: 'grouped 6 and 3', write: (stored) => `${stored.replaceAll(' ', '').slice(0, 6)} ${stored.slice(8)}` },
  { title: 'with spaces before and after the number', write: (stored) => ` ${stored.replaceAll(' ', '')} ` },
];

export function uniquePhone(): string {
  const digits = `${randomInt(6, 8)}${String(randomInt(0, 100_000_000)).padStart(8, '0')}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}
