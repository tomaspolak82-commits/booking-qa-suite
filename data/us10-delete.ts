// Texts and values of the batch US-10 "Smazání rezervace majitelkou" (docs/test-cases/US-10-smazani-rezervace.md). Values only; the
// expected results come from the test cases. Source of every text: app_src/src/texts/cs.ts (label: kód, the specification gives no
// wording; the test cases quote the texts they need).

// The first click of the delete form and the button that appears after it (texts.admin.detail.delete, .deleteAnyway).
export const DELETE_ASK_TEXT = 'Smazat rezervaci';
export const DELETE_FOR_GOOD_TEXT = 'Smazat natrvalo';

// The warning after the first click (TC-10-23 quotes it word for word; texts.admin.detail.deleteWarning).
export const DELETE_WARNING_TEXT = 'Rezervace zmizí natrvalo a nepůjde obnovit. V auditu zůstane jen datum a čas.';

// The message of the form after a refusal because the booking changed (texts.adminErrors.STALE; TC-10-26 quotes it).
export const STALE_TEXT = 'Rezervace se mezitím změnila a nic jsem neuložil. Níže je její aktuální stav, zkontrolujte ho a zkuste to znovu.';

// The title of the page of an address without a booking (texts.notFound.title).
export const NOT_FOUND_HEADING_TEXT = 'Stránka nenalezena';

// The audit text of the deletion (texts.audit.actions["booking.deleted"]) and of the booking that is gone (texts.audit.deletedBooking).
export const DELETED_ACTION_TEXT = 'Rezervace smazána';
export const UPDATED_ACTION_TEXT = 'Rezervace upravena';
export const CANCELLED_ACTION_TEXT = 'Rezervace zrušena';

export const DELETED_AUDIT_ACTION = 'booking.deleted';

// Notes of TC-10-26 (the note the owner replaces in the second tab).
export const NOTE_ORIGINAL = 'QA poznamka puvodni';
export const NOTE_NEW = 'QA poznamka nova';

// The starts that a 60-minute massage at 10:00 to 11:00 takes from the offer with the default rules (grid 30 minutes, pause at the
// studio 0, travel pause 30): at the studio the three starts that overlap it (TC-10-21), at the client's home five, because the
// travel pause counts for both places (TC-10-22, TC-10-06 of the first batch). Label: kód.
export const STUDIO_TAKEN_TIMES: readonly string[] = ['09:30', '10:00', '10:30'];
export const HOME_TAKEN_TIMES: readonly string[] = ['09:00', '09:30', '10:00', '10:30', '11:00'];

// The client's place "U vás doma" as the radio of the form is named.
export const CLIENT_HOME_LABEL = 'U vás doma (přijedeme za vámi)' as const;
