# Review testů: US-12 úprava existující rezervace

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-12-uprava-existujici-rezervace-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-12-67 neověřuje přesnou chybovou hlášku UI po souběžném zrušení rezervace | nízká | vědomě neřešeno: odpověď `ALREADY_CANCELLED`, stav a text zrušené rezervace jsou ověřeny; přesná hláška v zanikajícím formuláři zůstává známým omezením UI kontroly |

`npx tsc --noEmit -p .`: exit 0. Kód se při vypořádání review neměnil. Konečná trojice stejné verze před i po vypořádání, celá US-12 vždy 63/65 passed, 2 failed, 0 skipped, 0 missing:

- `reports/runs/2026-12-13T10-15-12-724Z-_US-12/record.json`
- `reports/runs/2026-12-13T10-17-00-476Z-_US-12/record.json`
- `reports/runs/2026-12-13T10-18-47-982Z-_US-12/record.json`

TC-12-33 pokaždé `failed` na řádku 97: v auditu změny služby chybí nezměněná délka a cena (BUG-007, čeká na schválení). Druhý pád je mimo tuto dávku. Samostatnou vrstvu „kód“ review neuvádí. Omezení: reviewer prováděl jen statickou kontrolu, běhy provedl builder.

Otisk vstupů: ed179c56f4dbe909fa7592dc42d48f169658061586a84752c01b856df3505648
