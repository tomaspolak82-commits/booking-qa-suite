# Test casy: Ochrana formulářů hlavičkou Origin (cizí, `null`, chybějící a vlastní Origin)

Story: TK-02

## Rozsah

- TK-02/AK10
- TK-02/AK12
- TK-02/AK14
- TK-02/AK15
- TK-02/AK16
- TK-02/AK17
- TK-02/AK18
- TK-02/AK19
- TK-02/AK20

## Odloženo

- TK-02/AK1: dávka `docs/test-cases/TK-02-opravneni-spravy.md` (oprávnění správy bez přihlášení)
- TK-02/AK2: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK3: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK4: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK5: dávka `docs/test-cases/TK-02-opravneni-spravy.md` (kontrola kódu, ne automatizovaný test)
- TK-02/AK6: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK7: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK8: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK9: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK11: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK13: dávka `docs/test-cases/TK-02-opravneni-spravy.md` (soukromí kartotéky vůči klientovi)

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich.

- **Číslování.** TK-02 používá čísla od 61, protože kontrola test casů přijímá jen tvar `TC-nn-nn` a TK-02 tak sdílí číslo s US-02 (stejně jako TK-04 v `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md`). Tato dávka má `TC-02-81` až `TC-02-97`, první dávka TK-02 (`docs/test-cases/TK-02-opravneni-spravy.md`) `TC-02-61` až `TC-02-80`.
- **Navázání na první dávku.** Požadavek mimo prohlížeč, zachycení požadavku z prohlížeče, vložená session majitelky (`testOwner`, cookie v hlavičce), vzorový a cílový záznam, kontrolní větev, pomocníci, které sada zatím nemá, a rozlišitelná data jsou popsané ve Společných zásadách `docs/test-cases/TK-02-opravneni-spravy.md` a platí i tady; neopakují se. Tady cookie **platná je** (kromě odeslání z veřejných formulářů), takže jediná příčina odmítnutí je hlavička Origin. Odmítnutí kvůli přihlášení ověřuje první dávka.
- **Jak aplikace Origin kontroluje (kód).** Každá serverová akce, která mění data, volá nejdřív `isFromThisSite()` (`app_src/src/app/request-guard.ts:8-18`): vezme hlavičku `origin` a adresu webu z `x-forwarded-host`, jinak `host`; odmítne chybějící Origin, `null`, chybějící adresu a Origin, který nejde přečíst jako adresa; jinak porovná `new URL(origin).host` s adresou webu (hostitel a port, **schéma se nesrovnává**). Volají ho `createBookingAction` (`app_src/src/app/actions.ts:39`), `loginAction` (:72), `logoutAction` (:92), `confirmAction` (:100) a každá akce správy přes `run` (`app_src/src/app/sprava/admin-actions.ts:75`), tedy všech 25 akcí (4 veřejné a 21 akcí správy v `admin-actions.ts`). Před aplikací stojí kontrola Next.js: podle dokumentace (Context7, Next.js 16.4.5, „Server Actions security“, 2026-12-11) Next.js porovná hostitele z Origin s adresou webu (`x-forwarded-host`, jinak `host`) a při neshodě požadavek odmítne, bez hlavičky Origin ho nechá projít (jen s varováním); chování pro `Origin: null` dokumentace nepopisuje. Aplikace nemá `serverActions.allowedOrigins` (`app_src/next.config.ts`). Důsledek pro testy: u **cizího** Origin může odmítnout už Next.js a kód aplikace se vůbec nespustí; u **chybějícího** Origin rozhoduje jen aplikace (AK19), u `null` neví nikdo předem, kdo odmítne (AK18). Dvě vrstvy test nerozliší a nemá je rozlišovat: AK říká jen „server odmítne a nic se nezmění“.
- **Odmítnutí, tři podoby odpovědi (štítek `kód`, AK určuje jen „odmítne“).** (A) akce se stavem (rezervace, přihlášení, akce správy), odmítnutá aplikací: HTTP 200, tělo nese `"status":"error"` a `"code":"FOREIGN_REQUEST"` (`refusedMarkers('FOREIGN_REQUEST')` v `support/replay.ts`; text „Formulář se nepodařilo ověřit. Načtěte prosím stránku znovu.“, `app_src/src/texts/cs.ts:386, 449`); (B) odmítnutí kontrolou Next.js: odpověď se stavem HTTP 4xx nebo 5xx; její přesný tvar tato sada nezná (dokumentace říká jen „aborted“), proto se bere tak, že tělo nenese stav `saved` ani `confirm` a žádný údaj z databáze; (C) akce bez stavu (`logoutAction`, `confirmAction`) odmítnutá aplikací: HTTP 200 bez chyby, ale **bez** přesměrování (`logoutAction` by jinak po úspěchu vrátila `redirect("/sprava")`, v odpovědi hlavička `x-action-redirect`) a bez hlavičky `set-cookie`, která maže cookie. Pro **cizí** Origin a `null` je přípustná kterákoli z podob podle akce (A nebo B u akcí se stavem, B nebo C u akcí bez stavu); pro **chybějící** Origin jen A nebo C (stav HTTP 200), protože Next.js ho propouští a odmítnout ho smí jen aplikace; jiný stav HTTP než 200 je u chybějícího Origin pád testu. Odpověď s `"status":"saved"`, `"status":"confirm"` nebo `"code"` jiným než `FOREIGN_REQUEST` je u odmítnutí vždy pád (aplikace operaci provedla nebo odmítla z jiného důvodu). Podoba odpovědi se zapíše do výsledku testu, aby šlo vidět, kdo odmítl.
- **Důkaz odmítnutí.** Dvě věci dohromady: odpověď podle bodu výš a databáze beze změny (cílový záznam shodný před a po, žádný řádek `audit_log` s jeho `entity_id`, žádná nová session nebo rezervace). Odpověď „odmítnuto“ sama nestačí a změna bez odpovědi taky ne. Test ověřuje i to, že odmítnutá kopie nevrátila data (jména, telefony, otisk `fingerprint`, `noteCount`) cílových záznamů.
- **Kontrolní větev (kopie je platná).** Tytéž kopie se po odmítnutí pošlou s Origin vlastního webu a platnou cookie na **kontrolní** záznam (nebo, u veřejných formulářů, tentýž formulář znovu) a musí projít (`"status":"saved"`, `"status":"confirm"` u první odeslání mazání). Tím test ví, že odmítnutí způsobila hlavička Origin, ne rozbitá kopie. Odpověď kontrolní větve, která projde s jiným stavem, je `BLOKOVÁNO`.
- **Hodnoty Origin.** „Vlastní“ je původ adresy, na kterou test posílá požadavek (`new URL(url).origin`, např. `http://127.0.0.1:<port>`, port z `playwright.config.ts:15`; hlavička `host` je u požadavku mimo prohlížeč stejná adresa). „Cizí“ je `https://evil.example` (z AK14), další cizí podoby jsou v TC-02-83 a TC-02-87. „null“ je řetězec `null`. „Chybějící“ je požadavek bez hlavičky `origin`; sada na to potřebuje pomocníka `withoutHeader('origin')` (dnes `CapturedSubmission.of` hlavičku `origin` vyžaduje a `send` hlavičky nemění). Neověřeno: že `APIRequestContext` Playwrightu k požadavku sám žádné `Origin` nepřidá; kdyby přidal, je výsledek u AK19 `BLOKOVÁNO` (test by neposlal to, co tvrdí).
- **Veřejné formuláře (rezervace, přihlášení).** Rezervace: kopie požadavku s novým `formToken` a čerstvým řešením ALTCHA spočítaným v Node (`support/altcha.ts`, `docs/decisions.md`, „ALTCHA v testech“), novým jedinečným jménem, telefonem a jiným volným časem; aplikace při odmítnutí Origin vrací dřív, než řešení ALTCHA spotřebuje (`app_src/src/app/actions.ts:39` je před `createBooking`), takže tentýž formulář s vlastním Origin pak projde (kontrolní větev). Přihlášení: kopie požadavku s polem `password` nahrazeným heslem z fixtury `ownerPassword` (`docs/test-cases/US-08-prihlaseni-majitelky.md`, „Heslo majitelky“); zachycení vzniká jedním odesláním špatného hesla v prohlížeči (jeden neúspěšný pokus z adresy testu, pod limitem 5). Obě kopie jdou s adresou testu v `x-forwarded-for`.
- **Co se nepočítá.** Schéma Origin (`https://127.0.0.1:<port>` místo `http://`) aplikace ani Next.js neodmítnou, protože porovnávají jen hostitele a port (`request-guard.ts:14`). Spec to nepředepisuje a kód je jasný; takový případ sada netestuje a vede ho jako poznámku (nález nízké závažnosti v hlášení analytika).
- **Úklid a izolace.** Session, rezervace, služby, karty a blokace vytvořené testem se po něm smažou, i když padne. Session vzniklé přihlášením v kontrolní větvi test najde porovnáním řádků `sessions` před a po (běží jeden worker). Adresa v `x-forwarded-for` je jedinečná pro každý test (`support/fixtures.ts`), takže řádky `login_attempts` a `booking_submissions` jsou rozlišitelné podle adresy.

