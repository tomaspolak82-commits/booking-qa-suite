# Review testů: US-02 pracovní doba a soukromí (dávka 2 US-02)

Kontroloval subagent `test-reviewer` (Opus, čistý kontext) 2026-12-11 nad testy z commitu 407683f (TC-02-41 až TC-02-59, `tests/us-02/`). Reviewer sám nic nespouštěl, vycházel z kódu a ze záznamů běhů a mutantů. Jeho text zůstal jen v konverzaci, tento soubor ho shrnuje.

Nález 1 je vysoký, proto byl nejdřív doplněný test case (commit 4768be9, Tomáš ho schválil v commitu 9d87fec). Podle `critic.md` jsou opravené nálezy 1 až 4, ostatní jsou vědomě neřešené.

Opravy jsou hotové 2026-12-11. Testy, page object, pomocné funkce, data a mutanty změnil `test-builder` a hlavní relace zkontrolovala rozdíl:
- `tsc` bez chyb;
- skript porovnal ověřovací řádky všech 9 posunutých mutantů před posunem a po něm: řádky se posunuly jen o vložené kroky, ověření i mutace jsou stejné;
- 6 nových mutantů míří na nová ověření (krok 6 v TC-02-41, 44 a 45; únik jména, telefonu, adresy a poznámky v TC-02-41; důvod nad formulářem a v popisku dne v TC-02-44);
- celý text hlášky (`errorAlertText`) odpovídá `app_src/src/app/booking-form.tsx:62-64`;
- tři běhy `@US-02` 32/32 bez opakování (`reports/runs/2026-12-11T21-30-30-923Z-_US-02`, `…21-31-28-646Z-_US-02`, `…21-32-27-096Z-_US-02`);
- všech 27 mutantů dávky (AK9 až AK16) znovu na současných vstupech, výsledek a poslední úzký běh v oddílu Uzavření.

Opravenou podobu reviewer znovu nekontroluje.

Otisk vstupů: 2fc0d019bc01d094a314bb933a781230b7d9ff4d9ca9aa423d750a41174b3974

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Testy nehledaly časy mřížky, které stránka nenabízí. AK9 přitom říká, že obsazené časy nejsou na stránce „ani skryté“. Obsazený čas schovaný v datech stránky by prošel. | vysoká | opraveno: test case doplněný o krok 6 „Nenabízené časy mřížky“ (commit 4768be9, schválený). Testy TC-02-41, 44 a 45 hledají každý nenabízený začátek mřížky ve čtyřech povinných obsazích ve třech zápisech (`value="…"`, `"…"`, `\"…\"`). Kontrolní větev ověřuje, že nabízený čas se v každém obsahu ve stejném zápisu najde. Doloženo mutanty `US-02-AK9-offer-page-carries-occupancy-grid` a `US-02-AK10-full-day-page-carries-occupancy-grid`. |
| 2 | Únik jména, telefonu, adresy a poznámky cizí rezervace neměl mutant, dokázané byly jen časy. | střední | opraveno: mutanty `US-02-AK9-offer-page-carries-foreign-names-and-phones` (přes `listTouching`) a `US-02-AK9-offer-page-carries-foreign-address-and-note` (přes `findDetail`) v `app_src/src/modules/bookings/api.ts`. |
| 3 | Hláška AK11 se ověřovala přes `toContainText`, test case chce celý text. | střední | opraveno: TC-02-46 až 48 porovnávají celý text upozornění (`toHaveText`) s textem chyby, větou o telefonu a telefonem majitelky, který si test sám nastaví. |
| 4 | Důvod u plného dne (AK10) se hledal jen za formulářem výběru dne. | střední | opraveno: `reasonWordsInSection` hledá slova důvodu v celé rezervační sekci a v popiscích dnů v seznamu „Den“ (TC-02-44, 45, 58). Rozšíření o popisky dnů je v souladu s AK10 („bez důvodu“) a test case se kvůli němu nemění. Doloženo mutanty `US-02-AK10-full-day-reason-above-the-form` a `US-02-AK10-full-day-reason-in-day-label`. |
| 5 | `offeredTimes()` při prázdné nabídce čeká až do timeoutu testu, takže pád nemá řádek. | nízká | vědomě neřešeno: test spadne, jen hůř se čte proč. |
| 6 | Kontrolní větev hledá přes `includes`, ne přes tentýž regulární výraz na čas. | nízká | vědomě neřešeno: pro kroky 6 přibyla kontrolní větev se stejnými zápisy jako hledání (`contentsWithoutAny`, `needlesFoundNowhere`). |
| 7 | TC-02-43 neověřuje telefon klienta v uložené odpovědi. | nízká | vědomě neřešeno: test case to nežádá. |
| 8 | Mutant `US-02-AK9-saved-answer-carries-occupied-starts` po sobě nechá data. | nízká | vědomě neřešeno: databáze se zakládá v každém běhu znovu. |
| 9 | Popis mutantu `US-02-AK15-all-day-block-ignored` uvádí řádek 130 místo 131. | nízká | vědomě neřešeno: rozhoduje pole `expectFail`, popis je jen text. |
| 10 | Hlavičky odpovědí se neprohledávají. | nízká | vědomě neřešeno: test case je mezi povinné obsahy nezahrnuje. |

