// Texts of the management of services that the tests of the batch US-14 expect (app_src/src/texts/cs.ts, texts.services and
// texts.adminErrors; label "kód": the specification does not prescribe the wording, docs/test-cases/US-14-sprava-sluzeb.md,
// "Pro automatizaci"). Kept here so no test writes a text of the page itself.
export const serviceTexts = {
  newHeading: 'Nová služba',
  labels: {
    name: 'Název',
    description: 'Popis',
    duration: 'Délka v minutách (15–240, po 5 minutách)',
    price: 'Cena v Kč (0–20 000)',
  },
  buttons: {
    add: 'Přidat službu',
    save: 'Uložit změny',
    deactivate: 'Vypnout',
    activate: 'Znovu zapnout',
    remove: 'Smazat',
  },
  saved: 'Uloženo.',
  active: 'Nabízí se klientům',
  inactive: 'Vypnutá, klientům se nenabízí',
  // texts.adminErrors.INVALID_INPUT: a value out of range or missing.
  invalidInput: 'Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.',
  // texts.adminErrors.SERVICE_IN_USE: somebody has booked the service.
  serviceInUse: 'Službu už někdo rezervoval, můžete ji jen vypnout.',
} as const;

// What the client's home page writes under a service: "<minutes> min · <price> Kč" (texts.booking.minutes, .currency).
export const clientServiceLine = (durationMinutes: number, priceCzk: number): string => `${durationMinutes} min · ${priceCzk} Kč`;
