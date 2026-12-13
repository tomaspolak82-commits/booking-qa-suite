# Test casy: Úložiště auditu a technický log

Story: TK-06

## Rozsah

- TK-06/AK16
- TK-06/AK17
- TK-06/AK18
- TK-06/AK19
- TK-06/AK20
- TK-06/AK21
- TK-06/AK22
- TK-06/AK23

## Odloženo

- TK-06/AK1: první dávka TK-06, `docs/test-cases/TK-06-zapis-a-obsah-auditu.md` (TC-06-61)
- TK-06/AK2: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (TC-10-01 a TC-10-02)
- TK-06/AK3: první dávka TK-06, `docs/test-cases/TK-06-zapis-a-obsah-auditu.md` (TC-06-63 a TC-06-64)
- TK-06/AK4: pokryté v dávce `docs/test-cases/US-05-odolnost-odeslani.md` (TC-05-32)
- TK-06/AK5: první dávka TK-06, `docs/test-cases/TK-06-zapis-a-obsah-auditu.md` (TC-06-67 až TC-06-72)
- TK-06/AK6: první dávka TK-06, `docs/test-cases/TK-06-zapis-a-obsah-auditu.md` (TC-06-73)
- TK-06/AK7: první dávka TK-06, `docs/test-cases/TK-06-zapis-a-obsah-auditu.md` (TC-06-74 a TC-06-75)
- TK-06/AK8: první dávka TK-06, `docs/test-cases/TK-06-zapis-a-obsah-auditu.md` (TC-06-62)
- TK-06/AK9: první dávka TK-06, `docs/test-cases/TK-06-zapis-a-obsah-auditu.md` (TC-06-71)
- TK-06/AK10: první dávka TK-06, `docs/test-cases/TK-06-zapis-a-obsah-auditu.md` (TC-06-62 a TC-06-65)
- TK-06/AK11: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md` (TC-12-01)
- TK-06/AK12: první dávka TK-06, `docs/test-cases/TK-06-zapis-a-obsah-auditu.md` (TC-06-66)
- TK-06/AK13: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md` (TC-11-08)
- TK-06/AK14: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md` (TC-11-31)
- TK-06/AK15: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md` (TC-12-30 a TC-12-31)

Čitelný výpis auditu, stránkování, filtry a viditelná hranice 50 a 51 záznamů na stránce patří do US-18. Uložení technického logu u hostingu je provoz, mimo sadu testů.

## Otázky pro zadavatele

Žádné.

## TC-06-81: Pod účtem aplikace jde záznam v auditu číst a přidávat, ale ne měnit ani mazat

- **AK:** TK-06/AK16
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** V auditu je záznam s jedinečným označením, který tam vložil test. Zkouší se pod účtem, pod kterým běží aplikace, ne pod vlastníkem databáze.
- **Kroky:**
  1. Test vloží do auditu vlastní záznam a zapíše si jeho hodnoty.
  2. Test se přepne na účet aplikace, přečte svůj záznam a zkusí přidat další (přidání nechá vrátit zpět).
  3. Test se pod účtem aplikace pokusí svůj záznam změnit, na hodnotu, která je jinak platná.
  4. Test se pod účtem aplikace pokusí svůj záznam smazat.
  5. Test se podívá do databáze na svůj záznam.
- **Očekávaný výsledek:** Čtení a přidání projdou. Změna i smazání skončí chybou databáze, že účet na to nemá právo. Záznam zůstane přesně takový, jaký byl.
- **Důkaz:** Databáze: v kroku 2 čtení vrátí záznam a přidání projde; v krocích 3 a 4 databáze vrátí chybu o chybějícím právu; v kroku 5 je záznam stále jeden a všechna jeho pole jsou stejná jako v kroku 1.

## TC-06-82: Migrace vyčistí starý záznam rezervace od osobních údajů

