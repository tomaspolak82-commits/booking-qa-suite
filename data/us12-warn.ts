// Texts and values of the batch US-12 "upozornění a potvrzení pravidel" (docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md).
// Source of every text: app_src/src/texts/cs.ts, texts.violations (cs.ts:416-423; label "kód": the specification does not give the wording).
// The codes and the texts of the refusals are in data/us12.ts (VIOLATION, CODE, ADMIN_TEXT); they are not repeated here.
import { VIOLATION } from './us12';

// What the warning shows for each rule the owner may break, word for word.
export const VIOLATION_TEXT: Record<(typeof VIOLATION)[keyof typeof VIOLATION], string> = {
  BOOKING_CLOSED: 'Termín je dnes, v minulosti nebo zítra po uzávěrce; klient by si ho přes web nezarezervoval.',
  TOO_FAR_AHEAD: 'Termín je dál dopředu, než dovoluje nastavení rezervací.',
  DAY_CLOSED: 'V tento den podle pracovní doby nepracujete.',
  OUTSIDE_HOURS: 'Masáž je celá nebo zčásti mimo pracovní dobu.',
  NOT_ON_GRID: 'Čas neleží na mřížce začátků z nastavení (např. 9:15 při začátcích po 30 minutách).',
  PAUSE: 'Mezi touto a sousední masáží je kratší pauza, než chce nastavení.',
};

// The address of a booking at the client (5 to 200 characters).
export const CLIENT_ADDRESS = 'QA Ulice 12, Praha';

// The notes of the tests that change a value between the warning and the confirmation.
export const NOTE = { original: 'QA poznamka puvodni', changed: 'QA poznamka nova', plain: 'QA poznamka' } as const;

// The place as the owner's form labels it.
export const PLACE_LABEL = { studio: 'u nás', clientHome: 'u klienta' } as const;

// The address of the form "Zapsat rezervaci": the warning keeps the owner on it.
export const NEW_FORM_URL = /\/sprava\/rezervace\/nova$/;

// The action the tests of this batch wait for: the audit actions of an edit and a write.
export const AUDIT_ACTION = { created: 'booking.created', updated: 'booking.updated' } as const;
