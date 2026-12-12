// Texts of the overview of bookings that the tests of the batch US-09 expect (app_src/src/texts/cs.ts, texts.admin and
// texts.status). Kept here so no test writes a text of the page itself (docs/test-cases/US-09-prehled-rezervaci.md).
export const overviewTexts = {
  pendingHeading: 'Čeká na potvrzení',
  noPending: 'Žádná rezervace nečeká na potvrzení.',
  overviewLabel: 'Přehled',
  dayEmpty: 'Žádné rezervace ani blokace.',
  blocked: 'Blokováno',
  wholeDay: 'celý den',
  confirm: 'Potvrdit',
  status: { pending: 'čeká na potvrzení', confirmed: 'potvrzená', cancelled: 'zrušená' },
  places: { studio: 'u nás', client_home: 'u klienta' },
  links: {
    previousWeek: 'Předchozí týden',
    nextWeek: 'Další týden',
    previousDay: 'Předchozí den',
    nextDay: 'Další den',
    today: 'Dnes',
    toDay: 'Den',
    toWeek: 'Týden',
  },
} as const;

export type BookingState = keyof typeof overviewTexts.status;
