// Creates the test roles and database on the empty PostgreSQL server of a GitHub Actions job (on Tomáš's PC this is
// part of npm run db:install). Refuses to run outside GitHub Actions.
// Exit codes: 0 ready, 2 refused, 3 BLOKOVÁNO.
import { psqlAdmin, rolesSql } from './lib/test-db.mjs';

if (process.env.GITHUB_ACTIONS !== 'true') {
  console.error('This script is only for the GitHub Actions job; on your computer use npm run db:install');
  process.exit(2);
}
const result = psqlAdmin(rolesSql());
if (!result.ok) {
  console.error(`BLOKOVÁNO: creating roles or database failed: ${result.error.split('\n')[0]}`);
  process.exit(3);
}
console.log('✔ roles and database exist');