- **AK:** TK-06/AK17
- **Typ:** pozitivní
- **Vrstva:** databáze
- **Předpoklady:** Test má samostatnou databázi ve stavu těsně před migrací, která čistí osobní údaje z auditu. Hlavní testovací databáze se nemění. Ve staré databázi jsou dva záznamy rezervace s osobními údaji klienta (jméno, telefon, adresa, poznámka): záznam o vytvoření bez stavu před a záznam o změně se stavem před i po. K nim je kontrolní záznam o změně služby, který s rezervacemi nesouvisí.
- **Kroky:**
  1. Test založí samostatnou databázi ve stavu před migrací.
  2. Test do ní vloží oba staré záznamy rezervace a kontrolní záznam služby.
  3. Test spustí zbývající migrace.
  4. Test přečte všechny tři záznamy.
  5. Test samostatnou databázi smaže.
- **Očekávaný výsledek:** Migrace proběhne bez chyby. Oba staré záznamy rezervace po ní neobsahují jméno, telefon, adresu ani poznámku klienta. Ostatní údaje v nich zůstanou (stav, služba, čas, místo). Kontrolní záznam služby je beze změny.
- **Důkaz:** Databáze: v kroku 4 oba záznamy rezervace přečtené celé jako text neobsahují žádnou ze čtyř hodnot; stav, služba, čas a místo jsou stejné jako v kroku 2; kontrolní záznam je stejný jako v kroku 2.

## TC-06-83: Každá akce, kterou aplikace zapisuje do auditu, má český text pro výpis

- **AK:** TK-06/AK18
- **Typ:** pozitivní
- **Vrstva:** kód
- **Předpoklady:** Žádné. Kontroluje se kód aplikace, ne běžící aplikace.
- **Kroky:**
  1. Vezme se úplný seznam akcí, které aplikace smí zapsat do auditu.
  2. U každé akce se najde její český text pro výpis.
  3. Ověří se, že žádná akce nemá text prázdný ani jen svůj kód.
  4. Ověří se, že kontrola selže, když se k seznamu přidá nová akce bez textu.
- **Očekávaný výsledek:** Každá akce má neprázdný český text. Nová akce bez textu kontrolu shodí. Dnes chybějící text hlídá jen překladač typů; prázdný text nebo text shodný s kódem akce nic nezachytí, to je případný nález v aplikaci.
- **Důkaz:** Seznam akcí a jejich textů ze zdrojového kódu; u kroku 4 výsledek kontroly nad seznamem s nastraženou akcí bez textu.

## TC-06-84: Tabulka auditu má index podle data a index podle typu

- **AK:** TK-06/AK19, TK-06/AK20
- **Typ:** pozitivní
- **Vrstva:** databáze
- **Předpoklady:** Žádné.
- **Kroky:**
  1. Test se zeptá databáze na všechny indexy tabulky auditu.
  2. Test u každého indexu zjistí, podle jakého sloupce je v první řadě seřazený.
- **Očekávaný výsledek:** Existuje index podle data záznamu a existuje index podle typu záznamu.
- **Důkaz:** Databáze: výpis indexů tabulky auditu s jejich prvním sloupcem; aspoň jeden index má první sloupec datum záznamu a aspoň jeden má první sloupec typ záznamu.

## TC-06-85: První stránka výpisu auditu čte z databáze nejvýš 51 řádků

- **AK:** TK-06/AK21
- **Typ:** hraniční
- **Vrstva:** kód
- **Předpoklady:** Žádné. Kontroluje se kód aplikace. Počet řádků z databáze se za běhu neměří, proto se ověřuje v kódu; viditelnou hranici 50 a 51 záznamů zkouší US-18.
- **Kroky:**
  1. Najde se, kolik záznamů se ukazuje na jedné stránce výpisu.
  2. Najde se, kolik řádků žádá o první stránku dotaz do databáze.
  3. Ověří se, že počet řádků omezuje samotný dotaz, ne až program po načtení všech záznamů.
