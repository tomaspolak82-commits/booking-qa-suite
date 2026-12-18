# Review testů: US-02 nabídka a obsazenost (dávka 1 US-02)

Kontroloval subagent `test-reviewer` (Opus, čistý kontext) 2026-12-11 nad testy z commitu 368be51 (TC-02-01 až TC-02-13, `tests/us-02/`). Reviewer sám nic nespouštěl, vycházel z kódu a záznamů běhů a mutantů. Všech 13 očekávaných seznamů časů přepočítal z pravidel a sedí. Ověření, které by bylo vždy pravdivé, ani test, který by propustil porušení AK, nenašel.

Hlavní relace ověřila nálezy 1, 2 a 5 v kódu:
- `mutants/US-02-AK5-…` a `US-02-AK8-…` mají shodné `find` a `replace`;
- `offeredTimes` četl atribut `value`, aplikace přitom ukazuje popisek (`app_src/src/app/booking-form.tsx:77-81`);
- žádný test neověřoval, že je den D prázdný.

Žádný nález není vysoký. Podle `critic.md` jsou opravené tři nálezy (1, 2 a 5), ostatní vědomě neřešené.

Opravy jsou hotové 2026-12-11. Testy, page object a mutanty změnil `test-builder` a hlavní relace zkontrolovala rozdíl:
- `tsc` bez chyb;
- skript porovnal ověřovací řádky všech 13 mutantů před posunem a po něm: řádky se posunuly jen o vloženou přípravu, ověření i mutace jsou stejné;
- všech 13 mutantů „killed at the expected line“ s čistým během;
- tři běhy `@US-02` 13/13 bez opakování (`reports/runs/2026-12-11T18-35-04-498Z-_US-02`, `…18-35-38-194Z-_US-02`, `…18-36-10-308Z-_US-02`);
- celá sada 63/65 (`reports/runs/2026-12-11T18-37-23-030Z-all`), padají jen TC-05-40 a TC-05-43 na řádcích 37 a 101 podle BUG-001.

Opravenou podobu reviewer znovu nekontroluje.

Otisk vstupů: 2fc0d019bc01d094a314bb933a781230b7d9ff4d9ca9aa423d750a41174b3974

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Mutant AK8 (`US-02-AK8-cancelled-still-occupies-pause`) je stejný jako AK5: zrušená rezervace dál obsazuje celý svůj čas. TC-02-13 proto padá kvůli překryvu 11:30–12:30, ne kvůli pauze 11:00 a 13:00, kterou popis mutantu tvrdil. Vlastní důkaz pro AK8 (zůstane jen pauza) chybí. | střední | oprava jen popisu: mutant, ve kterém zůstane jen pauza, nejde napsat jednou změnou v jednom souboru (filtr zrušených je v `db/repository.ts`, pauza v `domain/availability.ts`) a `npm run mutate` mění jeden soubor. Popis teď říká pravdu. Test porovnává celý seznam s `ALL_STARTS_60`, takže zbylou pauzu chytí úvahou, mutantem doložené to není. |
| 2 | `offeredTimes` četl atribut `value` přepínačů, ne to, co klient vidí. Chybu v popisku času (jiný formát, jiné pásmo) by testy, které jen čtou nabídku, propustily. | střední | opraveno: `offeredTimes` čte oříznutý text popisku. Přepínač bez popisku vrátí `<bez popisku: …>` a porovnání viditelně spadne. |
| 3 | Kontroly odmítnutého odeslání (TC-02-03, 05, 07, 10, 12) a řádek o dni D2 v TC-02-01 nemají vlastní pád na mutantu, každý mutant spadne už dřív na nabídce. | nízká | vědomě neřešeno: nabídka i odeslání používají stejnou kontrolu `checkStart`, takže chybu jen při odeslání by ty řádky úvahou chytily. Samostatní mutanti jen pro odeslání (jako `US-02-AK2-submit-ignores-bookings`) by byli přínosem do budoucna. |
| 4 | Mutanti AK3 pro nabídku a pro odeslání mají stejnou mutaci, důkaz pro odeslání není izolovaný. | nízká | vědomě neřešeno: reviewer potvrdil, že důkaz platí, pád na řádku odeslání zastaralého formuláře způsobila kontrola při odeslání. |
| 5 | Porovnání celých seznamů stojí na tom, že v den D nic nezůstalo po jiných testech. Ověřuje to jen TC-02-06. Zbylá data by vypadala jako chyba aplikace a mutant AK6 by při zbylé rezervaci přežil. | nízká | opraveno: `support/empty-days.ts`, `requireEmptyDays` v přípravě všech 13 testů ověří, že ve dnech D-1 až D+1 (u TC-02-01 i kolem D2) není žádná nezrušená rezervace ani blokace. Jinak vyhodí `BLOKOVÁNO` se seznamem záznamů, nic nemaže. Větev s nálezem se zatím neviděla spustit. |
| 6 | Zrušení se dělá přímým zápisem do databáze, ne přes administraci. Chyba ve skutečném rušení majitelkou by prošla. | nízká | vědomě neřešeno: test case to odkládá do US-10. US-10 musí AK5, AK6 a AK8 ověřit přes administraci. |
| 7 | `showOffer` čeká na nový dokument přes `html:not([data-qa-offer])`. Je to značka, kterou dává test, ne funkční atribut aplikace, a `locator-rules` takový případ nepopisují. | nízká | vědomě neřešeno: řešení čeká na stav, ne na čas, a když navigace neproběhne, test spadne. Je to stejný druh výjimky jako `data-qa-reply` v `pages/booking-page.ts`. |

