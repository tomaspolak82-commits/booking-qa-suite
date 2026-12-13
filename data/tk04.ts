// Values of the batch TK-04 (integrity of data and simultaneous submissions). Values only; expectations come from the test cases
// (docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md).

// Errors of the database the test cases name (SQLSTATE and the name of the constraint). Label: kód
// (app_src/migrations/0005_booking-location-and-overlap-guard.sql:6-7, 0001_service-seed-and-booking-service-key.sql:3, 0004_settings.sql:5).
export const OVERLAP_REFUSED = { code: '23P01', constraint: 'bookings_no_overlap' } as const;
export const SERVICE_IN_USE_REFUSED = { code: '23503', constraint: 'bookings_service_id_services_id_fk' } as const;
export const BLOCK_ORDER_REFUSED = { code: '23514', constraint: 'blocks_ends_after_start' } as const;

// The code of the answer that refuses a taken time (texts.errors.SLOT_TAKEN, app_src/src/texts/cs.ts:440). Label: kód.
export const SLOT_TAKEN = 'SLOT_TAKEN';

// The role the application runs under (app_src/scripts/db/runtime-grants.sql).
export const RUNTIME_ROLE = 'massage_runtime';

// The working hours the simultaneous submissions need on day D (TC-04-67): 9:00 to 17:00.
export const SUBMISSION_DAY_HOURS = { opensAt: '09:00', closesAt: '17:00' } as const;

// The sample save of the simultaneous submissions: far from the times the test cases try (pause at most 60 minutes).
export const SAMPLE_TIME = '15:00';
export const STUDIO_SAMPLE_TIME_B = '13:00';

// Service "B" (90 minutes) and service "C" (65 minutes) of the test cases; service "A" is TEST_SERVICE (60 minutes).
export const SERVICE_B = { description: 'Zkušební masáž 90 minut.', durationMinutes: 90, priceCzk: 1000, active: true } as const;
export const SERVICE_C = { description: 'Zkušební masáž 65 minut.', durationMinutes: 65, priceCzk: 800, active: true } as const;

// A valid address of a booking at the client's home (5 to 200 characters).
export const HOME_ADDRESS = 'Zkušební ulice 12, Praha';

// How many requests the test case TC-04-69 sends at once.
export const MANY_REQUESTS = 20;
