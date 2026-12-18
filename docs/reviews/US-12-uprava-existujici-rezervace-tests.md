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

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 0b18423cf66ecab24770ce1d27135931a3037afe727cfe860add0ee5bb551237

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: e9880f0a0de56dbcc09bdbf7c6f016c3015db3243dbbbeaf8a3f8ce4fc582297
