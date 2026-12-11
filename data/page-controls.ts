// Buttons and links the client's pages have (US-07/AK6: no control for cancelling or changing a booking).
// Label: kód. The lists are read from the application source, not from the specification (it only says "none for
// cancelling"): app_src/src/app/page.tsx and layout.tsx (no button, no link; the footer is text), booking-section.tsx:85
// (the button of the place, service and day form), booking-form.tsx:118 (the submit button; the phone link of the error
// and of <noscript> is not on a page that is loaded with JavaScript and without an error).
export type Control = { role: 'button' | 'link'; name: string; target?: string };

export const HOME_PAGE_CONTROLS: Control[] = [{ role: 'button', name: 'Zobrazit volné časy' }];

export const BOOKING_FORM_PAGE_CONTROLS: Control[] = [
  { role: 'button', name: 'Zobrazit volné časy' },
  { role: 'button', name: 'Odeslat rezervaci' },
];

// A control whose accessible name contains one of these words (any letter case) is a control for cancelling or changing.
export const CANCEL_OR_CHANGE_WORDS = /zruš|změn|storno|upravit|přesun/i;
