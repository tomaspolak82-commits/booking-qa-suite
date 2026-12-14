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
| K2-18 | `TC-15-11` (`tests/us-15/schedule-database-checks.spec.ts:29-30`) ověřoval odmítnutí času mimo 5minutový krok a se sekundami jen u `opens_at`, nikoli u `closes_at`. | nízká | opraveno (Gemini, opravy z kritiky 2): do pole `wrong` doplněny dva záznamy pro `closesAt` (`17:02` a `17:00:30` se začátkem `09:00`) |

Bez výhrad podle reviewera: TC-15-02 až 17.

Po opravě z kritiky 2 (#18) tři po sobě jdoucí běhy celé US-15, pokaždé **58/58 passed, 0 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-14T06-58-41-008Z-_US-15/record.json`
- `reports/runs/2026-12-14T07-00-34-445Z-_US-15/record.json`
- `reports/runs/2026-12-14T07-02-25-798Z-_US-15/record.json`

Otisk vstupů: 6ec7e16d7d71d2d84da9ec6a6252729927f9ae3f16e8d994f323ad7a9aefbfa1
