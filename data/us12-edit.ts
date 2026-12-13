// Texts and values of the batch US-12 "Úprava existující rezervace majitelkou" (docs/test-cases/US-12-uprava-existujici-rezervace.md).
// Source of every text: app_src/src/texts/cs.ts (label "kód": the specification gives the wording only where an acceptance criterion quotes
// it; the test cases quote the texts below word for word). The texts of the manual write are in data/us12.ts.

// What the edit form and the detail show (texts.services.saved, texts.adminErrors, texts.admin.detail, texts.status).
export const EDIT_TEXT = {
  saved: 'Uloženo.',
  stale: 'Rezervace se mezitím změnila a nic jsem neuložil. Níže je její aktuální stav, zkontrolujte ho a zkuste to znovu.',
  alreadyCancelled: 'Rezervace už je zrušená a nejde upravit.',
  cancelledNote: 'Zrušenou rezervaci nejde potvrdit ani upravit. Na stejný čas jde zapsat novou.',
  statusConfirmed: 'potvrzená',
  statusCancelled: 'zrušená',
} as const;

// The codes the action answers with besides the ones of data/us12.ts (contracts of the bookings module).
export const EDIT_CODE = { stale: 'STALE', alreadyCancelled: 'ALREADY_CANCELLED' } as const;

// The state of a reply (admin-actions.ts, AdminFormState).
export const STATE = { saved: 'saved', confirm: 'confirm', error: 'error' } as const;

// texts.violations (cs.ts:416-423): the text of each warning in the list of the form.
export const VIOLATION_TEXT = {
  BOOKING_CLOSED: 'Termín je dnes, v minulosti nebo zítra po uzávěrce; klient by si ho přes web nezarezervoval.',
  TOO_FAR_AHEAD: 'Termín je dál dopředu, než dovoluje nastavení rezervací.',
  DAY_CLOSED: 'V tento den podle pracovní doby nepracujete.',
  OUTSIDE_HOURS: 'Masáž je celá nebo zčásti mimo pracovní dobu.',
  NOT_ON_GRID: 'Čas neleží na mřížce začátků z nastavení (např. 9:15 při začátcích po 30 minutách).',
  PAUSE: 'Mezi touto a sousední masáží je kratší pauza, než chce nastavení.',
} as const;

// The action of the audit record of an edit and the owner as its actor (app_src/src/modules/bookings/api.ts:403).
export const AUDIT_UPDATED = { action: 'booking.updated', actor: 'owner' } as const;

// The note of the bookings the test cases write.
export const NOTE = { original: 'QA poznamka puvodni', changed: 'QA poznamka nova', fromTabA: 'QA poznamka z A' } as const;

// An address of a booking at the client's home (5 to 200 characters).
export const ADDRESS = { prepared: 'QA Ulice 7, Praha', edited: 'QA Ulice 5, Praha' } as const;

// The first times of the day of the test cases.
export const TIME = { ten: '10:00', eleven: '11:00' } as const;

// What the detail shows as the length and the price: "<n> min" and "<n> Kč" (detail-section.tsx:48-54); a space inside the number of the
// price (the test cases write "1 200 Kč") is accepted too.
export const lengthText = (minutes: number): string => `${minutes} min`;
export const priceTextPattern = (priceCzk: number): RegExp => {
  const digits = String(priceCzk);
  const spaced = digits.length > 3 ? `${digits.slice(0, -3)}[\\s\\u00a0]?${digits.slice(-3)}` : digits;
  return new RegExp(`^${spaced}[\\s\\u00a0]Kč$`);
};
