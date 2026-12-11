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

Otisk vstupů: 542c8d6f1f8faf0c649002fe3b9a2f7320fb9bddf4e8924b0e1f4f96aa5c85d0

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
