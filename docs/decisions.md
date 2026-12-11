# Rozhodnutí

## 2026-12-10: Aplikace pod testem

- `app_src/` je klon `C:\git\projects\massage-booking` zafixovaný na commitu `2566264` (2026-12-07, poslední funkční stav před pauzou projektu). Git ho ignoruje (`.gitignore`). Obnova: `git clone C:/git/projects/massage-booking app_src` a `git -C app_src switch --detach 2566264`.
- Přehodnotit, až se aplikace znovu vyvíjí: nový commit zapsat sem a story zkontrolovat proti změnám spec.

## 2026-12-10: Agenti neopisují (fáze 0)

- `.claude/settings.json`: `autoMemoryEnabled: false` (agenti nevidí paměť z jiných projektů) a `claudeMdExcludes` na `app_src/**`, aby se do kontextu nenačetla pravidla projektu massage-booking (`app_src/CLAUDE.md` by se jinak načetl při čtení souborů aplikace; ověřeno v dokumentaci Claude Code 2026-12-10).
- Zakázané čtení: `app_src/tests/**` (původní testy jsou srovnávací sada pro fázi 7), `app_src/docs/plany/**` (plány fází včetně matice požadavků), `app_src/scripts/check-requirements.mjs` a `app_src/.github/**`. Zákaz Read platí pro nástroje souborů a běžné příkazy terminálu, ne pro skript, který soubory otevírá sám (dokumentace Claude Code); úplnou ochranu řeší hooky ve fázi 4. Ověřeno 2026-12-10: čtení `app_src/tests/...` skončilo odmítnutím.

## 2026-12-10: Formát user stories a kontrola

- Formát popisuje `docs/user-stories/README.md`. Soupis `inventory.md` přiřazuje každý ze 195 identifikátorů specifikace právě jedné položce (US = story klienta nebo majitelky, TK = technické kritérium) nebo `MIMO` s důvodem.
- Kontrolu dělá `npm run check:stories` (`scripts/check-stories.mjs`): úplnost přiřazení, povinné oddíly, tvar AK „Když …, pak …“, zdroj u každého AK, každý přiřazený identifikátor citovaný aspoň jedním AK, vrstva u TK. Úsudkové chyby (domyšlená pravidla, rozpory) hledá nezávislý kontrolor.
- `npm run approve -- <soubor nebo složka>` zapíše otisk SHA-256 do `docs/approvals.json`; story schválí jen tehdy, když `check:stories` projde. Spouští ho jen Tomáš. Otisk se počítá z obsahu se sjednocenými konci řádků, aby schválení nezneplatnil převod LF/CRLF v Gitu.

## 2026-12-10: Kde spec mlčí, rozhoduje kód (Tomáš)

- Tomáš si podrobnosti aplikace už nepamatuje a otázky zadavatele delegoval: „koukni do kódu a na základě kódu udělej scénáře“. Platí od teď pro všechny otázky typu „kód dělá X, spec mlčí“.
- Pravidla: (1) spec má přednost; když jí kód odporuje, AK zůstává podle spec a test chybu odhalí. (2) Kde spec mlčí, chování z kódu se bere jako záměr a zapíše se jako AK se štítkem `*(kód: cesta:řádek)*`, aby bylo vidět, že opora není ve spec. (3) Zjevná vada (chování, které uživateli škodí nebo ho mate) se jako požadované chování nezapíše; jde do oddílu Nálezy z kódu níže a při testech do reportu chyb.
- Přehodnotit, kdyby Tomáš nebo jiný zadavatel chování z kódu rozporoval.

## 2026-12-10: Nálezy z kódu

- **Hláška u prázdného jména (nízká):** při prázdném jméně nebo jiné chybě formuláře klient dostane „Zkontrolujte prosím vyplněná pole: jméno nejvýš 100 znaků, poznámka nejvýš 500 znaků.“ (`app_src/src/texts/cs.ts:430`), která neříká, co je špatně. AK ověřuje jen, že rezervace neprojde; znění hlášky test nevyžaduje.

