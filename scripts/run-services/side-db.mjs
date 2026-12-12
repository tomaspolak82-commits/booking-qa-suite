// Side database service for tests of migrations over old data (TK-06/AK17; docs/decisions.md, 2026-12-12: Doplněk
// soudců běhu). Started by playwright.config.ts as a web server of the run, so a test can ask for a database in the
// state after one migration of the app, insert old rows into it itself (address: the sideDatabaseUrl option) and
// then let the app's remaining migrations run over them. Tests cannot do this themselves: they must not start
// processes or read files (scripts/lib/lint-tests.mjs).
//
//   GET  /side-db/health                   200 when the service is up (Playwright waits for it)
//   POST /side-db/reset   {"upTo": "<tag>"}  recreates PG.sideDatabase and applies the app's migrations up to <tag>
//   POST /side-db/migrate                  applies the remaining migrations and runtime privileges (app's migrate.mjs)
//   POST /side-db/drop                     drops PG.sideDatabase (a test calls it in its cleanup)
//
// Answers JSON; an error is HTTP 500 with {"error": "..."} (never an address). Requests run one at a time. Listens on
// 127.0.0.1 only. scripts/lib/test-db.mjs drops the side database again at the end of every run, also after a crash.
import { createServer } from 'node:http';
import { SIDE_DB_PORT } from '../lib/config.mjs';
import { dropSideDatabase, migrateSideDatabase, resetSideDatabase, sideDatabaseUrlProblem } from '../lib/test-db.mjs';

const sideUrl = process.env.QA_SIDE_DATABASE_URL;
const port = Number(process.env.QA_SIDE_DB_PORT ?? SIDE_DB_PORT);
const problem = typeof sideUrl === 'string' ? sideDatabaseUrlProblem(sideUrl) : 'QA_SIDE_DATABASE_URL is not set';
if (problem) throw new Error(`side database service refused to start: ${problem} (start it only through npm test)`);

const actions = {
  reset: async (body) => {
    if (typeof body.upTo !== 'string' || body.upTo === '') throw new Error('body must be JSON {"upTo": "<migration tag>"}');
    return resetSideDatabase(sideUrl, body.upTo);
  },
  migrate: async () => migrateSideDatabase(sideUrl),
  drop: async () => {
    const dropped = dropSideDatabase();
    if (!dropped.ok) throw new Error(`could not drop the side database: ${dropped.error.split('\n')[0]}`);
    return { dropped: true };
  },
};

function reply(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

// One request at a time: a reset must never run over a migration still in progress.
let queue = Promise.resolve();

createServer((req, res) => {
  const match = /^\/side-db\/([a-z]+)$/.exec(req.url ?? '');
  if (!match) return reply(res, 404, { error: 'not found' });
  if (match[1] === 'health') return req.method === 'GET' ? reply(res, 200, { ok: true }) : reply(res, 405, { error: 'method not allowed' });
  const action = actions[match[1]];
  if (!action) return reply(res, 404, { error: 'not found' });
  if (req.method !== 'POST') return reply(res, 405, { error: 'method not allowed' });
  let raw = '';
  req.on('data', (chunk) => (raw += chunk));
  req.on('end', () => {
    let body;
    try {
      body = raw === '' ? {} : JSON.parse(raw);
    } catch {
      return reply(res, 400, { error: 'body must be JSON' });
    }
    queue = queue
      .then(() => action(body))
      .then(
        (result) => reply(res, 200, result),
        (error) => reply(res, 500, { error: error.message }),
      );
  });
}).listen(port, '127.0.0.1');
