// Values of the batches TK-06 (audit log and technical log). Values only; expected results come from the test cases.
// Texts are from app_src/src/texts/cs.ts (label: kód, the specification gives no wording).

// texts.adminErrors.UNEXPECTED (cs.ts:387): shown by the owner's forms when a save fails for an unexpected reason.
export const ADMIN_UNEXPECTED_TEXT = 'Něco se pokazilo. Zkuste to prosím znovu.';

// texts.adminErrors.INVALID_INPUT (cs.ts:378).
export const ADMIN_INVALID_INPUT_TEXT = 'Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.';

// texts.errors.SLOT_TAKEN (cs.ts:440): the client's message when the time was taken meanwhile (TC-06-63 gives it word for word).
export const CLIENT_SLOT_TAKEN_TEXT = 'Tento čas si mezitím rezervoval někdo jiný. Vyberte prosím jiný čas.';

// The message of the trigger that makes an audit write fail (scripts/lib/test-db.mjs, qa.fail_audit).
export const FORCED_AUDIT_FAILURE_TEXT = 'qa: forced audit_log failure';

// The keys of a booking record that carry personal data of the client (migration 0014).
export const PERSONAL_BOOKING_KEYS = ['customerName', 'customerPhone', 'customerAddress', 'note'] as const;

// The last migration before the one that cleans personal data from the audit (0014), TC-06-82.
export const MIGRATION_BEFORE_CLEANING = '0013_phase6-cancel-source-version';

// Role of the application's account and the code of PostgreSQL for a missing privilege (TC-06-81, docs: TC-04-73).
export const RUNTIME_ROLE = 'massage_runtime';
export const INSUFFICIENT_PRIVILEGE = '42501';

// The only fields the technical log may hold (spec L-2/AK1, AK22): the code of the event, the operation and a random ID.
export const ALLOWED_LOG_FIELDS = ['event', 'id', 'operation'] as const;

// Wednesday as the ISO number of the weekday, which is also the entity_id of its audit record (TC-06-70).
export const WEDNESDAY = 3;
