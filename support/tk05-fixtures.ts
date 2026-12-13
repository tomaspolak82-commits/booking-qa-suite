// Fixtures of the batch TK-05 on top of support/fixtures.ts (the same `test` and `expect`, with more fixtures), only for TC-05-71:
// the second copy of the app whose server runs in New York time (docs/test-cases/TK-05-ukladani-a-zobrazeni-casu.md, TC-05-71;
// docs/decisions.md, 2026-12-12, doplněk soudců běhu). The two options are set by playwright.config.ts; here they are declared as
// worker-scoped options, so a test can read them. The clock of that copy is its own, so a test never moves the clock of the main app.
import { expect, ServerClock, test as base } from './fixtures';

export { expect };

// The clock of the New York copy: the same control as the main clock, and the time zone of the server process (GET answers it).
export class NewYorkClock extends ServerClock {
  constructor(private readonly clockUrl: string) {
    super(clockUrl);
  }

  // The time zone the server process of the copy runs in (its TZ), as the server itself reports it.
  async serverTimeZone(): Promise<string> {
    const response = await fetch(this.clockUrl);
    if (!response.ok) throw new Error(`the clock of the New York server refused GET: ${response.status} ${await response.text()}`);
    const body = (await response.json()) as { timeZone?: unknown };
    if (typeof body.timeZone !== 'string') throw new Error(`the clock of the New York server gave no time zone: ${JSON.stringify(body)}`);
    return body.timeZone;
  }
}

export const test = base.extend<{ newYorkClock: NewYorkClock }, { newYorkBaseURL: string; newYorkServerClockUrl: string }>({
  newYorkBaseURL: ['', { option: true, scope: 'worker' }],
  newYorkServerClockUrl: ['', { option: true, scope: 'worker' }],

  // The clock of the New York copy goes back to real time after the test, also when it fails.
  newYorkClock: async ({ newYorkServerClockUrl }, use) => {
    if (!newYorkServerClockUrl) throw new Error('BLOKOVÁNO: newYorkServerClockUrl is empty: start the tests with npm test');
    const clock = new NewYorkClock(newYorkServerClockUrl);
    await use(clock);
    await clock.reset();
  },
});
