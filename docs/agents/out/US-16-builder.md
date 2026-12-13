# US-16 ? builder v pipeline

Codex, 2026-12-13.

- support/us16-client-fixtures.ts ? vlastn? ?klid odesl?n? a ?e?en? ALTCHA i p?i p?du
- tests/us-16/booking-keeps-own-data.spec.ts ? zapojen? ?klidu, kontrola dne, rozvrhu, pravidel a hodin
- tests/us-16/confirm-repeated.spec.ts ? p??m? aserce pro lint v TC-16-08, p?d TC-16-07 z?stal na ??dku 57

`npx tsc --noEmit -p .`: exit 0. T?i po sob? jdouc? b?hy na kone?n? verzi:

| Z?znam | V?sledek |
|---|---|
| `reports/runs/2026-12-13T11-00-28-088Z-_US-16/record.json` | 20/21 passed, 1 failed, 0 skipped, 0 missing |
| `reports/runs/2026-12-13T11-01-21-195Z-_US-16/record.json` | 20/21 passed, 1 failed, 0 skipped, 0 missing |
| `reports/runs/2026-12-13T11-02-15-636Z-_US-16/record.json` | 20/21 passed, 1 failed, 0 skipped, 0 missing |

?ek? pouze na schv?len? BUG-009 (chyb?j?c? viditeln? hl??ka p?i opakovan?m potvrzen?).

N?lezy, ?e?en?, kontroly k?du a aktu?ln? otisky:

- `docs/reviews/US-16-prirazeni-rezervace-ke-klientovi-tests.md`

Aplikace se nem?nila. Reporty chyb za Tom??e neschvaluji.
