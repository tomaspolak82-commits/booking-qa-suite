# Review testů: US-11 hromadné smazání

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-11-hromadne-smazani-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-11-28 kontroloval jen zmizení varování pro přesně dvě rezervace | nízká | opraveno: `DeleteRangePage.keptWarnings` ověřuje absenci varování bez vazby na počet |
| 2 | TC-11-41 a 42 dokazují zásah přípravy spojení pod rolí vlastníka DB | nízká | vědomě neřešeno: oba testy prokazují zásah i rollback a následný úspěch aplikace; oddělené spojení pod runtime rolí zůstává známým omezením a vyžaduje širší přestavbu přípravy |
| 3 | TC-11-45 čekal po předčasné odpovědi až do konce pollu | nízká | opraveno: předčasná odpověď okamžitě vyhodí chybu; zámek se stále uvolní ve finally |

Navíc opravena chyba testovacího čtení odpovědi: React Flight kóduje explicitní `undefined` jako `$undefined`; `support/us11-delete-answer.ts` nyní tuto nepřítomnou nepovinnou položku rozpozná. Jiné chybné typy seznamů se dál odmítnou. Změněné pomocníky importuje pouze tato dávka.

`npx tsc --noEmit -p .`: exit 0. Před opravou: `reports/runs/2026-12-13T10-10-50-930Z-_US-11/record.json`, `reports/runs/2026-12-13T10-12-17-963Z-_US-11/record.json`, `reports/runs/2026-12-13T10-13-44-198Z-_US-11/record.json` — vždy 49/52 celé skupiny.

Po opravě tři po sobě jdoucí běhy, vždy 50/52 passed, 2 failed, 0 skipped, 0 missing:

- `reports/runs/2026-12-13T10-36-25-584Z-_US-11/record.json`
- `reports/runs/2026-12-13T10-37-52-745Z-_US-11/record.json`
- `reports/runs/2026-12-13T10-39-20-187Z-_US-11/record.json`

Z této dávky zůstává TC-11-21 `failed` na řádku 50: pole po návratu navigací není prázdné. BUG-006 čeká na schválení. Samostatnou vrstvu „kód“ review neuvádí. Omezení: reviewer prováděl jen statickou kontrolu, běhy provedl builder. `check:done` čeká pouze na schválení BUG-006.

Otisk vstupů: 80a525846a2df05d4b800be33efd707393b55c8349687058640662929a99a2da

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: b111ca27d6adb50788babbcae4121692f1471edb7886a83f573bfce8da7a9d06
