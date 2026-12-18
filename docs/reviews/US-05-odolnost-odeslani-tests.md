# Review testů: US-05 odolnost odeslání (dávka 2 fáze 5)

Kontroloval subagent `test-reviewer` (Opus, čistý kontext) 2026-12-11 nad testy z commitů 0fad5b2, d12d17d a bbce867 (TC-05-28 až TC-05-43, TC-05-33 čtením kódu). Hlavní relace ověřila všechny nálezy v kódu a v záznamech běhů: `scripts/lib/batch.mjs:196` (párování jen podle názvu testu), `pages/booking-page.ts:203-215` a `:318-322` (počítání odeslání, hláška jen uvnitř formuláře), `docs/test-cases/US-05-odolnost-odeslani.md:55` (pojistka `BLOKOVÁNO` u selhání auditu), pády TC-05-40 a TC-05-43 na řádcích 37 a 101 ve všech bězích celé sady.

Žádný nález není vysoký. Podle `critic.md` opraveny tři (nálezy 2 a 3 jednou opravou, 4 a 6); nález 1 je v soudci a čeká na údržbu soudců, nález 5 vědomě neřešen.

Opravy hotové 2026-12-11: testy změnil `test-builder`, hlavní relace zkontrolovala rozdíl, `tsc` bez chyb, tři běhy celé sady 50/52 (`reports/runs/2026-12-11T13-50-34-670Z-all`, `…13-52-12-458Z-all`, `…13-53-50-292Z-all`; padají jen TC-05-40 a 43 na BUG-001), všech 18 mutantů dávky „killed at the expected line“ s čistým během, poslední úzký běh `@US-05/AK17` 2/2. Reviewer opravenou podobu znovu nekontroluje.

Otisk vstupů: 009546f3551a8103fdc7f10949d54cb5bbf553e7086668b79cf7b566359f8cff

## Nálezy a jak se s nimi naložilo

Aktualizace pipeline 2026-12-13 (Codex builder): aktuální nezávislé review dodané do `docs/agents/out/US-05-odolnost-odeslani-review.md` podle pipeline od Gemini nemá nálezy. Historická tabulka níže je zachována pro dohledatelnost; žádné nové opravy testů nebyly potřeba. Původní trojice běhů před aktuálním review je uvedena výše. Na aktuálních vstupech prošly všechny testy kromě schváleného BUG-001: `reports/runs/2026-12-13T09-58-58-328Z-_US-05/record.json`, `reports/runs/2026-12-13T10-00-34-476Z-_US-05/record.json`, `reports/runs/2026-12-13T10-02-09-707Z-_US-05/record.json` — každý 42/44, pády výhradně řádky 37 a 101 BUG-001. TC-05-41 a 42 mají tag US-07; jejich trojice je `reports/runs/2026-12-13T10-03-45-185Z-_US-07/record.json`, `reports/runs/2026-12-13T10-04-11-789Z-_US-07/record.json`, `reports/runs/2026-12-13T10-04-38-898Z-_US-07/record.json` — každý 9/9. Bez změny kódu jsou to zároveň konečné běhy po vypořádání review. `npx tsc --noEmit -p .`: exit 0.

Kontrola kódu TC-05-33, doplněná builderem podle bodu 6 reviewer.md (čtením, skutečný výpadek nebyl vyvolán):

| Krok | Místo a zjištění | Výsledek |
|---|---|---|
| 1 | `app_src/src/modules/bookings/api.ts:163` volá `checkSolution` před transakcí; od 165 je společná transakce, `admitSubmission` 180, rezervace 198, započtení 201, audit 203–210; `app_src/src/db/transaction.ts:15–16` deleguje na `getDb().transaction`. | splněno pro společnou transakční strukturu; samotná garance rollbacku knihovny neověřena v kódu |
| 2 | `app_src/src/app/actions.ts:63–65` zachytí výjimku a vrátí `error/UNEXPECTED`; větev `saved` na 61 je uvnitř předchozího úspěšného průchodu. | splněno |
| 3 | `app_src/src/app/booking-section.tsx:32` čte kontakt při vykreslení; `booking-form.tsx:17` přijímá telefon jako props a 63 jej zobrazí v chybě. Při odesílání kontakt z DB znovu nečte. | splněno |