- **Očekávaný výsledek:** Stránka ukazuje 50 záznamů a dotaz žádá nejvýš 51 řádků: padesát se ukáže a jeden navíc jen zjistí, že existuje další stránka.
- **Důkaz:** Místo v kódu, kde se určuje velikost stránky a limit dotazu, a místo, kde se limit předá databázi.

## TC-06-86: Chyba s nastraženým jménem, telefonem, heslem, tokenem a adresou databáze nezanechá v technickém logu nic z toho

- **AK:** TK-06/AK22
- **Typ:** negativní
- **Vrstva:** kód
- **Předpoklady:** Test má chybu, do jejíž zprávy je nastražené jedinečné jméno, telefon, heslo, token a adresa databáze (včetně hesla v adrese).
- **Kroky:**
  1. Do technického logu se zapíše tato chyba.
  2. Zachytí se řádek, který by šel do logu.
  3. Řádek se přečte jako text a rozdělí se na pole.
- **Očekávaný výsledek:** Řádek obsahuje jen povolená pole: kód události, operaci a náhodné ID. Žádná z pěti nastražených hodnot v něm není, ani částí. Aplikace dnes zapisuje navíc pole `level` a `dbCode`; test na tom spadne a vede se jako odchylka aplikace od specifikace, o které rozhodne Tomáš (viz Pro automatizaci).
- **Důkaz:** Řádek technického logu jako text a seznam jeho polí; porovnání s pěti nastraženými hodnotami.

## TC-06-87: Neočekávaná chyba serveru zanechá v technickém logu záznam jen s povolenými poli

- **AK:** TK-06/AK23
- **Typ:** pozitivní
- **Vrstva:** API
- **Předpoklady:** Test připraví, že zápis auditu při ukládání rezervace selže (stejně jako v TC-05-32). Klient má jedinečné jméno a telefon. Test umí číst řádky, které server zapsal na chybový výstup (technický log).
- **Kroky:**
  1. Test připraví selhání zápisu auditu pro rezervaci klienta a poznamená si, kde technický log právě končí.
  2. Test odešle serveru platnou rezervaci klienta.
  3. Test přečte odpověď serveru.
  4. Test přečte řádky technického logu, které přibyly od kroku 1.
  5. Test selhání odstraní.
- **Očekávaný výsledek:** Server odpoví chybou s kódem `UNEXPECTED` (v prohlížeči by klient viděl „Něco se pokazilo. Zkuste to prosím znovu.“) a nic neuloží. Odpověď neobsahuje zprávu databáze. V technickém logu vznikne jediný záznam o této chybě a obsahuje jen povolená pole: kód události, operaci a náhodné ID. Aplikace dnes zapisuje navíc pole `level` a `dbCode`; test na tom spadne a vede se jako odchylka aplikace od specifikace, o které rozhodne Tomáš (viz Pro automatizaci).
- **Důkaz:** Odpověď serveru (obecná chyba bez zprávy databáze). Řádky technického logu z kroku 4: právě jeden záznam o této chybě, jeho text a seznam polí; v žádném z nových řádků není jméno ani telefon klienta ani zpráva databáze.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují. Čísla test casů jsou od 81, protože TC-06-01 až 40 patří US-06 a TC-06-61 až 75 první dávce TK-06.

### Společné

- **Co z těchto test casů jde spustit v prohlížeči a co ne.** TC-06-81, 82 a 84 jsou dotazy do databáze. TC-06-83, 85 a 86 jsou kontroly kódu (vrstva `kód`, vedou se zvlášť podle `docs/strategy.md`, oddíl 5). TC-06-87 ověřuje odpověď serveru a skutečný řádek technického logu za běhu (čtení logu přidala údržba soudců, viz TC-06-87). TC-06-86 zůstává kontrolou kódu: nastraženou chybu do `logError` za běhu podstrčit nejde.
- **Databázová role.** Podle Společných zásad `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md` (bod Databáze a role) má test jen spojení vlastníka (`massage_app`). Účet aplikace se zkouší tak, že se na spojení vlastníka otevře transakce a příkazem `SET LOCAL ROLE massage_runtime` se přepne. Smí to, protože vlastník je členem role (`grant massage_runtime to massage_app`, `scripts/setup/pg-install.mjs:107`). Práva role jsou v `app_src/scripts/db/runtime-grants.sql` (řádek 13: `GRANT SELECT, INSERT ON audit_log`).
- **Čtení audit_log.** Audit se po testech neuklízí; test porovnává jen své řádky (jedinečný `entity_id`) a smaže je po sobě jako vlastník, i při pádu.

