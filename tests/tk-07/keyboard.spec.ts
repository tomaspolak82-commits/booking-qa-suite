// TK-07 AK11: the client finishes a whole booking with the keyboard only, and every control has a visible outline when it has the focus.
// Test cases: docs/test-cases/TK-07-pristupnost.md (TC-07-68, TC-07-69).
import { BookingPage } from '../../pages/booking-page';
import { KeyboardBooking } from '../../pages/tk07-keyboard-booking';
import { Tk07Pages } from '../../pages/tk07-admin-pages';
import { TabWalk } from '../../pages/tk07-tab-walk';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { expectVisibleOutlines } from '../../support/tk07-checks';
import { expect, prepareOwnerData, prepareTwoClientDays, test } from '../../support/tk07-fixtures';

// TC-07-68
// TK-07/AK11: Když klient použije jen klávesnici (Tab, Shift+Tab, Enter, mezerník, šipky), pak dokončí celou rezervaci a každý ovládací prvek
// má při fokusu viditelný obrys. (zdroj: N-2/AK3) Tady celá rezervace jen klávesnicí.
test(
  'the client finishes a whole booking with the keyboard only',
  { tag: ['@TK-07', '@TK-07/AK11', '@N-2/AK3', '@TC-07-68'] },
  async ({ page, db, testServices, testBookings }) => {
    // Arrange: own service, two free open days D and D2 (D2 comes after D in the select), own names and phone
    const { service, day, day2 } = await prepareTwoClientDays({ db, testServices });
    const firstName = uniqueName('QA Prvni');
    const lastName = uniqueName('QA Posledni');
    const phone = uniquePhone();
    testBookings.track(firstName);
    testBookings.track(lastName);
    const keys = new KeyboardBooking(page);
    const booking = new BookingPage(page);

    // Act 1: the address offers the service and the day D; from here on no mouse
    await page.goto(`/?sluzba=${service.id}&den=${day.iso}`);
    await expect(booking.sectionHeading).toBeVisible();
    const days = await keys.dayValues();
    // The select lists every calendar day, so closed days (a weekend) can sit between D and D2.
    expect(days.indexOf(day.iso), 'D is in the select').toBeGreaterThanOrEqual(0);
    expect(days.indexOf(day2.iso), 'D2 comes after D in the select').toBeGreaterThan(days.indexOf(day.iso));

    // Act 2: Tab to the group of places, Space on the first choice "U nás"
    await keys.tabTo({ tag: 'input', name: 'misto' });
    await keys.press('Space');
    await expect(keys.placeRadio('studio')).toBeChecked();

    // Act 3: Tab over the service (nothing changes) to the day, the arrow down changes D to D2
    await keys.tabTo({ tag: 'select', id: 'sluzba' });
    await keys.tabTo({ tag: 'select', id: 'den' });
    for (let i = days.indexOf(day.iso); i < days.indexOf(day2.iso); i++) await keys.press('ArrowDown');
    await expect(keys.daySelect).toHaveValue(day2.iso);

    // Act 4: Tab to "Zobrazit volné časy", Enter; the page shows the form with the times of D2
    await keys.tabTo({ tag: 'button', text: 'Zobrazit volné časy' });
    await keys.press('Enter');
    await expect(page).toHaveURL(new RegExp(`den=${day2.iso}`));
    await expect(booking.bookingForm).toBeVisible();
    await expect(keys.formDate).toHaveValue(day2.iso);
    await expect(booking.timeOptions).not.toHaveCount(0);

    // Act 5: Tab to the group of times, Space chooses the first time offered
    await keys.tabTo({ tag: 'input', name: 'time' });
    await keys.press('Space');
    const chosenTime = await keys.focusedTimeValue();
    await expect(booking.selectedTimeOption).toHaveValue(chosenTime);

    // Act 6 and 7: Tab to the name and write the first name, Tab to the phone and write the phone
    await keys.tabTo({ tag: 'input', id: 'name' });
    await keys.type(firstName);
    await keys.tabTo({ tag: 'input', id: 'phone' });
    await keys.type(phone);

    // Act 8: Shift+Tab back to the name, the name is replaced by another one
    await keys.tabTo({ tag: 'input', id: 'name' }, true);
    await keys.type(lastName, true);
    await expect(booking.nameField).toHaveValue(lastName);

    // Act 9: Tab over the phone and the note to "Odeslat rezervaci", Enter
    await expect(booking.submitButton).toBeEnabled();
    await keys.tabTo({ tag: 'button', text: 'Odeslat rezervaci' });
    await keys.press('Enter');

    // Assert: the confirmation, and the database holds one booking with the last name, the day D2, the chosen time, at the studio, pending
    await expect(booking.confirmationHeading).toBeVisible();
    await expect(booking.pendingSentence).toBeVisible();
    const stored = await testBookings.findByCustomerName(lastName);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ customerPhone: phone, startsOnDay: day2.iso, startsAtTime: chosenTime, location: 'studio', status: 'pending' });
    expect(await testBookings.findByCustomerName(firstName)).toHaveLength(0);
    expect((await testBookings.findByPhone(phone)).filter((row) => row.startsOnDay === day.iso)).toHaveLength(0);
  },
);

// TC-07-69 (1 of 2)
// TK-07/AK11: Když klient použije jen klávesnici (Tab, Shift+Tab, Enter, mezerník, šipky), pak dokončí celou rezervaci a každý ovládací prvek
// má při fokusu viditelný obrys. (zdroj: N-2/AK3) Tady úvodní stránka klienta s místem „U vás doma“.
test(
  'every stop of Tab on the home page of the client has a visible outline, and no control is skipped',
  { tag: ['@TK-07', '@TK-07/AK11', '@N-2/AK3', '@TC-07-69'] },
  async ({ page, db, testServices, testBookings }) => {
    // Arrange: own service and day D with a pending booking of the test and free times left
    const data = await prepareOwnerData({ db, testServices, testBookings }, { emptyDay: true });
    const booking = new BookingPage(page);
    await new Tk07Pages(page).openHome(data.service.id, data.day.iso, 'client_home');
    await expect(booking.timeOptions).not.toHaveCount(0);
    await expect(booking.submitButton).toBeEnabled();

    // Act: Tab through the page, the arrow key through every group of radio buttons
    const walk = await new TabWalk(page).walk();

    // Assert: a visible outline at every stop, no control skipped
    await expectVisibleOutlines(walk, 'home page, U vás doma');
  },
);

// TC-07-69 (2 of 2)
// TK-07/AK11: (as above) Tady přehled dne D a Zapsat rezervaci v administraci.
test(
  'every stop of Tab in the overview of the day D and in the manual booking has a visible outline, and no control is skipped',
  { tag: ['@TK-07', '@TK-07/AK11', '@N-2/AK3', '@TC-07-69'] },
  async ({ page, db, testServices, testBookings, ownerPassword, testOwner }) => {
    // Arrange: a pending booking of the test on D; the owner is logged in
    const data = await prepareOwnerData({ db, testServices, testBookings });
    await signInOwner(page, ownerPassword, testOwner);
    const pages = new Tk07Pages(page);

    // Act and assert 1: the overview of the day D
    await pages.open('day', { isoDay: data.day.iso });
    await expect(expectVisibleOutlines(await new TabWalk(page).walk(), 'overview of the day D')).resolves.toBeUndefined();

    // Act and assert 2: Zapsat rezervaci
    await pages.open('manual');
    await expectVisibleOutlines(await new TabWalk(page).walk(), 'Zapsat rezervaci');
  },
);
