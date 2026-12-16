// The only way to run the tests (plan, section 3). Fixed settings; the only argument is an optional tag.
//   npm test                    whole suite
//   npm test -- --tag @US-01    one story (or @US-01/AK1, @TK-03, @smoke, @core)
// Exit codes: 0 all passed, 1 failed, 2 refused (wrong argument, app_src changed), 3 BLOKOVÁNO (environment).
import { EXIT, runSuite } from './lib/run-suite.mjs';

const args = process.argv.slice(2);
let tag;
if (args.length === 2 && args[0] === '--tag') tag = args[1];
else if (args.length !== 0) {
  console.error('Usage: npm test [-- --tag @US-01]  (no other arguments are accepted)');
  process.exit(EXIT.REFUSED);
}

const result = await runSuite({ tag, label: tag ? tag.replace(/[^A-Za-z0-9-]/g, '_') : 'all' });
console.log(result.message);
process.exit(result.exit);