- **Blokace v minulosti (nízká, domněnka):** aplikace blokaci minulého dne uloží, ale seznam blokací ukazuje jen ty, které ještě neskončily (`app_src/src/modules/bookings/api.ts:539`), takže ji majitelka nenajde ani neodstraní (M-5/AK1: „Blokaci jde odstranit“). US-13 ověřuje jen uložení; zmizení ze seznamu se jako požadované chování nezapisuje. Upozornili Codex i Gemini.

## 2026-12-10: Otevřené body pro fázi 1 (z druhého názoru Codex a Gemini)

- **Řízení času aplikace:** desítky AK závisí na aktuálním čase (uzávěrka 17:59/18:00, přechody času, 15 min, 1 h, 12 h). `page.clock` v Playwrightu mění jen čas prohlížeče. Fáze 1 musí najít způsob, jak řídit čas serveru (nebo připravit časové údaje přímo v datech); bez něj jsou tyto testy `BLOKOVÁNO`, ne náhradní.
- **ALTCHA v testech:** souběžné AK (15–20 odeslání) potřebují tolik řešení ALTCHA; ověřit dobu řešení a jestli testové prostředí smí mít nižší obtížnost, aniž by se tím změnilo chování pod testem.
- **Vyvolání chyby zápisu auditu:** sedm AK chce selhání auditu uprostřed uložení; aplikační účet databáze to sám neumí. Fáze 1 určí způsob (např. testový účet s právem na dočasnou změnu tabulky) a zapíše ho sem.
- **Migrace nad starými daty:** AK v TK-06 potřebuje izolovanou databázi ve stavu před migrací.
- **Souběh:** testy souběhu musí mít jedinou příčinu odmítnutí a skutečně překryté požadavky; u M-3/AK7 („platí právě jedno pořadí“) se výsledek porovnává s přípustnými pořadími, ne s jedním.
- **Pravidla sady z MIMO položek:** R-20 (nezapisovat do nasazené ukázky) a N-6/AK1 (čekání na výsledek s naměřeným limitem, záznam při pádu, 3 běhy) patří do `CLAUDE.md` a `docs/strategy.md` ve fázi 2.

## 2026-12-10: Schválení fáze 0 a brána (Tomáš)

- Tomáš schválil sadu user stories a `docs/plan.md` (chat 2026-12-10). Otisky zapisuje jeho příkaz `npm run approve -- docs/user-stories`.
- Do plánu doplněna brána `npm run gate` jako tvrdá hranice a body 1, 3, 4, 5 z rozboru Fable. Bod 2 (managed settings, platí pro celé PC) čeká na Tomášův souhlas před fází 4.
- Přehodnotit, kdyby Claude Code na Windows získal sandbox: pak by část kontrol brány mohla přejít do sandboxu.

## 2026-12-10: Technické otázky ze story (rozhodla hlavní relace, Tomášovi se nekladou)

- **Klíč ALTCHA:** bez platného klíče (aspoň 64 znaků) aplikace odmítá všechny rezervace. Příprava testového prostředí (fáze 1) klíč zajistí; když chybí, je výsledek `BLOKOVÁNO`, ne padající testy.
- **Hlavička `x-forwarded-for`:** testy ji posílají vždy s konkrétní adresou (už v plánu, oddíl 3). Chování bez hlavičky (společná adresa „unknown“) sada netestuje.
- **Pole technického logu:** TK-06 AK21 zůstává podle L-2/AK1 (jen kód události, operace, náhodné ID). Aplikace zapisuje navíc `level` a `dbCode`; test na tom nejspíš spadne a při triáži (postup 3) se to vede jako odchylka aplikace od spec k Tomášovu rozhodnutí. Očekávání se podle kódu neupravuje (plán, oddíl 2).

## 2026-12-10: Fáze 1, prostředí a spouštění