Garance chování PostgreSQL při výpadku není ověřena experimentem; kontrola dokládá transakční strukturu a chybovou větev aplikace.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Schválený report omluví jakýkoli pád testu, který uvádí, nejen pád na té chybě: `knownBugs` a `runVerdicts` (`scripts/lib/batch.mjs:166-201`) párují jen podle názvu testu. Po schválení BUG-001 by `check:done` i brána vzaly jako známou chybu i pád TC-05-43 na pojistce `BLOKOVÁNO` (řádek 90) nebo regresi v kontrolní části TC-05-40 (řádky 59–66). | střední | opraveno při údržbě soudců 2026-12-11: `runVerdicts` bere známou chybu jen při stavu `failed` na řádku z pole `Pád:` reportu ve všech třech bězích (BUG-001: 37 a 101), schválení reportu se váže i na otisk souboru testu |
| 2 | TC-05-36: kontrola „žádná chyba“ hledala hlášku jen uvnitř formuláře, který po uložení nahradí potvrzení, takže nic neověřovala; `unanswered()` počítá jen odeslané požadavky, druhé odeslání až po potvrzení test nezachytil. | střední | oprava: nový `pageErrorAlert` (celá stránka bez oznamovače Next.js) a po kontrolách databáze znovu počet odeslání, nic nečeká na odpověď, potvrzení vidět, žádná hláška |
| 3 | Mutant `US-05-AK18-form-sent-twice-with-new-token` dokládá jen „potvrzení, ne chyba“ (řádek 184), ne „jediná rezervace“; uložená rezervace zůstává jedna. | střední | oprava: nový mutant `US-05-AK18-second-send-after-confirmation` (druhé odeslání 300 ms po uložení). Test ho zabil ve 4 ze 4 běhů, ale na kolísajícím řádku (184, 188, 188, 189), proto se nepočítá a brána by ho shodila; podrobnosti a zbytkové riziko v `docs/decisions.md` (Review dávky 2 US-05). Ověření „jediná rezervace“ dál dokládá TC-05-37 (mutant bez zámku zabit). |
| 4 | TC-05-32 neměl pojistku `BLOKOVÁNO` z test casu: nenainstalované pravidlo selhání auditu by vypadalo jako porušení AK16. | nízká | oprava: po prvním odeslání ověření, že rezervace v databázi není, se zprávou `BLOKOVÁNO: the audit failure rule did not fire`; mutant AK16 má `expectFail` 44 místo 40 (stejné ověření, posun vloženými řádky) a je dál zabitý |
| 5 | TC-05-34, 35 a 37 berou hodnoty pro porovnání odpovědi ze shrnutí na stránce, ne z uložené rezervace; termín v TC-05-37 se porovnává jen mezi odpověďmi. | nízká | vědomě neřešeno: jádro AK17 a AK18 (počet řádků, stejné `id`) ověřuje databáze; při další úpravě těch testů doplnit porovnání s `clientName`, `service.name` a `starts_at` |
| 6 | BUG-001: důkaz z běhu se starším otiskem vstupů, „F-3“ jako zdroj slibu, který ve spec není, „není na stránce“ místo „není vidět“, chyběla zmínka o neověřené druhé části TC-05-43. | nízká | oprava znění; důkaz ukazuje na konečné běhy po opravách |

Reviewer potvrdil: `asReadFromBrowser` v `support/replay.ts` nemůže pustit falešnou odpověď (windows-1252 přiřazuje každému bajtu jiný znak, shoda nastane jen při bajtech značky v UTF-8; ověření AK čtou kopie z Node); pojistka `BLOKOVÁNO` v TC-05-43 jako zpráva `expect` je v testu správně (exit 3 je vyhrazený pro prostředí před testy), problém je až v soudci (nález 1); TC-05-33 platí (kontrola ALTCHA na `api.ts:163` před transakcí, zápis, započtení a audit v jedné transakci). Bez výhrad: TC-05-28, 29, 30, 31, 38, 39, 41, 42 a TC-05-33.

