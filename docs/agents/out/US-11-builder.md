# US-11 ? builder v pipeline

Codex, 2026-12-13.

- support/us11-delete-answer.ts ? rozpozn?n? Flight $undefined u nepovinn?ho seznamu
- pages/us11-delete-page.ts ? obecn? varov?n? bez vazby na po?et
- tests/us-11/us11-delete-warning.spec.ts ? absence obecn?ho varov?n?
- support/us11-delete-interference.ts ? okam?it? selh?n? p?i p?ed?asn? odpov?di

`npx tsc --noEmit -p .`: exit 0. T?i po sob? jdouc? b?hy na kone?n? verzi:

| Z?znam | V?sledek |
|---|---|
| `reports/runs/2026-12-13T10-36-25-584Z-_US-11/record.json` | 50/52 passed, 2 failed, 0 skipped, 0 missing |
| `reports/runs/2026-12-13T10-37-52-745Z-_US-11/record.json` | 50/52 passed, 2 failed, 0 skipped, 0 missing |
| `reports/runs/2026-12-13T10-39-20-187Z-_US-11/record.json` | 50/52 passed, 2 failed, 0 skipped, 0 missing |

Ob? d?vky ?ekaj? pouze na schv?len? BUG-006 (n?vrat navigac? nevypr?zdn? formul??).

N?lezy, ?e?en?, kontroly k?du a aktu?ln? otisky:

- `docs/reviews/US-11-hromadne-zruseni-tests.md`
- `docs/reviews/US-11-hromadne-smazani-tests.md`

Aplikace se nem?nila. Reporty chyb za Tom??e neschvaluji.
