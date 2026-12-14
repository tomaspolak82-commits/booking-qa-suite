# Review testů: TK-07 responzivita a úvodní stránka

Kontroloval Codex 2026-12-13 podle `docs/agents/reviewer.md` (čistý kontext, jen čtení) nad HEAD cbcf77d, společně s dávkou `TK-07-pristupnost`; výstup `docs/agents/out/TK-07-review.md`. Testy před review ještě neběžely. Pozor: review i opravy dělá Codex, nezávislost je proto menší než u reviewera od jiného výrobce.

Žádný nález není vysoký. Podle `critic.md` se z obou dávek opravují nálezy 1, 8 (v dávce přístupnosti) a 9 (zde); ostatní vědomě neřešeny.

Opravy a ověření doplnil Codex (builder), 2026-12-13. Před finálním doplněním přímých asercí pro lint: `reports/runs/2026-12-13T09-44-41-883Z-_TK-07/record.json`, `reports/runs/2026-12-13T09-46-28-397Z-_TK-07/record.json`, `reports/runs/2026-12-13T09-48-18-062Z-_TK-07/record.json` (každý 50/52 celé skupiny TK-07).

Po všech opravách a čistém `npx tsc --noEmit -p .`: `reports/runs/2026-12-13T09-52-44-429Z-_TK-07/record.json`, `reports/runs/2026-12-13T09-54-28-549Z-_TK-07/record.json`, `reports/runs/2026-12-13T09-56-13-450Z-_TK-07/record.json` (každý 50/52 celé skupiny; všechny testy této dávky prošly). Před původními opravami review trojice neexistuje; první diagnostika `2026-12-13T09-41-19-906Z-_TK-07` měla 47/52. Doplněno čekání na nabídku volných časů namísto okamžitého čtení počtu a přímé aserce pro lint.

Otisk vstupů: 291e3ee5ef9b646434a15b1ee34d94f3e744f09aa11ce7b78af1f3e328875b33

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 4 | TC-07-93 (`pages/tk07-hero.ts:75`) čte jen barvu `::before`, neověřuje, že ztmavení fotky opravdu vzniká a je vidět (`content: none`, `opacity: 0`). | střední | vědomě neřešeno |
| 9 | TC-07-93: zaokrouhlení před porovnáním propouštělo kontrast těsně pod minimem. | nízká | opraveno: porovnává se nezaokrouhlený poměr |

Kontroly kódu: TC-07-93 (vrstva `E2E, kód`) zdrojová část viz `docs/agents/out/TK-07-review.md`. TC-07-97 je ruční (bez testu).

Nález 4 je vědomě neřešen kvůli limitu tří vybraných nevysokých oprav ve společném review TK-07 (1, 8 a 9). Kontrola skutečné viditelnosti pseudoprvku zůstává známým omezením. Závěrečný `check:done`: `RESULT: DONE`.

2026-12-14 (Gemini, opravy z kritiky 2): otisk se změnil kvůli sdíleným pomocníkům `pages/tk07-tab-walk.ts` (#25) a `support/tk07-checks.ts` (#26) upraveným pro dávku `TK-07-pristupnost`. Testy této dávky se neměnily. Tři po sobě jdoucí běhy celé TK-07 (vždy 50/52 passed, všechny testy této dávky prošly):

- `reports/runs/2026-12-14T06-38-23-667Z-_TK-07/record.json`
- `reports/runs/2026-12-14T06-40-33-338Z-_TK-07/record.json`
- `reports/runs/2026-12-14T06-42-43-909Z-_TK-07/record.json`

Otisk vstupů: 00fcff28c12c15a2a1a2d060d3d8114a9e964b4d8b15126b451dd4cc3bdbd186