## TC-02-81: Služby: přidání, úprava, vypnutí, zapnutí a smazání s cizím Origin nic nezmění, i když je cookie platná

- **AK:** TK-02/AK10
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** platná session (`testOwner`); cílová aktivní služba „S1“ (jedinečný název, popis, 60 minut, 700 Kč), cílová vypnutá „S2“; vzorové zachycení pěti operací z prohlížeče na vzorových službách; kontrolní služby. Akce: `saveServiceAction` (`app_src/src/app/sprava/admin-actions.ts:98-103`, prázdné `serviceId` = přidání), `setServiceActiveAction` (:105-109), `deleteServiceAction` (:111-113). AK10 odkazuje na operace z AK6.
- **Kroky:**
  1. Test zapíše S1 a S2, přečte jejich řádky v `services` a počet služeb s jedinečným názvem nové služby „N“.
  2. Test zachytí požadavky vzorových operací (přidání, úprava, vypnutí, zapnutí, smazání).
  3. Test pošle s platnou cookie a hlavičkou `Origin: https://evil.example`: přidání služby „N“, úpravu S1 (nový název), vypnutí S1, zapnutí S2 a smazání S1.
  4. Test přečte řádky S1, S2 a služby „N“ a hledá v odpovědích jedinečné hodnoty S1 a S2.
  5. Kontrolní větev: tytéž kopie s vlastním Origin na kontrolní služby.
