# Review testů: US-12 ruční zápis nové rezervace

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-12-rucni-zapis-nove-rezervace-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-12-19 nedokládá zásah pravidla auditu nezávislou transakcí pod rolí aplikace | nízká | vědomě neřešeno: pojistka existuje a běh bez příčiny dokládá úspěch; další izolovaný průkaz role je známé omezení, přestavba přípravy má nižší přínos než doplnění chybějících bezpečnostních matic TK-02 |
| K2-9 | `TC-12-19` (`tests/us-12/manual-write-limits.spec.ts`) po selhání zápisu auditu neověřoval, že nevznikl osamocený záznam `client.created`, ani jeho přírůstek po úspěšném uložení | nízká | opraveno (Gemini, opravy z kritiky 2): před odesláním se ukládá `us12.auditCount('client.created')`, po kroku 3 se ověřuje nezměněný počet a po uložení v kroku 5 přírůstek `+1` |

Kód této dávky nebyl změněn. `npx tsc --noEmit -p .`: exit 0. Tři po sobě jdoucí běhy stejné verze před i po vypořádání review:

- `reports/runs/2026-12-13T10-15-12-724Z-_US-12/record.json`
- `reports/runs/2026-12-13T10-17-00-476Z-_US-12/record.json`
- `reports/runs/2026-12-13T10-18-47-982Z-_US-12/record.json`

Celá US-12 vždy 63/65 passed, 2 failed, 0 skipped, 0 missing; všechny testy této dávky prošly. Pády patří druhým dávkám US-12 (BUG-007, BUG-008). Samostatné kontroly vrstvy „kód“ review neuvádí. Review je statické; skutečné běhy provedl builder.

Otisk vstupů: 2389a45e2950740fed1c0239830172edace8192a8d2dde88db484f4a97c7620f

Po opravě z kritiky 2 (#9) tři po sobě jdoucí běhy celé US-12, pokaždé **63/65 passed, 2 failed** (`BUG-007` a `BUG-008` v druhých dávkách US-12; všechny testy této dávky prošly), 0 skipped, 0 missing:

- `reports/runs/2026-12-14T06-46-08-614Z-_US-12/record.json`
- `reports/runs/2026-12-14T06-48-18-888Z-_US-12/record.json`
- `reports/runs/2026-12-14T06-50-37-893Z-_US-12/record.json`

Otisk vstupů: e2643613864c76f81ea336905590dd5e8a390120be6bb08b93431611d5ae447d

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: d36578971cdc774defab2ff3cdecc944e8c78555b49b05659e0f21d54af89a84

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: TC-12-17 používá zachytávání jen na stránce klienta, stránku majitelky neovlivní; bez výhrad.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: e8e4822b55eda4707dbcdff7b3eda6491e1bf3aa1cc7004a99a832060aabcad0
