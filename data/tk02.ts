// Constants of the batches of TK-02 (docs/test-cases/TK-02-opravneni-spravy.md and TK-02-ochrana-formularu.md).
// Texts are from app_src/src/texts/cs.ts; the keys and the cookie names are from the code of the application (label: kód).

// The foreign origin of the story (TK-02/AK14).
export const FOREIGN_ORIGIN = 'https://evil.example';

// Keys of the top level of the state of an answer that carry data of the owner: a refused answer must not have any of them.
export const FORBIDDEN_KEYS = ['fingerprint', 'noteCount', 'affected', 'kept', 'violations', 'done', 'clients'] as const;

// Texts of the owner's pages (texts.admin).
export const ADMIN_TEXTS = {
  loginHeading: 'Přihlášení',
  pageHeading: 'Správa rezervací',
  logout: 'Odhlásit',
  navigationLabel: 'Správa',
  notLoggedInCode: 'NOT_LOGGED_IN',
  foreignRequestCode: 'FOREIGN_REQUEST',
} as const;

// The pages of the administration (matrix "Stránky (10)"). `path` gets the identifiers the test prepared.
export type PageIds = { bookingId: string; clientId: string };
export const ADMIN_PAGES: { name: string; path: (ids: PageIds) => string }[] = [
  { name: 'overview', path: () => '/sprava' },
  { name: 'booking detail', path: (ids) => `/sprava/rezervace/${ids.bookingId}` },
  { name: 'new booking', path: () => '/sprava/rezervace/nova' },
  { name: 'services', path: () => '/sprava/sluzby' },
  { name: 'settings', path: () => '/sprava/nastaveni' },
  { name: 'blocks', path: () => '/sprava/blokace' },
  { name: 'cancel days', path: () => '/sprava/zrusit-dny' },
  { name: 'client list', path: () => '/sprava/klienti' },
  { name: 'client card', path: (ids) => `/sprava/klienti/${ids.clientId}` },
  { name: 'audit', path: () => '/sprava/audit' },
];

// The cookie that looks like a real one but was never stored (TC-02-65): 43 characters of base64url.
export const COOKIE_NAME = '__Host-session';