- **Očekávaný výsledek:** Všech pět požadavků je odmítnuto (podoba A nebo B podle Společných zásad); S1 má původní název, popis, délku, cenu a zůstává aktivní, S2 zůstává vypnutá, služba „N“ nevznikla (AK10). Žádný auditní záznam.
- **Důkaz:** pět odpovědí v podobě A (`"code":"FOREIGN_REQUEST"`) nebo B (HTTP 4xx/5xx bez `"status":"saved"`); databáze: S1 a S2 shodné s krokem 1, 0 řádků služby „N“, 0 řádků `audit_log` s `entity_id` S1 a S2; kontrolní větev: kontrolní služby se změnily (`"status":"saved"`)

## TC-02-82: Nastavení: uložení rozvrhu, pravidel a kontaktu s cizím Origin nic nezmění

- **AK:** TK-02/AK10
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** platná session; test si přečte a po testu vrátí `weekly_schedule`, `booking_rules` a `contact` (`testSettings`, `testContact`). Kopie nesou rozlišitelné hodnoty: pondělí 08:00–12:00, `slotIntervalMinutes` 15, jedinečný kontaktní telefon. Akce: `saveScheduleAction` (`admin-actions.ts:119-137`), `saveRulesAction` (:139-149), `saveContactAction` (:151-153).
- **Kroky:**
  1. Test přečte rozvrh, pravidla a kontakt a počet řádků `audit_log` s akcemi `schedule.updated`, `rules.updated`, `contact.updated`.
  2. Test zachytí tři požadavky z prohlížeče (uložení beze změny hodnot).
  3. Test pošle s platnou cookie a `Origin: https://evil.example` kopii rozvrhu, pravidel a kontaktu s rozlišitelnými hodnotami.
  4. Test přečte rozvrh, pravidla, kontakt a počet řádků `audit_log` s těmito třemi akcemi.
  5. Kontrolní větev: tytéž kopie s vlastním Origin; test hodnoty vrátí a znovu přečte.
- **Očekávaný výsledek:** Tři požadavky jsou odmítnuty; rozvrh, pravidla i kontakt jsou beze změny a nevznikl žádný auditní záznam těchto akcí (AK10).
- **Důkaz:** tři odpovědi v podobě A nebo B; databáze: `weekly_schedule` (7 řádků), `booking_rules` a `contact` stejné před a po, stejný počet řádků `audit_log` s těmito akcemi; kontrolní větev: s vlastním Origin se hodnoty změnily

## TC-02-83: Podobné, ale cizí hodnoty Origin se odmítnou: jiný port, jiný název hostitele, přípona

- **AK:** TK-02/AK10
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-02-82, jen kontakt. Porovnává se hostitel včetně portu (`new URL(origin).host`, `app_src/src/app/request-guard.ts:14`; Next.js stejně, Context7). Hodnoty Origin: (a) `http://127.0.0.1:<port + 1>` (stejný stroj, jiný port), (b) `http://localhost:<port>` (stejný stroj a port, jiný název), (c) `http://127.0.0.1.evil.example:<port>` (vlastní adresa jako předpona cizí), (d) `http://evil.example` bez portu. Stejné pro přípustnou podobu A nebo B.
- **Kroky:**
  1. Test zapíše kontakt s jedinečným telefonem „X“ a zachytí požadavek uložení kontaktu z prohlížeče.
  2. Pro každou hodnotu (a) až (d) pošle test s platnou cookie kopii s telefonem „Y“ (jiný jedinečný) a touto hlavičkou Origin.
  3. Po každé kopii test přečte `contact`.
  4. Kontrolní větev: kopie s vlastním Origin uloží telefon „Y“.
