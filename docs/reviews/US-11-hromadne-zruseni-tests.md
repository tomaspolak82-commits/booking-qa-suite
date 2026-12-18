# Review testů: US-11 hromadné zrušení

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-11-hromadne-zruseni-review.md`. Běhy a vypořádání: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| — | Žádné nálezy | — | bez opravy |

Kód této dávky se neměnil. `npx tsc --noEmit -p .`: exit 0. Před opravami společné skupiny běželo celé US-11 49/52: `reports/runs/2026-12-13T10-10-50-930Z-_US-11/record.json`, `reports/runs/2026-12-13T10-12-17-963Z-_US-11/record.json`, `reports/runs/2026-12-13T10-13-44-198Z-_US-11/record.json`.

Po opravách druhé dávky US-11 tři po sobě jdoucí běhy celé skupiny, vždy 50/52 passed, 2 failed, 0 skipped, 0 missing:

- `reports/runs/2026-12-13T10-36-25-584Z-_US-11/record.json`
- `reports/runs/2026-12-13T10-37-52-745Z-_US-11/record.json`
- `reports/runs/2026-12-13T10-39-20-187Z-_US-11/record.json`

Jediný pád této dávky: TC-11-01, vždy `failed` řádek 43; BUG-006 čeká na schválení. Druhý pád je ze smazání dnů a má stejnou příčinu. Samostatnou vrstvu „kód“ review neuvádí. Omezení: reviewer testy nespouštěl, běhy provedl builder. `check:done` čeká pouze na schválení BUG-006.

Otisk vstupů: 37db3c01fc528ec5a42ebafd8f3a1672033094b8ac54db2eaa40a2b1ca7046bd

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 0b47b94c63a38e6f098b8c74f9d60eb0716eef74dc9ef3f2368eaff1f1db7616

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 02eb20f20fc2df2e2075c4f9b617ef81b8e5232a9c3c490c86d9d8dba591bebb