### TC-06-81

- Řádek vloží vlastník, platný vzhledem k omezením tabulky: např. `action = 'contact.updated'`, `actor = 'client'`, `entity_id` jedinečný text (`audit_log.entity_id` je text), `before` a `after` malé JSON objekty (`{"phone":"a"}`, `{"phone":"b"}`). Pro `contact.updated` omezení hodnot z `modules/audit/db/schema.ts` neplatí.
- Změna v kroku 3 je `update audit_log set actor = 'owner' where entity_id = <jedinečný>`; `owner` je povolená hodnota (omezení `audit_log_actor_known`), takže odmítnutí nemůže přijít z omezení tabulky. Smazání v kroku 4 je `delete from audit_log where entity_id = <jedinečný>`.
- Očekávané odmítnutí je chyba PostgreSQL s kódem `42501` (`insufficient_privilege`, chybějící právo k tabulce). Kód 42501 je z mé znalosti PostgreSQL a uvádí ho i TK-04 (TC-04-73) jako odlišení od chyby omezení; v dokumentaci přes Context7 jsem tabulku kódů (Příloha A) našel jen jako úvod, konkrétní řádek ne. Builder ho ověří při prvním běhu. AK říká jen „odmítne chybou“, kód je navíc, aby odmítnutí bylo opravdu kvůli právům (štítek `kód`).
- Každý pokus je ve vlastní transakci (po chybě je transakce v PostgreSQL nepoužitelná), vždy zrušená (`ROLLBACK`) a spojení se ukončí v `finally`, i když krok mezi tím spadne (jinak by otevřená transakce držela zámek a úklid by čekal). Chyba se zachytí bez `catch` v testu (lint `scripts/lib/lint-tests.mjs`): `expect(...).rejects` s kontrolou `code`, nebo pomocná funkce v `support/` s `try`/`finally`.
- Kontrola, že se přepnutí povedlo: `select current_user` vrátí `massage_runtime`. Když přepnutí databáze odmítne, je výsledek `BLOKOVÁNO: role massage_runtime není pro vlastníka dostupná`.
- Krok 2: `select` vlastního řádku projde; `insert` platného řádku (stejná pole jako výše, jiný jedinečný `entity_id`) projde a transakce se vrátí zpět. Slouží jako kontrola, že účet aplikace přidávat smí a odmítnutí v krocích 3 a 4 je cílené. Do `audit_log` se při vložení spustí spouštěč `qa_fail_audit` (`scripts/lib/test-db.mjs:139-163`), který bez pravidla nic nedělá.
- Krok 5: řádek čte vlastník; porovnat všechna pole (`id`, `occurred_at`, `action`, `actor`, `entity_id`, `before`, `after`) se stavem z kroku 1.

### TC-06-82

