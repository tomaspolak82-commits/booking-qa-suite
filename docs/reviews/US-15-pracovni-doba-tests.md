# Review testů: US-15 pracovní doba

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu 5d9b07b, společně s ostatními dávkami US-15 (podrobnosti a běhy v `docs/reviews/US-15-zmeny-a-rezervace-tests.md`).

Žádný nález není vysoký. V této dávce nic neopraveno (tři opravy za celou US-15 šly do jiných dávek); nálezy vědomě neřešeny.

Tři běhy celé US-15 na opravené podobě 58/58: `reports/runs/2026-12-13T07-19-51-694Z-_US-15`, `…07-21-25-090Z…`, `…07-22-58-094Z…`.

Otisk vstupů: 5bb1268670ffc19cfc42d8967f1931517f56ea9759c961e74cc872c17b458d01

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-15-01: u víkendu jen `closed = true`, prázdné časy neověřeny; krok 2 porovnává s kopií, ne s AK. | nízká | vědomě neřešeno |
| 2 | Texty hlášek opsané z `cs.ts` (štítek kód). | nízká | vědomě neřešeno: specifikace znění nepředepisuje |
| 3 | `requireNoOpenFutureBookings` hlídá celou DB; cizí budoucí rezervace dá BLOKOVÁNO. | nízká | vědomě neřešeno: podle test casu, BLOKOVÁNO ne pád |

Bez výhrad podle reviewera: TC-15-02 až 17.
