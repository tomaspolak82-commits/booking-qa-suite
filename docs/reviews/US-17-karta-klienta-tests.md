# Review testů: US-17 karta klienta

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-17-karta-klienta-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-17-16 neověřoval telefon po novém otevření karty | nízká | opraveno: po uložení každého ze tří zápisů telefonu se karta znovu otevře a pole má přesně `777 123 456` |
| 2 | Formuláře v `OwnerClientCardPage` nejsou omezeny na viditelnou stránku | nízká | vědomě neřešeno: sdílený soubor `pages/owner-client-card-page.ts`, který importují další dávky; pipeline jeho změnu zakazuje |

`npx tsc --noEmit -p .`: exit 0. Před opravou, vždy 36/37 celé US-17: `reports/runs/2026-12-13T10-27-37-663Z-_US-17/record.json`, `reports/runs/2026-12-13T10-28-49-135Z-_US-17/record.json`, `reports/runs/2026-12-13T10-30-05-269Z-_US-17/record.json`.

Po opravě tři po sobě jdoucí běhy, vždy 36/37 passed, 1 failed, 0 skipped, 0 missing:

- `reports/runs/2026-12-13T10-43-31-648Z-_US-17/record.json`
- `reports/runs/2026-12-13T10-44-45-791Z-_US-17/record.json`
- `reports/runs/2026-12-13T10-45-58-106Z-_US-17/record.json`

Jediný pád: TC-17-11, vždy `failed` na nezměněném řádku 248, existující BUG-002. Doplněny důkazy do stejného reportu; nový BUG se neduplikuje. Kvůli změně souboru testů je potřeba aktuální schválení reportu. `check:done` čeká pouze na toto schválení. Samostatnou vrstvu „kód“ review neuvádí. Nezávislé review bylo statické; opravu ověřil builder uvedenými běhy.

Otisk vstupů: 6f68b2f42e8712d22cb5a474efed5a2053be138d38d7f0f6296672ca71bf4ed9

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 5837256724579bfd191234d8ed0067d838549a5fa4198ab2eadd3f7ee44a2ba9
