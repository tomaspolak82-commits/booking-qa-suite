// The data behind the pages of the administration for the tests that read them without the right to (docs/test-cases/TK-02-opravneni-spravy.md,
// TC-02-61, TC-02-62, TC-02-65 to TC-02-67): invented bookings, a card with a note, a service, a block and a contact phone, the values to look for
// in the answers (written the ways a page could show them) and what each page shows to the owner (the control branch).
import { ADMIN_PAGES } from '../data/tk02';
import { dayPattern } from '../pages/us13-block-form';
import { pragueInstant } from './dates';
import { instantNeedles, type Needle, requireSearchableTexts, textNeedle } from './exposure';
import { ACCEPTED_PHONE_SPELLINGS, uniquePhone } from './phones';
import { uniqueName } from './services';
import type { PageToRead } from './tk02-perm-checks';
import type { PermEnv } from './tk02-perm-env';
import type { Booking, Card } from './tk02-records';

// The sentence the page "Zrušit nebo smazat rezervace" starts with (texts.admin.cancelRange.intro): it holds no data, so it is what the owner's page shows.
const CANCEL_DAYS_INTRO = 'Když nemůžete pracovat';

export type PageFacts = {
  day: string;
  pending: Booking;
  confirmed: Booking;
  cancelled: Booking;
  card: Card;
  noteText: string;
  contactPhone: string;
  // The values of the test in every written form; a page without the right to must hold none of them.
  needles: Needle[];
  // The ten pages (matrix of the administration) with what each shows to the owner.
  pages: (PageToRead & { markers: Needle[] })[];
};

// A phone in the four ways a page could write it (data/phones.ts, ACCEPTED_PHONE_SPELLINGS).
export function phoneNeedles(what: string, phone: string): Needle[] {
  return ACCEPTED_PHONE_SPELLINGS.map((spelling) => textNeedle(`${what} (${spelling.title})`, spelling.write(phone)));
}

export async function preparePageFacts(env: PermEnv): Promise<PageFacts> {
  const day = env.takeDay();
  const at = (from: string, to: string) => ({ service: env.service, isoDay: day, from, to });
  const pending = await env.records.booking({ ...at('09:00', '10:00'), status: 'pending', note: uniqueName('QA Sprava poznamka') });
  const confirmed = await env.records.booking({ ...at('11:00', '12:00'), status: 'confirmed' });
  const cancelled = await env.records.booking({ ...at('13:00', '14:00'), status: 'cancelled' });
  const card = await env.records.card();
  const note = await env.records.note(card.id);
  await env.records.block(day, '15:00', '16:00');
  const contactPhone = uniquePhone();
  await env.fixtures.testContact.set(contactPhone);

  const texts = [pending.name, pending.note ?? '', confirmed.name, cancelled.name, card.name, card.address, note.text, env.service.name, env.service.description];
  requireSearchableTexts(texts);
  const needles: Needle[] = [
    ...texts.map((value) => textNeedle(`the text "${value}"`, value)),
    ...phoneNeedles('phone of the pending booking', pending.phone),
    ...phoneNeedles('phone of the confirmed booking', confirmed.phone),
    ...phoneNeedles('phone of the cancelled booking', cancelled.phone),
    ...phoneNeedles('phone of the card', card.phone),
    ...phoneNeedles('contact phone', contactPhone),
    // The bare time "15:00" is left out: it could stand anywhere in a page and would not be a leak of the block.
    ...instantNeedles('start of the block', pragueInstant(day, '15:00').getTime()).filter((needle) => !/ (Prague|UTC) time /.test(needle.what)),
    { what: 'the day of the block written as in the lists', find: (text: string) => text.search(new RegExp(dayPattern(day))) },
  ];

  const markersOf: Record<string, Needle[]> = {
    overview: [textNeedle('name of the pending booking', pending.name)],
    'booking detail': [textNeedle('name of the booking', pending.name)],
    'new booking': [textNeedle('name of the service', env.service.name)],
    services: [textNeedle('name of the service', env.service.name)],
    settings: [textNeedle('contact phone', contactPhone)],
    blocks: [{ what: 'the day of the block', find: (text: string) => text.search(new RegExp(dayPattern(day))) }],
    'cancel days': [textNeedle('the sentence of the page', CANCEL_DAYS_INTRO)],
    'client list': [textNeedle('name of the card', card.name)],
    'client card': [textNeedle('name of the card', card.name), textNeedle('text of the note', note.text)],
    audit: [],
  };
  const ids = { bookingId: pending.id, clientId: card.id };
  const pages = ADMIN_PAGES.map((page) => {
    if (!Object.hasOwn(markersOf, page.name)) {
      throw new Error(`BLOKOVÁNO: missing markersOf entry for admin page "${page.name}"`);
    }
    return { name: page.name, path: page.path(ids), markers: markersOf[page.name] };
  });
  return { day, pending, confirmed, cancelled, card, noteText: note.text, contactPhone, needles, pages };
}
