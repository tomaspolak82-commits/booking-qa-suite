# Review testů: US-18 stránkování a filtry

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-18-strankovani-a-filtry-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| — | Žádné statické nálezy | — | bez opravy z review |

Za běhu se ukázala chyba přípravy syntetického auditu. Testy této dávky nyní používají novou místní `support/us18-pipeline-fixtures.ts`, která posílá chybějící hodnoty jako SQL NULL; původní sdílený pomocník zůstal beze změny. Aserce stránkování, filtrů a historie se nezměnily.

`npx tsc --noEmit -p .`: exit 0. Před opravou: `reports/runs/2026-12-13T10-31-21-849Z-_US-18/record.json`, `reports/runs/2026-12-13T10-32-11-286Z-_US-18/record.json`, `reports/runs/2026-12-13T10-32-58-961Z-_US-18/record.json` — celá skupina 11/21.

Po opravách konečné tři po sobě jdoucí běhy celé US-18, vždy **21/21 passed, 0 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-13T11-03-08-619Z-_US-18/record.json`
- `reports/runs/2026-12-13T11-03-57-981Z-_US-18/record.json`
- `reports/runs/2026-12-13T11-04-49-826Z-_US-18/record.json`

Samostatnou vrstvu „kód“ review neuvádí. Žádné nové chyby aplikace. Omezení: nezávislé review bylo statické a novou přípravu znovu nekontrolovalo; její funkčnost dokládají běhy buildera. Konečný stav ověřuje `check:done`.

Otisk vstupů: 08daad8606995184f69f7395e725624aa2c9ccc9097f88c97c919bec441287a2

2026-12-13 (Claude): otisk se změnil jen kvůli sdílenému `support/us18-audit.ts` (3e57fd3), kam přibyla nepovinná volba `agoMs` pro dávku US-18-vypis-a-obsah-zaznamu. Stávající volby se nezměnily a testy této dávky `agoMs` nepoužívají (ověřeno `git diff 1c6d4b0..HEAD -- support/us18-audit.ts`). Tři běhy na novém otisku prošly (`check:done`, část 4). Testy této dávky se neměnily, nové review proto není potřeba.

Otisk vstupů: 9ba48099e033882fb1eaef7c22a1e0581bd86a43fad61fb23f5ada60c75f22ff

2026-12-14 (Gemini, opravy z kritiky 2): otisk se změnil kvůli sdílenému `support/us18-pipeline-fixtures.ts` (doplněná větev `agoMs` v `ObjectAuditSeed.write` pro nález #13 v dávce `US-18-vypis-a-obsah-zaznamu`). Testy této dávky se neměnily a `agoMs` nepoužívají. Tři po sobě jdoucí běhy celé US-18 (21/21 passed):

- `reports/runs/2026-12-14T06-21-12-360Z-_US-18/record.json`
- `reports/runs/2026-12-14T06-22-37-223Z-_US-18/record.json`
- `reports/runs/2026-12-14T06-23-53-411Z-_US-18/record.json`

Otisk vstupů: cfb9ee04e980b4f68d91ab5ff76e829a9550f8391c29179ea8d92185b57d8f13

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: c96737c4739c8a4c9818a37b45ab8b78ed486fe0dd0d09871878cffa286af8e6
