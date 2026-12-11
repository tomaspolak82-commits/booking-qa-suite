// US-05 AK14: the booking table itself refuses a name, an address and a note outside the allowed length, when they are
// written outside the application. Test case: docs/test-cases/US-05-formular-a-kontroly.md (TC-05-24).
import { ADDRESS_200, ADDRESS_201, ADDRESS_4, ADDRESS_5, EMPTY_TEXT, NAME_LENGTH_MAX, NOTE_500, NOTE_501, TEST_SERVICE, VALID_ADDRESS, textOfLength } from '../../data/booking-data';
import { firstOpenDayFromDayAfterTomorrow } from '../../support/dates';
import { expect, test } from '../../support/fixtures';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';

// SQLSTATE 23514 = check_violation.
const CHECK_VIOLATION = '23514';

// TC-05-24
// US-05/AK14: Když se údaje s délkou mimo povolený rozsah pokusí zapsat mimo aplikaci přímo do úložiště rezervací, pak je odmítne
// i samo úložiště. (zdroj: R-09/AK1) Jméno 1 až 100 znaků, adresa u „U vás doma“ 5 až 200 znaků, poznámka 1 až 500 znaků.
test(
  'the booking table refuses a name, an address and a note outside the allowed length by itself',
  { tag: ['@US-05', '@US-05/AK14', '@R-09/AK1', '@TC-05-24'] },
  async ({ testServices, testBookings }) => {
    // Arrange: own service; every write has all other fields valid and its own hour of one day, so no two overlap.
    const service = await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const day = firstOpenDayFromDayAfterTomorrow();
    const run = uniqueName('QA Přímý');
    let hour = 6;
    const write = (customerName: string, fields: { address?: string; note?: string | null } = {}) =>
      testBookings.insertDirect({
        service,
        isoDay: day.iso,
        time: `${String(hour++).padStart(2, '0')}:00`,
        customerName,
        customerPhone: uniquePhone(),
        location: 'client_home',
        address: fields.address ?? VALID_ADDRESS,
        note: fields.note ?? null,
      });
    const refusedBy = (constraint: string) => ({ code: CHECK_VIOLATION, constraint });

    // Step 1: the control booking goes through
    const control = `${run} kontrolní`;
    await write(control);

    // Step 2: name 100 characters goes through; 101 characters and an empty name are refused
    const name100 = textOfLength(NAME_LENGTH_MAX, `${run} jm100`);
    await write(name100);
    await expect(write(textOfLength(NAME_LENGTH_MAX + 1, `${run} jm101`))).rejects.toMatchObject(refusedBy('bookings_name_text'));
    await expect(write(EMPTY_TEXT)).rejects.toMatchObject(refusedBy('bookings_name_text'));

    // Step 3: address 5 and 200 characters go through; 4 and 201 characters are refused
    const address5 = `${run} adr5`;
    const address200 = `${run} adr200`;
    await write(address5, { address: ADDRESS_5 });
    await write(address200, { address: ADDRESS_200 });
    await expect(write(`${run} adr4`, { address: ADDRESS_4 })).rejects.toMatchObject(refusedBy('bookings_address_by_location'));
    await expect(write(`${run} adr201`, { address: ADDRESS_201 })).rejects.toMatchObject(refusedBy('bookings_address_by_location'));

    // Step 4: note 500 characters goes through; 501 characters and an empty string are refused
    const note500 = `${run} pozn500`;
    await write(note500, { note: NOTE_500 });
    await expect(write(`${run} pozn501`, { note: NOTE_501 })).rejects.toMatchObject(refusedBy('bookings_note_text'));
    await expect(write(`${run} poznPrazdna`, { note: EMPTY_TEXT })).rejects.toMatchObject(refusedBy('bookings_note_text'));

    // Step 5: exactly the rows that went through are in the table, none of the refused ones
    const everyName = [
      control,
      name100,
      textOfLength(NAME_LENGTH_MAX + 1, `${run} jm101`),
      EMPTY_TEXT,
      address5,
      address200,
      `${run} adr4`,
      `${run} adr201`,
      note500,
      `${run} pozn501`,
      `${run} poznPrazdna`,
    ];
    const stored = await testBookings.namesStored(everyName);
    expect([...stored].sort()).toEqual([control, name100, address5, address200, note500].sort());
  },
);
