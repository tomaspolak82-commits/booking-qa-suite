// Texts and values of the batches US-13 (blocking hours and days). Values only; expectations come from the test cases.
// Texts are from app_src/src/texts/cs.ts (label: kód, the specification gives no wording).

// "Uloženo." in the status of the form (texts.services.saved).
export const SAVED_TEXT = 'Uloženo.';

// The sentence above the list of affected bookings (texts.admin.blocks.warningHeading).
export const AFFECTED_HEADING = 'Blokace zasahuje do těchto rezervací:';

// The messages of the owner's form of blocks, by the code of the error (texts.adminErrors).
export const OWNER_ERROR_TEXT = {
  INVALID_INPUT: 'Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.',
  BLOCK_ENDS_BEFORE_START: 'Blokace musí končit později, než začíná.',
  TIME_NOT_OFFERED: 'Tento čas v den změny času v Praze neexistuje nebo nastane dvakrát. Vyberte prosím jiný.',
} as const;

// The names of the actions in the audit log (texts.audit.actions) and their codes.
export const AUDIT_BLOCK_CREATED = { code: 'block.created', label: 'Blokace přidána' } as const;
export const AUDIT_BLOCK_REMOVED = { code: 'block.removed', label: 'Blokace odstraněna' } as const;

// The service of the test cases is 60 minutes long and the studio is open 09:00 to 17:00 (the schedule from the migration).
export const STUDIO_HOURS = { opensAt: '09:00', closesAt: '17:00' } as const;

// --- batch US-13-zapis-a-ucinek-blokace: the lists of offered times, written from the rules (grid of 30 minutes from 09:00, a 60 minute
// service has to end by 17:00, a time is taken when the service would run into a block; the block needs no pause around it, R-01/AK3,
// spec R-02/AK7) and not read from the application. Each list is the one the test case names.
import { gridRange } from './gap-times';

// A day without a block: 09:00, 09:30, ..., 16:00 (15 times).
export const TIMES_NO_BLOCK: readonly string[] = gridRange('09:00', '16:00');

// Block 13:00-15:00: 12:30 to 14:30 are gone; 12:00 (ends at 13:00) and 15:00 (starts at 15:00) stay.
export const TIMES_BLOCK_13_15: readonly string[] = [...gridRange('09:00', '12:00'), ...gridRange('15:00', '16:00')];

// Block 12:55-13:05: 12:00, 12:30 and 13:00 are gone, 11:30 and 13:30 stay.
export const TIMES_BLOCK_12_55_13_05: readonly string[] = [...gridRange('09:00', '11:30'), ...gridRange('13:30', '16:00')];

// Blocks 13:00-15:00 and 14:00-16:00 together: only 16:00 is left after the noon.
export const TIMES_BLOCKS_13_15_AND_14_16: readonly string[] = [...gridRange('09:00', '12:00'), '16:00'];

// Only the block 14:00-16:00: 13:30 to 15:30 are gone, 13:00 and 16:00 stay.
export const TIMES_BLOCK_14_16: readonly string[] = [...gridRange('09:00', '13:00'), '16:00'];

// A service of 60 minutes on a day open 00:00 to 24:00: 47 starts, 00:00 to 23:00.
export { ALL_STARTS_60_ROUND_THE_CLOCK } from './gap-times';
// The same on the day of the change to summer or winter time: 45 starts, 02:00 and 02:30 are not offered.
export { STARTS_60_ROUND_THE_CLOCK_ON_CLOCK_CHANGE_DAY } from './offer-times';
