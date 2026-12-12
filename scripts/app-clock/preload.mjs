// Test clock for the app server process (docs/decisions.md, 2026-12-10: Řízení času aplikace).
// Loaded with NODE_OPTIONS=--import into `next start` only (never into `next build`). Replaces the global Date so
// that `new Date()` and `Date.now()` return real time shifted by an offset; time keeps running from the set moment.
// Timers (setTimeout) are not faked. The database clock (now()) is not affected.
//
// Control: POST http://127.0.0.1:<QA_CLOCK_PORT>/clock with {"now": "<ISO instant>"} sets the moment,
// {"now": null} returns to real time. GET /clock answers {"now": "<ISO>", "offsetMs": n, "timeZone": "<IANA>"}.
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

function reply(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

createServer((req, res) => {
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
