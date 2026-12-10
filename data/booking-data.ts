// Test values of the client booking scenarios (US-05, US-07). Values only; expectations come from the test cases.

// A valid address for "U vás doma" (5 to 200 characters), sent to "U nás" where the server must drop it (US-05/AK2).
export const VALID_ADDRESS = 'Zkušební ulice 12, Praha';

// Too short for "U vás doma" (minimum 5 characters); at "U nás" it must not matter.
export const SHORT_ADDRESS = 'ab';

// The phone the client types, and the way the confirmation and the booking show it (US-07/AK5).
export const CLIENT_PHONE_SHOWN = '777 123 456';
export const CLIENT_PHONE_PLAIN = '777123456';
export const CLIENT_PHONE_WITH_PREFIX = '+420777123456';
export const CLIENT_PHONE_WITH_PREFIX_AND_SPACES = '+420 777 123 456';

// Contact phone of the owner: a value of our own and the default from the migration (app_src/migrations/0008_contact.sql).
export const OWNER_CONTACT_PHONE = '+420 602 111 222';
export const MIGRATION_CONTACT_PHONE = '+420 123 456 789';

export const TEST_SERVICE = {
  description: 'Zkušební masáž pro automatický test.',
  durationMinutes: 60,
  priceCzk: 700,
  active: true,
} as const;
