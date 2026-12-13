# US-12 ? builder v pipeline

Codex, 2026-12-13.

Testovac? k?d t?to skupiny nebyl zm?n?n.

`npx tsc --noEmit -p .`: exit 0. T?i po sob? jdouc? b?hy na kone?n? verzi:

| Z?znam | V?sledek |
|---|---|
| `reports/runs/2026-12-13T10-15-12-724Z-_US-12/record.json` | 63/65 passed, 2 failed, 0 skipped, 0 missing |
| `reports/runs/2026-12-13T10-17-00-476Z-_US-12/record.json` | 63/65 passed, 2 failed, 0 skipped, 0 missing |
| `reports/runs/2026-12-13T10-18-47-982Z-_US-12/record.json` | 63/65 passed, 2 failed, 0 skipped, 0 missing |

Ru?n? z?pis DONE; ostatn? ?ekaj? pouze na schv?len? BUG-008 a BUG-007. Dva n?zk? n?lezy v?dom? ponech?ny, d?vody jsou v review.

N?lezy, ?e?en?, kontroly k?du a aktu?ln? otisky:

- `docs/reviews/US-12-rucni-zapis-nove-rezervace-tests.md`
- `docs/reviews/US-12-upozorneni-a-potvrzeni-pravidel-tests.md`
- `docs/reviews/US-12-uprava-existujici-rezervace-tests.md`

Aplikace se nem?nila. Reporty chyb za Tom??e neschvaluji.