Co je podle reviewera v pořádku: `addTimeOption` odpovídá zásadě „Podvržený čas“. Testy rozliší odmítnutí aplikací (`SLOT_TAKEN`) od pojistky databáze (obecná hláška `UNEXPECTED`), protože kontrolují celou větu hlášky. Blokace, `booking_rules` i rezervace se uklízejí i při pádu testu.

## Review 2026-12-12 (rozdíl od 782589b, po odstranění mutantů)

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) nad rozdílem `782589b..c46480c` v `tests`, `pages`, `support`, `data` a `playwright.config.ts`. Spec soubory dávky se nezměnily; změnily se jen sdílené soubory (přidané metody, `TZ: 'UTC'` serveru, kontrola dat časové zóny). Po odstranění mutantů žádné ověření AK nezmizelo ani nezesláblo (v testech `expectFail` nebyl); zmizel jen doplňkový důkaz, že řádky spadnou na mutantu. Opravy předchozího review 1, 2 a 5 platí. Opravu nálezu 1 udělal `test-builder`, hlavní relace ji zkontrolovala čtením rozdílu; tři běhy ověřil `npm run check:done`.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Odmítnutí v TC-02-03, 05, 07, 10, 12 se kontrolovalo jen `toContainText(SLOT_TAKEN)`; chyba v části hlášky za větou (výzva, telefon) by prošla. | nízká | opraveno: celý text přes `errorAlertText('SLOT_TAKEN', …)` jako v dávce 2 |
| 2 | Nálezy 3 a 4 předchozího review dokládala „killed at the expected line“ mutantů, kteří jsou odstranění. | nízká | vědomě neřešeno: mutanti v této sadě nejsou (Tomáš 2026-12-12); ověření ve spec souborech je beze změny |
| 3 | Větev `BLOKOVÁNO` v `support/empty-days.ts:36-38` (cizí data v dnech testu) se nikdy neviděla spustit. | nízká | vědomě neřešeno: selhání vede k falešnému pádu, ne k falešné zelené |

## Potvrzení po doplňku soudců běhu (2026-12-12)

Review výše platí i pro aktuální vstupy: testy dávky se nezměnily, změnili se soudci běhu a sdílená fixtura, která se v dávce nepoužívá (podrobně `docs/reviews/delta-2026-12-12-run-judges.md`). Tři běhy na těchto vstupech prošly.

Otisk vstupů: 23ee5187cc5cc0f39552f7465127efae507f9552c86890b2a8666c60ef0df7e5

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: fa976e54de42986df3aa5ee27c945e557efb540153a9a8238a1943decbea76d9

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 6f87a34098c7b2bc2dd59fa52923242134faed20a98dbb05eedf774626d0cf62
