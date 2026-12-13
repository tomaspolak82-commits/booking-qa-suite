// Values of the batch US-11 "hromadné zrušení" (docs/test-cases/US-11-hromadne-zruseni.md). Values only; the expected results come from the
// test cases. Texts are from app_src/src/texts/cs.ts:161-177 (texts.admin.cancelRange) and 387, 408 (texts.adminErrors), label: kód
// (the specification does not prescribe the wording).

export const cancelTexts = {
  path: '/sprava/zrusit-dny',
  formName: 'Zrušit rezervace ve dnech',
  firstDay: 'První den',
  lastDay: 'Poslední den',
  show: 'Ukázat rezervace',
  cancelAll: 'Zrušit vše',
  count: (count: number): string => `Počet rezervací: ${count}`,
  nothing: 'V těchto dnech není žádná čekající ani potvrzená rezervace.',
  doneHeading: 'Rezervace jsou zrušené. Ozvěte se prosím těmto klientům:',
  unexpected: 'Něco se pokazilo. Zkuste to prosím znovu.',
  // texts.admin.nav (admin-nav.tsx)
  navLabel: 'Správa',
  navOverview: 'Rezervace',
  navCancelRange: 'Zrušit dny',
} as const;

// Codes of the answers of the action (api.ts:777, 780, admin-actions.ts:80-82), label: kód.
export const CANCEL_CODES = {
  invalidInput: 'INVALID_INPUT',
  endsBeforeStart: 'RANGE_ENDS_BEFORE_START',
  unexpected: 'UNEXPECTED',
} as const;

// The service of the test cases ("A", 60 minutes, docs: "Data") and the values of the bookings the test writes.
export const SERVICE_A = { description: 'Test.', durationMinutes: 60, priceCzk: 800, active: true } as const;
export const NAME_LABEL = 'QA Hromadne';

// What a test case lists as the state of a booking: status, who cancelled it and its version (every booking the test writes is version 1).
export const OPEN_V1 = { cancelledBy: null, version: 1 } as const;
export const pendingV1 = { status: 'pending', ...OPEN_V1 } as const;
export const confirmedV1 = { status: 'confirmed', ...OPEN_V1 } as const;
// A booking the test wrote as cancelled by the owner (written as such, never touched).
export const cancelledV1 = { status: 'cancelled', cancelledBy: 'owner', version: 1 } as const;

// A booking the application cancelled for the owner: version 2, cancelled by the owner.
export const cancelledByOwnerV2 = { status: 'cancelled', cancelledBy: 'owner', version: 2 } as const;

// The audit entry of one cancelled booking (api.ts:794-800): the state before and the state after, nothing else (no personal data, TK-06).
export const cancelledEntry = (before: 'pending' | 'confirmed'): { action: string; actor: string; before: { status: string }; after: { status: string; cancelledBy: string } } => ({
  action: 'booking.cancelled',
  actor: 'owner',
  before: { status: before },
  after: { status: 'cancelled', cancelledBy: 'owner' },
});

// The block of 14 days of one test case (docs, "Blok dnů a cizí data"): days 100 + 14 * nn from today, X is its fourth day.
export const BLOCK_START_DAYS = 100;
export const BLOCK_LENGTH_DAYS = 14;
export const FIRST_DAY_INDEX = 3;
// A later round of a test case starts 4 days after the previous one.
export const ROUND_STEP_DAYS = 4;
