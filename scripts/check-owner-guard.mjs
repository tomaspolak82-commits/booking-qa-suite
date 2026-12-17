// TK-02/AK5 on its own (the gate runs the same check in part 2): every value export of app_src/src/modules/*/api.ts is
// classified, owner operations call requireOwner from @/modules/auth, and every server action is covered by the HTTP
// tests of TK-02 (data/tk02-http-actions.ts) or is an approved exception. Exit 0 passed, 1 failed, 3 blocked.
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';

// A clone without the application or the installed packages is not a failed check.
function blocked(reason) {
  console.log(`BLOKOVÁNO: ${reason}`);
  process.exit(3);
}

if (!existsSync(new URL('../app_src/src/modules', import.meta.url))) blocked('chybí app_src/ (klon aplikace)');
const require = createRequire(import.meta.url);
if (!require.resolve.paths('@babel/parser').some((dir) => existsSync(`${dir}/@babel/parser`))) {
  blocked('chybí závislosti (npm ci)');
}

// Imported only now: owner-guard.mjs needs @babel/parser as soon as it is loaded.
const { formatOwnerGuard } = await import('./lib/owner-guard-report.mjs');
const { checkOwnerGuard } = await import('./lib/owner-guard.mjs');

const result = checkOwnerGuard();
for (const line of formatOwnerGuard(result, { verbose: true })) console.log(line);
process.exit(result.ok ? 0 : 1);
