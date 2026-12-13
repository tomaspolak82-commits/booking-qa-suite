# TK-07 — opravy a uzavření v pipeline

Codex (builder), 2026-12-13. Zdroj review: `docs/agents/out/TK-07-review.md`, nezávislost menší, protože review i opravy dělal Codex.

- `tests/tk-07/state-without-colour.spec.ts`: odstraněna kolize přípravy dat a zapojen úklid přihlašovacího pokusu (nálezy 1, 8).
- `tests/tk-07/gap-hero-band.spec.ts`: nezaokrouhlené porovnání kontrastu (nález 9).
- `pages/tk07-tab-walk.ts`: opakovaný aktivní prvek v částech nativního datumového pole neukončí průchod.
- `pages/tk07-admin-pages.ts`: připravenost rušení dnů se pozná podle formuláře po streamování stránky.
- `tests/tk-07/both-widths.spec.ts`: čekání na volné časy před jejich čtením.
- `tests/tk-07/contrast.spec.ts`, `keyboard.spec.ts`, `control-size.spec.ts`, `no-side-scroll.spec.ts`: přímé aserce pro lint, podrobné kontroly zachovány.

`npx tsc --noEmit -p .`: exit 0. Tři po sobě jdoucí běhy na konečné verzi:

| Záznam | Výsledek |
|---|---|
| `reports/runs/2026-12-13T09-52-44-429Z-_TK-07/record.json` | 50/52 passed, 2 failed, 0 skipped, 0 missing |
| `reports/runs/2026-12-13T09-54-28-549Z-_TK-07/record.json` | 50/52 passed, 2 failed, 0 skipped, 0 missing |
| `reports/runs/2026-12-13T09-56-13-450Z-_TK-07/record.json` | 50/52 passed, 2 failed, 0 skipped, 0 missing |

TC-07-80 padá vždy `failed` na řádcích 151 a 177; BUG-004 a BUG-005 čekají na Tomášovo schválení. Aplikace se neměnila. Podrobnosti předchozích běhů, řešení všech nálezů a otisky jsou v obou souborech `docs/reviews/TK-07-*-tests.md`.

`check:done`: přístupnost čeká pouze na schválení obou BUG; responzivita `DONE`.
