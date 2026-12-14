// TK-02 AK13: what the client gets (the page with the offer, the answers to the sending, the confirmation) holds nothing of a card of another client and no private note.
// Test cases: docs/test-cases/TK-02-opravneni-spravy.md (TC-02-79, TC-02-80). The cards, the notes and the booking linked to a card are written straight into the
// database with invented values; the client is a browser without the login of the owner. What the client sent himself may be shown, so the searches leave it out.
import { CLIENT_HOME_PLACE, TEST_SERVICE, PHONE_WITH_LETTERS } from '../../data/booking-data';
import { BookingOffer } from '../../pages/booking-offer';
import { BookingPage } from '../../pages/booking-page';
import { PageContents } from '../../pages/page-contents';
import { clientAddressOf } from '../../support/audit';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { requireEmptyDays } from '../../support/empty-days';
import { type Content, contentsWithout, type Needle, requireSearchableTexts, scan, textNeedle } from '../../support/exposure';
import { uniquePhone } from '../../support/phones';
import { answerTextOf, CapturedSubmission } from '../../support/replay';
import { uniqueName } from '../../support/services';
import { type Card, type Booking } from '../../support/tk02-records';
import { phoneNeedles } from '../../support/tk02-perm-pages';
import { expect, test } from '../../support/tk02-perm-fixtures';

// The needles of a card: its values the client did not send. `sent` names the values of the card the client typed himself in this sending.
function needlesOfCard(card: Card, notes: string[], sent: { name?: boolean; phone?: boolean }): Needle[] {
  const texts = [card.address, ...notes, ...(sent.name ? [] : [card.name])];
  requireSearchableTexts(texts);
  return [...texts.map((value) => textNeedle(`the text "${value}"`, value)), ...(sent.phone ? [] : phoneNeedles(`phone of the card ${card.name}`, card.phone))];
}

// The foreign booking linked to a card: its name and phone (different from the card's) are another party's data.
function needlesOfBooking(booking: Booking): Needle[] {
  requireSearchableTexts([booking.name]);
  return [textNeedle(`name of the booking ${booking.name}`, booking.name), ...phoneNeedles(`phone of the booking ${booking.name}`, booking.phone)];
}

// TC-02-79
// TK-02/AK13: Když klient otevře stránku s nabídkou nebo odešle rezervaci, pak v HTML ani v odpovědi není žádný údaj z karty jiného klienta (v testu rozlišitelné hodnoty jména, telefonu a adresy) ani žádná soukromá poznámka (rozlišitelný text); údaje, které klient sám právě odeslal (jeho jméno a telefon v potvrzení), se zobrazit smějí. (zdroj: M-6/AK7)
test(
  'the page with the offer holds nothing of the cards of other clients, their notes or the booking linked to a card',
  { tag: ['@TK-02', '@TK-02/AK13', '@M-6/AK7', '@TC-02-79', '@core'] },
  async ({ page, request, baseURL, db, records, testServices, testSettings }) => {
    // Arrange: day D with an own service; the cards K1 and K2 with two notes each; K1 has a confirmed booking on D (its name and phone differ from the card)
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const ownService = await records.service();
    const card1 = await records.card();
    const card2 = await records.card();
    const notes1 = [(await records.note(card1.id)).text, (await records.note(card1.id)).text];
    const notes2 = [(await records.note(card2.id)).text, (await records.note(card2.id)).text];
    const booking = await records.booking({ service: ownService, isoDay: day.iso, from: '11:00', to: '12:00', status: 'confirmed', clientId: card1.id });
    const needles = [...needlesOfCard(card1, notes1, {}), ...needlesOfCard(card2, notes2, {}), ...needlesOfBooking(booking)];

    // Act: the client opens the home page, the offer at the studio for the day D and the offer at his home for the day D; everything the browser received is collected
    const received: Content[] = [];
    const mandatory: Content[] = [];
    const steps: { title: string; open: (offer: BookingOffer) => Promise<void> }[] = [
      { title: 'the page with the studio offer', open: (offer) => offer.showOffer('U nás', service.name, day.iso) },
      { title: 'the page with the offer at the home of the client', open: (offer) => offer.showOffer(CLIENT_HOME_PLACE, service.name, day.iso) },
      { title: 'the home page without parameters', open: async () => undefined },
    ];
    for (const step of steps) {
      const contents = new PageContents(page, request, baseURL);
      contents.start();
      await new BookingPage(page).open();
      await step.open(new BookingOffer(page));
      const collected = await contents.contents();
      received.push(...collected.all.map((content) => ({ name: `${step.title}: ${content.name}`, text: content.text })));
      mandatory.push(...collected.mandatory.map((content) => ({ name: `${step.title}: ${content.name}`, text: content.text })));
    }

    // Assert: no value of the cards, the notes or the foreign booking anywhere; the control finds the own service in every content
    expect(contentsWithout(mandatory, service.name), 'BLOKOVÁNO: the own service is missing in a content, a search there proves nothing').toEqual([]);
    expect(scan(received, needles)).toEqual([]);
  },
);

