// Values of the batches TK-01 (docs/test-cases/TK-01-ochrana-prihlaseni.md and TK-01-limit-pokusu.md). The values come from the
// test cases and from the acceptance criteria of docs/user-stories/TK-01-ochrana-prihlaseni.md, not from the running application.

// AK3 and AK4: the password is 12 to 256 characters (characters, not UTF-16 units).
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 256;

// AK1: the minimum of the scrypt parameters (OWASP Password Storage Cheat Sheet, as the test case TC-01-61 states it).
export const OWASP_MINIMUM = { N: 131072, r: 8, p: 1 };

// A text with a diacritic, an emoji and the character "$" that separates the parts of the stored value (TC-01-62); 17 characters.
export const MIXED_PASSWORD_START = 'Příliš$žluťoučký😀';

export const EMOJI = '😀';

// The addresses the tests use: the ranges reserved for documentation (RFC 5737), checked free before use.
export const ADDRESS_RANGES = ['203.0.113', '198.51.100'];

// The age of the seeded rows of login_attempts, as text of a PostgreSQL interval (the window of the application is 15 minutes).
export const AGE_ABOUT_A_MINUTE = '1 minute';
export const AGE_JUST_UNDER_WINDOW = '14 minutes 55 seconds';
export const AGE_OVER_WINDOW = '15 minutes 5 seconds';

// AK5 to AK12: the limits of the login attempts as the acceptance criteria state them.
export const ADDRESS_LIMIT = 5;
export const ACCOUNT_LIMIT = 20;

// The messages of the login form (texts of the application; the acceptance criteria do not dictate the wording).
export const WRONG_PASSWORD_TEXT = 'Nesprávné heslo.';
export const LOCKED_TEXT = 'Příliš mnoho pokusů. Zkuste to prosím znovu za 15 minut.';

// AK13: the cookie of the login and its life (12 hours, plus or minus a minute).
export const SESSION_COOKIE_LIFETIME_SECONDS = 12 * 60 * 60;
export const SESSION_COOKIE_TOLERANCE_SECONDS = 60;
