// Test clock for the app server process (docs/decisions.md, 2026-12-10: Řízení času aplikace).
// Loaded with NODE_OPTIONS=--import into `next start` only (never into `next build`). Replaces the global Date so
// that `new Date()` and `Date.now()` return real time shifted by an offset; time keeps running from the set moment.
// Timers (setTimeout) are not faked. The database clock (now()) is not affected.
//
// Control: POST http://127.0.0.1:<QA_CLOCK_PORT>/clock with {"now": "<ISO instant>"} sets the moment,
// {"now": null} returns to real time. GET /clock answers {"now": "<ISO>", "offsetMs": n, "timeZone": "<IANA>"}.
//
// Error output of the server (TK-06/AK22, AK23; docs/decisions.md, 2026-12-12: Doplněk soudců běhu): every line the
// process writes to stderr (console.error of the app's logError, Next.js errors) is kept in memory, the last
// MAX_LOG_LINES of them, and still written to stderr as before. GET /log answers {"lines": [{"seq": n, "at": "<ISO>",
// "text": "..."}], "next": n, "lost": n} with the lines whose seq is at least ?from=<n> (default 0); "lost" counts lines
// from <n> on that no longer fit in memory. A test reads "next" before
// its action and asks with ?from=<next> afterwards, so it sees only lines written since. "at" is real time, not the
// test clock. Nothing is ever cleared, so no test can hide another test's lines.
// Listens on 127.0.0.1 only.
import { createServer } from 'node:http';

const port = Number(process.env.QA_CLOCK_PORT);
if (!Number.isInteger(port) || port <= 0) {
  throw new Error('QA_CLOCK_PORT is not set: the test clock preload must be started by scripts/run-tests.mjs');
}

const RealDate = Date;
const realNow = RealDate.now.bind(RealDate);
let offsetMs = 0;

class ShiftedDate extends RealDate {
  constructor(...args) {
    if (args.length === 0) super(realNow() + offsetMs);
    else super(...args);
  }
  static now() {
    return realNow() + offsetMs;
  }
}
// Next.js wraps the global Date by copying only its *own* properties (Object.getOwnPropertyDescriptors in
// next/dist/server/node-environment-extensions/date.js). Inherited statics (UTC, parse) would be lost there, so
// they are copied onto ShiftedDate as own properties.
for (const key of Reflect.ownKeys(RealDate)) {
  if (!Object.prototype.hasOwnProperty.call(ShiftedDate, key)) {
    Object.defineProperty(ShiftedDate, key, Object.getOwnPropertyDescriptor(RealDate, key));
  }
}
// Called without `new`, Date() returns a string of the current time.
const DateProxy = new Proxy(ShiftedDate, {
  apply: () => new ShiftedDate().toString(),
});
globalThis.Date = DateProxy;

const MAX_LOG_LINES = 2000;
const logLines = [];
let nextSeq = 0;
let partial = '';
const realStderrWrite = process.stderr.write.bind(process.stderr);
process.stderr.write = (chunk, encoding, callback) => {
  const text = typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString(typeof encoding === 'string' ? encoding : 'utf8');
  const parts = (partial + text).split('\n');
  partial = parts.pop();
  for (const line of parts) {
    logLines.push({ seq: nextSeq++, at: new RealDate(realNow()).toISOString(), text: line.replace(/\r$/, '') });
    if (logLines.length > MAX_LOG_LINES) logLines.shift();
  }
  return realStderrWrite(chunk, encoding, callback);
};

function reply(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

createServer((req, res) => {
  const { pathname, searchParams } = new URL(req.url ?? '/', 'http://127.0.0.1');
  if (pathname === '/log') {
    if (req.method !== 'GET') return reply(res, 405, { error: 'method not allowed' });
    const from = Number(searchParams.get('from') ?? 0);
    if (!Number.isInteger(from) || from < 0) return reply(res, 400, { error: 'from must be a whole number of at least 0' });
    // lost: lines from `from` on that were already pushed out of memory (the test must treat its answer as incomplete).
    const lost = Math.max(0, Math.min(logLines[0]?.seq ?? nextSeq, nextSeq) - from);
    return reply(res, 200, { lines: logLines.filter((line) => line.seq >= from), next: nextSeq, lost });
  }
  if (req.url !== '/clock') return reply(res, 404, { error: 'not found' });
  // timeZone: the server process's own time zone (its TZ), the evidence for TK-05/AK8 that a copy runs in New York.
  if (req.method === 'GET') return reply(res, 200, { now: new ShiftedDate().toISOString(), offsetMs, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
  if (req.method !== 'POST') return reply(res, 405, { error: 'method not allowed' });
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    let wanted;
    try {
      wanted = JSON.parse(body).now;
    } catch {
      return reply(res, 400, { error: 'body must be JSON {"now": ISO | null}' });
    }
    if (wanted === null) {
      offsetMs = 0;
    } else {
      const target = RealDate.parse(wanted);
      if (typeof wanted !== 'string' || Number.isNaN(target)) return reply(res, 400, { error: 'now must be an ISO instant or null' });
      offsetMs = target - realNow();
    }
    reply(res, 200, { now: new ShiftedDate().toISOString(), offsetMs });
  });
})
  .listen(port, '127.0.0.1')
  .unref();
