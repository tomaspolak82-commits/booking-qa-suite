# Review testů: US-15 pravidla a kontakt

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu 5d9b07b, společně s ostatními dávkami US-15 (podrobnosti a běhy v `docs/reviews/US-15-zmeny-a-rezervace-tests.md`).

Žádný nález není vysoký. Opraven nález 1 (v rámci tří oprav za celou US-15); ostatní vědomě neřešeny.

Tři běhy celé US-15 na opravené podobě 58/58: `reports/runs/2026-12-13T07-19-51-694Z-_US-15`, `…07-21-25-090Z…`, `…07-22-58-094Z…`. Reviewer opravenou podobu znovu nekontroluje.

Otisk vstupů: 5edf6878accc39183927d9cd37d0584354a7ef3795e3a9e428f47647c3c0681f

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-15-41, 44, 47, 51, 54: po uložení jednoho pravidla se čte jen jeho pole; přepsání jiného pravidla by prošlo. | nízká | opraveno: celý řádek pravidel `toEqual` |
| 2 | TC-15-61, 62: věta uzávěrky přes `toContainText`, vyzkoušené jen hodiny 12, 18, 0. | nízká | vědomě neřešeno |
| 3 | TC-15-15: věta pod uzávěrkou po chybě neověřena. | nízká | vědomě neřešeno: test case ji uvádí jen jako vedlejší pozorování |

Bez výhrad podle reviewera: TC-15-42, 43, 45, 46, 48, 49, 50, 52, 53, 55 až 60.
