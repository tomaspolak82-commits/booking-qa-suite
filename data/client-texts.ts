// Texts of the card file (list, card, notes, deleting a client) that the tests of the batches US-17 expect. Source: app_src/src/texts/cs.ts
// (texts.admin.clients, texts.adminErrors, texts.audit); the label "kód" in the test cases means the wording is taken from the code,
// the specification prescribes only "bez rezervací" (M-6/AK9), "smazaný klient" (M-6/AK9) and the tone of the question (M-6/AK8).
// Kept here so no test writes a text of the page itself.
export const clientTexts = {
  intro: 'Klient vznikne, když potvrdíte nebo zapíšete rezervaci, nebo když v detailu potvrzené rezervace zvolíte nového klienta. Smazat jde jen klienta bez rezervací.',
  withoutBookings: 'bez rezervací',
  saved: 'Uloženo.',
  deletedClient: 'smazaný klient',
  deleteWarning: (notes: number): string => `Smazání nejde vrátit. S klientem zmizí i poznámky, počet: ${notes}. V auditu zůstane jen záznam, že byl smazán.`,
  errors: {
    invalidInput: 'Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.',
    invalidPhone: 'Telefon napište jako 9 číslic, například 777 123 456, případně s +420 na začátku.',
    invalidAddress: 'Adresa má 5 až 200 znaků. Když ji nechcete, nechte pole prázdné.',
    stale: 'Karta klienta se mezitím změnila a nic jsem neuložil. Níže jsou aktuální kontakty, zkuste to prosím znovu.',
    clientNotFound: 'Vyberte prosím klienta z nabídky.',
    hasBookings: 'Klient má přiřazenou rezervaci, proto ho smazat nejde. Smazat jde jen klienta bez rezervací.',
    unexpected: 'Něco se pokazilo. Zkuste to prosím znovu.',
  },
  audit: {
    clientUpdated: 'Karta klienta upravena',
    noteCreated: 'Poznámka přidána',
    noteUpdated: 'Poznámka změněna',
    noteDeleted: 'Poznámka smazána',
    clientDeleted: 'Klient smazán',
  },
  status: { pending: 'čeká na potvrzení', confirmed: 'potvrzená', cancelled: 'zrušená' },
} as const;
