// Checks and repairs the test database by hand (every `npm test` does the same before the run).
// Signs in as administrator with the Windows account, gives the test roles one-time passwords, runs the app's
// migrations, sets an owner password, installs the audit-failure hook, then removes the role passwords again.
// Exit codes: 0 ready, 1 failed, 3 BLOKOVÁNO (PostgreSQL not installed, not running, or sign-in failed).
//
// Usage: npm run db:setup
import { PG } from './lib/config.mjs';
import { withTestDatabase } from './lib/test-db.mjs';

try {
  const result = await withTestDatabase(async () => true);
  if (result.blocked) {
    console.error(`BLOKOVÁNO: ${result.blocked}`);
    process.exit(3);
  }
  console.log(`✔ database ${PG.database} ready (migrations, audit-failure hook); role passwords removed again`);
} catch (error) {
  console.error(`x ${error.message}`);
  process.exit(1);
}
