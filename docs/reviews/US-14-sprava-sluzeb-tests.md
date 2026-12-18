# Review testů: US-14 správa služeb

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu 5d9b07b (`tests/us-14/`, 17 testů). Před review prošly tři běhy 17/17 (`reports/runs/2026-12-13T06-51-18-301Z-_US-14`, `…06-53-52-966Z…`, `…06-54-36-791Z…`). Dřívější review z 2026-12-12, jehož opravy jsou v 5d9b07b, nemá zapsané nálezy; toto review ho nahrazuje.

Žádný nález není vysoký. Podle `critic.md` opraveny nálezy 1 a 5; nálezy 2, 3, 4, 6 a 7 vědomě neřešeny. Opravy udělal `test-builder`, hlavní relace zkontrolovala rozdíl a pustila tři běhy 17/17 (`reports/runs/2026-12-13T06-58-34-370Z-_US-14`, `…06-59-13-522Z…`, `…06-59-51-779Z…`). Reviewer opravenou podobu znovu nekontroluje.

Otisk vstupů: 845e2feae1d8ea8dd3d1f74e798e56e8885432cf331f350b102e33c7c6699da5

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-14-11, 12, 15: test neověřoval, že vypnutí, zapnutí a smazání zasáhne jen vybranou službu; prošel by i při `update` bez filtru (`app_src/src/modules/services/db/repository.ts:53-54`). | střední | opraveno: v každém testu kontrolní služba K, její řádek se po akci porovná celý (`toEqual`) a klientská stránka ji dál nabízí (u TC-14-12 zůstane vypnutá a skrytá) |
| 2 | TC-14-02 a 04: úpravy jen na zapnuté službě; test by nepoznal, že úprava mění příznak `active`. | střední | vědomě neřešeno: AK2 to nežádá, krok by v testu byl navíc proti schválenému test casu; námět pro analytika |
| 3 | Neplatný název, popis a délka se zkouší jen při úpravě, ne při vytvoření. | střední až nízká | vědomě neřešeno: `ServiceInput` je pro obě cesty sdílený, krok navíc proti test casu |
| 4 | Očekávané znění hlášek a formát ceny pochází z aplikace (`data/service-management.ts:23-29`); zobrazení ceny 20 000 na klientské stránce neověřeno. | nízká | vědomě neřešeno: vědomé rozhodnutí sady (specifikace znění nepředepisuje), záměnu hlášek odhalí kontrola kódu chyby v odpovědi |
| 5 | TC-14-01: `savedMessage` jen `toBeVisible`, jinde `toHaveText`. | nízká | opraveno: `toHaveText(serviceTexts.saved)` |
| 6 | TC-14-11 krok 4: detail rezervace jen `toContainText(service.name)`. | nízká | vědomě neřešeno: vazbu kryje kontrola `serviceId` v databázi |
| 7 | `pages/owner-services-page.ts:37` používá CSS podle `name` a `value`. | nízká | vědomě neřešeno: v souladu s `docs/strategy.md` oddíl 6 (řada 5), zdůvodněno měnícím se názvem služby |

Bez výhrad podle reviewera: TC-14-03, 05, 07, 09, 12, 13, 14, 16 a 17.

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: e6086c49e75e29fa4dc08e2871d7a9c7c274468d44f126ae9c7ffca9c179e7cf

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 78dba45959b0f083fc2a4e4bc87d00a214ad856920648d66657266229abb0ef6
