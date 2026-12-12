// Values of the batch US-06 (limit of bookings per phone). Values only; expectations come from the test cases.
import { ERROR_CONTACT_TEXT } from './booking-data';

// The limit the test cases assume: the default of the migration (app_src/migrations/0011_phase5-phone-limit.sql). Label: kód.
export const DEFAULT_PHONE_LIMIT = 2;

// The code of the refusal and its text (texts.errors.PHONE_LIMIT, app_src/src/texts/cs.ts:434). Label: kód (the specification
// gives no wording, AK1 says only that the booking does not go through; the code makes sure the refusal has this cause).
export const PHONE_LIMIT_CODE = 'PHONE_LIMIT';
export const PHONE_LIMIT_TEXT = 'Přes web už na toto číslo další termín rezervovat nejde. Zavolejte nám prosím.';

// The text of the alert after a refusal by the limit: the text of the error, the sentence that asks for a call and the owner's
// phone (app_src/src/app/booking-form.tsx:62-64). The whole text, not a part of it.
export function phoneLimitAlertText(ownerPhone: string): string {
  return `${PHONE_LIMIT_TEXT} ${ERROR_CONTACT_TEXT}: ${ownerPhone}`;
}

// The two times of the copies of the simultaneous send on day E and the time of the sample save, far from both (TC-06-11, TC-06-12).
export const COPY_TIMES = ['09:00', '11:00'];
export const SAMPLE_TIME = '15:00';

// The first send of TC-06-06 and TC-06-07 must end sooner than this after the clock was set a minute before booking A starts.
export const FIRST_SEND_LIMIT_MS = 50_000;

export type PhoneSpelling = { title: string; write: (stored: string) => string };

const digitsOf = (stored: string): string => stored.replaceAll(' ', '');

// One spelling of the phone the form accepts (app_src/src/modules/bookings/contracts.ts:8): a prefix ("", "+420" or "+420 "),
// a gap (a space or nothing) after the third digit and a gap after the sixth digit.
function spelling(title: string, prefix: '' | '+420' | '+420 ', firstGap: '' | ' ', secondGap: '' | ' '): PhoneSpelling {
  return {
    title,
    write: (stored) => {
      const digits = digitsOf(stored);
      return `${prefix}${digits.slice(0, 3)}${firstGap}${digits.slice(3, 6)}${secondGap}${digits.slice(6)}`;
    },
  };
}

// The eight spellings of the twelve the expression allows (3 prefixes x 2 x 2) that TC-06-08 and TC-06-09 do not try:
// those four are "+420 NNN NNN NNN", "NNNNNNNNN", "+420NNNNNNNNN" and "NNN NNN NNN". Label: kód (AK4 gives only one example).
export const REMAINING_PHONE_SPELLINGS: PhoneSpelling[] = [
  spelling('3 and 6 digits, no prefix', '', ' ', ''),
  spelling('6 and 3 digits, no prefix', '', '', ' '),
  spelling('+420 without a space, 3 and 6 digits', '+420', ' ', ''),
  spelling('+420 without a space, 6 and 3 digits', '+420', '', ' '),
  spelling('+420 without a space, groups of three', '+420', ' ', ' '),
  spelling('+420 with a space, nine digits', '+420 ', '', ''),
  spelling('+420 with a space, 3 and 6 digits', '+420 ', ' ', ''),
  spelling('+420 with a space, 6 and 3 digits', '+420 ', '', ' '),
];

// The four spellings the other test cases of the batch use, from the stored form "777 123 456".
export const nineDigits = (stored: string): string => digitsOf(stored);
export const withPrefixNoSpaces = (stored: string): string => `+420${digitsOf(stored)}`;
export const withPrefixAndGroups = (stored: string): string => `+420 ${stored}`;

// The same number with another last digit: a different phone that is not P.
export function otherNumberThan(stored: string): string {
  const last = Number(stored.slice(-1));
  return `${stored.slice(0, -1)}${(last + 1) % 10}`;
}
