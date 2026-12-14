# Závěrečná testovací zpráva: booking-qa-suite

Stav k 14. 12. 2026. Aplikace pod testem: rezervační systém massage-booking (klon v `app_src/`, zafixovaný commit podle `docs/decisions.md`). Testy běží lokálně proti databázi `booking_qa_test`, nikdy proti nasazené ukázce.

**Otevřený bod této zprávy:** běhy v GitHub Actions (tři běhy jádra po sobě a jeden běh celé sady, krok D v `docs/plan.md`) zatím neproběhly. Lokální část je uzavřená.

## Shrnutí

- **Rozsah:** 18 user stories a 8 technických kritérií, celkem 414 akceptačních kritérií (AK), všechna odvozená z `app_src/docs/spec.md`.
- **Pokrytí:** 407 AK (98 %) uzavřeno testem v dávce, která prošla kontrolou `check:done`; 7 AK vědomě odloženo, protože je ověřují testy jiných dávek (níže). Žádné AK bez dávky.
- **Test casy:** 736, z toho 720 automatizovaných (všech 720 má test), 16 ověřených čtením kódu aplikace se záznamem soubor:řádek.
- **Dávky:** 42 dávek test casů, všech 42 `RESULT: DONE` (`npm run check:done`, 14. 12. 2026).
- **Nalezené chyby aplikace:** 11 (5 středních, 6 nízkých), všechny popsané v `docs/bugs/` a schválené Tomášem.
- **Poslední brána:** 14. 12. 2026. Celá sada 3× (`reports/runs/2026-12-14T07-40-50-588Z-gate-1` až `gate-3`): 864 testů, pokaždé 848 prošlo a 16 pádů jsou testy schválených chyb aplikace. Nové a změněné testy 10× (`2026-12-14T08-56-46-312Z-gate-repeat`): 6389 z 6390 prošlo. Jediný pád (TC-01-90) je zapsaný jako ojedinělý pád pod zátěží (`docs/one-off-failures.md`); samostatně test prošel 13× z 13. Brána proto formálně neprošla; další se nepouští a stabilitu doloží běhy v GitHub Actions (`docs/decisions.md`, 2026-12-14).
- **Kritika testů:** dvě kola nezávislé kritiky (Gemini) nad celou sadou; vysoké nálezy a vybrané další jsou opravené (`docs/agents/gemini-critic-fixes.md`, `docs/agents/gemini-critic-2-fixes.md`), zbytek je vědomě neřešený (`docs/agents/out/critic-gemini.md`, `docs/agents/out/critic-gemini-2.md`).

## Pokrytí podle položek

Zdroj: `docs/coverage.md` (generuje `npm run coverage`), stejná data v přehledu výsledků (`site/index.html`, GitHub Pages).

| Položka | AK | Uzavřeno | Odloženo | Test casy |
|---|---:|---:|---:|---:|
| TK-01 Ochrana přihlášení | 14 | 14 | 0 | 28 |
| TK-02 Oprávnění a ochrana formulářů | 20 | 20 | 0 | 39 |
| TK-03 Ochrana proti robotům | 13 | 13 | 0 | 13 |
| TK-04 Integrita dat a souběh | 10 | 10 | 0 | 20 |
| TK-05 Ukládání a zobrazení času | 8 | 8 | 0 | 11 |
| TK-06 Audit a technický log | 23 | 17 | 6 | 22 |
| TK-07 Přístupnost a responzivita | 20 | 20 | 0 | 37 |
| TK-08 Jazyk, patička, repozitář | 7 | 7 | 0 | 14 |
| US-01 až US-18 | 299 | 298 | 1 | 552 |
| **Celkem** | **414** | **407** | **7** | **736** |

**Odložená AK** (důvod v `docs/decisions.md`, nezávisle znovu ověřeno 13. 12.): TK-06/AK2 (TC-10-01, TC-10-02), TK-06/AK4 (TC-05-32), TK-06/AK11 (TC-12-01), TK-06/AK13 (TC-11-08), TK-06/AK14 (TC-11-31), TK-06/AK15 (TC-12-30, TC-12-31), US-01/AK7 (TC-04-07). Každé ověřuje test jiné dávky; u TK-06/AK11 test porovnává záznam auditu přesně (`tests/us-12/manual-write-saved.spec.ts:81`), text test casu TC-12-01 se doplní.

## Nalezené chyby aplikace

