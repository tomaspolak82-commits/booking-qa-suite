// Beginnings and parts that several tests of TK-02-opravneni-spravy share (docs/test-cases/TK-02-opravneni-spravy.md, TC-02-65 to TC-02-67 and
// the tests of single groups of operations): a test with a signed-in owner and the operations of one group prepared, the cookies a request without
// the right can carry, the ten pages of the administration. Nothing here asserts.
import { randomBytes } from 'node:crypto';
import { COOKIE_NAME } from '../data/tk02';
import { cookieHeaderOf } from './tk02-http';
import { controlProblems, refusalProblems } from './tk02-perm-checks';
import { type EnvFixtures, PermEnv } from './tk02-perm-env';
import { buildGroup, DAYS_OF_GROUP, type GroupName } from './tk02-perm-groups';
import type { Op } from './tk02-perm-op';

// A test with the owner signed in (her session cookie is in the browser) and the operations of a group prepared: the requests are captured from
// sample records, the target and control records are written. The login comes first, because the preparation needs her browser.
export async function startGroup(fixtures: EnvFixtures, headers: Record<string, string> | undefined, group: GroupName): Promise<{ env: PermEnv; ops: Op[] }> {
  const env = await PermEnv.start(fixtures, headers, DAYS_OF_GROUP[group]);
  await env.signIn();
  return { env, ops: await buildGroup(env, group) };
}

export type GroupRun = {
  env: PermEnv;
  // Problems of the requests without the right to (every cookie of the test in turn) and of the control branch, as lines (empty = none).
  refused: string[];
  control: string[];
  // The hashes of the sessions in the database before the refused requests and after them (a refusal makes and changes no session).
  sessionsBefore: string[];
  sessionsAfter: string[];
};

// One group of operations sent with each of the cookies `cookies` gives (TC-02-65 and TC-02-66), then the control branch with the valid session.
export async function runGroup(
  fixtures: EnvFixtures,
  headers: Record<string, string> | undefined,
  group: GroupName,
  cookies: (env: PermEnv) => Promise<string[]>,
): Promise<GroupRun> {
  const { env, ops } = await startGroup(fixtures, headers, group);
  const headersToTry = await cookies(env);
  const sessionsBefore = await env.records.sessionSet();
  const refused: string[] = [];
  for (const header of headersToTry) refused.push(...(await refusalProblems(env, ops, header)));
  const sessionsAfter = await env.records.sessionSet();
  return { env, refused, control: await controlProblems(env, ops), sessionsBefore, sessionsAfter };
}

// A cookie that looks like the real one (43 characters of base64url) and was never stored.
export const inventedCookie = (): string => cookieHeaderOf(randomBytes(32).toString('base64url'));

// The valid cookie in three other forms that must not work (TC-02-65): the last character changed, another name, an empty value.
export function brokenCookies(validHeader: string): { title: string; header: string }[] {
  const value = validHeader.slice(COOKIE_NAME.length + 1);
  const changedLast = value.endsWith('A') ? `${value.slice(0, -1)}B` : `${value.slice(0, -1)}A`;
  return [
    { title: 'the valid value with the last character changed', header: cookieHeaderOf(changedLast) },
    { title: 'the valid value under another name', header: `session=${value}` },
    { title: 'an empty value', header: cookieHeaderOf('') },
  ];
}