- **Očekávaný výsledek:** Všechny čtyři hodnoty Origin jsou cizí a požadavek je odmítnut; kontakt zůstává „X“ (AK10 chce odmítnout Origin cizího webu; cizí je každý jiný hostitel nebo port).
- **Důkaz:** čtyři odpovědi v podobě A nebo B; databáze: `contact` = „X“ po každé kopii a 0 nových řádků `audit_log` s akcí `contact.updated` kvůli nim; kontrolní větev: po kopii s vlastním Origin je `contact` = „Y“

## TC-02-84: Kartotéka: úprava karty a přidání, úprava a smazání poznámky s cizím Origin nic nezmění ani nevrátí

- **AK:** TK-02/AK12
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** platná session; cílová karta „K1“ (jedinečné jméno, telefon, adresa) s poznámkami „P1“ (úprava) a „P2“ (smazání), vzorové zachycení operací z prohlížeče na vzorových kartách, kontrolní karty. Akce: `updateClientAction` (`admin-actions.ts:320-332`), `addNoteAction` (:334-340), `updateNoteAction` (:342-353), `deleteNoteAction` (:355-361). AK12 říká „nic nevrátí a nic nezmění“.
- **Kroky:**
  1. Test přečte K1, P1, P2 včetně `version` a počet poznámek K1.
  2. Test zachytí čtyři požadavky z prohlížeče.
  3. Test pošle s platnou cookie a `Origin: https://evil.example`: úpravu K1 (nové jedinečné jméno a telefon), novou poznámku na K1, úpravu P1 (nový text) a smazání P2.
  4. Test přečte K1, P1, P2 a počet poznámek K1 a hledá v odpovědích jedinečné hodnoty K1, P1 a P2 (jméno, telefon, adresu, texty).
  5. Kontrolní větev: tytéž kopie s vlastním Origin na kontrolní karty.
- **Očekávaný výsledek:** Čtyři požadavky jsou odmítnuty; K1, P1 a P2 jsou beze změny, nová poznámka nevznikla; v odpovědích není žádná hodnota z karty ani poznámek (AK12).
- **Důkaz:** čtyři odpovědi v podobě A nebo B, v těle 0 shod hodnot z K1, P1, P2; databáze: K1, P1, P2 shodné s krokem 1 (včetně `version`), počet poznámek K1 beze změny, 0 řádků `audit_log` s `entity_id` K1; kontrolní větev: kontrolní karty se změnily

## TC-02-85: Smazání klienta s cizím Origin: první odeslání nic nevrátí a odeslání s platným otiskem nic nesmaže

- **AK:** TK-02/AK12
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** platná session; cílová karta „K2“ bez rezervací s jedinečným jménem a dvěma poznámkami; vzorové zachycení smazání z prohlížeče (druhé odeslání s polem `confirm`) na vzorové kartě. Akce: `deleteClientAction` (`admin-actions.ts:366-378`). Kód: první odeslání bez `confirm` nic nemaže, ale vrací počet poznámek a otisk (`app_src/src/modules/clients/api.ts:207-208`); odeslání s otiskem karty a jejích poznámek v jejich verzích kartu i poznámky smaže. Otisk si test přečte z odpovědi prvního odeslání s vlastním Origin a platnou cookie na K2 (to ho nic nestojí, jen se ptá); nepoužívá se předvídání.
- **Kroky:**
  1. Test zapíše K2 a poznámky a přečte je.
  2. Test pošle s platnou cookie a vlastním Origin první odeslání (bez `confirm`) a z odpovědi přečte otisk a `noteCount` (musí být neprázdné, jinak `BLOKOVÁNO`).
  3. Test pošle s platnou cookie a `Origin: https://evil.example` první odeslání (bez `confirm`) a přečte odpověď.
  4. Test pošle s platnou cookie a `Origin: https://evil.example` odeslání s polem `confirm` = otisk z kroku 2.
  5. Test přečte K2 a její poznámky.
- **Očekávaný výsledek:** Odeslání z kroku 3 nevrátí počet poznámek ani otisk; odeslání z kroku 4 kartu ani poznámky nesmaže, i když má platný otisk a platnou cookie. K2 i obě poznámky existují (AK12).
- **Důkaz:** odpovědi kroků 3 a 4 v podobě A nebo B, bez `fingerprint`, bez `noteCount`, bez `"status":"confirm"`; databáze: K2 a obě poznámky existují beze změny, 0 řádků `audit_log` s akcí `client.deleted` pro K2; kontrolní větev: krok 2 vrátil stav `confirm` (kopie je platná) a stejné odeslání s otiskem a vlastním Origin kontrolní kartu smaže

## TC-02-86: Rezervace z cizího webu se neuloží