| Chyba | Závažnost | Co uživatel uvidí |
|---|---|---|
| BUG-001 | střední | Bez JavaScriptu stránka ukáže jen „Načítám…“, chybí výběr rezervace i telefon majitelky. |
| BUG-002 | střední | Adresa jen z mezer na kartě klienta smaže uloženou adresu, místo aby se neuložila. |
| BUG-007 | střední | Audit změny služby vynechá nezměněnou délku a cenu služby. |
| BUG-008 | střední | Úprava rezervace přijme neexistující pražský čas při přechodu na letní čas (02:30). |
| BUG-011 | střední | Prohrané smazání klienta při souběhu nezobrazí hlášku odmítnutí. |
| BUG-003 | nízká | Záznam chyby v technickém logu má navíc pole `level` a `dbCode`. |
| BUG-004 | nízká | Hláška pro jméno z mezer nevysvětluje, že jméno chybí. |
| BUG-005 | nízká | Hláška neplatné délky služby nepojmenuje délku ani povolené hodnoty. |
| BUG-006 | nízká | Po odchodu a návratu zůstávají formuláře dnů vyplněné. |
| BUG-009 | nízká | Opakované potvrzení z druhé záložky nezobrazí hlášku odmítnutí. |
| BUG-010 | nízká | Neexistující detail rezervace nebo karta klienta po přihlášení nevrátí HTTP 404. |

Testy, které chyby odhalily, zůstávají beze změny a padají, dokud chyba trvá; brána je vede jako známé chyby.

## Co se netestovalo a proč

- **Mimo rozsah podle soupisu specifikace** (`docs/user-stories/inventory.md`): R-20 (pravidlo pro autory testů), N-3 (výtvarný vkus), N-6 a N-6/AK1 (stabilita samotné sady, ne chování aplikace).
- **Drobné věty specifikace bez číslovaného AK** (nalezeno kritikou 13. 12.): jediný účet majitelky (kap. 3), výchozí telefon na čerstvé databázi (kap. 8), jednotný tvar telefonu na všech obrazovkách (kap. 17; v AK jen US-07/AK5 a US-17/AK28).
- **Modul Oznámení (e-mail, SMS):** aplikace ho nemá, specifikace ho odkládá. Testy doručení e-mailu proto nejsou.
- **Samostatné API testy:** aplikace nemá veřejné REST API, jen serverové akce Next.js. Přímé odeslání požadavků mimo prohlížeč je součástí testů ochrany formulářů (TK-02, TK-03).
- **Prohlížeče:** jen Chromium.

## Rizika a technický dluh

- **Sada zatím neběží v CI.** Workflow pro testy neexistuje (krok D v `docs/plan.md`); na GitHubu se nasazuje jen statický přehled výsledků. Do té doby sada běží jen lokálně a spolehlivost mimo Windows (přihlášení k databázi účtem Windows, příkaz `sc.exe`) není ověřená; příprava databáze se pro Linux runner GitHubu musí upravit.
- **Rozsah je vědomě úplný, ne úsporný.** 861 E2E testů na malý systém je nad rámec rizika: cílem bylo pokrýt každé AK. Velká část kontrol (mřížka časů při přechodu času, parametry ukládání hesla, tvar záznamu auditu, omezení v databázi) by v reálném projektu patřila do rychlejších testů nižší vrstvy (unit, API). Pro běžný provoz jsou proto testy rozdělené do vrstev: rychlá kontrola, jádro na hlavní rizika a celá sada, která běží jednou měsíčně a vždy při zásahu do aplikace (README, oddíl „Kdy které testy běží“; jádro tvoří 148 testů se značkou `@core`).
- **Ojedinělé pády** se zapisují do `docs/one-off-failures.md`; při druhém výskytu stejného testu se pátrá po příčině.
- **Kontrolu dělaly převážně modely AI.** Testy psali subagenti Claude, Codex a Gemini Hydrogen, revidoval Gemini Hydrogen a kritikoval Gemini Neon; Claude výsledky ověřoval skriptem (`check:done`, otisky vstupů) a namátkovým čtením kódu. Revize Hydrogenu z 13. 12. měla 2 mylné nálezy z 10, kritik Neon je odhalil (kontrolní past prošla). Ruční namátková kontrola testů člověkem zatím neproběhla.
- **Zdvojený kód v `support/`, `pages/` a `data/`** (kritika 13. 12., nálezy #4, #5, #6, #8, #9): zámek zápisů 4×, simulace selhání auditu 5×, lokátory detailu rezervace a auditu v 6 až 7 page objectech, hláška „Něco se pokazilo“ v 8 souborech, oprava kódování na 2 místech. Riziko: při změně aplikace se opraví jen část kopií. Vědomě neřešeno v této fázi; kandidát na úklidovou dávku.
- **Jeden worker:** testy sdílí databázi a běží sériově (`workers: 1`), celý běh trvá desítky minut a poroste s počtem testů.

## Jak sada hlídá kvalitu

- Očekávané hodnoty jen z AK a specifikace; když aplikace ukáže něco jiného, je to chyba aplikace, ne nová hodnota do testu.
- Hooky Claude Code: do testů smí jen subagent builder, soudce (skripty, konfigurace, schválení) nesmí měnit žádný agent, `.env` se neotvírá, Stop hook nepustí „hotovo“ bez důkazu.
- Lint testů zakazuje pevná čekání (`waitForTimeout`, `setTimeout`), `expect` musí být v těle testu.
- `retries: 0`; každá dávka tři zelené běhy po sobě; brána pouští nové a změněné testy 10×.
- Uzavření dávky přijme jen záznam běhu, jehož otisk vstupů sedí na aktuální kód.
