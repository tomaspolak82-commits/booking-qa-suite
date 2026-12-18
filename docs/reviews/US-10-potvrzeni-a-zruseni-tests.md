# Review testů: US-10 potvrzení a zrušení

Nezávislé review: podle pipeline Gemini, dodaný výstup `docs/agents/out/US-10-potvrzeni-a-zruseni-review.md`. Běhy a vypořádání zapsal Codex (builder), 2026-12-13. Zdrojový výstup zůstal zachován.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| — | Žádné nálezy pro TC-10-01 až 20, 45, 46 | — | bez opravy |

`npx tsc --noEmit -p .`: exit 0. Tři po sobě jdoucí běhy celé US-10, každý **44/44 passed, 0 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-13T10-05-06-335Z-_US-10/record.json`
- `reports/runs/2026-12-13T10-06-59-646Z-_US-10/record.json`
- `reports/runs/2026-12-13T10-08-55-779Z-_US-10/record.json`

Kód se před ani po vypořádání review neměnil; uvedená trojice je konečným ověřením stejné verze. Samostatná trojice před opravou není relevantní, protože žádná oprava nebyla. Review neuvádí žádný samostatný test case ve vrstvě „kód“. Omezení: reviewer testy nespouštěl, běhy provedl builder. Závěrečný stav ověřuje `check:done`.

Otisk vstupů: ed4da47186826854a8c7de3b054ebcb7a6fa47dd21fa843e4bb6e9338bd90799

## 2026-12-14: Smazání duplicitního testu TC-10-10

Test TC-10-10 je smazaný jako podmnožina kroku 2 testu TC-10-20 (Tomáš schválil, `docs/decisions.md` 2026-12-14); TC-10-20 nese i značky `@US-10/AK5` a `@TC-10-10`. Nezávislé review `test-reviewer` (čistý kontext) porovnalo smazaný test z `git show HEAD` se zbylým a test casem: bez výhrad, všechna ověření smazaného testu jsou v kroku 2 beze změny, předpoklad je stejný.

Tři běhy, 43/43:

- `reports/runs/2026-12-14T12-54-29-028Z-_US-10/record.json`
- `reports/runs/2026-12-14T12-56-23-981Z-_US-10/record.json`
- `reports/runs/2026-12-14T12-58-17-052Z-_US-10/record.json`

Otisk vstupů: a5aac65a29ed603d2135cd9dfb01ff420b5accc08715d589205f1d9e106e1208

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: db261d4318435211b20193f215b37073fc71ac7f5b3f9f916f99d6ebbde3cc8b

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: f5076ba96119ac4cf16d7a04731dbcc9e1b568861ef4605ff5c1df099fd1cba1
