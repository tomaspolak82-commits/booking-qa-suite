// TK-03 AK13: the client fills in the form and sends it with one click; the page has no puzzle, no pictures to choose from and no tick
// box "I am not a robot", neither before the click nor while the check against robots runs.
// Test case: docs/test-cases/TK-03-ochrana-proti-robotum.md (TC-03-73), steps 1 to 4. Step 5 is the manual part (a person fills in and
// sends the form once); it is not automated and its record belongs to the results of the run.
import { BOOKING_FORM_CONTENTS, START_TIMES } from '../../data/bot-check';
import { VERIFYING_TEXT_START } from '../../data/booking-data';
import { BookingFormContents } from '../../pages/booking-form-contents';
import { BookingPage } from '../../pages/booking-page';
import { altchaSolutionOf, waitForSubmittedForm } from '../../pages/tk03-submission';
import { prepareBotDay } from '../../support/bot-check';
import { expect, test } from '../../support/bot-check-fixtures';
import { newClient } from '../../support/clients';

// TC-03-73
// TK-03/AK13: Když klient vyplní a odešle formulář rezervace, pak nemusí řešit žádnou hádanku, obrázky ani zaškrtávání pole „nejsem robot“: stránka žádný takový prvek neobsahuje. (zdroj: R-18)
test(
  'the booking form has no puzzle, no pictures to choose from and no tick box, also while the check against robots runs',
  { tag: ['@TK-03', '@TK-03/AK13', '@R-18', '@TC-03-73'] },
  async ({ page, db, testServices, testSettings, testBookings, botRows }) => {
    // Arrange: own service, day D, own client
    const { service, day } = await prepareBotDay({ db, testServices, testSettings });
    const client = newClient(testBookings);
    const booking = new BookingPage(page);
    const contents = new BookingFormContents(page);

    // The hold for step 4 is registered before the page loads (booking-submission.ts, holdAltchaChallenge)
    const releaseChallenge = await booking.holdAltchaChallenge();

    // Step 1: the client chooses the place "U nás", the service and the day
    await booking.open();
    await booking.chooseOffer('U nás', service.name, day.iso);
    await expect(booking.timeOptions.first()).toBeVisible();

    // Steps 2 and 3: in the form only the times, the name, the phone, the note and the button; on the page no tick box, frame or
    // picture that could be clicked (the photo of the header and of the service are not clickable)
    const inventoryBefore = await contents.inventory();
    expect(inventoryBefore).toEqual([...BOOKING_FORM_CONTENTS].sort());
    expect(await contents.clickablePictures()).toEqual([]);
    expect(await contents.tickBoxesAndFrames()).toEqual([]);
    await expect(booking.visibleCheckboxes).toHaveCount(0);

    // Step 4: the client fills in the form and clicks "Odeslat rezervaci"; the answer of the server to the widget is held, so the check runs
    const time = await booking.chooseFirstTime();
    expect(time).toBe(START_TIMES[0]);
    await booking.fillClient(client.name, client.phone);
    const sending = waitForSubmittedForm(page); // the request comes only after the check; read after the release
    await booking.clickSubmit();
    await expect(booking.verifyingText(VERIFYING_TEXT_START)).toBeVisible();

    // While the check runs, the same things are in the form and on the page; only the sentence "Ověřujeme…" is new
    expect(await contents.inventory()).toEqual(inventoryBefore);
    expect(await contents.clickablePictures()).toEqual([]);
    expect(await contents.tickBoxesAndFrames()).toEqual([]);
    await expect(booking.visibleCheckboxes).toHaveCount(0);

    // The check ends by itself and the form is sent: the client did nothing but click once
    releaseChallenge();
    expect(await contents.inventory()).toEqual(inventoryBefore);
    expect(await contents.clickablePictures()).toEqual([]);
    expect(await contents.tickBoxesAndFrames()).toEqual([]);
    await expect(booking.visibleCheckboxes).toHaveCount(0);
    botRows.trackChallengeOf(altchaSolutionOf(await sending));
    await expect(booking.confirmationHeading).toBeVisible();
    const stored = await testBookings.findByCustomerName(client.name);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ status: 'pending', startsOnDay: day.iso, startsAtTime: START_TIMES[0] });
  },
);
