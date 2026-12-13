# Review testů: US-12 upozornění a potvrzení pravidel

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-12-upozorneni-a-potvrzeni-pravidel-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| — | Žádné nálezy pro TC-12-41 až 62 | — | bez opravy |

`npx tsc --noEmit -p .`: exit 0. Kód se při vypořádání review neměnil. Tři konečné běhy stejné verze před i po vypořádání, celá US-12 pokaždé 63/65 passed, 2 failed, 0 skipped, 0 missing:

- `reports/runs/2026-12-13T10-15-12-724Z-_US-12/record.json`
- `reports/runs/2026-12-13T10-17-00-476Z-_US-12/record.json`
- `reports/runs/2026-12-13T10-18-47-982Z-_US-12/record.json`

TC-12-62 končí pokaždé `failed` na řádku 243: aplikace místo odmítnutí neexistujícího času vrací `saved` (BUG-008, čeká na schválení). Druhý pád je mimo tuto dávku. Samostatnou vrstvu „kód“ review neuvádí. Omezení: nezávislé review testy nespouštělo; běhy provedl builder.

Otisk vstupů: 7e6da4591e93a16e2f7c6748dfdd0fb242e4702f092a3256fd95cb624e55ceb9
