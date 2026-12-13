// Texts and values of the batches US-18 (the owner's audit log). Source of every text: app_src/src/texts/cs.ts, oddil audit (label "kod":
// the specification gives the wording only where an acceptance criterion quotes it; the criteria that do are noted at the text).

export const AUDIT_HEADING = 'Auditní log';
export const FILTER_HEADING = 'Filtr';
export const SAVED_TEXT = 'Uloženo.';
export const INVALID_FILTER_TEXT = 'Filtr obsahuje chybný údaj. Zkontrolujte prosím data, ID rezervace a klienta.';
export const ANY_ACTION_TEXT = 'Všechny typy';
export const COLUMNS = ['Kdy', 'Kdo', 'Co', 'Změna'] as const;
export type Column = (typeof COLUMNS)[number];

// AK1: "klient" and "majitelka".
export const ACTOR_TEXT = { client: 'klient', owner: 'majitelka' } as const;

// The 22 action codes (app_src/src/modules/audit/contracts.ts) and their Czech texts. AK2 and AK3 quote "Rezervace potvrzena" and
// "Služba vypnuta"; the rest is from cs.ts.
export const ACTION_TEXT = {
  'booking.created': 'Nová rezervace',
  'booking.confirmed': 'Rezervace potvrzena',
  'booking.cancelled': 'Rezervace zrušena',
  'booking.updated': 'Rezervace upravena',
  'booking.deleted': 'Rezervace smazána',
  'service.created': 'Služba přidána',
  'service.updated': 'Služba upravena',
  'service.deactivated': 'Služba vypnuta',
  'service.activated': 'Služba znovu zapnuta',
  'service.deleted': 'Služba smazána',
  'schedule.updated': 'Změněna pracovní doba',
  'rules.updated': 'Změněna pravidla rezervací',
  'contact.updated': 'Změněn kontaktní telefon',
  'block.created': 'Blokace přidána',
  'block.removed': 'Blokace odstraněna',
  'booking.client_assigned': 'Rezervace přiřazena klientovi',
  'client.created': 'Nový klient v kartotéce',
  'client.updated': 'Karta klienta upravena',
  'note.created': 'Poznámka přidána',
  'note.updated': 'Poznámka změněna',
  'note.deleted': 'Poznámka smazána',
  'client.deleted': 'Klient smazán',
} as const;
export type AuditAction = keyof typeof ACTION_TEXT;
export const ALL_ACTIONS = Object.keys(ACTION_TEXT) as AuditAction[];

// AK8 and AK19: "smazaná rezervace" (the criterion quotes it).
export const DELETED_BOOKING_TEXT = 'smazaná rezervace';

// AK3 quotes the line "stav: čeká na potvrzení → potvrzená".
export const STATUS_CHANGE_LINE = 'stav: čeká na potvrzení → potvrzená';
export const STATUS_PENDING_LINE = 'stav: čeká na potvrzení';

// The line naming changed personal fields without values (cs.ts personalChanged and personal).
export const PERSONAL_CHANGED_PREFIX = 'Změněno (hodnoty se neukládají): ';
export const PERSONAL_FIELD = { name: 'jméno', phone: 'telefon', address: 'adresa', note: 'poznámka' } as const;

// The label of the rules line (cs.ts fields.cutoffHour) and of the contact line (fields.phone).
export const CUTOFF_LABEL = 'uzávěrka (hodina)';

export const WEEKDAY_NAMES = ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'] as const;

export const pageLabel = (page: number): string => `Strana ${page}`;
export const OLDER_TEXT = 'Starší záznamy';
export const NEWER_TEXT = 'Novější záznamy';
export const HISTORY_OF_BOOKING_TEXT = 'Historie rezervace v auditu';
export const HISTORY_OF_CLIENT_TEXT = 'Historie klienta v auditu';
export const ANY_CLIENT_TEXT = 'Všichni klienti';
