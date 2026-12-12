// Texts and values of the batch US-15 (settings of the owner). Values only; the expected results come from the test cases.
// Texts are from app_src/src/texts/cs.ts (label: kód, the specification gives no wording) except where a comment says that the
// acceptance criterion itself gives it.

export const WEEKDAY_NAMES = ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'] as const;

// "Uloženo." (texts.services.saved, cs.ts:245), shown after every successful save of the owner's forms.
export const SAVED_TEXT = 'Uloženo.';

// The error of the whole schedule (adminErrors.SCHEDULE_DAYS, cs.ts:379) and the general one (adminErrors.INVALID_INPUT, cs.ts:378).
export const SCHEDULE_NOT_SAVED_TEXT = 'Pracovní doba se neuložila. Opravte prosím dny označené níže.';
export const INVALID_INPUT_TEXT = 'Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.';

// What is wrong with one day (settings.dayErrors, cs.ts:267-271). The first one is also given by AK9 of US-15
// ("Pátek: vyplňte čas od a do, nebo zaškrtněte Zavřeno.").
export const dayErrorText = {
  timesMissing: (day: string): string => `${day}: vyplňte čas od a do, nebo zaškrtněte Zavřeno.`,
  timeFormat: (day: string): string => `${day}: čas pište jako 09:00, po 5 minutách, nejpozději 24:00.`,
  closesBeforeOpens: (day: string): string => `${day}: pracovní doba musí začínat dřív, než končí.`,
};

// The warning above the bookings that would lie outside the new hours (settings.scheduleWarningHeading, cs.ts:259).
export const AFFECTED_HEADING_TEXT = 'Tyto rezervace by po změně ležely mimo pracovní dobu:';

// The sentence under the cutoff (settings.cutoffExample and cutoffExampleMidnight, cs.ts:279-280), without the final full stop,
// as the acceptance criteria give it (AK29, AK30).
export const cutoffExampleText = (hour: number): string => `Rezervaci na středu lze poslat nejpozději v úterý do ${hour}:00`;
export const CUTOFF_EXAMPLE_MIDNIGHT_TEXT = 'Rezervaci na středu lze poslat nejpozději v pondělí do 24:00';

// The offered values of the interval of starts (AK14) and the start of the sentence on the confirmation (booking.cancelContact, cs.ts:44).
export const SLOT_INTERVALS = ['10', '15', '20', '30', '60'] as const;
export const CANCEL_CONTACT_TEXT = 'Zrušení nebo změna termínu na telefonu';

// The audit entry of a change of the rules (audit.actions['rules.updated'], cs.ts:316) and the line of the phone limit (cs.ts:354).
export const AUDIT_RULES_UPDATED_TEXT = 'Změněna pravidla rezervací';
export const auditPhoneLimitLine = (before: number, after: number): string => `rezervací na telefon: ${before} → ${after}`;

// Phones of the contact tests. The owner's phone before the test is a value of the test; the new one is the one of the test case.
export const CONTACT_PHONE_BEFORE = '+420 111 222 333';
export const CONTACT_PHONE_NEW = '+420 777 123 456';
