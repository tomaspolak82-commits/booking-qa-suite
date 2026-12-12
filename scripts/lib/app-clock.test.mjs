// Unit tests of the app server's test clock (scripts/app-clock/preload.mjs): run with `npm run test:scripts`.
// Each test starts a small Node process with the preload, as playwright.config.ts starts `next start`.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PRELOAD = pathToFileURL(fileURLToPath(new URL('../app-clock/preload.mjs', import.meta.url))).href;
const children = [];
after(() => children.forEach((child) => child.kill()));

const freePort = () =>
  new Promise((resolve, reject) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });

// Starts `node --import preload -e code` and resolves with the clock URL once the clock answers.
async function startPreloaded({ code = 'setInterval(() => {}, 1000);', timeZone = 'UTC' } = {}) {
  const port = await freePort();
  const child = spawn(process.execPath, ['--import', PRELOAD, '-e', code], {
    env: { ...process.env, QA_CLOCK_PORT: String(port), TZ: timeZone },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  children.push(child);
  const url = `http://127.0.0.1:${port}/clock`;
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return { child, url };
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('the preloaded process never answered on its clock port');
}

test('the clock reports the server process time zone (evidence for TK-05/AK8)', async () => {
  const newYork = await startPreloaded({ timeZone: 'America/New_York' });
  assert.equal((await (await fetch(newYork.url)).json()).timeZone, 'America/New_York');
  const utc = await startPreloaded({ timeZone: 'UTC' });
  assert.equal((await (await fetch(utc.url)).json()).timeZone, 'UTC');
});

test('the clock moves the server time and returns to real time', async () => {
  const { url } = await startPreloaded();
  const set = await (await fetch(url, { method: 'POST', body: JSON.stringify({ now: '2030-01-15T12:00:00.000Z' }) })).json();
  assert.ok(Math.abs(Date.parse(set.now) - Date.parse('2030-01-15T12:00:00.000Z')) < 5_000, set.now);
  const reset = await (await fetch(url, { method: 'POST', body: JSON.stringify({ now: null }) })).json();
  assert.equal(reset.offsetMs, 0);
  const refused = await fetch(url, { method: 'POST', body: JSON.stringify({ now: 'tomorrow' }) });
  assert.equal(refused.status, 400);
});