- **Vedlejší databáze (údržba soudců 2026-12-12, commit 9f03f07; `docs/decisions.md`, oddíl „Doplněk soudců běhu hned po bráně“).** Migrace, která čistí osobní údaje, je `0014_phase6-audit-personal-data` (`UPDATE "audit_log" SET "before" = "before" - array['customerName','customerPhone','customerAddress','note'], "after" = … WHERE "action" like 'booking.%'`). Služba `scripts/run-services/side-db.mjs` běží spolu se sadou a test ji volá přes adresu z volby `sideDatabaseServiceUrl`: krok 1 `POST …/reset` s tělem `{"upTo": "0013_phase6-cancel-source-version"}` (založí `booking_qa_side_test` a pustí skutečné migrace aplikace do tohoto tagu), krok 3 `POST …/migrate` (zbývající migrace přes `app_src/scripts/db/migrate.mjs` i s právy role), krok 5 `POST …/drop`. Staré řádky vkládá a čte test přímo přes adresu z volby `sideDatabaseUrl` (role vlastníka). Volby jsou deklarované jen v konfiguraci; test je dostane po deklaraci v `support/fixtures.ts` jako `['', { option: true, scope: 'worker' }]` (napíše builder). Když služba nebo volba chybí nebo `reset` skončí chybou, je výsledek `BLOKOVÁNO` s příčinou, ne pád. Údržba stav po `reset` a po `migrate` ověřila naostro (14 migrací, po `migrate` 20, osobní klíče pryč, kontrolní řádek beze změny). Doba `reset` + `migrate` + `drop` naměřená 2026-12-13 je 0,8 až 1,1 s (`docs/agents/out/TK-06-builder.md`), test se vejde do výchozích 30 s (`playwright.config.ts:68`). Vlastní `test.setTimeout` test nemá: kontrola testů sady ho zakazuje (časové limity jen v `playwright.config.ts`). Původní požadavek na delší limit padá (Claude 2026-12-13).
- **Staré řádky.** Vkládají se do vedlejší databáze (stav po 0013 nemá omezení `audit_log_booking_*`, vloží se i klíče `customerName`, `customerPhone`, `customerAddress`, `note`). Záznam o vytvoření: `action = 'booking.created'`, `actor = 'client'`, `before` SQL `NULL`, `after` `{"status":"pending","serviceId":"<uuid>","startsAt":"<ISO>","location":"studio","customerName":…,"customerPhone":…,"customerAddress":…,"note":…}`. Záznam o změně: `action = 'booking.cancelled'` (nebo `booking.confirmed`), `before` i `after` s týmiž čtyřmi klíči. Tvar starých záznamů z fáze 5 aplikace tu není (kód z tohoto commitu starší tvar nezapisuje), proto jsou klíče ty, které migrace sama jmenuje; skutečný tvar z provozu je neověřený. Kontrolní řádek: `action = 'service.updated'` s klíčem `name` v `before` i `after` (migrace se ho nesmí dotknout, `WHERE action like 'booking.%'`).
- **Očekávané po migraci** (z AK a ze spec M-11/AK2): oba záznamy rezervace bez čtyř hodnot v celém textu; ostatní klíče (`status`, `serviceId`, `startsAt`, `location`) zůstanou; `before` u záznamu o vytvoření dál `NULL`. Migrace `0016_phase6-audit-booking-keys` po vyčištění ověří, že záznamy rezervace mají jen známé klíče; staré řádky s dalšími klíči by ji shodily (to je důvod, proč se vkládají jen klíče uvedené výše).
- Úklid: test zavolá `POST …/drop` i při pádu (teardown); běh navíc vedlejší databázi smaže před začátkem a na konci, i po pádu (`scripts/lib/test-db.mjs`).

### TC-06-83

- Místa: seznam akcí `AUDIT_ACTIONS` v `app_src/src/modules/audit/contracts.ts:5-29` (22 akcí), texty `texts.audit.actions` v `app_src/src/texts/cs.ts:304-327`, napojení `ACTION_TEXTS: Record<AuditAction, string>` v `app_src/src/app/sprava/audit/audit-text.ts:8`. Stejný seznam akcí hlídá i omezení tabulky `audit_log_action_known` (`modules/audit/db/schema.ts:57`, migrace 0019).
- Dnes tuto kontrolu dělá už překladač: `ACTION_TEXTS` má typ `Record<AuditAction, string>`, takže chybějící text je chyba typů, a `next build` typy kontroluje (v `app_src/next.config.ts` není `typescript.ignoreBuildErrors`; dokumentace Next.js, Context7: build při chybě typů selže). `npm test` aplikaci staví pokaždé, takže chybějící text by shodil celý běh sady jako chybu sestavení, ne jako test tohoto test casu. Neověřeno během (nic jsem nespouštěl).
- Možná cesta (rozhodnou soudci): skript brány, který přes strom syntaxe (`@babel/parser` je v sadě od TK-02 AK5) porovná klíče seznamu akcí a klíče `texts.audit.actions` a zkusí nastraženou akci bez textu (krok 4). Bez ní zůstává TC-06-83 kontrolou v kódu a v reportu pokrytí jako `kód`.
- Čeština textu se kontroluje jen tím, že text není prázdný ani rovný kódu akce; jazyk (diakritika) patří do TK-08.

