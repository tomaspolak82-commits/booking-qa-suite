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
