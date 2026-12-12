// Values of the batch TK-03 (protection against robots: the check ALTCHA and the limit of saved bookings per address).
// Values only; expectations come from the test cases (docs/test-cases/TK-03-ochrana-proti-robotum.md).
import { ERROR_CONTACT_TEXT } from './booking-data';

// Codes of the refusals (app_src/src/texts/cs.ts:435-437). Label: kód (the specification gives no wording, only that the server refuses).
export const BOT_CHECK_FAILED = 'BOT_CHECK_FAILED';
export const BOT_CHECK_USED = 'BOT_CHECK_USED';
export const IP_LIMIT = 'IP_LIMIT';
export const SLOT_TAKEN = 'SLOT_TAKEN';
export const PHONE_LIMIT = 'PHONE_LIMIT';
export const INVALID_PHONE = 'INVALID_PHONE';

// What the verdict of an answer (support/phone-limit.ts, verdictOf) says for a saved booking and for a refusal with this code.
export const SAVED = 'saved';
export const refusedBy = (code: string): string => `refused ${code}`;

// The text of the error IP_LIMIT (texts.errors.IP_LIMIT, app_src/src/texts/cs.ts:437). Label: kód.
export const IP_LIMIT_TEXT = 'Z tohoto připojení jsme teď přijali příliš mnoho rezervací. Zkuste to prosím za hodinu, nebo nám zavolejte.';

// The text of the alert after a refusal by the limit of the address: the text of the error, the sentence that asks for a call and
// the owner's phone (app_src/src/app/booking-form.tsx:62-64). The whole text, not a part of it.
export function ipLimitAlertText(ownerPhone: string): string {
  return `${IP_LIMIT_TEXT} ${ERROR_CONTACT_TEXT}: ${ownerPhone}`;
}

// The limit of the address: at most 10 saved bookings within an hour (spec R-18/AK3).
export const IP_LIMIT_COUNT = 10;

// The service of the batch: 30 minutes, so a day open 08:00 to 20:00 has 24 starts that do not overlap.
export const BOT_SERVICE = {
  description: 'Zkušební masáž pro test ochrany proti robotům.',
  durationMinutes: 30,
  priceCzk: 400,
  active: true,
} as const;
export const BOT_DAY_HOURS = { opensAt: '08:00', closesAt: '20:00' } as const;

const pad = (value: number): string => String(value).padStart(2, '0');

// The 24 starts of day D, from 08:00 in steps of 30 minutes ("08:00", "08:30", ... "19:30"). Time number i belongs to booking number i.
export const START_TIMES: string[] = Array.from({ length: 24 }, (_, index) => {
  const minutes = 8 * 60 + index * 30;
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
});

// What a client can click or fill in the booking form of "U nás" (TC-03-73, AK13): the times, the name, the phone, the note and
// the button. One line per kind of element: tag, type and name (support of the page object: pages/booking-form-contents.ts).
// Read from app_src/src/app/booking-form.tsx:75-120. Label: kód (the specification says only "no puzzle, no pictures, no tick box").
export const BOOKING_FORM_CONTENTS: string[] = [
  'input[type=radio][name=time]',
  'input[type=text][name=name]',
  'input[type=tel][name=phone]',
  'textarea[name=note]',
  'button[type=submit]',
];