### TC-06-84

- Dotaz do katalogu pro tabulku `audit_log` (např. `pg_index` spojený s `pg_attribute` přes `indrelid = 'audit_log'::regclass` a první sloupec `indkey[0]`, jen indexy bez výrazu (`indkey[0] <> 0`) a bez podmínky (`indpred is null`)); alternativně `pg_indexes.indexdef`. Význam sloupců podle dokumentace PostgreSQL (Context7: `pg_index.indkey`, `pg_indexes`).
- Očekává se první sloupec `occurred_at` (AK19) a první sloupec `action` (AK20). Index podle typu je v aplikaci složený (`action`, `occurred_at`; `audit_log_action_occurred_at_idx`, migrace 0015, kód): vícesloupcový index B-tree lze použít pro podmínku na jeho první sloupec (dokumentace PostgreSQL, vícesloupcové indexy, Context7), takže AK20 splňuje. Test nezávisí na názvech indexů ani na tom, zda je index složený.
- Žádná data se neukládají a nic se neuklízí.

### TC-06-85

- Místa: velikost stránky `AUDIT_PAGE_SIZE = 50` (`modules/audit/contracts.ts:42`), `limit: AUDIT_PAGE_SIZE + 1` v `modules/audit/api.ts:43`, `.limit(query.limit)` v `modules/audit/db/repository.ts:28`, rozdělení řádků `rows.slice(0, AUDIT_PAGE_SIZE)` a `hasNext` v `api.ts:45`.
- **Proč vrstva jen `kód`, ne i `databáze`** (story ji uvádí): počet řádků, které dotaz vrátil, zvenku nejde změřit. Odpověď stránky (50 řádků a odkaz na starší záznamy při 200 záznamech) vznikne stejně, i kdyby aplikace načetla všech 200 a ořízla je. `pg_stat_statements` v testovací databázi nebude (rozšíření chce nastavení serveru; neověřeno, nic jsem nespouštěl). Viditelnou hranici 50 a 51 záznamů na stránce zkouší US-18 (AK9, AK10).
- Možná cesta (rozhodnou soudci): kontrola brány jako u TC-06-83, která porovná konstantu, `+ 1` a předání limitu do dotazu.

### TC-06-86

- Místo: `app_src/src/shared/log.ts:14-18` (`logError(event, operation, error?)`). Funkce zprávu chyby nikdy nepřijímá do výstupu; z chyby bere jen pětiznakový kód SQLSTATE (`databaseErrorCode`, řádky 21-28), jinak `none`. Výstup je `console.error(JSON.stringify({ level, event, operation, dbCode, id }))`.
- **Odchylka od AK (rozhodnuto 2026-12-10, `docs/decisions.md`, „Pole technického logu“):** AK a spec L-2/AK1 povolují jen kód události, operaci a náhodné ID. Aplikace zapisuje navíc `level` a `dbCode`. Očekávání se podle kódu neupravuje: test porovná seznam polí s těmito třemi a na odchylce spadne; vede se jako odchylka aplikace od spec k Tomášovu rozhodnutí. Do té doby je to nález, ne chyba testu.
- Jak jde kontrolu pustit jako běh (není nutné, vrstva zůstává `kód`): `log.ts` importuje jen `node:crypto`, takže by ho test mohl importovat přímo z `app_src` a zachytit `console.error` (lint zakazuje `process`, ne `console`; neověřeno, jestli import mimo složky sady projde nastavením `tsconfig.json`). Chyba s nastraženými hodnotami: `new Error('jmeno=… telefon=… heslo=… token=… postgres://uzivatel:heslo@host/db')`, případně s `cause` a s vlastností `code` (`'23505'`, aby se vyzkoušela i větev SQLSTATE). Hodnoty jsou jedinečné, ASCII.
- Mimo rozsah tohoto test casu: chyby, které aplikace sama nezachytí (např. výjimka při vykreslení stránky, `getOwnerSettings` vyhazuje `settings rows are missing`), do `logError` nejdou. V `app_src` (mimo `node_modules`) není `instrumentation.ts` ani `onRequestError` (hledáno). Co v takovém případě zapíše do logu Next.js sám, z kódu zjistit nejde.

