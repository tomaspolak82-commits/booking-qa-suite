// US-16 AK1: the choice of the client when confirming: "Nový klient", the matches on top, all the others in Czech alphabetical order.
// Test cases: docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md (TC-16-01, TC-16-02).
import { us16Texts } from '../../data/us16';
import type { ClientChoice } from '../../pages/us16-client-choice';
import { Us16Bar, Us16Detail } from '../../pages/us16-owner-pages';
import { signInOwner } from '../../support/overview-session';
import { uniqueName } from '../../support/services';
import { expect, test } from '../../support/us16-fixtures';
import { cardLabel } from '../../support/us16-data';
import { createService, farDay } from '../../support/us16-start';

// The choice shows "Nový klient", the two matches in their group above the others, and the four others in the given order.
async function expectOffer(choice: ClientChoice, input: { bookingName: string; matches: string[]; others: string[] }): Promise<void> {
  const options = await choice.options();
  const labels = options.map((option) => option.label);
  expect(labels).toContain(`${us16Texts.newClient}: ${input.bookingName}`);
  expect((await choice.labelsOfGroup(us16Texts.suggested)).sort()).toEqual([...input.matches].sort());
  const othersGroup = await choice.labelsOfGroup(us16Texts.others);
  for (const match of input.matches) expect(othersGroup, 'a match must not be among the others').not.toContain(match);
  expect(othersGroup.filter((label) => input.others.includes(label))).toEqual(input.others);
  const lastMatch = Math.max(...input.matches.map((match) => labels.indexOf(match)));
  const firstOther = Math.min(...input.others.map((other) => labels.indexOf(other)));
  expect(lastMatch, 'the matches must stand above the others').toBeLessThan(firstOther);
}

// TC-16-01
// US-16/AK1: Když majitelka potvrdí čekající rezervaci v liště nebo v detailu, pak je v nabídce „Nový klient“, nahoře klienti se stejným telefonem nebo jménem a pod nimi všichni ostatní klienti abecedně. (zdroj: M-6, M-6/AK1)
test(
  'the choice in the bar and in the detail has the new client, the matches on top and the others in Czech alphabetical order',
  { tag: ['@US-16', '@US-16/AK1', '@M-6/AK1', '@TC-16-01'] },
  async ({ page, ownerPassword, testOwner, testServices, assignData }) => {
    // Arrange: a pending booking R; client A with its phone, client B with its name; four others written in an order that is not the alphabet
    const service = await createService(testServices);
    const booking = await assignData.addBooking({ service, isoDay: farDay(1), from: '10:00', to: '11:00', status: 'pending' });
    const clientA = await assignData.createCard({ phone: booking.phone });
    const clientB = await assignData.createCard({ name: booking.name });
    const others = new Map<string, string>();
    for (const surname of ['Hrubý', 'Cibulka', 'Chalupa', 'Čermák']) {
      const card = await assignData.createCard({ name: uniqueName(`${surname} QA`) });
      others.set(surname, cardLabel(card));
    }
    const expected = {
      bookingName: booking.name,
      matches: [cardLabel(clientA), cardLabel(clientB)],
      // Czech order: C, Č, H, Ch (not the order of the code points, not the order without the Czech alphabet)
      others: ['Cibulka', 'Čermák', 'Hrubý', 'Chalupa'].map((surname) => others.get(surname) ?? ''),
    };
    await signInOwner(page, ownerPassword, testOwner);

    // Act and assert: the choice in the bar (steps 1 to 3)
    const bar = new Us16Bar(page);
    await bar.open();
    await expect(bar.row(booking.name)).toBeVisible();
    await expectOffer(bar.choice(booking.name), expected);

    // Act and assert: the choice in the detail (steps 4 to 6)
    const detail = new Us16Detail(page);
    await detail.open(booking.id);
    await expectOffer(detail.choice(booking.name), expected);
  },
);

// TC-16-02
// US-16/AK1, US-16/AK3: Shoda jména platí i bez ohledu na velikost písmen a diakritiku; podobné jméno ani jiný telefon shodou není. (zdroj: M-6/AK1)
test(
  'a name written in other case and without accents is a match, a longer name and a phone with another last digit are not',
  { tag: ['@US-16', '@US-16/AK1', '@US-16/AK3', '@M-6/AK1', '@TC-16-02'] },
  async ({ page, ownerPassword, testOwner, testServices, assignData }) => {
    // Arrange: R named "Nováková QA <suffix>"; M the same name in small letters without accents; Z the same name with one more character;
    // T with the phone of R with another last digit
    const service = await createService(testServices);
    const suffix = uniqueName('QA').toLowerCase();
    const booking = await assignData.addBooking({ service, isoDay: farDay(2), from: '10:00', to: '11:00', status: 'pending', name: `Nováková ${suffix}` });
    const clientM = await assignData.createCard({ name: `novakova ${suffix}` });
    const clientZ = await assignData.createCard({ name: `Novakova ${suffix}x` });
    const lastDigit = Number(booking.phone.slice(-1));
    const clientT = await assignData.createCard({ phone: `${booking.phone.slice(0, -1)}${(lastDigit + 1) % 10}` });
    await signInOwner(page, ownerPassword, testOwner);

    // Act
    const detail = new Us16Detail(page);
    await detail.open(booking.id);
    const choice = detail.choice(booking.name);

    // Assert: only M is a match; nothing is chosen, the prompt is shown
    expect(await choice.labelsOfGroup(us16Texts.suggested)).toEqual([cardLabel(clientM)]);
    const othersGroup = await choice.labelsOfGroup(us16Texts.others);
    expect(othersGroup).toContain(cardLabel(clientZ));
    expect(othersGroup).toContain(cardLabel(clientT));
    expect(await choice.chosenLabel()).toBeUndefined();
    expect(await choice.shownLabel()).toBe(us16Texts.choose);
  },
);
