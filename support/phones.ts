// A phone number no other booking has: the client's phone is part of the booking's identity (limit of two future
// bookings per phone, R-06). Written in the form the app stores, so it is valid input (R-08) and equals what the
// confirmation shows. Mobile-like: starts with 6 or 7, then eight random digits.
import { randomInt } from 'node:crypto';

export function uniquePhone(): string {
  const digits = `${randomInt(6, 8)}${String(randomInt(0, 100_000_000)).padStart(8, '0')}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}
