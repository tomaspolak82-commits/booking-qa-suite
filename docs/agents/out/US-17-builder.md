# US-17 ? builder v pipeline

Codex, 2026-12-13.

- tests/us-17/card-contacts.spec.ts ? telefon se kontroluje po nov?m otev?en? karty; ??dek p?du 248 z?stal zachov?n

`npx tsc --noEmit -p .`: exit 0. T?i po sob? jdouc? b?hy na kone?n? verzi:

| Z?znam | V?sledek |
|---|---|
| `reports/runs/2026-12-13T10-43-31-648Z-_US-17/record.json` | 36/37 passed, 1 failed, 0 skipped, 0 missing |
| `reports/runs/2026-12-13T10-44-45-791Z-_US-17/record.json` | 36/37 passed, 1 failed, 0 skipped, 0 missing |
| `reports/runs/2026-12-13T10-45-58-106Z-_US-17/record.json` | 36/37 passed, 1 failed, 0 skipped, 0 missing |

Karta ?ek? na aktu?ln? schv?len? existuj?c?ho BUG-002; pozn?mky a smaz?n? DONE.

N?lezy, ?e?en?, kontroly k?du a aktu?ln? otisky:

- `docs/reviews/US-17-karta-klienta-tests.md`
- `docs/reviews/US-17-poznamky-a-smazani-klienta-tests.md`

Aplikace se nem?nila. Reporty chyb za Tom??e neschvaluji.
