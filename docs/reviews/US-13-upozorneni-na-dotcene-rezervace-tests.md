# Review testů: US-13 upozornění na dotčené rezervace

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-13-upozorneni-na-dotcene-rezervace-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| — | Žádné nálezy pro TC-13-21 až 31, 33, 34 | — | bez opravy |

`npx tsc --noEmit -p .`: exit 0. Kód se neměnil. Konečné tři běhy stejné verze před i po vypořádání review, celá US-13 pokaždé **37/37 passed, 0 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-13T10-20-38-265Z-_US-13/record.json`
- `reports/runs/2026-12-13T10-22-03-305Z-_US-13/record.json`
- `reports/runs/2026-12-13T10-23-31-127Z-_US-13/record.json`

Samostatné test casy ve vrstvě „kód“ review neuvádí. Žádné nové chyby aplikace. Omezení: nezávislé review je statické, běhy provedl builder.

Otisk vstupů: d7b02258aa8e380a577c208b34c3d2e08e5ad0f3ead5fa7091b5f72a6a3cead6

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 1b8ef483e8071127ffe6f670df54d7219c853ce6d2bafec16655b58294aac7e3
