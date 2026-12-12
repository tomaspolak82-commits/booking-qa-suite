// Values of the batch US-01 (choice of the service and the place): texts that the page and the errors show. Values only;
// expectations come from the test cases (docs/test-cases/US-01-vyber-sluzby-a-mista.md). Texts are from app_src/src/texts/cs.ts
// (label kód: the specification gives no wording).
import { CLIENT_HOME_PLACE, ERROR_CONTACT_TEXT } from './booking-data';

// The question of the choice of the place (legend of the fieldset, texts.booking.place, cs.ts:26).
export const PLACE_QUESTION = 'Kde masáž proběhne';

// The two places the client can choose (texts.booking.places, cs.ts:27).
export const STUDIO_PLACE_LABEL = 'U nás' as const;
export const PLACE_LABELS = [STUDIO_PLACE_LABEL, CLIENT_HOME_PLACE] as const;

// The sentence of a page without any offered service (texts.booking.noServices, cs.ts:41).
export const NO_SERVICES_TEXT = 'Momentálně nenabízíme žádnou službu.';

// A word that is not a place (a place the form must refuse).
export const NOT_A_PLACE = 'doma';
export const UNKNOWN_PLACE_IN_ADDRESS = 'neexistuje';
// A word in the address of the page where an identifier or a day is expected (TC-01-12 step 3).
export const NOT_AN_IDENTIFIER = 'neexistuje';

// Errors of the booking form that the batch needs and booking-data.ts does not hold (texts.errors, cs.ts:431 and 446).
export const US01_ERROR_TEXT = {
  INVALID_LOCATION: 'Vyberte prosím, kde masáž proběhne: u nás, nebo u vás.',
  SERVICE_NOT_FOUND: 'Tuto službu už nenabízíme.',
} as const;

// The whole text of the alert: the text of the error, the sentence that asks for a call and the owner's phone (same form as
// errorAlertText in booking-data.ts).
export function us01ErrorAlertText(code: keyof typeof US01_ERROR_TEXT, ownerPhone: string): string {
  return `${US01_ERROR_TEXT[code]} ${ERROR_CONTACT_TEXT}: ${ownerPhone}`;
}

// The terms of the detail of a booking in the owner's administration (texts.admin.detail, cs.ts:96-103).
export const DETAIL_TERM = { duration: 'Délka', price: 'Cena' } as const;
