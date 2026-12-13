// Fixtures of the batch US-12 "Úprava existující rezervace majitelkou" on top of support/us12-fixtures.ts (the same `test` and `expect`,
// with `us12` and `rules`, and one more):
// - auditFailure: a rule that makes the audit write of one action about one booking fail (qa.audit_fail_rules, docs/decisions.md,
//   "Vyvolání chyby zápisu auditu"); every armed rule is removed after the test, also when it fails.
// It is torn down before `us12`, which it depends on.
import { EntityAuditFailure } from './tk06-audit';
import { expect, test as base } from './us12-fixtures';

export { expect };

// Named entityAuditFailure, not auditFailure: the base fixtures already have auditFailure (TestAuditFailure, by the client's name),
// and redeclaring it with another class made the type `never`.
export const test = base.extend<{ entityAuditFailure: EntityAuditFailure }>({
  entityAuditFailure: async ({ db, us12 }, use) => {
    void us12;
    const failure = new EntityAuditFailure(db);
    await use(failure);
    await failure.disarm();
  },
});
