// Searching what the browser received for values that must not be there (batch US-02-pracovni-doba-a-soukromi, "Co všechno
// prohlížeč dostane"). Pure functions on texts: nothing here reads a page or the database.
// A search value is a Needle; scan() returns one readable line per place it was found, so a test compares the result with an
// empty list and a failure shows what was found and where.

export type Content = { name: string; text: string };

// `find` returns the position of the first match in a text, or -1.
export type Needle = { what: string; find: (text: string) => number };

// Characters of a text that the HTML or the JSON of the page rewrites (& < > " ' \ and everything outside ASCII); a foreign
// text without them appears in the HTML, in the data of components and in the answers exactly as it was written.
const SAFE_TEXT = /^[A-Za-z0-9 ]+$/;

// BLOKOVÁNO when a value would be rewritten somewhere: the search for it could then miss a leak.
export function requireSearchableTexts(values: string[]): void {
  for (const value of values) {
    if (!SAFE_TEXT.test(value)) throw new Error(`BLOKOVÁNO: the value "${value}" has characters the page rewrites, a search for it could miss it`);
  }
}

// The data for React inside the HTML of a page: Next.js puts it into scripts `self.__next_f.push([1,"..."])`; this is
// what those scripts hand over, as text (the strings of every push, joined). The HTML itself is searched separately, so the
// escaped form is covered too. An HTML without any such script is BLOKOVÁNO (the format is not what the search expects).
export function reactDataIn(html: string): string {
  const strings: string[] = [];
  let pushes = 0;
  for (const [, argument] of html.matchAll(/self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g)) {
    pushes += 1;
    const parsed: unknown = JSON.parse(argument);
    if (!Array.isArray(parsed)) throw new Error('BLOKOVÁNO: a push of the data for React is not an array');
    for (const item of parsed) if (typeof item === 'string') strings.push(item);
  }
  if (pushes === 0) throw new Error('BLOKOVÁNO: the HTML holds no data for React (self.__next_f.push)');
  return strings.join('\n');
}

// The text as it is, anywhere in the content.
export function textNeedle(what: string, value: string): Needle {
  return { what, find: (text) => text.indexOf(value) };
}

// A number written out, not part of a longer number (a start in milliseconds must not be found inside another number).
function separateNumber(what: string, digits: string): Needle {
  const pattern = new RegExp(`(?<![0-9])${digits}(?![0-9])`);
  return { what, find: (text) => text.search(pattern) };
}

const pragueParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Prague',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

function partsOf(instantMs: number): { day: string; time: string } {
  const parts = Object.fromEntries(pragueParts.formatToParts(new Date(instantMs)).map((part) => [part.type, part.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

// The ways one instant can be written: the time in Prague and in UTC ("HH:MM", as a separate string), the full ISO 8601
// date and time (Prague and UTC, "YYYY-MM-DDTHH:MM"), and the instant in milliseconds and in seconds since 1970.
export function instantNeedles(label: string, instantMs: number): Needle[] {
  const prague = partsOf(instantMs);
  const utc = new Date(instantMs).toISOString();
  return [
    separateNumber(`${label}: Prague time ${prague.time}`, prague.time),
    separateNumber(`${label}: UTC time ${utc.slice(11, 16)}`, utc.slice(11, 16)),
    textNeedle(`${label}: ISO ${prague.day}T${prague.time}`, `${prague.day}T${prague.time}`),
    textNeedle(`${label}: ISO UTC ${utc.slice(0, 16)}`, utc.slice(0, 16)),
    separateNumber(`${label}: ${instantMs} ms`, String(instantMs)),
    separateNumber(`${label}: ${Math.floor(instantMs / 1000)} s`, String(Math.floor(instantMs / 1000))),
  ];
}

// The times "HH:MM" (Prague and UTC) an instant is written as: what must not be among the times the page offers.
export function clockTimesOf(instantMs: number): string[] {
  return [partsOf(instantMs).time, new Date(instantMs).toISOString().slice(11, 16)];
}

// A time that is written the same as an offered time cannot prove anything: BLOKOVÁNO (the data of the test, not the application).
export function requireNoOfferedTime(offered: string[], instantsMs: number[]): void {
  const clashes = instantsMs.flatMap(clockTimesOf).filter((time) => offered.includes(time));
  if (clashes.length > 0) throw new Error(`BLOKOVÁNO: the time(s) ${[...new Set(clashes)].join(', ')} of the foreign data are also offered, the search cannot tell them apart`);
}

const toMinutes = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toClock = (minutes: number): string => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

// Every start of the grid of a day: from the opening time in steps of `stepMinutes` up to the last start before the closing
// time (9:00-17:00 in steps of 30 minutes: 09:00 to 16:30).
export function gridStarts(opensAt: string, closesAt: string, stepMinutes: number): string[] {
  const starts: string[] = [];
  for (let minutes = toMinutes(opensAt); minutes < toMinutes(closesAt); minutes += stepMinutes) starts.push(toClock(minutes));
  return starts;
}

// The times of the grid of a day that the page does not offer (batch US-02-pracovni-doba-a-soukromi, "Nenabízené časy mřížky").
export function unofferedGridStarts(opensAt: string, closesAt: string, stepMinutes: number, offered: string[]): string[] {
  return gridStarts(opensAt, closesAt, stepMinutes).filter((time) => !offered.includes(time));
}

// A time of the grid written the three ways it could appear in what the browser got: as the value of a radio, as a string of
// the data of components and as the same string escaped inside the script of the HTML. The quotes make a time inside other
// text (a line number of the Next.js data) not count.
export function gridTimeNeedles(times: string[]): Needle[] {
  return times.flatMap((time) => [
    textNeedle(`time ${time} as value="${time}"`, `value="${time}"`),
    textNeedle(`time ${time} as "${time}"`, `"${time}"`),
    textNeedle(`time ${time} as \\"${time}\\"`, `\\"${time}\\"`),
  ]);
}

// One line per place where a needle was found in a content: what was found, where and the text around it.
export function scan(contents: Content[], needles: Needle[]): string[] {
  const found: string[] = [];
  for (const content of contents) {
    for (const needle of needles) {
      const at = needle.find(content.text);
      if (at >= 0) found.push(`${content.name}: ${needle.what} at ${at}: …${JSON.stringify(content.text.slice(Math.max(0, at - 40), at + 60))}…`);
    }
  }
  return found;
}

// The names of the contents that do not hold the value (the control branch: a search that cannot find what is surely there
// proves nothing, so a test treats a non-empty result as BLOKOVÁNO).
export function contentsWithout(contents: Content[], value: string): string[] {
  return contents.filter((content) => !content.text.includes(value)).map((content) => content.name);
}

// Control branch for a search with several ways of writing one value: the names of the contents where none of the needles
// finds anything (each content is written in its own way, so one way is enough for each).
export function contentsWithoutAny(contents: Content[], needles: Needle[]): string[] {
  return contents.filter((content) => needles.every((needle) => needle.find(content.text) < 0)).map((content) => content.name);
}

// Control branch, the other direction: the needles that find nothing in any content, i.e. a way of writing that the search
// could not have found anywhere (a test treats a non-empty result as BLOKOVÁNO).
export function needlesFoundNowhere(contents: Content[], needles: Needle[]): string[] {
  return needles.filter((needle) => contents.every((content) => needle.find(content.text) < 0)).map((needle) => needle.what);
}
