// An address that exists nowhere in the application (TC-08-63, TC-08-67, TC-08-68, TC-08-69): a name nobody else uses.
import { randomUUID } from 'node:crypto';

export const missingPagePath = (): string => `/neexistuje-${randomUUID()}`;

// The address of a booking or a client card with a well-formed ID that has no row (TC-08-66): the ID is random, so no row has it.
export const missingBookingPath = (): string => `/sprava/rezervace/${randomUUID()}`;
