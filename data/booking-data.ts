// Test values of the client booking scenarios (US-05, US-07). Values only; expectations come from the test cases.

// A valid address for "U vás doma" (5 to 200 characters), sent to "U nás" where the server must drop it (US-05/AK2).
export const VALID_ADDRESS = 'Zkušební ulice 12, Praha';

// Too short for "U vás doma" (minimum 5 characters); at "U nás" it must not matter.
export const SHORT_ADDRESS = 'ab';

// The phone the client types, and the way the confirmation and the booking show it (US-07/AK5).
export const CLIENT_PHONE_SHOWN = '777 123 456';
export const CLIENT_PHONE_PLAIN = '777123456';
export const CLIENT_PHONE_WITH_PREFIX = '+420777123456';
export const CLIENT_PHONE_WITH_PREFIX_AND_SPACES = '+420 777 123 456';

// Contact phone of the owner: a value of our own and the default from the migration (app_src/migrations/0008_contact.sql).
export const OWNER_CONTACT_PHONE = '+420 602 111 222';
export const MIGRATION_CONTACT_PHONE = '+420 123 456 789';

// Place of the batch US-05-formular-a-kontroly (label of the radio).
export const CLIENT_HOME_PLACE = 'U vás doma (přijedeme za vámi)' as const;

export const CLIENT_NOTE = 'Budou dvě osoby';

// Phones the form must refuse (US-05/AK6, R-08/AK1): the prefix 00420, the prefix +421, a leading 0, letters,
// 8 digits and 10 digits.
export const PHONE_WITH_LETTERS = '777abc456';
export const REFUSED_PHONES = ['00420777123456', '+421777123456', '077123456', PHONE_WITH_LETTERS] as const;
export const PHONE_8_DIGITS = '77712345';
export const PHONE_10_DIGITS = '7771234567';

// Text of an exact length: `start` (e.g. a unique name) completed with one repeated character, never with a space
// at the edge. Throws when `start` is longer than `length`, so a wrong value is never silently shortened.
export function textOfLength(length: number, start = '', fill = 'x'): string {
  if (start.length > length) throw new Error(`start "${start}" is longer than ${length} characters`);
  return start + fill.repeat(length - start.length);
}

// Lengths on the edges of the checks (US-05/AK8 to AK13): address 5 to 200, name 1 to 100, note up to 500.
export const ADDRESS_4 = 'Dub1';
export const ADDRESS_5 = 'Dub 1';
export const ADDRESS_200 = textOfLength(200);
export const ADDRESS_201 = textOfLength(201);
export const NOTE_500 = textOfLength(500);
export const NOTE_501 = textOfLength(501);
export const ONE_CHARACTER_NAME = 'Ž';
export const NAME_LENGTH_MAX = 100;

// Values that are empty or only spaces, or too short (US-05/AK8, AK21).
export const EMPTY_TEXT = '';
export const ADDRESS_6_SPACES = ' '.repeat(6);
export const ADDRESS_3 = 'abc';
export const NAME_5_SPACES = ' '.repeat(5);
export const NOTE_5_SPACES = ' '.repeat(5);

// Texts of the errors the client form shows (app_src/src/texts/cs.ts, `errors`, key = the code). The alert is "<text> Pokud
// si nevíte rady, zavolejte nám: <telefon>", so a test checks that it contains the text. The text tells who refused: the application's own check
// (INVALID_ADDRESS, INVALID_INPUT, SLOT_TAKEN) or, when the application let a value through and the database refused it,
// the general UNEXPECTED (R-09/AK1: lengths are guarded by the application and the database).
export const ERROR_TEXT = {
  INVALID_ADDRESS: 'Napište prosím adresu, kam za vámi máme přijet (ulice, číslo domu, obec).',
  INVALID_INPUT: 'Zkontrolujte prosím vyplněná pole: jméno nejvýš 100 znaků, poznámka nejvýš 500 znaků.',
  INVALID_PHONE: 'Telefon napište jako 9 číslic, například 777 123 456, případně s +420 na začátku.',
  SLOT_TAKEN: 'Tento čas si mezitím rezervoval někdo jiný. Vyberte prosím jiný čas.',
  // A closed day and a time outside the working hours (app_src/src/texts/cs.ts:443, 444). Label: kód.
  DAY_CLOSED: 'V tento den nepracujeme. Vyberte prosím jiný den.',
  // A day that is today, in the past or tomorrow after the cutoff hour, and a day beyond the furthest day (cs.ts:441, 442). Label: kód.
  BOOKING_CLOSED: 'Na tento den už rezervaci přijmout nemůžeme. Vyberte prosím pozdější den.',
  TOO_FAR_AHEAD: 'Tak daleko dopředu zatím rezervace nepřijímáme. Vyberte prosím dřívější den.',
  OUTSIDE_HOURS: 'Tento čas je mimo pracovní dobu. Vyberte prosím jiný čas.',
  // A time off the grid of starts, and a time that does not exist or repeats on a day of the clock change (cs.ts:445, 439). Label: kód.
  NOT_ON_GRID: 'Tento čas nelze vybrat. Vyberte prosím čas z nabídky.',
  TIME_NOT_OFFERED: 'Tento termín nelze vybrat. Zvolte prosím jiný den nebo čas.',
  // Any failure while saving (also a failed audit record): app_src/src/app/actions.ts:63-65, texts/cs.ts:450. Label: kód.
  UNEXPECTED: 'Něco se pokazilo. Zkuste to prosím znovu.',
} as const;

