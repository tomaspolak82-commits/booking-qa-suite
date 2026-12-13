# Review testů: US-11 hromadné zrušení

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-11-hromadne-zruseni-review.md`. Běhy a vypořádání: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| — | Žádné nálezy | — | bez opravy |

Kód této dávky se neměnil. `npx tsc --noEmit -p .`: exit 0. Před opravami společné skupiny běželo celé US-11 49/52: `reports/runs/2026-12-13T10-10-50-930Z-_US-11/record.json`, `reports/runs/2026-12-13T10-12-17-963Z-_US-11/record.json`, `reports/runs/2026-12-13T10-13-44-198Z-_US-11/record.json`.

Po opravách druhé dávky US-11 tři po sobě jdoucí běhy celé skupiny, vždy 50/52 passed, 2 failed, 0 skipped, 0 missing:

- `reports/runs/2026-12-13T10-36-25-584Z-_US-11/record.json`
- `reports/runs/2026-12-13T10-37-52-745Z-_US-11/record.json`
- `reports/runs/2026-12-13T10-39-20-187Z-_US-11/record.json`

Jediný pád této dávky: TC-11-01, vždy `failed` řádek 43; BUG-006 čeká na schválení. Druhý pád je ze smazání dnů a má stejnou příčinu. Samostatnou vrstvu „kód“ review neuvádí. Omezení: reviewer testy nespouštěl, běhy provedl builder. `check:done` čeká pouze na schválení BUG-006.

Otisk vstupů: 37db3c01fc528ec5a42ebafd8f3a1672033094b8ac54db2eaa40a2b1ca7046bd
