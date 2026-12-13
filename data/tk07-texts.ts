// Texts of TK-07 that the test cases name. Values only; the expectations come from the test cases (app texts: app_src/src/texts/cs.ts).

// Error messages of the owner's forms (texts.adminErrors).
const ADMIN_ERRORS = {
  INVALID_INPUT: 'Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.',
  RANGE_ENDS_BEFORE_START: 'Poslední den nesmí být dřív než první.',
} as const;

export const adminErrorText = (code: keyof typeof ADMIN_ERRORS): string => ADMIN_ERRORS[code];

// Words of the states of a booking (texts.status; "čeká na potvrzení" is in the AK14, the others are marked "kód").
export const STATUS_WORDS = { pending: 'čeká na potvrzení', confirmed: 'potvrzená', cancelled: 'zrušená' } as const;

// The place labels of the client's form.
export const PLACE_STUDIO = 'U nás' as const;
export const PLACE_CLIENT_HOME = 'U vás doma (přijedeme za vámi)' as const;

// The text of the photo of the service must be non-empty; its wording is not required (AK17).
export const BAND_HEADING_NOT_WANTED = 'Proč si vybrat právě nás';

// The limits of the AK: sizes in px, ratios of contrast, the base font.
export const MIN_NORMAL_RATIO = 4.5;
export const MIN_LARGE_RATIO = 3;
export const MIN_TARGET_PX = 24;
export const MIN_CLIENT_CHOICE_PX = 44;
export const MIN_BASE_FONT_PX = 18;
