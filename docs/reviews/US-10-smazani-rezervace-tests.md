# Review testů: US-10 smazání rezervace

Nezávislé review: podle pipeline Gemini, dodaný výstup `docs/agents/out/US-10-smazani-rezervace-review.md`. Vypořádal a běhy provedl Codex (builder), 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-10-29 používá doslovný text `zrušená` místo sdílené textové konstanty | nízká | vědomě neřešeno: přesná aserce zachovává očekávání z test casu; centralizace jediného textu nemění sílu kontroly a neodůvodňuje změnu vstupů a další běhy |

`npx tsc --noEmit -p .`: exit 0. Kód se při vypořádání review neměnil. Konečná trojice na stejné verzi před i po vypořádání, celá US-10 pokaždé **44/44 passed, 0 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-13T10-05-06-335Z-_US-10/record.json`
- `reports/runs/2026-12-13T10-06-59-646Z-_US-10/record.json`
- `reports/runs/2026-12-13T10-08-55-779Z-_US-10/record.json`

Samostatná vrstva „kód“ v review není; žádný nový BUG. Omezení: nezávislé review je statické, běhy provedl builder. Závěrečný stav ověřuje `check:done`.

Otisk vstupů: 36f741e828a0fde13bf85088578afcf44d5acf689145f4f980a5cb28da33e9c7

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 117620f03789009e53ac8e576b9de4d6eb5daf36b97fd09d9071be909f19657b
