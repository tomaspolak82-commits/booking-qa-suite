# Review testů: US-17 poznámky a smazání klienta

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-17-poznamky-a-smazani-klienta-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-17-68 po smazání karty ověřuje kód odmítnutého přidání poznámky bez UI hlášky | nízká | vědomě neřešeno: po smazání formulář neexistuje; přesný `error/CLIENT_NOT_FOUND` a stav databáze jsou ověřeny, omezení UI popisuje zdrojové review |
| 2 | TC-17-65 až 67 nekontrolují nepřítomnost obecné chyby také na okně karty | nízká | vědomě neřešeno: přesná odpověď karty `error/CLIENT_HAS_BOOKINGS` a výsledky obou konců závodu jsou ověřeny; doplnění druhé vizuální kontroly zůstává známým omezením |

Testy této dávky se neměnily. `npx tsc --noEmit -p .`: exit 0. Před opravami společné US-17 běželo 36/37: `reports/runs/2026-12-13T10-27-37-663Z-_US-17/record.json`, `reports/runs/2026-12-13T10-28-49-135Z-_US-17/record.json`, `reports/runs/2026-12-13T10-30-05-269Z-_US-17/record.json`.

Po vypořádání review a opravě druhé dávky celé US-17 opět třikrát 36/37 passed, 1 failed, 0 skipped, 0 missing; všechny testy této dávky prošly:

- `reports/runs/2026-12-13T10-43-31-648Z-_US-17/record.json`
- `reports/runs/2026-12-13T10-44-45-791Z-_US-17/record.json`
- `reports/runs/2026-12-13T10-45-58-106Z-_US-17/record.json`

Jediný pád celé skupiny patří druhé dávce (BUG-002). Samostatnou vrstvu „kód“ review neuvádí. `check:done` této dávky má být DONE; běhy provedl builder, nezávislé review bylo statické.

Otisk vstupů: 69abd07f5fc3e58caa993fa6da5543d96bee2f25176196045f783aea4117b648