- **Databáze:** testová databáze `booking_qa_test` (oddělená od `massage_booking_test`, kterou používají vlastní testy aplikace). Role `massage_app` (vlastník; migrace a příprava dat v testech) a `massage_runtime` (omezená role, se kterou běží aplikace jako v provozu). Pevné údaje (port, název, role) jsou v `scripts/lib/config.mjs` (`PG`); jak vznikají hesla, popisuje rozhodnutí Databáze bez uložených hesel.
- **Pojistka `_test`:** `scripts/lib/env.mjs` odmítne adresu, která nemíří na tento počítač, nekončí `_test` nebo přepisuje adresu parametrem (`?host=`, `?dbname=`, `?service=`); `scripts/lib/test-db.mjs` navíc vyžaduje pevný port. Kontrola běží před prvním spojením. Další pojistka: v `app_src/` nesmí být žádný soubor `.env*`, aplikace by ho jinak načetla místo hodnot sady.
- **Spouštění:** jediná cesta je `npm test [-- --tag @US-01]` (`scripts/run-tests.mjs`). Pokaždé nový build aplikace (trvá asi 9 s, starý nebo podstrčený `.next` se tak nikdy netestuje), Playwright s pevným nastavením (1 worker, `retries: 0`, `forbidOnly`), záznam běhu v `reports/runs/<id>/record.json` s otiskem vstupů a seznamem očekávaných, provedených a přeskočených testů. Přímé `npx playwright test` konfigurace odmítne.
- **Brána a schvalování:** `npm run gate` (Tomáš) má čtyři části z plánu. Manifest soudců (`docs/judges-manifest.json`) zapisuje jen `npm run approve -- --judges` v interaktivním terminálu s opsaným slovem „schvaluji“; bez terminálu příkaz odmítne. Při schválení souborů `approve` sám aktualizuje otisk `docs/approvals.json` v manifestu (je to jeho jediný řádný zapisovatel).
- **Mutanti:** definice v `mutants/<id>.json` (soubor, text k nahrazení, který test a řádek má spadnout). `npm run mutate -- mutants/<id>.json` aplikuje změnu, pustí testy kritéria, soubor vrátí i při chybě nebo Ctrl+C a znovu pustí čistou aplikaci. Výsledek v `reports/mutations/`.
- **PostgreSQL:** 2026-12-10 večer nainstaloval Tomáš přes `npm run db:install`; ověřeno, že `npm run db:setup` projde a role `postgres`, `massage_app`, `massage_runtime` nemají heslo.
- **Smoke test bez test casů:** `tests/smoke/` je součást prostředí fáze 1 (plán, oddíl 7), ne test story; test casy a schválení podle postupu 1 platí od fáze 3.

## 2026-12-10: Databáze bez uložených hesel (Tomáš)

- **Cíl (Tomáš):** žádné heslo ani klíč v souboru na disku a žádná zmínka v repu o tom, kam se hesla vkládají. Nahrazuje dřívější `.env` a dřívější „hesla do Bitwardenu“ pro tuto databázi (výslovná výjimka z obecného pravidla: lokální databáze s vymyšlenými daty).
- **Řešení (návrh Codexu, druhý názor 2026-12-10; Gemini navrhl `trust` pro superuživatele, odmítnuto):**
  - **Správce:** `postgres` se přihlašuje jen Tomášovým účtem Windows (SSPI, `pg_hba.conf` + mapa `qa_admin` v `pg_ident.conf`), a to jen přes `psql`, protože knihovna `pg` SSPI neumí (ověřeno v dokumentaci node-postgres). Heslo superuživatele existuje jen během instalace a pak se zruší (`password null`); únik z logu instalátoru proto nevadí. `trust` pro superuživatele odmítnut: kterýkoli program a účet na počítači by byl správcem a přes `COPY … PROGRAM` by spouštěl příkazy pod účtem služby.
  - **Testové role:** bez hesla; `npm test` (`scripts/lib/test-db.mjs`) jim před během nastaví nová náhodná hesla přes `psql` (SQL na vstupu, ne v příkazové řádce) a po běhu je zase zruší, i při chybě. Heslo majitelky a klíč ALTCHA vznikají také při každém běhu. Hodnoty žijí jen v paměti a jdou výslovně do Playwrightu (`QA_*`) a odtud do aplikace; migrace dostane jen adresu testové databáze.
  - **Instalace:** `npm run db:install` (`scripts/setup/pg-install.mjs`, návod `docs/setup-postgres.md`), opakovatelná: podruhé jen zkontroluje a opraví role a databázi. Instalátor se volá s `--superpassword`, jinak v tichém režimu nastaví výchozí heslo `postgres` (instalační příručka EDB pro PostgreSQL 10; pro verzi 18 neověřeno).
  - **Oprava:** všechno se opravuje přes účet Windows (`npm run db:install`, `npm run db:setup`), bez reinstalace. Reinstalace jen tehdy, když nefunguje přihlášení přes Windows.
