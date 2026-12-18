# Review testů: US-13 zápis a účinek blokace

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-13-zapis-a-ucinek-blokace-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| — | Žádné nálezy pro TC-13-01 až 20, 32 | — | bez opravy |

`npx tsc --noEmit -p .`: exit 0. Kód se neměnil. Konečné tři běhy stejné verze před i po vypořádání review, celá US-13 pokaždé **37/37 passed, 0 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-13T10-20-38-265Z-_US-13/record.json`
- `reports/runs/2026-12-13T10-22-03-305Z-_US-13/record.json`
- `reports/runs/2026-12-13T10-23-31-127Z-_US-13/record.json`

Samostatné test casy ve vrstvě „kód“ review neuvádí. Žádné nové chyby aplikace. Omezení: nezávislé review je statické, běhy provedl builder.

Otisk vstupů: 7003c9b4b3ac58149d8480be4b8d331a31d6de323820bdc77290ec4307cc7a56

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 6a102dcd043249ba2d8974e80c806b6c8c82f00d8fa6457de711757aa96aa028

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 9b064d4b015c5cfc6758edd5fb3bd1e1e3042541b98635d19506bfee2df4e7fe
