// The answer of the server to the action "Ukázat zrušené rezervace" / "Smazat natrvalo" read as a structured result
// (docs/test-cases/US-11-hromadne-zruseni.md, "Čtení odpovědí jako strukturovaného výsledku"): the state of the form
// (status, code, fingerprint) and the ids of the lists affected, done and kept, not a search for substrings.
// The shape comes from app_src/src/app/sprava/admin-actions.ts (AdminFormState): the first line of the body points
// ("a":"$@<n>") to the line "<n>:{...}" with the returned value. Nothing here is a locator.
import type { APIResponse, Response } from '@playwright/test';

export type Answer = {
  httpStatus: number;
  // The target of a redirect (header x-action-redirect, the part before the semicolon); undefined for an answer with a state.
  redirect: string | undefined;
  status: string | undefined;
  code: string | undefined;
  fingerprint: string | undefined;
  // Ids of the items of the lists; undefined when the answer does not carry the list at all.
  affected: string[] | undefined;
  done: string[] | undefined;
  kept: string[] | undefined;
};

function idsOf(value: unknown, field: string): string[] | undefined {
  // React Flight encodes an explicit undefined property as "$undefined".
  if (value === undefined || value === '$undefined') return undefined;
  if (!Array.isArray(value)) throw new Error(`"${field}" of the answer is not a list: ${JSON.stringify(value).slice(0, 200)}`);
  return value.map((item: unknown) => {
    const id = (item as { id?: unknown } | null)?.id;
    if (typeof id !== 'string') throw new Error(`an item of "${field}" has no id: ${JSON.stringify(item).slice(0, 200)}`);
    return id;
  });
}

export function parseAnswer(httpStatus: number, headers: Record<string, string>, text: string): Answer {
  const redirect = headers['x-action-redirect']?.split(';')[0];
  if (redirect !== undefined) {
    return { httpStatus, redirect, status: undefined, code: undefined, fingerprint: undefined, affected: undefined, done: undefined, kept: undefined };
  }
  const pointer = /"a":"\$@(\w+)"/.exec(text);
  if (!pointer) throw new Error(`the answer (HTTP ${httpStatus}) has no pointer "a":"$@<n>" to the returned value; body starts: ${JSON.stringify(text.slice(0, 200))}`);
  const valueLine = new RegExp(`^${pointer[1]}:(.*)$`, 'm').exec(text)?.[1];
  if (valueLine === undefined) throw new Error(`the answer (HTTP ${httpStatus}) has no line ${pointer[1]}: with the returned value; body starts: ${JSON.stringify(text.slice(0, 200))}`);
  const value = JSON.parse(valueLine) as Record<string, unknown>;
  if (typeof value.status !== 'string') throw new Error(`the returned value has no status: ${valueLine.slice(0, 200)}`);
  return {
    httpStatus,
    redirect: undefined,
    status: value.status,
    code: typeof value.code === 'string' ? value.code : undefined,
    fingerprint: typeof value.fingerprint === 'string' ? value.fingerprint : undefined,
    affected: idsOf(value.affected, 'affected'),
    done: idsOf(value.done, 'done'),
    kept: idsOf(value.kept, 'kept'),
  };
}

// The answer the browser got; the bytes are read as UTF-8 here (the browser would decode a body without charset as windows-1252).
export async function answerOfResponse(response: Response): Promise<Answer> {
  return parseAnswer(response.status(), response.headers(), (await response.body()).toString('utf8'));
}

export async function answerOfApi(response: APIResponse): Promise<Answer> {
  return parseAnswer(response.status(), response.headers(), (await response.body()).toString('utf8'));
}

// The same ids in any order, each id as many times as it occurs: the form of a list the tests compare exactly.
export const sortedIds = (ids: string[]): string[] => [...ids].sort();

// A list the test expects in the answer, sorted; an answer without it is an error of the test (a failure), never an empty list.
export function requiredIds(ids: string[] | undefined, what: string): string[] {
  if (ids === undefined) throw new Error(`the answer carries no list "${what}" where the test expects one`);
  return sortedIds(ids);
}
