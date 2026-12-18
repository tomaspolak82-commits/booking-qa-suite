# Review testů: US-17 poznámky a smazání klienta

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-17-poznamky-a-smazani-klienta-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-17-68 po smazání karty ověřuje kód odmítnutého přidání poznámky bez UI hlášky | nízká | vědomě neřešeno: po smazání formulář neexistuje; přesný `error/CLIENT_NOT_FOUND` a stav databáze jsou ověřeny, omezení UI popisuje zdrojové review |
| 2 | TC-17-65 až 67 nekontrolují nepřítomnost obecné chyby také na okně karty | nízká | opraveno (Gemini, opravy z kritiky, nález #1): ve větvi `else` doplněna kontrola viditelné hlášky `card.deleteAlert` (`CLIENT_HAS_BOOKINGS`) a v obou větvích kontrola nepřítomnosti `unexpected` na `card.deleteAlert`; odhalilo chybu aplikace `docs/bugs/BUG-011-delete-client-race-hides-error-message.md` |
| K2-1 | `expectDeletionEntry` v `tests/us-17/delete-client.spec.ts` filtrovala audit klienta jen na `client.deleted` a ignorovala případné další záznamy karty nebo jejích poznámek | vysoká | opraveno (Gemini, opravy z kritiky 2): ověřeno v `app_src/src/modules/clients/api.ts`, že smazání klienta nezapisuje nic pod ID poznámek; `expectDeletionEntry` nyní vyžaduje přesně `['client.deleted']` a `TC-17-60` navíc ověřuje, že po značce `mark` nevznikl žádný auditní záznam ani pod ID smazaných poznámek |

Testy této dávky se neměnily. `npx tsc --noEmit -p .`: exit 0. Před opravami společné US-17 běželo 36/37: `reports/runs/2026-12-13T10-27-37-663Z-_US-17/record.json`, `reports/runs/2026-12-13T10-28-49-135Z-_US-17/record.json`, `reports/runs/2026-12-13T10-30-05-269Z-_US-17/record.json`.

Po vypořádání review a opravě druhé dávky celé US-17 opět třikrát 36/37 passed, 1 failed, 0 skipped, 0 missing; všechny testy této dávky prošly:

- `reports/runs/2026-12-13T10-43-31-648Z-_US-17/record.json`
- `reports/runs/2026-12-13T10-44-45-791Z-_US-17/record.json`
- `reports/runs/2026-12-13T10-45-58-106Z-_US-17/record.json`

Po opravě z kritiky (nález #1) běželo celé US-17 třikrát 33/37 passed, 4 failed (1× `BUG-002` v druhé dávce, 3× nový `BUG-011` v `TC-17-65` až `TC-17-67`), 0 skipped, 0 missing:

- `reports/runs/2026-12-13T18-36-09-068Z-_US-17/record.json`
- `reports/runs/2026-12-13T18-37-51-253Z-_US-17/record.json`
- `reports/runs/2026-12-13T18-39-35-833Z-_US-17/record.json`

Samostatnou vrstvu „kód“ review neuvádí. Pro `DONE` dávky zbývá schválení `docs/bugs/BUG-011-delete-client-race-hides-error-message.md` Tomášem (`npm run approve`).

Otisk vstupů: 56a290883bd6f12524ebb8b112c0fc5f4026446779af28addd39d3496b4f7470

Po opravě z kritiky 2 (#1) běželo celé US-17 třikrát **33/37 passed, 4 failed** (1× `BUG-002` v druhé dávce, 3× schválený `BUG-011` v `TC-17-65` až `TC-17-67`), 0 skipped, 0 missing:

- `reports/runs/2026-12-14T06-31-06-197Z-_US-17/record.json`
- `reports/runs/2026-12-14T06-33-05-105Z-_US-17/record.json`
- `reports/runs/2026-12-14T06-34-56-510Z-_US-17/record.json`

Otisk vstupů: 342f8d5106b77b737a140b9f49472facffe71047fbe79db6fef0544a1e941dc7

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 6eafe9a45b72642971ba00f72ab69519969efe030aecfaf1fdf0cc347e9b5652

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: TC-17-57, TC-17-61, TC-17-62 (nálezy kritika 2 #2 a #3) jsou uzavřené, bez výhrad.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 931abe351b0c2aa411b20f1892fa770cffcae4e17f001649f57274c5fd79d821
