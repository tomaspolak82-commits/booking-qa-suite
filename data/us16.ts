// Texts of the batch US-16 (assigning a booking to a client of the card file). Source: app_src/src/texts/cs.ts (texts.admin.client,
// texts.adminErrors, texts.audit.actions). The specification does not fix the wording, so the label is `kód`.
export const us16Texts = {
  choose: 'Vyberte klienta',
  suggested: 'Stejný telefon nebo jméno',
  others: 'Ostatní klienti',
  newClient: 'Nový klient',
  none: 'zatím nepřiřazen',
  saved: 'Uloženo.',
  suggestedHeading: 'V kartotéce je klient se stejným telefonem nebo jménem. Vyberte, ke komu rezervace patří.',
  auditAssigned: 'Rezervace přiřazena klientovi',
  status: { pending: 'čeká na potvrzení', confirmed: 'potvrzená', cancelled: 'zrušená' },
  errors: {
    clientNotFound: 'Vyberte prosím klienta z nabídky.',
    notPending: 'Rezervace už nečeká na potvrzení. Níže je její aktuální stav.',
    notConfirmed: 'Klienta jde změnit jen u potvrzené rezervace. Níže je její aktuální stav.',
    stale: 'Rezervace se mezitím změnila a nic jsem neuložil. Níže je její aktuální stav, zkontrolujte ho a zkuste to znovu.',
    unexpected: 'Něco se pokazilo. Zkuste to prosím znovu.',
  },
  codes: {
    clientNotFound: 'CLIENT_NOT_FOUND',
    notPending: 'NOT_PENDING',
    notConfirmed: 'NOT_CONFIRMED',
    stale: 'STALE',
  },
} as const;