- **AK:** TK-02/AK14
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** vlastní aktivní služba „S“; den D (první otevřený den od pozítří) s aspoň dvěma volnými časy; klient bez cookie majitelky; zachycení rezervace z prohlížeče (skutečný widget ALTCHA), která se uloží (vzorová rezervace „V“ s jedinečným jménem). Cílová rezervace „C“ nese jiné jedinečné jméno a telefon, druhý volný čas, nové `formToken` a čerstvé řešení ALTCHA z Node (Společné zásady). Akce: `createBookingAction` (`app_src/src/app/actions.ts:31-67`), odmítne `isFromThisSite` (:39) nebo dřív Next.js.
- **Kroky:**
  1. Klient v prohlížeči odešle formulář na den D a první čas (vzorová rezervace V); test zachytí požadavek.
  2. Test přečte počet řádků `bookings` se jménem C a `booking_submissions` pro adresu testu.
  3. Test pošle kopii zachyceného požadavku (pole `name`, `phone`, `time`, `formToken`, `altcha` vyměněná za hodnoty C) s hlavičkou `Origin: https://evil.example`.
  4. Test přečte odpověď a znovu `bookings` a `booking_submissions`.
  5. Kontrolní větev: tytéž hodnoty ve stejné kopii, ale s vlastním Origin.
- **Očekávaný výsledek:** Server kopii odmítne (podoba A, `"code":"FOREIGN_REQUEST"`, nebo podoba B) a rezervace C se neuloží (AK14). Řešení ALTCHA se při odmítnutí nespotřebuje a kopie je jinak platná, proto ji server s vlastním Origin přijme.
- **Důkaz:** odpověď kroku 3 (podoba A nebo B, bez `"status":"saved"`); databáze: 0 řádků `bookings` se jménem C po kroku 3, `booking_submissions` pro adresu testu beze změny po kroku 3, 0 řádků `audit_log` `booking.created` s `entity_id` C; kontrolní větev: po kroku 5 právě 1 řádek `bookings` se jménem C, `status = 'pending'`

## TC-02-87: Rezervace s podobnými cizími hodnotami Origin se neuloží

- **AK:** TK-02/AK14
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-02-86 (stejná příprava). Hodnoty Origin: (a) `http://127.0.0.1:<port + 1>`, (b) `http://localhost:<port>`, (c) `http://127.0.0.1.evil.example:<port>`, (d) `https://evil.example:443`. Každá kopie má vlastní jedinečné jméno, telefon, `formToken` a čerstvé řešení ALTCHA (použité řešení by další kopii odmítlo z jiného důvodu).
- **Kroky:**
  1. Test zachytí vzorovou rezervaci z prohlížeče jako v TC-02-86.
  2. Pro každou hodnotu (a) až (d) pošle test kopii s novým jménem, telefonem, `formToken` a řešením a touto hlavičkou Origin.
  3. Po každé kopii test přečte `bookings` podle jejího jména.
- **Očekávaný výsledek:** Žádná z kopií se neuloží (AK14); každá je odmítnuta stejným způsobem jako v TC-02-86.
- **Důkaz:** čtyři odpovědi v podobě A nebo B; databáze: 0 řádků `bookings` s jmény čtyř kopií, `booking_submissions` pro adresu testu beze změny; kontrolní větev: kopie (a) znovu s vlastním Origin se uloží

## TC-02-88: Přihlášení z cizího webu se správným heslem nevytvoří session

- **AK:** TK-02/AK15
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** heslo majitelky z fixtury `ownerPassword`; zachycený požadavek přihlášení z prohlížeče (špatné heslo, Společné zásady); test si zapamatuje řádky `sessions` a `login_attempts` adresy testu.
- **Kroky:**
  1. Majitelka v prohlížeči odešle formulář „Přihlášení“ se špatným heslem; test zachytí požadavek a přečte řádky `login_attempts` adresy testu (jeden neúspěšný pokus).
  2. Test přečte řádky `sessions`.
  3. Test pošle kopii zachyceného požadavku se **správným** heslem (pole `password`) a `Origin: https://evil.example`.
  4. Test přečte odpověď, `sessions` a `login_attempts`.
  5. Test pošle `GET /sprava` bez cookie a ověří, že správa není vidět.
  6. Kontrolní větev: tatáž kopie se správným heslem a vlastním Origin vytvoří session a nastaví cookie.
- **Očekávaný výsledek:** Přihlášení je odmítnuto (podoba A nebo B) a session nevznikne (AK15), ani když je heslo správné. Odmítnutí nepočítá další pokus o přihlášení (aplikace Origin kontroluje před přihlášením, `app_src/src/app/actions.ts:72-75`).
- **Důkaz:** odpověď kroku 3 (podoba A nebo B, bez hlavičky `set-cookie` s `__Host-session`); databáze: počet řádků `sessions` beze změny, počet řádků `login_attempts` adresy testu po kroku 3 stejný jako po kroku 1 (1); `GET /sprava` ukazuje formulář „Přihlášení“; kontrolní větev: po kroku 6 nový řádek `sessions` (porovnáním s krokem 2) a `login_attempts` adresy testu má řádek `succeeded = true`