### TC-06-87

- Jak vznikne neočekávaná chyba: stejně jako v TC-05-32 pravidlo selhání zápisu auditu (`booking.created`, začátek jména klienta; mechanismus `docs/decisions.md`, Vyvolání chyby zápisu auditu) s nezávislým důkazem zásahu (Společné zásady první dávky, bod Selhání zápisu auditu) a `BLOKOVÁNO`, když zásah nezabere. Akce zachytí výjimku, zapíše ji přes `logError("OPERATION_FAILED", "bookings.create", error)` a klientovi vrátí `UNEXPECTED` (`app_src/src/app/actions.ts:63-65`).
- Odeslání bez prohlížeče: zachycený požadavek serverové akce a jeho kopie s vlastním jménem, telefonem, `formToken` a řešením ALTCHA spočítaným v Node (`support/replay.ts`, `support/altcha.ts`, jak v TK-04 a US-05, Společné zásady). Odpověď HTTP 200 s `"status":"error"` a `"code":"UNEXPECTED"` (kód, štítek `kód`); v těle není text `qa: forced audit_log failure` ani `booking.created` (zpráva databáze). Tělo ozvěnou vrací i odeslané hodnoty klienta (`values`), proto se jméno a telefon klienta v odpovědi nehledají.
- Rezervace není v databázi (podle jména) a řádek `audit_log` pro ni není (jako TC-05-32). Pravidlo selhání auditu se smaže i při pádu testu (jedinečný začátek jména).
- **Technický log za běhu (údržba soudců 2026-12-12, commit 9f03f07).** Preload hodin drží posledních 2000 řádků chybového výstupu serveru a vydá je na `GET <serverLogUrl>?from=<n>` jako `{"lines": [{"seq", "at", "text"}], "next", "lost"}` (`scripts/app-clock/preload.mjs:10-14`; volba `serverLogUrl` jako ostatní volby soudců v `support/fixtures.ts`). Krok 1: test přečte `next`; krok 4: `?from=<next>`. Když `lost` není 0, je výsledek `BLOKOVÁNO` (řádky se nevešly do paměti). Sada běží v jednom workeru (`playwright.config.ts:66`), takže řádky mezi krokem 1 a 4 patří tomuto testu; záznam o chybě je řádek JSON s `event = "OPERATION_FAILED"` a `operation = "bookings.create"` a má být právě jeden. Ostatní nové řádky (např. výpis Next.js) se neposuzují podle polí, jen se v nich hledá jméno, telefon a zpráva databáze (`qa: forced audit_log failure`).
- Očekávaný řádek podle kódu: `{"level":"error","event":"OPERATION_FAILED","operation":"bookings.create","dbCode":"P0001","id":"<uuid>"}` (`P0001` je výchozí kód výjimky vyvolané spouštěčem). Obsahuje navíc `level` a `dbCode`: test porovná seznam polí s povolenými třemi a na odchylce spadne (odchylka jako u TC-06-86, rozhoduje Tomáš). `id` má tvar UUID.