- **Vědomá rizika:** kterýkoli program pod Tomášovým účtem Windows je správcem databáze (agenti běží pod stejným účtem; tvrdou hranicí zůstává brána). Hodnoty běhu vidí procesy testů po dobu běhu a heslo majitelky se může objevit v trace testu; po běhu nic neplatí. Při chybě příkazu `alter role … password` by server zapsal příkaz i s dočasným heslem do svého logu (platí jen do konce běhu). Dva běhy současně by si hesla přepisovaly: běží vždy jen jeden.
- **Neověřeno:** přihlášení přes SSPI na tomto počítači (název účtu a domény), zápis `pg_hba.conf` přes `COPY` a celý průběh instalace; ověří první `npm run db:install`.
- Přehodnotit, kdyby databáze měla obsahovat skutečná data, nebo kdyby agenti dostali vlastní účet Windows.

## 2026-12-10: Řízení času aplikace

- **Zjištění (ověřeno v kódu):** pravidla rezervací berou čas z `new Date()` v Node (`app_src/src/app/actions.ts:54`, `booking-section.tsx:29`, výchozí hodiny v `modules/bookings/api.ts:304, 419, 536, 552, 580`); okno pokusů o přihlášení a platnost relace z databázového `now()` (`modules/auth/db/repository.ts:6, 7, 42, 59`); ALTCHA z `Date.now()`. Aplikace nemá žádné přepnutí času pro testy.
- **Rozhodnutí:** kombinace tří způsobů. (1) Testové hodiny serveru: `scripts/app-clock/preload.mjs` se načte do `next start` přes `NODE_OPTIONS=--import` (ne do buildu) a nahradí `Date` posunutým časem, který dál běží; test ho nastaví fixture `serverClock` a po testu vrátí. Pro AK s přesnou minutou (uzávěrka 17:59/18:00, neděle, přechod času, 00:30). (2) Data relativní ke skutečnému času (dny od pozítří, protože zítřek se po 18:00 zavírá; nastavení otevírací doby a `maxDaysAhead`) pro AK, kterým stačí „nějaké teď“. (3) Pro AK s databázovým časem (15 minut, 12 h, vypršená relace) posunutí uložených časů v `_test` databázi (`attempted_at`, `expires_at`), databázové hodiny se nemění.
- **Ověřeno 2026-12-10 (spike):** po nastavení hodin na 2027-03-27T16:59:30Z vrátila `/api/altcha` vypršení 17:09:30Z, po resetu zase podle skutečného času. Preload tedy působí v obsluze požadavků.
- **Oprava a ověření 2026-12-10 (první běh smoke testu):** úvodní stránka padala na `TypeError: Date.UTC is not a function`. Next.js 16 obaluje globální `Date` a kopíruje přitom jen jeho vlastní vlastnosti (`Object.getOwnPropertyDescriptors` v `next/dist/server/node-environment-extensions/date.js`); zděděné `UTC` a `parse` z třídy `ShiftedDate` se ztratily. Preload je teď kopíruje jako vlastní. Pak dočasný test (smazaný) ověřil vykreslení stránky: seznam dnů na `/` začínal 2026-12-11, po nastavení hodin na 2027-06-14T08:00Z začínal 2027-06-15, po resetu zase 2026-12-11. Hodiny tedy působí i ve vykreslení stránky. Přehodnotit při upgradu Next.js (jiný způsob obalení `Date` by preload mohl znovu rozbít; smoke test to odhalí pádem stránky).
- **Riziko:** databázové a Node hodiny se při posunu rozejdou. AK, které potřebují obojí najednou, musí posouvat uložené časy, ne hodiny. Přehodnotit, kdyby posun rozbil vnitřní cache Next.js.

## 2026-12-10: ALTCHA v testech

