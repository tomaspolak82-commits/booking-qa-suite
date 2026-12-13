// Values of the batch TK-08 (footer, language, English text). Expected values come from the story and the test cases, not from the
// running application: the sentence is kept here as a constant on purpose, so a changed wording in the application is caught.

// TK-08/AK1 and AK2, spec R-19 (label: kód, texts.app.demoNotice). The dash is the long one (–), not a hyphen.
export const FOOTER_SENTENCE = 'Ukázkový projekt – rezervace nejsou skutečné.';

// The heading of the page "nenalezeno" (texts.notFound.title, label: kód).
export const NOT_FOUND_HEADING = 'Stránka nenalezena';

// The eight main pages of the administration (admin-nav.tsx), TC-08-65 and TC-08-69.
// `heading` is the h1 of the page itself (texts.admin.heading, .manual.heading, .blocks.heading, .cancelRange.pageHeading, .clients.heading,
// texts.audit.heading, .services.heading, .settings.heading; label: kód), so a redirect to another page is seen.
export const ADMIN_PAGES = [
  { name: 'overview of bookings', path: '/sprava', heading: 'Správa rezervací' },
  { name: 'new booking', path: '/sprava/rezervace/nova', heading: 'Zapsat rezervaci' },
  { name: 'blocks', path: '/sprava/blokace', heading: 'Blokace' },
  { name: 'cancel days', path: '/sprava/zrusit-dny', heading: 'Zrušit nebo smazat rezervace' },
  { name: 'clients', path: '/sprava/klienti', heading: 'Klienti' },
  { name: 'audit log', path: '/sprava/audit', heading: 'Auditní log' },
  { name: 'services', path: '/sprava/sluzby', heading: 'Služby' },
  { name: 'settings', path: '/sprava/nastaveni', heading: 'Nastavení' },
] as const;

// TC-08-69: English words that must not appear in headings, labels, buttons and alerts (batch section "Pro automatizaci").
// Default texts of Next.js first, then the usual words of an interface. Czech words of a similar shape are not in the list.
export const ENGLISH_TERMS = [
  'This page could not be found',
  'Application error',
  'Internal Server Error',
  'Loading',
  'Submit',
  'Send',
  'Save',
  'Delete',
  'Cancel',
  'Confirm',
  'Login',
  'Log in',
  'Sign in',
  'Logout',
  'Password',
  'Error',
  'Success',
  'Booking',
  'Appointment',
  'Phone',
  'Name',
  'Required',
  'Back',
  'Next',
  'Close',
  // Common words of an interface (the search is by whole words, any letter case). Checked against app_src/src/texts/cs.ts and the
  // pages of the application: none is a word of a Czech text. "Audit" is left out on purpose: the navigation link of the
  // application is exactly "Audit" (texts.admin.nav.audit), so the term would fail on every page of the administration.
  'Home',
  'Search',
  'Edit',
  'Add',
  'Settings',
  'Services',
  'Clients',
  'Welcome',
  'Select',
  'Time',
  'Date',
  'Address',
  'Price',
  'Today',
  'Yes',
  'No',
  'Cancelled',
  'Pending',
  'Confirmed',
  'Blocks',
  'Admin',
] as const;

// Searched only on the page "nenalezeno": elsewhere it would match phone numbers and dates of other tests.
export const NOT_FOUND_ONLY_TERMS = ['404'] as const;