// TC-02-80
// TK-02/AK13: Když klient otevře stránku s nabídkou nebo odešle rezervaci, pak v HTML ani v odpovědi není žádný údaj z karty jiného klienta (v testu rozlišitelné hodnoty jména, telefonu a adresy) ani žádná soukromá poznámka (rozlišitelný text); údaje, které klient sám právě odeslal (jeho jméno a telefon v potvrzení), se zobrazit smějí. (zdroj: M-6/AK7)
test(
  'the answers to the sending of a booking, also when the phone or the name matches a card, hold nothing of the card and no booking gets a card',
  { tag: ['@TK-02', '@TK-02/AK13', '@M-6/AK7', '@TC-02-80', '@core'] },
  async ({ page, request, baseURL, db, extraHTTPHeaders, records, tk02, testServices, testBookings, testSettings }) => {
    // Arrange: day D with an own service; the cards K3 (phone T3) and K4 with two notes each; K3 has a confirmed booking on another day
    const day = firstOpenDayFromDayAfterTomorrow();
    await requireEmptyDays(db, [day.iso]);
    await testSettings.useRules();
    await testSettings.setWeekday(day.iso, { closed: false, opensAt: '09:00', closesAt: '17:00' });
    const service = await testServices.create({ name: uniqueName('QA masaz'), ...TEST_SERVICE });
    const ownService = await records.service();
    const [otherDay] = await records.days(1);
    const card3 = await records.card();
    const card4 = await records.card();
    const notes3 = [(await records.note(card3.id)).text, (await records.note(card3.id)).text];
    const notes4 = [(await records.note(card4.id)).text, (await records.note(card4.id)).text];
    const linked = await records.booking({ service: ownService, isoDay: otherDay, from: '11:00', to: '12:00', status: 'confirmed', clientId: card3.id });
    const cardsBefore = [await tk02.card(card3.id), await tk02.card(card4.id), await tk02.notesOf(card3.id), await tk02.notesOf(card4.id)];
    const address = clientAddressOf(extraHTTPHeaders);

    // Step 2: the client sends the phone T3 of the card with another name
    const booking = new BookingPage(page);
    const offer = new BookingOffer(page);
    const firstName = uniqueName('QA Klient');
    testBookings.track(firstName);
    const firstContents = new PageContents(page, request, baseURL);
    firstContents.start();
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(firstName, card3.phone);
    const firstRequest = await booking.submitCapturingRequest();
    await expect(booking.confirmationHeading).toBeVisible();
    const firstAnswer = await answerTextOf(firstRequest);
    const firstPages = (await firstContents.contents()).all;

    // Step 3: the client sends another phone and the name of the card K3
    const secondContents = new PageContents(page, request, baseURL);
    secondContents.start();
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    testBookings.track(card3.name);
    const secondPhone = uniquePhone();
    await booking.fillClient(card3.name, secondPhone);
    const secondRequest = await booking.submitCapturingRequest();
    await expect(booking.confirmationHeading).toBeVisible();
    const secondAnswer = await answerTextOf(secondRequest);
    const secondPages = (await secondContents.contents()).all;

    // Step 4: the client sends a phone with letters; the answer is a refusal
    const thirdName = uniqueName('QA Klient');
    testBookings.track(thirdName);
    await booking.open();
    await offer.showOffer('U nás', service.name, day.iso);
    await booking.chooseFirstTime();
    await booking.fillClient(thirdName, PHONE_WITH_LETTERS);
    const thirdRequest = await booking.submitCapturingRequest();
    await expect(booking.errorAlert).toBeVisible();
    const thirdAnswer = await answerTextOf(thirdRequest);

    // Step 5: the form of step 2 sent again (the same form code), like a double click
    const repeated = await CapturedSubmission.of(firstRequest, address);
    const repeatedAnswer = (await repeated.send(request)).text;

    // Control: the answers after the saving hold the name the client sent
    const answers: Content[] = [
      { name: 'answer to the first sending', text: firstAnswer },
      { name: 'answer to the second sending', text: secondAnswer },
      { name: 'answer to the repeated sending', text: repeatedAnswer },
    ];
    expect(contentsWithout([answers[0], answers[2]], firstName), 'BLOKOVÁNO: an answer does not carry the name of the client, a search there proves nothing').toEqual([]);
    expect(contentsWithout([answers[1]], card3.name), 'BLOKOVÁNO: the answer does not carry the name of the client, a search there proves nothing').toEqual([]);

    // Assert: what the client did not send himself is nowhere (the name of K3 in step 3 and the phone T3 in step 2 are his own)
    const foreign4 = [...needlesOfCard(card4, notes4, {}), ...needlesOfBooking(linked)];
    const sentFirst = scan([...firstPages, answers[0], answers[2]], [...needlesOfCard(card3, notes3, { phone: true }), ...foreign4]);
    const sentSecond = scan([...secondPages, answers[1]], [...needlesOfCard(card3, notes3, { name: true }), ...foreign4]);
    const refusal = scan([{ name: 'answer to the sending with an invalid phone', text: thirdAnswer }], [...needlesOfCard(card3, notes3, {}), ...foreign4]);
    expect(sentFirst).toEqual([]);
    expect(sentSecond).toEqual([]);
    expect(refusal).toEqual([]);

    // The saved bookings have no card, the cards and the notes are as they were
    for (const name of [firstName, card3.name]) {
      const stored = await tk02.bookingsNamed(name);
      expect(stored, `the booking of ${name} is stored once`).toHaveLength(1);
      expect(await tk02.booking(stored[0].id), `the booking of ${name} has no card`).toContain('"client_id": null');
    }
    expect([await tk02.card(card3.id), await tk02.card(card4.id), await tk02.notesOf(card3.id), await tk02.notesOf(card4.id)]).toEqual(cardsBefore);
  },
);
