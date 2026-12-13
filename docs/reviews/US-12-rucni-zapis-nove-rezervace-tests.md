# Review testů: US-12 ruční zápis nové rezervace

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-12-rucni-zapis-nove-rezervace-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-12-19 nedokládá zásah pravidla auditu nezávislou transakcí pod rolí aplikace | nízká | vědomě neřešeno: pojistka existuje a běh bez příčiny dokládá úspěch; další izolovaný průkaz role je známé omezení, přestavba přípravy má nižší přínos než doplnění chybějících bezpečnostních matic TK-02 |

Kód této dávky nebyl změněn. `npx tsc --noEmit -p .`: exit 0. Tři po sobě jdoucí běhy stejné verze před i po vypořádání review:

- `reports/runs/2026-12-13T10-15-12-724Z-_US-12/record.json`
- `reports/runs/2026-12-13T10-17-00-476Z-_US-12/record.json`
- `reports/runs/2026-12-13T10-18-47-982Z-_US-12/record.json`

Celá US-12 vždy 63/65 passed, 2 failed, 0 skipped, 0 missing; všechny testy této dávky prošly. Pády patří druhým dávkám US-12 (BUG-007, BUG-008). Samostatné kontroly vrstvy „kód“ review neuvádí. Review je statické; skutečné běhy provedl builder.

Otisk vstupů: 2389a45e2950740fed1c0239830172edace8192a8d2dde88db484f4a97c7620f
