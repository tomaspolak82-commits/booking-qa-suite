// Texts and fixed values of the batch "Hromadné smazání zrušených rezervací ve dnech" (docs/test-cases/US-11-hromadne-smazani.md).
// The texts are copied from app_src/src/texts/cs.ts:161-198 (label: kód, the specification does not fix the wording); a test compares
// the page with them, never with a value it read from the application.
export const deleteTexts = {
  pageHeading: 'Zrušit nebo smazat rezervace',
  navigationName: 'Správa',
  navigationOverview: 'Rezervace',
  navigationCancelDays: 'Zrušit dny',
  cancelFormName: 'Zrušit rezervace ve dnech',
  cancelShowButton: 'Ukázat rezervace',
  cancelAllButton: 'Zrušit vše',
  deleteFormName: 'Smazat zrušené rezervace natrvalo',
  firstDay: 'První den',
  lastDay: 'Poslední den',
  showButton: 'Ukázat zrušené rezervace',
  deleteButton: 'Smazat natrvalo',
  safety: 'Z bezpečnostních důvodů jde smazat jen zrušené rezervace. Rezervaci, která čeká nebo je potvrzená, nejdřív zrušte formulářem výše.',
  listHeading: 'Natrvalo smažete tyto zrušené rezervace:',
  listHint: 'Smazání nejde vrátit. Smaže všechny najednou, nebo žádnou. V auditu zůstane jen datum a čas.',
  doneHeading: 'Smazáno natrvalo:',
  nothing: 'Ve vybraných dnech není žádná zrušená rezervace.',
  keptHint: 'Tyto rezervace smazání nezmění.',
  unexpected: 'Něco se pokazilo. Zkuste to prosím znovu.',
  count: (count: number): string => `Počet rezervací: ${count}`,
  // The heading of the warning about the bookings that are not cancelled: one, two to four, five and more.
  keptHeadings: {
    1: 'Ve vybraných dnech je 1 rezervace, která není zrušená. Z bezpečnostních důvodů ji nejdřív zrušte formulářem výše, potom ji smažete. Zůstane:',
    2: 'Ve vybraných dnech jsou 2 rezervace, které nejsou zrušené. Z bezpečnostních důvodů je nejdřív zrušte formulářem výše, potom je smažete. Zůstanou:',
    4: 'Ve vybraných dnech jsou 4 rezervace, které nejsou zrušené. Z bezpečnostních důvodů je nejdřív zrušte formulářem výše, potom je smažete. Zůstanou:',
    5: 'Ve vybraných dnech je 5 rezervací, které nejsou zrušené. Z bezpečnostních důvodů je nejdřív zrušte formulářem výše, potom je smažete. Zůstanou:',
  },
} as const;

// Codes of the errors the action returns (app_src/src/app/sprava/admin-actions.ts, app_src/src/modules/bookings/api.ts:777-823).
export const deleteCodes = {
  invalidInput: 'INVALID_INPUT',
  rangeEndsBeforeStart: 'RANGE_ENDS_BEFORE_START',
  unexpected: 'UNEXPECTED',
} as const;

// The database refuses the delete of a booking on purpose (TC-11-42) with this text.
export const FORCED_DELETE_FAILURE_TEXT = 'qa: forced booking delete failure';

// The block of 14 days of one test case: it starts at day 100 + 14·nn from today, X (the first day of the test) lies 3 days into it.
export const BLOCK_START_DAYS = 100;
export const BLOCK_LENGTH_DAYS = 14;
export const FIRST_DAY_OFFSET_IN_BLOCK = 3;

// The key of the lock every write of a booking takes first (app_src/src/db/transaction.ts, label: kód).
export const BOOKING_WRITE_LOCK_KEY = 4210001;
