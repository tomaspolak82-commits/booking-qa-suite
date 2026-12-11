// Seen-to-fail proof of a test (plan, section 3): applies one described change (mutant) to one file in app_src,
// runs the tests of one criterion, restores the file and checks the clean app passes again (lib/mutant.mjs).
// The only allowed way to change app_src. The mutant is restored also on error or Ctrl+C.
// Takes no switches: the run without the clean run exists only inside the gate (docs/decisions.md, Rychlejší brána).
//
// Usage: npm run mutate -- mutants/<id>.json
// Mutant file: format in the header of scripts/lib/mutant.mjs.
// Exit codes: 0 killed at the expected line, 1 survived / killed elsewhere / not restored, 2 refused, 3 BLOKOVÁNO.
import { relative } from 'node:path';
import { ROOT } from './lib/config.mjs';
import { runMutant } from './lib/mutant.mjs';
import { EXIT } from './lib/run-suite.mjs';

const [mutantPath, ...rest] = process.argv.slice(2);
if (!mutantPath || rest.length > 0) {
  console.error('x Usage: npm run mutate -- mutants/<id>.json');
  process.exit(EXIT.REFUSED);
}

const run = await runMutant(mutantPath);
if (!run.result) {
  console.error(run.message);
  process.exit(run.exit);
}
console.log(run.message);
for (const f of run.failures) console.log(`  failed: ${f.file}:${f.line} ${f.message ?? ''}`);
console.log(`  result: ${relative(ROOT, run.resultFile)}`);
process.exit(run.exit);
