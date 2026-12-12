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

const readLog = async (clockUrl, from) => (await fetch(clockUrl.replace(/\/clock$/, `/log${from === undefined ? '' : `?from=${from}`}`))).json();
const waitForLog = async (clockUrl, from, count) => {
  for (let attempt = 0; attempt < 100; attempt++) {
    const log = await readLog(clockUrl, from);
    if (log.lines.length >= count) return log;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`fewer than ${count} log lines arrived`);
};

test('the error output of the server is kept line by line and still written to stderr (TK-06/AK22, AK23)', async () => {
  // A JSON line like the app's logError, a line in two writes, and a line written straight to process.stderr.
  const code = `
    setInterval(() => {}, 1000);
    setTimeout(() => {
      console.error(JSON.stringify({ level: 'error', event: 'OPERATION_FAILED', id: 'a1' }));
      process.stderr.write('part one ');
      process.stderr.write('and two\\n');
      console.log('to stdout, not kept');
    }, 300);`;
  const { child, url } = await startPreloaded({ code });
  let stderr = '';
  child.stderr.on('data', (chunk) => (stderr += chunk));
  const log = await waitForLog(url, 0, 2);
  assert.deepEqual(log.lines.map((line) => line.text), ['{"level":"error","event":"OPERATION_FAILED","id":"a1"}', 'part one and two']);
  assert.deepEqual(log.lines.map((line) => line.seq), [0, 1]);
  assert.equal(log.next, 2);
  assert.equal(log.lost, 0);
  assert.ok(log.lines.every((line) => !Number.isNaN(Date.parse(line.at))));
  assert.match(stderr, /OPERATION_FAILED[\s\S]*part one and two/);
  // Only lines from a mark on.
  assert.deepEqual((await readLog(url, 1)).lines.map((line) => line.text), ['part one and two']);
  assert.deepEqual((await readLog(url, 2)).lines, []);
  const refused = await fetch(url.replace(/\/clock$/, '/log?from=-1'));
  assert.equal(refused.status, 400);
});

test('the log keeps the last 2000 lines and says how many asked-for lines are gone', async () => {
  const code = `setInterval(() => {}, 1000); setTimeout(() => { for (let i = 0; i < 2005; i++) console.error('line ' + i); }, 300);`;
  const { url } = await startPreloaded({ code });
  for (let attempt = 0; attempt < 100 && (await readLog(url, 0)).next < 2005; attempt++) await new Promise((resolve) => setTimeout(resolve, 50));
  const log = await readLog(url, 0);
  assert.equal(log.next, 2005);
  assert.equal(log.lines.length, 2000);
  assert.equal(log.lines[0].text, 'line 5');
  assert.equal(log.lost, 5);
  assert.equal((await readLog(url, 10)).lost, 0);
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