## Review 2026-12-12 (rozdíl od ebdb0b1, po odstranění mutantů)

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) nad rozdílem `ebdb0b1..c46480c`. Spec soubory dávky se nezměnily, přibyl TC-05-44 (`booking-two-forms.spec.ts`); logika rozděleného `pages/booking-page.ts` je přenesená beze změny. Opravy 2, 4 a 6 předchozího review platí, řádky pádů v BUG-001 sedí (37 a 101). Opravy nálezů 2 a 3 udělal `test-builder`, hlavní relace je zkontrolovala čtením rozdílu; tři běhy ověřil `npm run check:done`.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-05-37: důkaz, že souběh chrání zámek, stál na mutantovi bez zámku; `Promise.all` nezaručí překryv na serveru. | střední | vědomě neřešeno: `form_token` je v databázi `unique` (`schema.ts:30`), takže chybějící zámek při překryvu skončí chybou a test spadne; bez překryvu je výsledek správně. Měření síly patří do booking-qa-evaluator (mutanti tu nejsou, Tomáš 2026-12-12) |
| 2 | TC-05-44: v odpovědi na odeslání B se neověřoval termín B. | nízká | opraveno |
| 3 | TC-05-34, 35, 37, 38, 39: hodnoty pro porovnání odpovědi se braly z potvrzení na stránce, ne z uložené rezervace (dřívější nález 5). | nízká | opraveno: porovnání s řádkem v `bookings` |
| 4 | TC-05-36: kontrola, že po potvrzení nepřišlo druhé odeslání, je snímek bez čekání na ustálení. | nízká | vědomě neřešeno: čekání „aby nic nepřišlo“ by bylo čekání na čas |
| 5 | Test casy TC-05-37 a TC-05-44 odkazují na mutanty, kteří jsou odstranění. | nízká | vědomě neřešeno teď: text schváleného souboru se opraví po změně schvalování v údržbě soudců |
| 6 | TC-05-40 a 43 padají na BUG-001, zbytek jejich ověření se nikdy nespustil. | nízká | čeká na opravu aplikace; pak plné nové běhy |

## Potvrzení po doplňku soudců běhu (2026-12-12)

Review výše platí i pro aktuální vstupy: testy dávky se nezměnily, změnili se soudci běhu a sdílená fixtura, která se v dávce nepoužívá (podrobně `docs/reviews/delta-2026-12-12-run-judges.md`). Tři běhy na těchto vstupech prošly.

Otisk vstupů: 064d6af4b8b445cd2a12b22859bb5f6e552be70bf537ba1545879c65000ebfd8

2026-12-14 (Claude): otisk se změnil, testy dávky ne (`git diff --name-only bd8a6ce HEAD -- tests/us-05` je prázdný). Mezi soubory, které testy dávky importují přímo, žádný změněný není; který nepřímo importovaný soubor nebo soudce běhu otisk posunul, jsem neurčil. Review výše proto platí dál. Testy dávky prošly ve všech třech bězích celé sady v bráně 2026-12-14 (`2026-12-14T07-40-50-588Z-gate-1` až `gate-3`) a `check:done` uznává tři běhy na nových vstupech.

Otisk vstupů: 65d90433dcad75466708990e29f1867d023ceb35806a5a60a7a0b025d2608dd1

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: d71a52e934b79b532f27c3613fcf225e45fe470c2fc70d651c31c0f567df3a85

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Zachytávání požadavků zapnuté před načtením stránky (baded74) nemění, co TC-05-30, 31 a 37 ověřují; bez výhrad.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 00513365db0921baa0cc9469d7aff5c6938a17561776a767fbf83ff0c21b2297
