# Zadání údržby soudců: zbytek auditu (2026-12-17)

Změny jsou v `judges-brief-2026-12-17-audit.patch` (4 soubory).

| Soubor | Změna |
|---|---|
| `.claude/hooks/lib/guard.mjs` | zpráva `git commit` s `\"` nebo typografickou uvozovkou se před kontrolou neskrývá (v PowerShellu jí zpráva končí a za ní může být příkaz) |
| `scripts/lib/hooks.test.mjs` | regresní test k tomu |
| `scripts/check-stories.mjs` | bez `app_src/` vypíše `BLOKOVÁNO` a skončí exit 3 |
| `scripts/check-owner-guard.mjs` | totéž bez `app_src/` nebo bez závislostí |

Ověřeno na kopii repa: testy hooků a tajných údajů 22/22, oba skripty bez `app_src/` skončí exit 3, `git apply --check` projde.
Neověřeno: celé `npm run test:scripts` a běh obou skriptů s `app_src/`.

## Postup (Tomáš, ve svém terminálu, po jednom kroku)

1. `git apply --index docs/judges-brief-2026-12-17-audit.patch` (jen jednou)
2. `npm run test:scripts`
3. `npm run check:stories` a `npm run check:owner-guard`
4. `npm run approve -- --judges`
5. commit s `PROTECTED_PATHS_UNLOCK=1`