## Uzavření

2026-12-11 (hlavní relace, noční běh):
- všech 27 mutantů dávky (AK9 až AK16) na současných vstupech „killed at the expected line“ s čistým během (`reports/mutations/US-02-AK*-2026-12-11T21-3*` a `…T21-4*`);
- poslední úzký běh `@US-02/AK16` 2/2 (`reports/runs/2026-12-11T21-44-53-711Z-_US-02_AK16`);
- `npm run check:done -- docs/test-cases/US-02-pracovni-doba-a-soukromi.md`: DONE.

Zbývá brána (`npm run gate`), tu pouští Tomáš.

## Review 2026-12-12 (rozdíl od af7dd35, po odstranění mutantů)

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) nad rozdílem `af7dd35..c46480c`. Spec soubory dávky ani jejich hlavní pomocníci se nezměnili; sdílené soubory jen přibraly metody, server běží v `TZ: 'UTC'`. Žádné ověření AK9 až AK16 po odstranění mutantů nezmizelo ani nezesláblo. Opravy 1 až 4 předchozího review platí. Opravu nálezu 1 udělal `test-builder`, hlavní relace ji zkontrolovala čtením rozdílu; tři běhy ověřil `npm run check:done`.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-02-43: po uložení se v odpovědi neověřoval telefon klienta, který chce důkaz (dřívější nález 7). | nízká | opraveno: `savedMarkers` s telefonem klienta |
| 2 | Hledání v datech stránky (TC-02-41, 44, 45) nechytí skrytý příznak obsazenosti na úrovni dne (např. v seznamu dnů). | nízká | vědomě neřešeno: test case to nežádá; námět na doplnění test casu, únik v aplikaci není doložený |

## Potvrzení po doplňku soudců běhu (2026-12-12)

Review výše platí i pro aktuální vstupy: testy dávky se nezměnily, změnili se soudci běhu a sdílená fixtura, která se v dávce nepoužívá (podrobně `docs/reviews/delta-2026-12-12-run-judges.md`). Tři běhy na těchto vstupech prošly.

Otisk vstupů: 5f73e2e3d832371559c1f49e04b03483e8c4c7d7dd91f326bdb2ef478bad718d

2026-12-14 (Claude): otisk se změnil jen kvůli sdílenému `pages/page-contents.ts`. Brána 13. 12. spadla v TC-02-80 (dávka TK-02, 1 z 6390 běhů) na `response.body: Target page, context or browser has been closed`. Příčiny byly dvě: posluchač odpovědí zůstal zapnutý i po `contents()` a sbíraly se i adresy `blob:` (mají stejný origin, ale objekt si vytvořil prohlížeč a mohl ho uvolnit dřív, než se tělo přečetlo). Oprava: `contents()` posluchač odpojí, sbírají se jen odpovědi `http:`/`https:` a chyba čtení těla se hlásí v `contents()` jako `BLOKOVÁNO` s adresou, ne jako neošetřený promise. Odpovědi serveru se sbírají stejně jako dřív. Nezávislé review (`test-reviewer`, Sonnet) potvrdilo, že TC-02-41 až 45, 79 a 80 ověřují totéž AK. Ověření: TC-02-80 20× po sobě bez pádu (předtím 2 pády z 12), pak tři běhy `@US-02` (32/32) a `@TK-02` (132/134; padají jen TC-02-62 a TC-02-77, známá chyba aplikace BUG-010).

Otisk vstupů: 795ca85774ff837b8cc3060db00af942cc4cff2432aac6914999f5cf8fa1da18

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 93b45d0b3ed25b18ba634c83892523ee8a0b2b1762172b4179ce007f245dc953

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 89e92cb8a6f8634091481e053cd243d878df675daa4a99fb95839cf7d3531aba
