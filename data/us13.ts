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