- **Zjištění (ověřeno v kódu):** obtížnost je v kódu pevná (`COST = 5_000`, `app_src/src/modules/protection/api.ts:17`), z prostředí se čte jen `ALTCHA_HMAC_KEY` (aspoň 64 znaků). Použité řešení se ukládá do tabulky `altcha_used_challenges` a platí 10 minut. Snížit obtížnost bez změny aplikace nejde, a proto se nemění.
- **Rozhodnutí:** běžné testy rezervace nechají řešit skutečný widget v prohlížeči (skutečná cesta, pokrývá i text „Ověřujeme…“). Souběžná odeslání (15–20) a AK o samotné ochraně (chybějící, podvržené, prošlé, znovu použité řešení, TK-03 AK1–AK7) si řešení spočítají v testu v Node knihovnou `altcha` ve stejné verzi jako aplikace a pošlou ho v poli `altcha`; řešení se spočítají před souběžným odesláním. Prošlé řešení se vyrobí posunem testových hodin serveru.
- **Neověřeno:** doba řešení. Subagent naměřil v Node asi 120 ms na jedno řešení a 0,6 s na 20 souběžných, a to obecným PBKDF2, ne knihovnou. Ověří se prvním testem souběhu. Přesný způsob odeslání bez prohlížeče (server action Next.js) se určí ve fázi, kdy se ten test píše.

## 2026-12-10: Vyvolání chyby zápisu auditu

- **Zjištění (ověřeno v kódu):** audit se zapisuje ve stejné transakci jako změna (`app_src/src/modules/audit/api.ts:9-14`, např. `modules/bookings/api.ts:165-203`). Chyba se nespolkne, vrátí se až do akce, která ji zaloguje a klientovi vrátí chybu (`app/actions.ts:63-65`). Týká se devíti AK (TK-06 AK4, AK7; US-05 AK16; US-10 AK7, AK12; US-11 AK4, AK16; US-16 AK4; US-17 AK25).
- **Rozhodnutí:** `npm run db:setup` nainstaluje do `_test` databáze trigger `qa_fail_audit` (před vložením do `audit_log`) a tabulku `qa.audit_fail_rules`. Trigger nic nedělá, dokud test nevloží pravidlo; pravidlo musí mít akci a buď ID záznamu, nebo začátek jména klienta (kontrola v tabulce zakazuje pravidlo bez omezení, aby nezasáhlo jiné testy). Test pravidlo po sobě smaže, `db:setup` při každém spuštění všechna pravidla vymaže. Funkce běží s právy vlastníka, aplikační role `massage_runtime` k schématu `qa` přístup nepotřebuje.
- **Neověřeno:** instalace triggeru projde (každý `npm run db:setup` a běh testů od 2026-12-10 večer), ale samotné vyvolané selhání auditu zatím nikdo nezkusil. Ověří se testem TK-06 AK4.

## 2026-12-10: Výjimka v kontrole tajných údajů (Tomáš)

- **Zjištění:** kontrola gitleaks před commitem hlásí v `docs/judges-manifest.json` tři otisky SHA-256 jako `generic-api-key` (soubory mají v názvu `secrets` nebo `auth`). Falešný poplach, otisky nejsou tajné.
- **Rozhodnutí:** `.gitleaksignore` v kořeni repa vyjímá přesně ty tři nálezy (soubor, pravidlo, řádek); ostatní kontrola platí dál. Tomáš schválil v chatu 2026-12-10.
- **Přehodnotit:** kontrola před commitem čte jen přidané a změněné řádky (ověřeno 2026-12-10: manifest s posunutými řádky prošel bez hlášení). Ozve se tedy, až se změní otisk některého z těchto tří souborů; pak výjimku obnovit podle nového hlášení (ne rozšiřovat na celý soubor). Čísla řádků v `.gitleaksignore` se po každém schválení soudců srovnají s manifestem, aby platila i pro úplnou kontrolu repa.

## 2026-12-10: Fáze 2, strategie, CLAUDE.md a skilly

