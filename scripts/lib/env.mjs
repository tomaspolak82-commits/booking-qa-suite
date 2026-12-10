// Safety check of database addresses (plan, section 3). Messages name only the database, never a password.
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

// Problem with one database address, or undefined when it is safe: PostgreSQL on this computer and a database
// whose name ends with _test. Checked before the first connection, so a wrong address never gets a write.
export function databaseUrlProblem(name, url) {
  if (typeof url !== 'string' || url.trim() === '') return `${name} is not set`;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return `${name} is not a valid URL`;
  }
  if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') return `${name} must use postgres:// (got ${parsed.protocol})`;
  if (!LOCAL_HOSTS.has(parsed.hostname)) return `${name} must point to this computer (localhost), not to host ${parsed.hostname}`;
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  if (!/^[A-Za-z0-9_]+_test$/.test(database)) return `${name} must point to a database whose name ends with _test (got "${database}")`;
  // libpq lets query parameters override the address (?host=, ?dbname=, ?service=); refuse them all.
  for (const key of parsed.searchParams.keys()) {
    if (['host', 'hostaddr', 'dbname', 'service', 'port'].includes(key.toLowerCase())) return `${name} must not override the address with ?${key}=`;
  }
  return undefined;
}

export const databaseName = (url) => decodeURIComponent(new URL(url).pathname.replace(/^\//, ''));
