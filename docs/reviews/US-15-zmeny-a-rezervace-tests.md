# Review testů: US-15 změny a rezervace

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu 5d9b07b, společně s dávkami US-15 pracovní doba a pravidla a kontakt. Před review prošly tři běhy celé US-15 58/58 (`reports/runs/2026-12-13T07-06-11-930Z-_US-15`, `…07-07-48-314Z…`, `…07-09-22-458Z…`). Globální nastavení vrací fixtura `settingsGuard` i po pádu.

Žádný nález není vysoký. Za všechny tři dávky US-15 podle `critic.md` opraveny tři nálezy: 1 a 3 z této dávky a nález 1 dávky pravidla a kontakt. Opravy udělal `test-builder`.

Tři běhy celé US-15 na opravené podobě 58/58: `reports/runs/2026-12-13T07-19-51-694Z-_US-15`, `…07-21-25-090Z…`, `…07-22-58-094Z…`. Reviewer opravenou podobu znovu nekontroluje.

Otisk vstupů: 0c1d00cc0195a292000fda1fd116efd3abb5c7fccfd1ff77aad6ac74246a6ca7

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-15-78 (`phone-limit-change.spec.ts:142-148`): audit `before`/`after` porovnán jen jako podmnožina; zápis všech pravidel by prošel. | střední | opraveno: `toEqual` s jedinou hodnotou pravidla |
| 2 | TC-15-75: ověřuje jen kód `TOO_FAR_AHEAD`, ne text hlášky. | nízká až střední | vědomě neřešeno |
| 3 | TC-15-83: po „Přesto uložit“ jen `closed = true`, zachování časů neověřeno. | nízká | opraveno: celý řádek dne včetně časů |
| 4 | Rezervace jen ve studiu, ve dni, mimo půlnoc; větve `insideHours` pro 24:00 a dům klienta netestované. | nízká | vědomě neřešeno: test casy to neslibují, námět na nový test case |

Bez výhrad podle reviewera: TC-15-71 až 74, 76, 77, 79 až 82, 84 až 89.

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 6597ccd05d3e89e9fefb15103acb8884f38042e5baddbcdea56c8c8d9d2807c7

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: f79261811fe5675fb5a6a8b1ba8060120c3c13a1a3abeab96886f6e7aeefbb5b
