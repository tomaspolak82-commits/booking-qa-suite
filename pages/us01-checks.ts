// Locators of the checks of batch US-01. They live here and not in the shared page objects, which other batches import.
import type { Locator, Page } from '@playwright/test';
import type { HomePage } from './home-page';
import type { OwnerOverviewPage } from './owner-overview-page';

// The line with the duration and the price of one service ("45 min · 650 Kč"), a paragraph of its own in the card.
// The paragraph has no test id or accessible name, so it is found as the card's paragraph whose whole text has the
// shape "<number> min · <number> Kč" (the shape only, the expected values are checked by the test). The description
// paragraph never has this shape, so exactly one paragraph matches.
export function serviceFacts(home: HomePage, name: string): Locator {
  return home.serviceCard(name).getByRole('paragraph').filter({ hasText: /^\d+ min · \d+ Kč$/ });
}

// Any time "H:MM" or "HH:MM" offered on the page (a time of the offer). The app renders each time as
// <label><input type="radio" name="time" value={time} /> {time}</label> (booking-form.tsx:76-79), so the radio's accessible
// name is the time (row 2; whitespace of the name is normalized, a regex is matched against the whole normalized name).
// A time written as plain text outside a radio is covered by the text alternative (row 4, a pattern because the time itself
// is not known). The page without a chosen place has neither: the labels of the days in the select "Den" are dates, the
// place radios are named "U nás" / "U klienta", and the texts of the page (cs.ts) have no text that is only a time.
export function anyTimeText(page: Page): Locator {
  const timePattern = /^\d{1,2}:\d{2}$/;
  return page.getByRole('radio', { name: timePattern }).or(page.getByText(timePattern));
}

// The row of a booking in one day whose place field is exactly `place` ("u nás" / "u klienta"). The place has no element or test
// id of its own: the row is one text "time · service · place · name · phone · status" (admin-section.tsx:120), so the place is
// matched as the whole field between two separators " · " (row 6, narrowed by the row). Finding: the place needs its own
// data-testid (e.g. "booking-place") so it can be asserted with toHaveText.
export function bookingRowWithPlace(overview: OwnerOverviewPage, isoDay: string, clientName: string, place: string): Locator {
  return overview.bookingRowIn(isoDay, clientName).filter({ hasText: new RegExp(`\\s·\\s${place}\\s·\\s`) });
}
