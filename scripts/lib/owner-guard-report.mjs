// Text of the TK-02/AK5 check for the gate (part 2) and scripts/check-owner-guard.mjs. Kept apart from the check
// itself (lib/owner-guard.mjs), which only decides.

// Lines to print. verbose: also every export with its list and the lines of its requireOwner calls.
export function formatOwnerGuard(result, { verbose = false } = {}) {
  if (result.error) return [`  x TK-02/AK5 check did not run: ${result.error}`];
  const lines = [];
  if (verbose) {
    for (const [module, exports] of Object.entries(result.modules)) {
      lines.push(`  ${module}/api.ts`);
      for (const e of exports) {
        const where = e.list === 'owner' ? `owner, requireOwner at line ${e.guardLines.join(', ') || '-'}` : (e.list ?? 'NOT CLASSIFIED');
        lines.push(`    ${e.name} (line ${e.line}): ${where}`);
      }
    }
    lines.push(`  server actions: ${result.actions.length} exported, ${result.httpActions.length} in the HTTP tests' list`);
  }
  const counts = Object.values(result.modules).flat();
  const owner = counts.filter((e) => e.list === 'owner').length;
  for (const problem of result.problems) lines.push(`  x ${problem}`);
  if (result.ok) {
    lines.push(`  ✔ TK-02/AK5: ${counts.length} module exports classified (${owner} need the owner and call requireOwner), `
      + `${result.actions.length} server actions covered by the HTTP tests' list or approved exceptions`);
  }
  return lines;
}