## TC-02-89: Přihlášení z cizího webu se špatným heslem neřekne „Nesprávné heslo“ a nepočítá se do limitu

- **AK:** TK-02/AK15
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-02-88. Kód: Origin se kontroluje před voláním `login`, takže kopie z cizího webu nezapíše pokus a odpověď neprozradí, zda je heslo správné (`app_src/src/app/actions.ts:72-80`; spec to nepředepisuje, štítek `kód`; AK15 jen „odmítne a nevznikne session“). Útočník z cizího webu tak nemůže hádat heslo ani zahltit limit pokusů oběti: pět neúspěšných pokusů z jedné adresy by zamklo další (TK-01).
- **Kroky:**
  1. Test zachytí požadavek přihlášení z prohlížeče se špatným heslem (jeden pokus).
  2. Test pošle čtyři kopie s dalšími náhodnými hesly a `Origin: https://evil.example`.
  3. Test přečte `login_attempts` adresy testu.
  4. Test pošle kopii se **správným** heslem a vlastním Origin.
- **Očekávaný výsledek:** Žádná ze čtyř kopií není odpovědí „Nesprávné heslo.“ (`texts.errors.LOGIN_FAILED`, `app_src/src/texts/cs.ts:447`, štítek `kód`) ani „Příliš mnoho pokusů“; všechny čtyři jsou odmítnutí z cizího webu. `login_attempts` má jen jeden řádek z kroku 1. Správné heslo s vlastním Origin pak přihlásí (pět pokusů by jinak adresu zamklo; ukazuje, že kopie z cizího webu limit nespotřebovaly).
- **Důkaz:** čtyři odpovědi v podobě A nebo B, v těle žádné `"code":"LOGIN_FAILED"` ani `"code":"LOGIN_LOCKED"`; databáze: po kroku 2 právě 1 řádek `login_attempts` adresy testu; po kroku 4 nový řádek `sessions` a `login_attempts` s `succeeded = true`

## TC-02-90: Odhlášení z cizího webu session neukončí

- **AK:** TK-02/AK16
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** dvě platné session „S1“ a „S2“ (`testOwner`); S1 se vloží do prohlížeče a použije se jen k zachycení odhlášení (kliknutí na „Odhlásit“ ji ukončí; zachycený požadavek zůstane). Akce: `logoutAction` (`app_src/src/app/actions.ts:91-97`, bez stavu, podoba C). Kód: s cizím Origin se akce vrátí před smazáním session (`:92`).
- **Kroky:**
  1. Majitelka (S1) otevře `/sprava`, klikne na „Odhlásit“; test zachytí požadavek (jeho kopie nese cookie S1).
  2. Test ověří, že řádek S1 už v databázi není a že řádek S2 je.
  3. Test pošle kopii odhlášení s cookie S2 a `Origin: https://evil.example`.
  4. Test přečte řádek S2 a pošle `GET /sprava?pohled=den` s cookie S2.
  5. Kontrolní větev: tatáž kopie s cookie S2 a vlastním Origin.
- **Očekávaný výsledek:** Odhlášení je odmítnuto a session S2 zůstane platná (AK16): řádek `sessions` existuje beze změny a správa je s touto cookie dál vidět.
- **Důkaz:** odpověď kroku 3 v podobě B nebo C (bez `x-action-redirect`, bez `set-cookie` mazajícího `__Host-session`); databáze: řádek S2 existuje se stejným `expires_at`; `GET /sprava` s cookie S2 ukáže navigaci „Správa“ a tlačítko „Odhlásit“; kontrolní větev: po kroku 5 řádek S2 neexistuje

## TC-02-91: Potvrzení rezervace z cizího webu ji nepotvrdí, z přehledu ani z detailu

- **AK:** TK-02/AK17
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** platná session; vzorové čekající rezervace „V1“ (přehled) a „V2“ (detail), cílové čekající „C1“ a „C2“, kontrolní „K1“ a „K2“; zachycení potvrzení z přehledu (`confirmAction`, `app_src/src/app/actions.ts:99-110`, podoba B nebo C) i z detailu (`confirmFromDetailAction`, `admin-actions.ts:159-165`, podoba A nebo B).
- **Kroky:**
  1. Test přečte stav C1 a C2 (`status`, `version`, `client_id`) a počet karet se jmény C1 a C2.
  2. Majitelka potvrdí V1 v přehledu a V2 z detailu; test zachytí oba požadavky.
  3. Test pošle s platnou cookie a `Origin: https://evil.example` kopii potvrzení z přehledu na C1 a kopii potvrzení z detailu na C2 (s `version`).
  4. Test přečte C1 a C2 a karty.
  5. Kontrolní větev: tytéž kopie s vlastním Origin na K1 a K2.