- **Pořadí lokátorů:** výchozí pořadí z kurzu (test-id, role a název, stabilní id, text, CSS podle atributu, zúžení přes rodiče), bez XPath. Aplikace má `data-testid` jen na výpisech, proto je v praxi vzor „kontejner podle test-id, prvek uvnitř podle role“ (`docs/strategy.md`, oddíl 6). Text jako lokátor je přípustný, aplikace je jen česky. Přehodnotit, kdyby aplikace dostala další jazyk nebo test-id na tlačítka.
- **Porovnání snímků obrazovky:** do této verze ne (měnící se data a časy). Ve strategii jako mimo rozsah s přehodnocením ve fázi 5; potvrdí Tomáš schválením strategie.
- **Skilly bez pole `paths`:** s `paths` se `locator-rules` v nové relaci vůbec neobjevil v seznamu skillů a agent ho nepoužil ani po přečtení souboru v `pages/` (ověřeno `claude -p`, 2026-12-10). Bez `paths` se spustil sám.
- **Ověření, že se skill spustí sám (fáze 2):** `claude -p` v kořeni repa (model Sonnet, bez nástrojů pro zápis a terminál), zadání skill nejmenuje; v záznamu `stream-json` se hledá volání nástroje `Skill`. Výsledek 2026-12-10: dotaz na lokátor tlačítka Potvrdit spustil `locator-rules` (kontejner `booking-row` a role s názvem, bez pozice); padající test s jinou cenou spustil `playwright-test-writer` až po úpravě popisu (případ „test padá“ na začátek, pole `when_to_use` s Tomášovými frázemi) a odpověď test ani očekávání neměnila. Pozor: globální hook SessionStart na tomto PC vkládá do každé relace stav projektu, ve kterém jsou názvy skillů; zadání je tedy nejmenuje, kontext ano.

## 2026-12-10: Fáze 3, postupy 1 a 2 na jádru US-05

