// Fixtures of the batch TK-05 on top of support/fixtures.ts: verified clocks for every test and, for TC-05-71,
// the second copy of the app whose server runs in New York time (docs/test-cases/TK-05-ukladani-a-zobrazeni-casu.md, TC-05-71;
// docs/decisions.md, 2026-12-12, doplněk soudců běhu). The two options are set by playwright.config.ts; here they are declared as
// worker-scoped options, so a test can read them. The clock of that copy is its own, so a test never moves the clock of the main app.
import { expect, ServerClock, test as base } from './fixtures';

export { expect };

// Reads back each clock setting and the time zone from the server process itself.
export class Tk05Clock extends ServerClock {
  constructor(private readonly clockUrl: string) {
    super(clockUrl);
  }

  override async set(instant: Date): Promise<void> {
    const started = performance.now();
    await super.set(instant);
    const body = await this.read();
    const elapsedMs = performance.now() - started;
    expect(typeof body.now).toBe('string');
    const actualMs = Date.parse(body.now as string);
    // The server clock keeps running: allow only the time spent on POST and GET, plus millisecond rounding.
    expect(actualMs).toBeGreaterThanOrEqual(instant.getTime());
    expect(actualMs).toBeLessThanOrEqual(instant.getTime() + elapsedMs + 1);
  }

  private async read(): Promise<{ now?: unknown; timeZone?: unknown }> {
    const response = await fetch(this.clockUrl);
    if (!response.ok) throw new Error(`server clock refused GET: ${response.status} ${await response.text()}`);
    return response.json();
  }

  // The time zone the server process of the copy runs in (its TZ), as the server itself reports it.
  async serverTimeZone(): Promise<string> {
    const body = await this.read();
    if (typeof body.timeZone !== 'string') throw new Error(`server clock gave no time zone: ${JSON.stringify(body)}`);
    return body.timeZone;
  }
}

export const test = base.extend<{ serverClock: Tk05Clock; newYorkClock: Tk05Clock }, { newYorkBaseURL: string; newYorkServerClockUrl: string }>({
  newYorkBaseURL: ['', { option: true, scope: 'worker' }],
  newYorkServerClockUrl: ['', { option: true, scope: 'worker' }],

  serverClock: async ({ serverClockUrl }, use) => {
    if (!serverClockUrl) throw new Error('BLOKOVÁNO: serverClockUrl is empty: start the tests with npm test');
    const clock = new Tk05Clock(serverClockUrl);
    await use(clock);
    await clock.reset();
  },

  // The clock of the New York copy goes back to real time after the test, also when it fails.
  newYorkClock: async ({ newYorkServerClockUrl }, use) => {
    if (!newYorkServerClockUrl) throw new Error('BLOKOVÁNO: newYorkServerClockUrl is empty: start the tests with npm test');
    const clock = new Tk05Clock(newYorkServerClockUrl);
    await use(clock);
    await clock.reset();
  },
});
