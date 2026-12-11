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

Otisk vstupů: fe461396d19c8b13fdab7383a20bcbbdc55f2d564f1191e1d655a23c67b75a66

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