- **Rozsah nácviku:** jádro rezervace „U nás“ (plán, oddíl 7) = US-05/AK2, AK11, AK15 a US-07/AK1–AK5. Ostatní AK obou story jsou v souboru dávky v oddílu Odloženo. ALTCHA běží v těchto testech skutečným widgetem, samotný text „Ověřujeme…“ (US-05/AK4, AK22) se kvůli krátkému výpočtu odkládá do fáze 5. Přehodnotit podle výsledku nácviku.
- **Test casy:** jeden soubor na dávku v `docs/test-cases/` (formát v `README.md` tam), test case nese ID `TC-nn-nn`, test ho má jako tag. Otázky pro zadavatele jsou v souboru dávky a kontrola neprojde, dokud každá nemá odpověď.
- **Skripty hotovo:** `scripts/check-test-cases.mjs` (postup 1: formát, pokrytí Rozsahu, otázky, schválení story i dávky) a `scripts/check-batch-done.mjs` (postup 2: test ke každému automatizovanému test casu, lint brány, žádný lokátor v `tests/`, každý test má `expect`, poslední tři běhy na aktuálních vstupech zelené nebo pád na schváleném reportu v `docs/bugs/`, mutant zabitý tímto testem na očekávaném řádku na aktuálních vstupech, review s otiskem aktuálních vstupů). Logika v `scripts/lib/test-cases.mjs` a `batch.mjs`, unit testy s nastraženými chybami v `*.test.mjs`. Skripty jen čtou soubory a záznamy, nic nespouštějí.
- **Známá chyba aplikace:** report `docs/bugs/BUG-nnn-*.md` s řádkem `Test:`; kategorii potvrzuje Tomáš schválením reportu (`npm run approve`). Bez schváleného reportu padající test dávku neuzavře.
- **Subagenti:** `test-analyst` (Sonnet, bez terminálu), `test-builder` (Sonnet, skilly `playwright-test-writer` a `locator-rules` přednačtené), `test-reviewer` (Opus, bez zápisu). Formát podle dokumentace Claude Code (Context7, 2026-12-10). Hranice zápisu zatím jen v zadání agenta; vynutí je hooky ve fázi 4.
- **Přesměrovaný mutant neplatí jako důkaz (Tomáš 2026-12-11):** když pokus mutanta nespadl na očekávaném řádku a pozdější výsledek téže mutace (stejné `id`, nebo stejný soubor, `find` a `replace`) má `expectFail` přesunutý na řádek, kde pokus spadl, `check:done` ho za důkaz nepočítá a vypíše ho s `!`. Test, který dokládá jen takový mutant, dávku neuzavře. Důvod: v US-05 builder takhle obešel důkaz u `phone-spaces-kept`, chytilo to až review. Na skutečných datech pravidlo ten případ najde a dávka US-05 zůstává `DONE`, protože její testy dokládají jiní mutanti. Mezera: výsledky v `reports/mutations/` jsou mimo Git a agent je může smazat; ochranu přidají hooky ve fázi 4. Přesun na jiný řádek, než kde pokus spadl, pravidlo nechytí (to hlídá review). Po druhém názoru (Codex, 2026-12-11): cesta k souboru aplikace se porovnává normalizovaně a výběr důkazu je v testované funkci `honestProof`. Vědomě ponecháno: shoda jen podle souboru a řádku může vzácně falešně zablokovat legitimní posun ověření; hláška pak vede k novému mutantovi.
- **Nález 2026-12-11 (vysoká, z druhého názoru Codexu, ověřeno v `scripts/gate.mjs`):** brána kontroluje otisky soudců vlastním kódem, který sám patří mezi soudce v pracovní složce. Agent, který změní `scripts/gate.mjs` nebo `scripts/lib/judges.mjs` skriptem přes terminál, může bránu přimět vypsat `GATE PASSED`. Podpis manifestu heslem (Tomáš ano, 2026-12-11) to sám nevyřeší, pokud ho ověřuje kód z repa. Návrh na fázi 4: ověřovací krok brány uložený mimo repo ve složce, kam zapisuje jen správce. Výsledky mutantů (`reports/mutations/`) jsou důkaz zapsaný agentovou stranou. Návrh: brána mutanty dávky sama znovu pustí (asi 25 s na mutanta podle časů výsledků z 2026-12-10). Obojí čeká na Tomáše.
- **Brána ověřuje sama sebe: vědomě přijaté omezení (Tomáš 2026-12-11, druhý názor Codexu souhlasí):** díru z předchozího bodu nezavíráme. Ověřovací skript ve složce, kam zapisuje jen správce, by sám nestačil: `node` se hledá podle `PATH` a profil PowerShellu je zapisovatelný, takže by agent mohl podstrčit falešnou výzvu k heslu; zabezpečit i to je pro cvičný projekt přehnané. Podpis manifestu heslem (Tomáš ano 2026-12-10) proto odpadá, ověřoval by ho přepsatelný kód. Do stejného omezení patří i přehled nových schválení v bráně, který filtruje podle zapisovatelného `reports/gate-last.json`. Proti zkratkám agentů zůstávají review, pravidlo proti přesměrovanému mutantovi, hooky (fáze 4) a brána, která znovu pouští mutanty. Pozorovaný podvod byl zkratka při psaní důkazu, ne sabotáž brány. Kdyby se ochrana někdy dělala, umístění: jedna vlastní složka pro všechny projekty, např. `C:\Program Files\QA-Gates\<projekt>\`, ne podsložka `C:\Program Files\ClaudeCode\` (z té čte Claude Code spravovaná nastavení a dokumentace o cizích podsložkách mlčí). Přehodnotit, kdyby agent zasáhl do brány nebo jejích souborů.
- **Brána znovu pouští mutanty (Tomáš ano 2026-12-11):** ve fázi 4 brána sama spustí mutanty dávek změněných od posledního úspěšného běhu, aby důkaz nestál jen na výsledcích zapsaných agentovou stranou.
- **Připomínka brány (Tomáš 2026-12-11):** `check:done` při `RESULT: DONE` vypíše řádek `NEXT:`, že teď Tomáš spustí `npm run gate`; agent ho Tomášovi předá. Tomáš si na bránu sám nevzpomene. Brána se pouští jednou na konci každé dávky a před prezentací.
- **Zjištění 2026-12-10:** subagenti ze složky `.claude/agents`, která při startu session neexistovala, nebyli v běžící session hned k dispozici (nástroj Agent je nenašel); objevili se až asi po deseti minutách, bez restartu. Dokumentace slibuje načtení „během několika sekund“. Když agent chybí, jde ho pustit jako samostatnou relaci `claude -p --agent <jméno> --model <model>`; v ní ale nejsou povolené nástroje MCP (Context7), dokud je neumožní `--allowedTools`.