// The sentence that every error ends with, followed by the owner's phone link (texts.booking.errorContact, cs.ts:40).
export const ERROR_CONTACT_TEXT = 'Pokud si nevíte rady, zavolejte nám';

// Shown inside <noscript> of the form (texts.booking.noScript, cs.ts:39) and in the form of a day without a free time
// (texts.booking.noFreeTime, cs.ts:25). Label: kód (the specification gives no wording).
export const NO_SCRIPT_TEXT = 'Rezervace přes web potřebuje zapnutý JavaScript. Termín si můžete domluvit i po telefonu';
export const NO_FREE_TIME_TEXT = 'V tento den není volný termín.';

// The heading of the booking section (texts.booking.heading, cs.ts:17). Label: kód.
export const BOOKING_HEADING_TEXT = 'Objednat masáž';

// Words that would give a reason for a day without a free time (AK10, R-12/AK2: "bez důvodu"), searched in any letter case
// as the beginning of a word. Given by the task of the review of 2026-12-11.
export const REASON_WORDS = ['obsazen', 'zavřen', 'blokov', 'plno', 'nedostup'] as const;

// The text of the alert after a refused send: the text of the error, the sentence that asks for a call and the owner's phone
// (texts.errors[code] + texts.booking.errorContact + ": " + phone, booking-form.tsx:62-64). The whole text, not a part of it.
export function errorAlertText(code: keyof typeof ERROR_TEXT, ownerPhone: string): string {
  return `${ERROR_TEXT[code]} ${ERROR_CONTACT_TEXT}: ${ownerPhone}`;
}

// What the page shows instead of the form while no place is chosen (texts.booking.choosePlace, cs.ts:28). Label: kód.
export const CHOOSE_PLACE_TEXT = 'Vyberte prosím, kde masáž proběhne, a klikněte na Zobrazit volné časy.';

// Default weekly schedule of the studio: Monday to Friday 9:00 to 17:00 (app_src/migrations/0004_settings.sql). Label: kód.
export const STUDIO_OPENING = { opensAt: '09:00', closesAt: '17:00' } as const;

// The status text of the form while the check against robots runs starts with this (texts.booking.verifying: "Ověřujeme,
// že formulář neposílá robot…", AK22). Only the beginning, as the test cases say.
export const VERIFYING_TEXT_START = 'Ověřujeme';

export const TEST_SERVICE = {
  description: 'Zkušební masáž pro automatický test.',
  durationMinutes: 60,
  priceCzk: 700,
  active: true,
} as const;

// Services of the batch US-04-mrizka-zacatku of other lengths (service S45 and S90 of the test cases; the length range of a
// service is 15 to 240 in steps of 5, app_src/migrations/0006_phase4-checks.sql:9). SERVICE_30 is only the snapshot of a
// neighbouring booking of 30 minutes (TC-04-28), never offered to the client.
export const SERVICE_30 = { description: 'Zkušební masáž 30 minut.', durationMinutes: 30, priceCzk: 400, active: true } as const;
export const SERVICE_45 = { description: 'Zkušební masáž 45 minut.', durationMinutes: 45, priceCzk: 600, active: true } as const;
export const SERVICE_90 = { description: 'Zkušební masáž 90 minut.', durationMinutes: 90, priceCzk: 1000, active: true } as const;

// A day open round the clock (the week of the clock change, TC-04-31 to TC-04-36).
export const ROUND_THE_CLOCK = { opensAt: '00:00', closesAt: '24:00' } as const;