- **Očekávaný výsledek:** Obě potvrzení jsou odmítnuta a C1 i C2 zůstanou `pending` (AK17); nevznikne karta klienta ani auditní záznam `booking.confirmed`.
- **Důkaz:** odpovědi v podoběch B nebo C (z přehledu) a A nebo B (z detailu); databáze: C1 a C2 `status = 'pending'`, `version` a `client_id` beze změny, 0 karet se jmény C1 a C2, 0 řádků `audit_log` s jejich `entity_id`; kontrolní větev: K1 a K2 `confirmed`

## TC-02-92: Veřejné formuláře s Origin `null` se odmítnou: rezervace a přihlášení

- **AK:** TK-02/AK18
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-02-86 (rezervace) a TC-02-88 (přihlášení); `Origin: null` posílají například stránky z lokálního souboru nebo z `iframe` v izolaci, proto je zvlášť v AK. Kód: aplikace `null` odmítá výslovně (`request-guard.ts:12`); chování Next.js k `null` dokumentace nepopisuje, proto jsou přípustné podoby A nebo B (Společné zásady). Neověřeno za běhu.
- **Kroky:**
  1. Test zachytí rezervaci a přihlášení z prohlížeče jako v TC-02-86 a TC-02-88.
  2. Test pošle kopii rezervace „C“ (nové jméno, telefon, `formToken`, čerstvé řešení ALTCHA) s hlavičkou `Origin: null`.
  3. Test pošle kopii přihlášení se správným heslem a `Origin: null`.
  4. Test přečte `bookings`, `booking_submissions`, `sessions` a `login_attempts`.
  5. Kontrolní větev: tytéž dvě kopie s vlastním Origin (rezervace se uloží, session vznikne).
- **Očekávaný výsledek:** Obě odeslání jsou odmítnuta a nic se nezmění (AK18): rezervace C se neuloží, session nevznikne a nepočítá se pokus o přihlášení.
- **Důkaz:** dvě odpovědi v podobě A nebo B; databáze: 0 řádků `bookings` se jménem C, `booking_submissions` a `sessions` beze změny, `login_attempts` adresy testu beze změny po kopii; kontrolní větev: rezervace se uložila a vznikla session

## TC-02-93: Operace správy s Origin `null` se odmítnou, i když je cookie platná

- **AK:** TK-02/AK18
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** platná session „S“ a druhá „S2“ (pro odhlášení); vzorové zachycení z prohlížeče: odhlášení, potvrzení z přehledu, potvrzení z detailu, přidání služby, přidání poznámky ke kartě, smazání rezervace (druhé odeslání s `confirm`). Cíle: čekající rezervace „C1“ a „C2“, karta „K“ s poznámkami, rezervace „R“ ke smazání (jejíž otisk test přečte z prvního odeslání s vlastním Origin).
- **Kroky:**
  1. Test přečte C1, C2, K a její poznámky, R, počet služeb s názvem „N“ a řádek S2.
  2. Test pošle s cookie S (nebo S2 u odhlášení) a `Origin: null` kopii odhlášení, potvrzení C1 z přehledu, potvrzení C2 z detailu, přidání služby „N“, přidání poznámky ke K a smazání R s platným otiskem.
  3. Test přečte stejné záznamy.
  4. Kontrolní větev: tytéž kopie s vlastním Origin na kontrolní záznamy (odhlášení S2 odhlásí).
- **Očekávaný výsledek:** Všech šest odeslání je odmítnuto a nic se nezmění (AK18): S2 platí, C1 a C2 jsou čekající, služba „N“ ani poznámka nevznikly, R existuje.
- **Důkaz:** šest odpovědí v podobě A, B nebo C podle akce; databáze: záznamy shodné s krokem 1, 0 řádků `audit_log` s jejich `entity_id`, 0 nových řádků `sessions`; kontrolní větev: kontrolní záznamy se změnily

## TC-02-94: Veřejné formuláře bez hlavičky Origin se odmítnou: rezervace a přihlášení

- **AK:** TK-02/AK19
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-02-92, ale kopie jsou bez hlavičky `origin` (pomocník `withoutHeader`, Společné zásady). Kód: Next.js požadavek bez Origin propustí (dokumentace), takže odmítnout ho musí aplikace (`app_src/src/app/request-guard.ts:12`, `actions.ts:39, 72`). Přípustná je jen podoba A (HTTP 200 se stavem chyby `FOREIGN_REQUEST`); jiný stav HTTP je pád testu.
- **Kroky:**
  1. Test zachytí rezervaci a přihlášení z prohlížeče.
  2. Test pošle kopii rezervace „C“ (nové jméno, telefon, `formToken`, čerstvé řešení ALTCHA) bez hlavičky `origin`.
  3. Test pošle kopii přihlášení se správným heslem bez hlavičky `origin`.
  4. Test přečte `bookings`, `booking_submissions`, `sessions` a `login_attempts`.
  5. Kontrolní větev: tytéž dvě kopie s vlastním Origin.
