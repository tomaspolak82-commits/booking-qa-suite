# Review testů: US-05 odolnost odeslání (dávka 2 fáze 5)

Kontroloval subagent `test-reviewer` (Opus, čistý kontext) 2026-12-11 nad testy z commitů 0fad5b2, d12d17d a bbce867 (TC-05-28 až TC-05-43, TC-05-33 čtením kódu). Hlavní relace ověřila všechny nálezy v kódu a v záznamech běhů: `scripts/lib/batch.mjs:196` (párování jen podle názvu testu), `pages/booking-page.ts:203-215` a `:318-322` (počítání odeslání, hláška jen uvnitř formuláře), `docs/test-cases/US-05-odolnost-odeslani.md:55` (pojistka `BLOKOVÁNO` u selhání auditu), pády TC-05-40 a TC-05-43 na řádcích 37 a 101 ve všech bězích celé sady.

Žádný nález není vysoký. Podle `critic.md` opraveny tři (nálezy 2 a 3 jednou opravou, 4 a 6); nález 1 je v soudci a čeká na údržbu soudců, nález 5 vědomě neřešen.

Opravy hotové 2026-12-11: testy změnil `test-builder`, hlavní relace zkontrolovala rozdíl, `tsc` bez chyb, tři běhy celé sady 50/52 (`reports/runs/2026-12-11T13-50-34-670Z-all`, `…13-52-12-458Z-all`, `…13-53-50-292Z-all`; padají jen TC-05-40 a 43 na BUG-001), všech 18 mutantů dávky „killed at the expected line“ s čistým během, poslední úzký běh `@US-05/AK17` 2/2. Reviewer opravenou podobu znovu nekontroluje.

Otisk vstupů: 32ae0ff0c5c38a72757012b0de528848b65a2fbf5033aebfac0d71cb3fe60253

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Schválený report omluví jakýkoli pád testu, který uvádí, nejen pád na té chybě: `knownBugs` a `runVerdicts` (`scripts/lib/batch.mjs:166-201`) párují jen podle názvu testu. Po schválení BUG-001 by `check:done` i brána vzaly jako známou chybu i pád TC-05-43 na pojistce `BLOKOVÁNO` (řádek 90) nebo regresi v kontrolní části TC-05-40 (řádky 59–66). | střední | opraveno při údržbě soudců 2026-12-11: `runVerdicts` bere známou chybu jen při stavu `failed` na řádku z pole `Pád:` reportu ve všech třech bězích (BUG-001: 37 a 101), schválení reportu se váže i na otisk souboru testu |
| 2 | TC-05-36: kontrola „žádná chyba“ hledala hlášku jen uvnitř formuláře, který po uložení nahradí potvrzení, takže nic neověřovala; `unanswered()` počítá jen odeslané požadavky, druhé odeslání až po potvrzení test nezachytil. | střední | oprava: nový `pageErrorAlert` (celá stránka bez oznamovače Next.js) a po kontrolách databáze znovu počet odeslání, nic nečeká na odpověď, potvrzení vidět, žádná hláška |
| 3 | Mutant `US-05-AK18-form-sent-twice-with-new-token` dokládá jen „potvrzení, ne chyba“ (řádek 184), ne „jediná rezervace“; uložená rezervace zůstává jedna. | střední | oprava: nový mutant `US-05-AK18-second-send-after-confirmation` (druhé odeslání 300 ms po uložení). Test ho zabil ve 4 ze 4 běhů, ale na kolísajícím řádku (184, 188, 188, 189), proto se nepočítá a brána by ho shodila; podrobnosti a zbytkové riziko v `docs/decisions.md` (Review dávky 2 US-05). Ověření „jediná rezervace“ dál dokládá TC-05-37 (mutant bez zámku zabit). |
| 4 | TC-05-32 neměl pojistku `BLOKOVÁNO` z test casu: nenainstalované pravidlo selhání auditu by vypadalo jako porušení AK16. | nízká | oprava: po prvním odeslání ověření, že rezervace v databázi není, se zprávou `BLOKOVÁNO: the audit failure rule did not fire`; mutant AK16 má `expectFail` 44 místo 40 (stejné ověření, posun vloženými řádky) a je dál zabitý |
| 5 | TC-05-34, 35 a 37 berou hodnoty pro porovnání odpovědi ze shrnutí na stránce, ne z uložené rezervace; termín v TC-05-37 se porovnává jen mezi odpověďmi. | nízká | vědomě neřešeno: jádro AK17 a AK18 (počet řádků, stejné `id`) ověřuje databáze; při další úpravě těch testů doplnit porovnání s `clientName`, `service.name` a `starts_at` |
| 6 | BUG-001: důkaz z běhu se starším otiskem vstupů, „F-3“ jako zdroj slibu, který ve spec není, „není na stránce“ místo „není vidět“, chyběla zmínka o neověřené druhé části TC-05-43. | nízká | oprava znění; důkaz ukazuje na konečné běhy po opravách |

Reviewer potvrdil: `asReadFromBrowser` v `support/replay.ts` nemůže pustit falešnou odpověď (windows-1252 přiřazuje každému bajtu jiný znak, shoda nastane jen při bajtech značky v UTF-8; ověření AK čtou kopie z Node); pojistka `BLOKOVÁNO` v TC-05-43 jako zpráva `expect` je v testu správně (exit 3 je vyhrazený pro prostředí před testy), problém je až v soudci (nález 1); TC-05-33 platí (kontrola ALTCHA na `api.ts:163` před transakcí, zápis, započtení a audit v jedné transakci). Bez výhrad: TC-05-28, 29, 30, 31, 38, 39, 41, 42 a TC-05-33.
