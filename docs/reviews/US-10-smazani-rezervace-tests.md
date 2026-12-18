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

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 87cd2a37b3a1119b11b6315893f285705cd4df36752671a838314e975c7e4091