- **Očekávaný výsledek:** Obě odeslání jsou odmítnuta a nic se nezmění (AK19): rezervace C se neuloží, session nevznikne, pokus o přihlášení se nezapíše.
- **Důkaz:** dvě odpovědi HTTP 200 s `"status":"error"` a `"code":"FOREIGN_REQUEST"`; databáze: 0 řádků `bookings` se jménem C, `booking_submissions`, `sessions` a `login_attempts` adresy testu beze změny; kontrolní větev: rezervace se uložila a vznikla session

## TC-02-95: Operace správy bez hlavičky Origin se odmítnou, i když je cookie platná

- **AK:** TK-02/AK19
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-02-93, ale kopie bez hlavičky `origin`. Přípustné podoby jen A (akce se stavem) a C (odhlášení, potvrzení z přehledu), tedy HTTP 200 (Společné zásady, chybějící Origin).
- **Kroky:**
  1. Test přečte stav záznamů jako v TC-02-93.
  2. Test pošle s platnou cookie a bez `origin` kopii odhlášení, potvrzení C1 z přehledu, potvrzení C2 z detailu, přidání služby „N“, přidání poznámky ke K a smazání R s platným otiskem.
  3. Test přečte stejné záznamy.
  4. Kontrolní větev: tytéž kopie s vlastním Origin na kontrolní záznamy.
- **Očekávaný výsledek:** Všech šest odeslání je odmítnuto a nic se nezmění (AK19). Bez Origin by obešel ochranu každý, kdo požadavek pošle mimo prohlížeč; kontrola proto nesmí vynechat žádnou z akcí.
- **Důkaz:** šest odpovědí HTTP 200 (stav `error` s `FOREIGN_REQUEST` nebo bez stavu a bez přesměrování); databáze: záznamy shodné s krokem 1, S2 platí, 0 řádků `audit_log` s jejich `entity_id`; kontrolní větev: kontrolní záznamy se změnily

## TC-02-96: Rezervace s Origin vlastního webu se uloží (prohlížeč i kopie mimo prohlížeč)

- **AK:** TK-02/AK20
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** vlastní aktivní služba „S“; den D (první otevřený den od pozítří) s aspoň dvěma volnými časy; jedinečná jména a telefony; adresa v `x-forwarded-for`. Kontrolní případ, že ochrana nebrání běžnému použití.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu „S“, den D a první čas, vyplní jméno „A“ a telefon a odešle formulář (skutečný widget ALTCHA); test zachytí požadavek.
  2. Test pošle kopii zachyceného požadavku (jméno „B“, jiný telefon, druhý čas, nové `formToken`, čerstvé řešení ALTCHA) s hlavičkou `Origin` rovnou původu adresy.
  3. Test přečte odpověď a řádky `bookings` se jmény „A“ a „B“.
- **Očekávaný výsledek:** Obě rezervace se uloží ve stavu `pending`: odeslání v prohlížeči i kopie s vlastním Origin (AK20). Potvrzení stránky ukáže „Děkujeme, rezervaci jsme přijali“ (`data-testid="confirmation"`).
- **Důkaz:** E2E: nadpis potvrzení; API: odpověď kopie `"status":"saved"` se jménem „B“; databáze: po jednom řádku `bookings` se jmény „A“ a „B“, `status = 'pending'`, rozdíl počtu `booking_submissions` pro adresu testu +2

## TC-02-97: Přihlášení, operace správy a odhlášení s Origin vlastního webu fungují

- **AK:** TK-02/AK20
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** heslo majitelky z fixtury `ownerPassword`; čekající rezervace „C“; zachycené požadavky přihlášení a potvrzení z prohlížeče. Kontrolní případ, že ochrana nebrání majitelce.
- **Kroky:**
  1. Majitelka otevře `/sprava`, zadá správné heslo a klikne na „Přihlásit“; test počká na navigaci „Správa“.
  2. Majitelka potvrdí rezervaci C z detailu rezervace; test zachytí požadavek.
  3. Test pošle kopii uložení kontaktu s jedinečným telefonem a Origin původu adresy a s cookie z prohlížeče.
  4. Majitelka klikne na „Odhlásit“; test počká na přihlašovací formulář.
- **Očekávaný výsledek:** Přihlášení uspěje, potvrzení se provede, kontakt se uloží a odhlášení session ukončí (AK20).
- **Důkaz:** E2E: navigace „Správa“ po přihlášení, formulář „Přihlášení“ po odhlášení; databáze: nový řádek `sessions` po kroku 1 a žádný po kroku 4, C `status = 'confirmed'` s řádkem `audit_log` `booking.confirmed` pro její `entity_id`, `contact` = jedinečný telefon (po testu se vrátí původní); API: odpověď kopie `"status":"saved"`
