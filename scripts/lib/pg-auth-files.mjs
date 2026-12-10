// Content of pg_hba.conf and pg_ident.conf for the suite's local PostgreSQL (docs/setup-postgres.md).
// - postgres: only Tomáš's Windows account through SSPI (no password exists).
// - the two test roles: password (SCRAM), which they have only during a test run.
// - everything else, and every connection not from this computer: refused (no matching line).
// Written by the server itself with COPY, which doubles backslashes: the lines therefore contain none.
import { PG } from './config.mjs';

export function hbaLines() {
  const roles = `${PG.ownerRole},${PG.runtimeRole}`;
  return [
    '# Written by booking-qa-suite scripts/setup/pg-install.mjs (docs/setup-postgres.md). Connections from this computer only.',
    '# TYPE  DATABASE  USER  ADDRESS  METHOD',
    `host  all  postgres  127.0.0.1/32  sspi  map=${PG.adminMap}`,
    `host  all  postgres  ::1/128  sspi  map=${PG.adminMap}`,
    `host  all  ${roles}  127.0.0.1/32  scram-sha-256`,
    `host  all  ${roles}  ::1/128  scram-sha-256`,
  ];
}

// SSPI reports a local account as user@COMPUTERNAME; matched case-insensitively ((?i)), special characters as
// bracket expressions instead of backslashes. domain = null accepts the user name with any domain (fallback when
// the reported domain differs from USERDOMAIN; connections are still only from this computer).
// Throws for names outside letters, digits, dot, dash and underscore.
export function identLines(user, domain) {
  const checks = [['Windows user name', user]];
  if (domain !== null) checks.push(['Windows domain or computer name', domain]);
  for (const [label, value] of checks) {
    if (!/^[A-Za-z0-9._-]+$/.test(value ?? '')) throw new Error(`${label} "${value}" has characters this setup does not handle`);
  }
  const literal = (value) => value.replace(/\./g, '[.]');
  const domainPattern = domain === null ? '[^@]+' : literal(domain);
  return [
    '# Written by booking-qa-suite scripts/setup/pg-install.mjs: this Windows account may sign in as postgres (SSPI).',
    `${PG.adminMap}  /(?i)^${literal(user)}@${domainPattern}$  postgres`,
  ];
}

// SQL that makes the server write `lines` into the file at `path` (server-side COPY, superuser only).
export function copyToFileSql(lines, path) {
  const quote = (text) => `'${text.replaceAll("'", "''")}'`;
  return `copy (select line from unnest(array[${lines.map(quote).join(', ')}]::text[]) with ordinality as t(line, n) order by n) to ${quote(path)}`;
}
