# TK-02 ? builder v pipeline

Codex, 2026-12-13.

- tests/tk-02/tk02-origin-admin-matrix.spec.ts ? skupiny spr?vy pro TC-02-92, 94, 98, 99
- tests/tk-02/tk02-origin-public-matrix.spec.ts ? rezervace, p?ihl??en? a odhl??en?
- tests/tk-02/tk02-origin-writing-matrix.spec.ts ? osm zapisuj?c?ch cest a varovn? prvn? f?ze pro v?ech ?est nov?ch TC
- pages/tk02-origin-phases.ts ? zachycen? po?adavk? varovn?ch f?z?
- support/tk02-origin-fixtures.ts ? ?klid vlastn?ch ochran
- support/tk02-origin-matrix.ts ? stejn? c?le a kopie, odm?tnut? a kontroln? odesl?n?
- support/tk02-origin-phases.ts ? otisky a t?i kroky ru?n? rezervace
- support/tk02-origin-effects.ts ? porovn?n? ??inku s odeslan?mi hodnotami

`npx tsc --noEmit -p .`: exit 0. T?i po sob? jdouc? b?hy na kone?n? verzi:

| Z?znam | V?sledek |
|---|---|
| `reports/runs/2026-12-13T10-49-59-297Z-_TK-02/record.json` | 8/134 passed, 126 failed, 0 skipped, 0 missing |
| `reports/runs/2026-12-13T10-51-55-761Z-_TK-02/record.json` | 8/134 passed, 126 failed, 0 skipped, 0 missing |
| `reports/runs/2026-12-13T10-53-50-200Z-_TK-02/record.json` | 8/134 passed, 126 failed, 0 skipped, 0 missing |

BLOKOV?NO: sd?len? tk02-perm-env.ts, tk02-http.ts a us18-audit.ts maj? chyby p??pravy/?ten?. Pipeline jejich zm?nu zakazuje. Funk?nost nov? matice krom? ?ty? ve?ejn?ch v?tv? nen? ov??ena; ??dn? p?d pomocn?ka nen? vyd?v?n za chybu aplikace.

N?lezy, ?e?en?, kontroly k?du a aktu?ln? otisky:

- `docs/reviews/TK-02-ochrana-formularu-tests.md`
- `docs/reviews/TK-02-opravneni-spravy-tests.md`

Aplikace se nem?nila. Reporty chyb za Tom??e neschvaluji.
