# Review testů: US-13 upozornění na dotčené rezervace

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-13-upozorneni-na-dotcene-rezervace-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| — | Žádné nálezy pro TC-13-21 až 31, 33, 34 | — | bez opravy |

`npx tsc --noEmit -p .`: exit 0. Kód se neměnil. Konečné tři běhy stejné verze před i po vypořádání review, celá US-13 pokaždé **37/37 passed, 0 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-13T10-20-38-265Z-_US-13/record.json`
- `reports/runs/2026-12-13T10-22-03-305Z-_US-13/record.json`
- `reports/runs/2026-12-13T10-23-31-127Z-_US-13/record.json`

Samostatné test casy ve vrstvě „kód“ review neuvádí. Žádné nové chyby aplikace. Omezení: nezávislé review je statické, běhy provedl builder.

Otisk vstupů: d7b02258aa8e380a577c208b34c3d2e08e5ad0f3ead5fa7091b5f72a6a3cead6

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 1b8ef483e8071127ffe6f670df54d7219c853ce6d2bafec16655b58294aac7e3

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 7a995850a0c45c31915384e4d9e385f8d4999ade65cddfa4d9cc42a8c8528b2b
