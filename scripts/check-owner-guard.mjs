// TK-02/AK5 on its own (the gate runs the same check in part 2): every value export of app_src/src/modules/*/api.ts is
// classified, owner operations call requireOwner from @/modules/auth, and every server action is covered by the HTTP
// tests of TK-02 (data/tk02-http-actions.ts) or is an approved exception. Exit 0 passed, 1 failed.
import { formatOwnerGuard } from './lib/owner-guard-report.mjs';
import { checkOwnerGuard } from './lib/owner-guard.mjs';

const result = checkOwnerGuard();
for (const line of formatOwnerGuard(result, { verbose: true })) console.log(line);
process.exit(result.ok ? 0 : 1);
