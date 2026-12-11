// A valid solution of the check against robots (ALTCHA), worked out in Node for a request the test sends itself.
// Uses the same library in the same version as the application (app_src/node_modules, 3.5.0; docs/decisions.md,
// "ALTCHA v testech"): the suite has no copy of its own. The app is only read, nothing there is changed.
import type { APIRequestContext } from '@playwright/test';
import { pbkdf2, solveChallenge, type Challenge, type Payload } from '../app_src/node_modules/altcha/dist/lib/index.js';

const { deriveKey } = pbkdf2;

// Asks the application for a new challenge (GET /api/altcha, as the widget does), solves it and returns the value of the
// form field "altcha": base64 of JSON { challenge, solution } (app_src/src/modules/protection/api.ts, decode).
// Every call gives a solution of its own; a solution can be used once (it is spent when a booking is saved).
export async function solvedAltcha(request: APIRequestContext): Promise<string> {
  const response = await request.get('/api/altcha');
  if (!response.ok()) throw new Error(`GET /api/altcha answered ${response.status()}: ${await response.text()}`);
  const challenge = (await response.json()) as Challenge;
  const solution = await solveChallenge({ challenge, deriveKey });
  if (!solution) throw new Error('the ALTCHA challenge was not solved');
  const payload: Payload = { challenge, solution };
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64');
}
