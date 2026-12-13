// Texts and values of the batches US-12 (the owner writes and edits a booking). Source of every text: app_src/src/texts/cs.ts (label "kód":
// the specification gives the wording only where an acceptance criterion quotes it; the test cases quote the texts below word for word).

// texts.adminErrors (cs.ts:377-414): what the owner's form shows for a refused sending.
export const ADMIN_TEXT = {
  invalidPhone: 'Telefon napište jako 9 číslic, například 777 123 456, případně s +420 na začátku.',
  invalidAddress: 'U masáže u klienta vyplňte adresu (ulice, číslo domu, obec).',
  unexpected: 'Něco se pokazilo. Zkuste to prosím znovu.',
  slotTaken: 'V tomto čase už je jiná rezervace nebo blokace. Překrývat se nesmí ani po potvrzení.',
  timeNotOffered: 'Tento čas v den změny času v Praze neexistuje nebo nastane dvakrát. Vyberte prosím jiný.',
} as const;

// The codes the application answers with (contracts of the bookings module); the form shows the text above for each.
export const CODE = {
  invalidPhone: 'INVALID_PHONE',
  invalidAddress: 'INVALID_ADDRESS',
  invalidInput: 'INVALID_INPUT',
  unexpected: 'UNEXPECTED',
  slotTaken: 'SLOT_TAKEN',
  timeNotOffered: 'TIME_NOT_OFFERED',
  ipLimit: 'IP_LIMIT',
  phoneLimit: 'PHONE_LIMIT',
} as const;

// texts.violations (cs.ts:416-423) and the codes of the warnings.
export const VIOLATION = {
  today: 'BOOKING_CLOSED',
  tooFar: 'TOO_FAR_AHEAD',
  dayClosed: 'DAY_CLOSED',
  outsideHours: 'OUTSIDE_HOURS',
  notOnGrid: 'NOT_ON_GRID',
  pause: 'PAUSE',
} as const;

// What the detail of a saved booking shows (texts.status, texts.admin.places, texts.admin.detail.sources).
export const DETAIL_TEXT = { confirmed: 'potvrzená', byOwner: 'majitelkou', atClient: 'u klienta', atStudio: 'u nás' } as const;

// The labels of the rows of the detail (texts.admin.detail).
export const ROW = { address: 'Adresa', note: 'Poznámka', source: 'Zapsáno' } as const;

// A text of exactly `length` characters made of one repeated plain letter (no spaces on the edges, no emoji).
export const repeated = (length: number, character = 'A'): string => character.repeat(length);

// The audit record of a booking written by the owner (app_src/src/modules/bookings/api.ts:481-482). The keys are exactly these.
export type CreatedAfter = { status: string; source: string; serviceId: string; startsAt: string; location: string; clientId?: string };

// The open day hours of the batch US-12: the schedule the test writes for the weekday of its day.
export const DAY_HOURS = { opensAt: '09:00', closesAt: '17:00' } as const;

// The place as the database stores it.
export const PLACE = { studio: 'studio', clientHome: 'client_home' } as const;
