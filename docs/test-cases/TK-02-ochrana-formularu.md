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

- **Číslování.** TK-02 používá čísla od 61, protože kontrola test casů přijímá jen tvar `TC-nn-nn` a TK-02 tak sdílí číslo s US-02 (stejně jako TK-04 v `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md`). Tato dávka má `TC-02-81` až `TC-02-99`, první dávka TK-02 (`docs/test-cases/TK-02-opravneni-spravy.md`) `TC-02-61` až `TC-02-80`.
- **Navázání na první dávku.** Požadavek mimo prohlížeč, zachycení požadavku z prohlížeče, vložená session majitelky (`testOwner`, cookie v hlavičce), vzorový a cílový záznam, kontrolní větev, pomocníci, které sada zatím nemá, a rozlišitelná data jsou popsané ve Společných zásadách `docs/test-cases/TK-02-opravneni-spravy.md` a platí i tady; neopakují se. Tady cookie **platná je** (kromě odeslání z veřejných formulářů), takže jediná příčina odmítnutí je hlavička Origin. Odmítnutí kvůli přihlášení ověřuje první dávka.
- **Jak aplikace Origin kontroluje (kód).** Každá serverová akce, která mění data, volá nejdřív `isFromThisSite()` (`app_src/src/app/request-guard.ts:8-18`): vezme hlavičku `origin` a adresu webu z `x-forwarded-host`, jinak `host`; odmítne chybějící Origin, `null`, chybějící adresu a Origin, který nejde přečíst jako adresa; jinak porovná `new URL(origin).host` s adresou webu (hostitel a port, **schéma se nesrovnává**). Volají ho `createBookingAction` (`app_src/src/app/actions.ts:39`), `loginAction` (:72), `logoutAction` (:92), `confirmAction` (:100) a každá akce správy přes `run` (`app_src/src/app/sprava/admin-actions.ts:75`), tedy všech 25 akcí (4 veřejné a 21 akcí správy v `admin-actions.ts`). Před aplikací stojí kontrola Next.js: podle dokumentace (Context7, Next.js 16.4.5, „Server Actions security“, 2026-12-11) Next.js porovná hostitele z Origin s adresou webu (`x-forwarded-host`, jinak `host`) a při neshodě požadavek odmítne, bez hlavičky Origin ho nechá projít (jen s varováním); chování pro `Origin: null` dokumentace nepopisuje. Aplikace nemá `serverActions.allowedOrigins` (`app_src/next.config.ts`). Důsledek pro testy: u **cizího** Origin může odmítnout už Next.js a kód aplikace se vůbec nespustí; u **chybějícího** Origin rozhoduje jen aplikace (AK19), u `null` neví nikdo předem, kdo odmítne (AK18). Dvě vrstvy test nerozliší a nemá je rozlišovat: AK říká jen „server odmítne a nic se nezmění“.
- **Odmítnutí, tři podoby odpovědi (štítek `kód`, AK určuje jen „odmítne“).** (A) akce se stavem (rezervace, přihlášení, akce správy), odmítnutá aplikací: HTTP 200, tělo nese `"status":"error"` a `"code":"FOREIGN_REQUEST"` (`refusedMarkers('FOREIGN_REQUEST')` v `support/replay.ts`; text „Formulář se nepodařilo ověřit. Načtěte prosím stránku znovu.“, `app_src/src/texts/cs.ts:386, 449`); (B) odmítnutí kontrolou Next.js: odpověď se stavem HTTP 4xx nebo 5xx; její přesný tvar tato sada nezná (dokumentace říká jen „aborted“). **Libovolná 4xx/5xx nestačí:** podoba B se uzná jen tehdy, když (i) tělo nenese stav `saved` ani `confirm` ani žádný údaj z databáze, (ii) **jinak totožná kopie s vlastním Origin** (kontrolní větev, tytéž `next-action`, pole a cookie) vrátila HTTP 200 a očekávanou odpověď akce, takže rozdíl dělá jen Origin, a (iii) test zapíše **která vrstva rozhodla**: „framework“ (stav 4xx/5xx a v těle není `"code":"FOREIGN_REQUEST"`), nebo „aplikace“ (HTTP 200 a `"code":"FOREIGN_REQUEST"` u akcí se stavem, HTTP 200 bez účinku u akcí bez stavu). Kontrolu **aplikace** (`isFromThisSite`) proto dokazují jen test casy s **chybějícím** Origin (AK19, TC-02-94 a TC-02-95), kde Next.js požadavek propouští; u cizího Origin jde o ochranu jako celek; (C) akce bez stavu (`logoutAction`, `confirmAction`) odmítnutá aplikací: HTTP 200 bez chyby, ale **bez** přesměrování (`logoutAction` by jinak po úspěchu vrátila `redirect("/sprava")`, v odpovědi hlavička `x-action-redirect`) a bez hlavičky `set-cookie`, která maže cookie. Pro **cizí** Origin a `null` je přípustná kterákoli z podob podle akce (A nebo B u akcí se stavem, B nebo C u akcí bez stavu); pro **chybějící** Origin jen A nebo C (stav HTTP 200), protože Next.js ho propouští a odmítnout ho smí jen aplikace; jiný stav HTTP než 200 je u chybějícího Origin pád testu. Odpověď s `"status":"saved"`, `"status":"confirm"` nebo `"code"` jiným než `FOREIGN_REQUEST` je u odmítnutí vždy pád (aplikace operaci provedla nebo odmítla z jiného důvodu). Podoba odpovědi se zapíše do výsledku testu, aby šlo vidět, kdo odmítl.
- **Důkaz odmítnutí.** Dvě věci dohromady: odpověď podle bodu výš a databáze beze změny (cílový záznam shodný před a po, žádný řádek `audit_log` s jeho `entity_id`, žádná nová session nebo rezervace). Odpověď „odmítnuto“ sama nestačí a změna bez odpovědi taky ne. Test ověřuje i to, že odmítnutá kopie nevrátila data (jména, telefony, otisk `fingerprint`, `noteCount`) cílových záznamů.
- **Kontrolní větev (kopie je platná).** Tytéž kopie se po odmítnutí pošlou s Origin vlastního webu a platnou cookie na **kontrolní** záznam (nebo, u veřejných formulářů, tentýž formulář znovu) a musí projít odpovědí a účinkem podle bodu „Matice akcí“ (u akcí s přesměrováním hlavička přesměrování, u `confirmAction` HTTP 200 bez stavu; `saved` se nečeká u akcí, které saved nevrací). Tím test ví, že odmítnutí způsobila hlavička Origin, ne rozbitá kopie. Odpověď kontrolní větve, která projde s jiným stavem, je `BLOKOVÁNO`.
- **Matice akcí, které mění data (25), a jejich platný protějšek.** Všech 25 akcí z bodu o kódu výše: **veřejné (4)** `createBookingAction`, `loginAction`, `logoutAction`, `confirmAction`; **správa (21)** `saveServiceAction`, `setServiceActiveAction`, `deleteServiceAction`, `saveScheduleAction`, `saveRulesAction`, `saveContactAction`, `confirmFromDetailAction`, `cancelBookingAction`, `updateBookingAction`, `createManualBookingAction`, `addBlockAction`, `removeBlockAction`, `deleteBookingAction`, `cancelRangeAction`, `deleteRangeAction`, `assignClientAction`, `updateClientAction`, `addNoteAction`, `updateNoteAction`, `deleteNoteAction`, `deleteClientAction`. Platný protějšek každé akce (kopie se správným Origin a platnou cookie, kde je třeba) má odpověď a účinek podle první dávky (`docs/test-cases/TK-02-opravneni-spravy.md`, „Odpovědi akcí, které nevrací `saved`“, tam i `AdminFormState` a ozvěna vlastního vstupu): `"status":"saved"` u služeb, rozvrhu, pravidel, kontaktu, potvrzení z detailu, zrušení, úpravy, blokací, přiřazení klienta, karty a poznámek; **hlavička přesměrování** u přihlášení (nová session a `set-cookie`), odhlášení (smazaná session), ruční rezervace (`/sprava/rezervace/<id>`, nová řádka), smazání rezervace (`/sprava`, řádka smazána) a smazání klienta (`/sprava/klienti`, karta smazána); HTTP 200 bez stavu u `confirmAction` (rezervace `confirmed`, audit `booking.confirmed`); `"status":"saved"` s uloženou rezervací u `createBookingAction`; `"status":"confirm"` u **prvního** odeslání smazání rezervace a klienta, hromadného zrušení a smazání dnů. Vícefázové akce se zkouší dvakrát: **první odeslání** (ptá se, nic nemění) a **druhé, skutečně zapisující** s platným otiskem z oprávněného prvního odeslání (smazání rezervace, smazání klienta, hromadné zrušení dnů, hromadné smazání dnů; dále varianty `needs_confirmation` u uložení rozvrhu s rezervacemi mimo nové hodiny, přidání blokace přes rezervaci, úpravy rezervace s porušeným pravidlem a ruční rezervace s varováním nebo volbou klienta). Dotčený řádek každé akce se před a po porovná celý, jako v první dávce, plus řádky `audit_log` podle `entity_id` cíle.
- **Hodnoty Origin.** „Vlastní“ je původ adresy, na kterou test posílá požadavek (`new URL(url).origin`, např. `http://127.0.0.1:<port>`, port z `playwright.config.ts:15`; hlavička `host` je u požadavku mimo prohlížeč stejná adresa). „Cizí“ je `https://evil.example` (z AK14), další cizí podoby jsou v TC-02-83 a TC-02-87. „null“ je řetězec `null`. „Chybějící“ je požadavek bez hlavičky `origin`; sada na to potřebuje pomocníka `withoutHeader('origin')` (dnes `CapturedSubmission.of` hlavičku `origin` vyžaduje a `send` hlavičky nemění). Neověřeno: že `APIRequestContext` Playwrightu k požadavku sám žádné `Origin` nepřidá; kdyby přidal, je výsledek u AK19 `BLOKOVÁNO` (test by neposlal to, co tvrdí).
- **Veřejné formuláře (rezervace, přihlášení).** Rezervace: kopie požadavku s novým `formToken` a čerstvým řešením ALTCHA spočítaným v Node (`support/altcha.ts`, `docs/decisions.md`, „ALTCHA v testech“), novým jedinečným jménem, telefonem a jiným volným časem; aplikace při odmítnutí Origin vrací dřív, než řešení ALTCHA spotřebuje (`app_src/src/app/actions.ts:39` je před `createBooking`), takže tentýž formulář s vlastním Origin pak projde (kontrolní větev). Přihlášení: kopie požadavku s polem `password` nahrazeným heslem z fixtury `ownerPassword` (`docs/test-cases/US-08-prihlaseni-majitelky.md`, „Heslo majitelky“); zachycení vzniká jedním odesláním špatného hesla v prohlížeči (jeden neúspěšný pokus z adresy testu, pod limitem 5). Obě kopie jdou s adresou testu v `x-forwarded-for`.
- **Ozvěna vlastního vstupu a pomocníci (pro buildera).** Při odmítnutí akce správy vracejí odeslané hodnoty zpět (`admin-actions.ts:61-84`); test v odpovědi hledá jen hodnoty z databáze, které neposlal, a zakázaná pole (`fingerprint`, `noteCount`, `affected`, `kept`), jak je to v první dávce. Pomocníci kopie (izolovaný klient bez uložených cookie, změna a odebrání hlaviček `origin` a `cookie`, zachycení hlaviček odpovědi `set-cookie`, `x-action-redirect`, `location`, odeslání bez následování přesměrování, ověření typu a polí vzorové kopie u každé akce, katalog akcí) jsou popsaní v první dávce, „Co sada zatím nemá“, body (f) až (h).
- **Co se nepočítá.** Schéma Origin (`https://127.0.0.1:<port>` místo `http://`) aplikace ani Next.js neodmítnou, protože porovnávají jen hostitele a port (`request-guard.ts:14`). Spec to nepředepisuje a kód je jasný; takový případ sada netestuje a vede ho jako poznámku (nález nízké závažnosti v hlášení analytika).
- **Úklid a izolace.** Session, rezervace, služby, karty a blokace vytvořené testem se po něm smažou, i když padne. Session vzniklé přihlášením v kontrolní větvi test najde porovnáním řádků `sessions` před a po (běží jeden worker). Adresa v `x-forwarded-for` je jedinečná pro každý test (`support/fixtures.ts`), takže řádky `login_attempts` a `booking_submissions` jsou rozlišitelné podle adresy; vlastní řádky `login_attempts` testu se po něm smažou (celkový limit 20 neúspěšných pokusů za 15 minut je společný všem adresám, `app_src/src/modules/auth/domain/login-limit.ts:3-7`). Globální nastavení (rozvrh, pravidla, kontakt) se po každé kontrolní větvi vrátí a hromadné operace a blokace mají vlastní dny.
- **Sdílený stav, otisky, `entity_id` a odpovědi s přesměrováním.** Platí první dávka, Společné zásady, body „Co je `entity_id`“ a „Kontrolní větve a sdílený stav“: otisk kontrolní kopie získá test oprávněným prvním odesláním na kontrolní záznam; ruční rezervace s varováním a volbou klienta má tři odeslání (zapisující je třetí); kontrolní kopie rozvrhu, pravidel a kontaktu nese jiné hodnoty a provádí se po porovnání odmítnuté kopie; kopie úpravy rezervace nese současná pole cíle kromě měněného; audit sdílených a vytvářecích akcí se porovnává počtem řádků, audit poznámek podle ID karty. Akce s přesměrováním vrací HTTP 200 s hlavičkou `x-action-redirect` (`<cesta>;<typ>`, porovnává se část před středníkem; 303 jen bez JavaScriptu).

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
- **Důkaz:** pět odpovědí v podobě A (`"code":"FOREIGN_REQUEST"`) nebo B (HTTP 4xx/5xx bez `"status":"saved"`); databáze: S1 a S2 shodné s krokem 1, 0 řádků služby „N“, 0 řádků `audit_log` s `entity_id` S1 a S2 a stejný počet řádků `service.created` před a po; kontrolní větev: kontrolní služby se změnily (`"status":"saved"`)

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
- **Předpoklady:** platná session; cílová karta „K1“ (jedinečné jméno, telefon, adresa) s poznámkami „P1“ (úprava) a „P2“ (smazání), vzorové zachycení operací z prohlížeče na vzorových kartách, kontrolní karty. Akce: `updateClientAction` (`admin-actions.ts:320-332`), `addNoteAction` (:334-340), `updateNoteAction` (:342-353), `deleteNoteAction` (:355-361) a **ostatní operace kartotéky:** `assignClientAction` (:309-315, přiřazení karty k potvrzené rezervaci) a potvrzení s výběrem karty (`confirmFromDetailAction` :159-165 a `confirmAction`, pole `client`), které po úspěchu zakládají nebo přiřazují kartu; smazání klienta řeší TC-02-85 (všechny operace kartotéky M-6 jsou tedy v TC-02-84 a 85). AK12 říká „nic nevrátí a nic nezmění“.
- **Kroky:**
  1. Test přečte K1, P1, P2 včetně `version` a počet poznámek K1; zapíše potvrzenou rezervaci „A“ a čekající „C1“ a „C2“ (každá s jedinečným jménem a telefonem, bez karty) a přečte jejich `status`, `version`, `client_id`.
  2. Test zachytí sedm požadavků z prohlížeče: čtyři operace karty a poznámek, přiřazení karty na vzorové potvrzené rezervaci a potvrzení s výběrem karty z detailu i z přehledu na vzorových čekajících rezervacích.
  3. Test pošle s platnou cookie a `Origin: https://evil.example`: úpravu K1 (nové jedinečné jméno a telefon), novou poznámku na K1, úpravu P1 (nový text), smazání P2, přiřazení K1 k potvrzené rezervaci „A“ a potvrzení čekající rezervace „C“ s výběrem K1 (z detailu i z přehledu, dvě rezervace C1 a C2). Při každé odpovědi test zapíše, která vrstva odmítla (Společné zásady).
  4. Test přečte K1, P1, P2 a počet poznámek K1 a hledá v odpovědích jedinečné hodnoty K1, P1 a P2 (jméno, telefon, adresu, texty).
  5. Kontrolní větev: tytéž kopie s vlastním Origin na kontrolní karty a kontrolní rezervace (potvrzená pro přiřazení, dvě čekající pro potvrzení).
- **Očekávaný výsledek:** Všech sedm požadavků je odmítnuto; K1, P1 a P2 jsou beze změny, nová poznámka nevznikla, A nemá přiřazeného klienta, C1 a C2 zůstaly čekající a nevznikla karta; v odpovědích není žádná hodnota z karty ani poznámek (AK12).
- **Důkaz:** sedm odpovědí v podobě A nebo B (u `confirmAction` B nebo C), v těle 0 shod hodnot z K1, P1, P2 (kromě vlastního vstupu); databáze: K1, P1, P2, A, C1, C2 shodné s krokem 1 (včetně `version`, `client_id`), počet poznámek K1 a karet beze změny, 0 řádků `audit_log` s `entity_id` K1, A, C1, C2; kontrolní větev: kontrolní karty se změnily

## TC-02-85: Smazání klienta s cizím Origin: první odeslání nic nevrátí a odeslání s platným otiskem nic nesmaže

- **AK:** TK-02/AK12
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** platná session; cílová karta „K2“ bez rezervací s jedinečným jménem a dvěma poznámkami; vzorové zachycení smazání z prohlížeče (první odeslání bez `confirm` i druhé s polem `confirm`) na vzorové kartě. Akce: `deleteClientAction` (`admin-actions.ts:366-378`). Kód: první odeslání bez `confirm` nic nemaže, ale vrací počet poznámek a otisk (`app_src/src/modules/clients/api.ts:207-208`); odeslání s otiskem karty a jejích poznámek v jejich verzích kartu i poznámky smaže. Otisk si test přečte z odpovědi prvního odeslání s vlastním Origin a platnou cookie na K2 (to ho nic nestojí, jen se ptá); nepoužívá se předvídání.
- **Kroky:**
  1. Test zapíše K2 a poznámky a přečte je.
  2. Test pošle kopii zachyceného prvního odeslání s platnou cookie a vlastním Origin (bez `confirm`) a z odpovědi přečte otisk a `noteCount` (musí být neprázdné, jinak `BLOKOVÁNO`).
  3. Test pošle s platnou cookie a `Origin: https://evil.example` první odeslání (bez `confirm`) a přečte odpověď.
  4. Test pošle s platnou cookie a `Origin: https://evil.example` odeslání s polem `confirm` = otisk z kroku 2.
  5. Test přečte K2 a její poznámky.
- **Očekávaný výsledek:** Odeslání z kroku 3 nevrátí počet poznámek ani otisk; odeslání z kroku 4 kartu ani poznámky nesmaže, i když má platný otisk a platnou cookie. K2 i obě poznámky existují (AK12).
- **Důkaz:** odpovědi kroků 3 a 4 v podobě A nebo B, bez `fingerprint`, bez `noteCount`, bez `"status":"confirm"`; databáze: K2 a obě poznámky existují beze změny, 0 řádků `audit_log` s akcí `client.deleted` pro K2; kontrolní větev: krok 2 vrátil stav `confirm` (kopie je platná) a stejné odeslání s otiskem a vlastním Origin kontrolní kartu smaže

## TC-02-86: Rezervace z cizího webu se neuloží

- **AK:** TK-02/AK14
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** vlastní aktivní služba „S“; den D (první otevřený den od pozítří) s aspoň dvěma navzájem se nepřekrývajícími volnými časy (délka služby a pauza se počítají; druhý čas nabídky původního dne by po uložení V ležel uvnitř V a kopie by narazila na `SLOT_TAKEN`, `app_src/src/modules/bookings/domain/availability.ts:117-124`); klient bez cookie majitelky; zachycení rezervace z prohlížeče (skutečný widget ALTCHA), která se uloží (vzorová rezervace „V“ s jedinečným jménem). Cílová rezervace „C“ nese jiné jedinečné jméno a telefon, čas, který zůstává volný i po uložení V (test ho přečte z nabídky po uložení V, jinak `BLOKOVÁNO`), nové `formToken` a čerstvé řešení ALTCHA z Node (Společné zásady). Akce: `createBookingAction` (`app_src/src/app/actions.ts:31-67`), odmítne `isFromThisSite` (:39) nebo dřív Next.js.
- **Kroky:**
  1. Klient v prohlížeči odešle formulář na den D a první čas (vzorová rezervace V); test zachytí požadavek.
  2. Test přečte počet řádků `bookings` se jménem C a `booking_submissions` pro adresu testu.
  3. Test pošle kopii zachyceného požadavku (pole `name`, `phone`, `time`, `formToken`, `altcha` vyměněná za hodnoty C) s hlavičkou `Origin: https://evil.example`.
  4. Test přečte odpověď a znovu `bookings` a `booking_submissions`.
  5. Kontrolní větev: tytéž hodnoty ve stejné kopii, ale s vlastním Origin.
- **Očekávaný výsledek:** Server kopii odmítne (podoba A, `"code":"FOREIGN_REQUEST"`, nebo podoba B) a rezervace C se neuloží (AK14). Řešení ALTCHA se při odmítnutí nespotřebuje a kopie je jinak platná, proto ji server s vlastním Origin přijme.
- **Důkaz:** odpověď kroku 3 (podoba A nebo B, bez `"status":"saved"`); databáze: 0 řádků `bookings` se jménem C po kroku 3, `booking_submissions` pro adresu testu beze změny po kroku 3, rezervace C neexistuje, takže její `entity_id` není znám; auditní záznam se proto hledá v okně kolem odeslání: počet řádků `audit_log` s akcí `booking.created` a `occurred_at` od okamžiku těsně před krokem 3 (čas databáze `now()` přečtený před odesláním) je 0 (testy běží po jednom workeru, jiný zápis v okně nevzniká); kontrolní větev: po kroku 5 právě 1 řádek `bookings` se jménem C, `status = 'pending'`

## TC-02-87: Rezervace s podobnými cizími hodnotami Origin se neuloží

- **AK:** TK-02/AK14
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-02-86 (stejná příprava). Hodnoty Origin: (a) `http://127.0.0.1:<port + 1>`, (b) `http://localhost:<port>`, (c) `http://127.0.0.1.evil.example:<port>`, (d) `https://evil.example:443`. Každá kopie má vlastní jedinečné jméno, telefon, `formToken`, čerstvé řešení ALTCHA (použité řešení by další kopii odmítlo z jiného důvodu) a **vlastní čas**, který zůstává volný po V i po ostatních kopiích (časy se navzájem nepřekrývají, jinak by případné uložení jedné kopie shodilo další z jiného důvodu a kontrolní kopie (a) by narazila na V; nenajde-li test pět takových časů ve dni D, použije další otevřené dny, jinak `BLOKOVÁNO`).
- **Kroky:**
  1. Test zachytí vzorovou rezervaci z prohlížeče jako v TC-02-86.
  2. Pro každou hodnotu (a) až (d) pošle test kopii s novým jménem, telefonem, `formToken`, řešením, vlastním volným časem a touto hlavičkou Origin.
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
  6. Kontrolní větev: tatáž kopie se správným heslem a vlastním Origin vytvoří session; odpověď nese hlavičku přesměrování na `/sprava` a `set-cookie` s `__Host-session` (ne `saved`, přihlášení po úspěchu volá `redirect`, `app_src/src/app/actions.ts:81-88`).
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
- **Důkaz:** odpověď kroku 3 v podobě B nebo C (bez `x-action-redirect`, bez `set-cookie` mazajícího `__Host-session`); databáze: řádek S2 existuje se stejným `expires_at`; `GET /sprava` s cookie S2 ukáže navigaci „Správa“ a tlačítko „Odhlásit“; kontrolní větev: po kroku 5 řádek S2 neexistuje a odpověď nese hlavičku přesměrování na `/sprava` a `set-cookie` mazající cookie (ne `saved`)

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

## TC-02-92: Každá z 25 akcí s Origin `null` se odmítne: první odeslání a odeslání bez vícefázových kroků

- **AK:** TK-02/AK18
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** matice 25 akcí ze Společných zásad; pro každou akci vlastní cílový záznam a dotčený řádek (rezervace, služba, rozvrh, pravidla, kontakt, blokace, karta, poznámka, session pro odhlášení, `sessions`, `login_attempts`, `bookings` a `booking_submissions` adresy testu pro veřejné formuláře), platná session majitelky (pro odhlášení druhá, aby ji akce nezrušila kontrolní větvi), katalog zachycených akcí. `Origin: null` posílají například stránky z lokálního souboru nebo z `iframe` v izolaci, proto je zvlášť v AK. Kód: aplikace `null` odmítá výslovně (`request-guard.ts:12`); chování Next.js k `null` dokumentace nepopisuje (neověřeno za běhu), proto je přípustná kterákoli podoba podle Společných zásad **včetně zapsané vrstvy, která rozhodla**.
- **Kroky:**
  1. Test připraví cíle všech 25 akcí a přečte jejich dotčené řádky.
  2. Smyčka přes 25 akcí: test pošle kopii s hlavičkou `Origin: null` (veřejné formuláře bez cookie majitelky, akce správy s platnou cookie; vícefázové akce jejich první odeslání) a přečte odpověď včetně hlaviček.
  3. Test po každé akci přečte dotčený řádek a `audit_log` cíle.
  4. Kontrolní větev: každá akce znovu se správným Origin na kontrolním záznamu (odpověď a účinek podle matice, u akcí s přesměrováním hlavička přesměrování).
- **Očekávaný výsledek:** Všech 25 odeslání je odmítnuto a nic se nezmění (AK18): rezervace se neuloží, session nevznikne ani se nezruší, pokus o přihlášení se nezapíše, žádný cíl se nezměnil a nevznikl audit ani karta. U každé akce je zapsáno, která vrstva odmítla; podoba B se uzná jen proti kontrolní větvi téže akce (Společné zásady).
- **Důkaz:** pro každou ze 25 akcí **vlastní odpověď** (podoba A, B nebo C podle akce, bez hlavičky přesměrování a bez `set-cookie` s `__Host-session`) a vlastní porovnání dotčeného řádku před a po, 0 řádků `audit_log` s `entity_id` cíle; `sessions`, `login_attempts`, `booking_submissions` adresy testu beze změny; kontrolní větev: všech 25 platných protějšků se provedlo podle matice

## TC-02-93: Skutečně zapisující krok vícefázových akcí s Origin `null` se odmítne, i když je cookie platná

- **AK:** TK-02/AK18
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** platná session; vícefázové a potvrzovací akce ze Společných zásad s cíli, kde druhé odeslání **skutečně zapisuje**: `deleteBookingAction` (rezervace „R“), `deleteClientAction` (karta „K“ bez rezervací s poznámkami), `cancelRangeAction` (den s rezervacemi), `deleteRangeAction` (den se zrušenými rezervacemi), `saveScheduleAction` (nový rozvrh nechává rezervaci „O“ mimo hodiny, druhé odeslání s `confirm`), `addBlockAction` (blokace přes rezervaci „P“), `updateBookingAction` (úprava, která porušuje pravidlo, druhé odeslání s `confirm`), `createManualBookingAction` (varování a volba klienta, druhé odeslání s `confirm` a `clientChecked`). Otisk (`confirm`) pro každou z nich test přečte z odpovědi **oprávněného prvního odeslání** se správným Origin (jen se ptá a nic nemění); chybí-li, `BLOKOVÁNO`. U ruční rezervace jsou oprávněná odeslání dvě (první vrátí otisk varování, druhé s `confirm` vrátí `clients.checked`) a odmítá se třetí, zapisující s `confirm` i `clientChecked` (`app_src/src/modules/bookings/api.ts:457-466`). Otisk je svázaný s cílem, proto kopie na kontrolní záznam nese otisk získaný stejným oprávněným odesláním na kontrolní záznam; u `saveScheduleAction` (globální rozvrh) se kontrolní kopie provede po porovnání odmítnuté kopie a rozvrh se pak vrátí (Společné zásady první dávky, „Kontrolní větve a sdílený stav“).
- **Kroky:**
  1. Test přečte dotčené řádky všech osmi cílů a počty řádků `audit_log` jejich `entity_id`.
  2. Test získá otisky oprávněnými prvními odesláními (u ruční rezervace i `checked` druhým oprávněným odesláním).
  3. Test pošle zapisující odeslání každé akce (u ruční rezervace třetí) s platným otiskem, platnou cookie a hlavičkou `Origin: null`.
  4. Test přečte stejné záznamy.
  5. Kontrolní větev: tytéž kopie s vlastním Origin na kontrolní záznamy provedou účinek (smazání, zrušení, nový rozvrh, blokace, úprava, ruční rezervace s přesměrováním).
- **Očekávaný výsledek:** Všech osm zapisujících odeslání je odmítnuto, i když mají platný otisk a platnou cookie, a nic se nezmění (AK18, AK12 pro kartu): R, K a její poznámky, rezervace pod blokací, rozvrh, upravená rezervace i dny jsou beze změny a ruční rezervace nevznikla.
- **Důkaz:** osm odpovědí (podoba A, B nebo C podle akce, bez hlavičky přesměrování, zapsaná vrstva); databáze: dotčené řádky shodné s krokem 1, 0 nových řádků `audit_log` s `entity_id` cílů; kontrolní větev: účinky platných protějšků na kontrolních záznamech

## TC-02-94: Každá z 25 akcí bez hlavičky Origin se odmítne (kontrola aplikace)

- **AK:** TK-02/AK19
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-02-92 (matice 25 akcí, cíle, dotčené řádky, katalog), ale kopie jsou bez hlavičky `origin` (pomocník `withoutHeader`, Společné zásady). Kód: Next.js požadavek bez Origin propustí (dokumentace), takže odmítnout ho musí **aplikace** (`app_src/src/app/request-guard.ts:12`, `actions.ts:39, 72, 92, 100`, `admin-actions.ts:75`); tento test case proto dokazuje kontrolu aplikace. Přípustná je jen podoba A (HTTP 200, `"status":"error"`, `"code":"FOREIGN_REQUEST"`) u akcí se stavem a podoba C (HTTP 200, bez účinku a bez přesměrování) u `logoutAction` a `confirmAction`; jiný stav HTTP je pád testu.
- **Kroky:**
  1. Test připraví cíle všech 25 akcí a přečte jejich dotčené řádky.
  2. Smyčka přes 25 akcí: test pošle kopii bez hlavičky `origin` (veřejné formuláře bez cookie majitelky, akce správy s platnou cookie; vícefázové akce jejich první odeslání).
  3. Test po každé akci přečte dotčený řádek, `audit_log` cíle, `bookings`, `booking_submissions`, `sessions` a `login_attempts` adresy testu.
  4. Kontrolní větev: tytéž kopie s vlastním Origin na kontrolní záznamy.
- **Očekávaný výsledek:** Všech 25 odeslání je odmítnuto a nic se nezmění (AK19): rezervace se neuloží, session nevznikne ani nezanikne, pokus o přihlášení se nezapíše, cíle zůstanou beze změny. Bez Origin by obešel ochranu každý, kdo pošle požadavek mimo prohlížeč; kontrola proto nesmí vynechat žádnou z akcí.
- **Důkaz:** pro každou ze 25 akcí vlastní odpověď (A nebo C, bez hlavičky přesměrování, bez `set-cookie` s `__Host-session`) a porovnání dotčeného řádku před a po; tabulky `sessions`, `login_attempts`, `booking_submissions` adresy testu beze změny; kontrolní větev: všech 25 platných protějšků provedlo účinek podle matice

## TC-02-95: Skutečně zapisující krok vícefázových akcí bez hlavičky Origin se odmítne, i když je cookie platná

- **AK:** TK-02/AK19
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-02-93 (osm zapisujících druhých kroků a jejich cíle, otisky z oprávněných prvních odeslání), ale kopie bez hlavičky `origin`. Přípustné podoby jen A (akce se stavem) a C, tedy HTTP 200 (Společné zásady, chybějící Origin).
- **Kroky:**
  1. Test přečte dotčené řádky osmi cílů a počty řádků `audit_log` jejich `entity_id`.
  2. Test získá otisky oprávněnými prvními odesláními (u ruční rezervace i `checked` druhým oprávněným odesláním, jako v TC-02-93).
  3. Test pošle zapisující odeslání každé akce (u ruční rezervace třetí) s platným otiskem, platnou cookie a bez hlavičky `origin`.
  4. Test přečte stejné záznamy.
  5. Kontrolní větev: tytéž kopie s vlastním Origin na kontrolní záznamy provedou účinek.
- **Očekávaný výsledek:** Všech osm zapisujících odeslání je odmítnuto a nic se nezmění (AK19, AK12 pro kartu), i když mají platný otisk a platnou cookie.
- **Důkaz:** osm odpovědí HTTP 200 (stav `error` s `FOREIGN_REQUEST`, bez hlavičky přesměrování); databáze: dotčené řádky shodné s krokem 1, 0 nových řádků `audit_log` s `entity_id` cílů; kontrolní větev: účinky platných protějšků

## TC-02-96: Rezervace s Origin vlastního webu se uloží (prohlížeč i kopie mimo prohlížeč)

- **AK:** TK-02/AK20
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** vlastní aktivní služba „S“; den D (první otevřený den od pozítří) s aspoň dvěma navzájem se nepřekrývajícími volnými časy (kopie „B“ bere čas, který je volný po uložení „A“, jako v TC-02-86); jedinečná jména a telefony; adresa v `x-forwarded-for`. Kontrolní případ, že ochrana nebrání běžnému použití.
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
  3. Majitelka v prohlížeči uloží kontakt beze změny hodnoty a test **výslovně zachytí požadavek uložení kontaktu** (vzorový, `saveContactAction`); pak pošle jeho kopii s jedinečným telefonem, Origin původu adresy a s cookie z prohlížeče.
  4. Majitelka klikne na „Odhlásit“; test počká na přihlašovací formulář.
- **Očekávaný výsledek:** Přihlášení uspěje, potvrzení se provede, kontakt se uloží a odhlášení session ukončí (AK20).
- **Důkaz:** E2E: navigace „Správa“ po přihlášení, formulář „Přihlášení“ po odhlášení; databáze: nový řádek `sessions` po kroku 1 a žádný po kroku 4, C `status = 'confirmed'` s řádkem `audit_log` `booking.confirmed` pro její `entity_id`, `contact` = jedinečný telefon (po testu se vrátí původní); API: odpověď kopie uložení kontaktu `"status":"saved"`; odpověď přihlášení a odhlášení nese hlavičku přesměrování na `/sprava` (ne stav `saved`), odpověď potvrzení z detailu `"status":"saved"`

## TC-02-98: Každá z 25 akcí se správným Origin provede svůj účinek (platný protějšek celé matice)

- **AK:** TK-02/AK20
- **Typ:** pozitivní
- **Vrstva:** API, databáze
- **Předpoklady:** matice 25 akcí ze Společných zásad; pro každou akci vlastní cíl, platná session (pro odhlášení zvláštní), katalog zachycených akcí; Origin je původ adresy. Tento test case je kontrolní případ „ochrana nebrání běžnému použití“ pro všechny akce, nejen pro rezervaci, přihlášení a kontakt; kontrolní větve ostatních test casů se opírají o stejné očekávání.
- **Kroky:**
  1. Test připraví cíle všech akcí a přečte jejich dotčené řádky a počty řádků auditu podle Společných zásad (u nově zakládaných služeb, blokací a ruční rezervace počet řádků `service.created`, `block.created`, `booking.created`); ID nové služby a blokace test po zápisu najde dotazem do databáze podle jedinečného názvu, resp. dne a času, protože odpověď `saved` ID nenese.
  2. Smyčka přes 25 akcí: test pošle kopii se správným Origin (vícefázové akce dvakrát: první odeslání, pak druhé s otiskem z odpovědi; ruční rezervace s varováním a volbou klienta třikrát) a přečte odpověď včetně hlaviček, bez následování přesměrování.
  3. Test po každé akci přečte dotčený řádek a `audit_log` cíle.
- **Očekávaný výsledek:** Každá akce provede účinek (AK20) a vrátí odpověď podle matice: `saved`, `confirm` u prvních odeslání mazání a hromadných operací, hlavička přesměrování u přihlášení, odhlášení, ruční rezervace, smazání rezervace a klienta, HTTP 200 bez stavu u potvrzení z přehledu.
- **Důkaz:** pro každou akci vlastní odpověď podle matice a změněný dotčený řádek (nová, změněná nebo smazaná řádka, session vznikla nebo zanikla) a řádek `audit_log` s `entity_id` cíle tam, kde akce audit zapisuje (přihlášení a odhlášení audit nezapisují)

## TC-02-99: Cizí Origin × 25 akcí: která vrstva odmítla a rozdíl proti platné kopii

- **AK:** TK-02/AK14, TK-02/AK15, TK-02/AK16, TK-02/AK17
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** matice a katalog jako v TC-02-98, Origin `https://evil.example`, platná cookie u akcí správy, vícefázové akce jejich první a (s otiskem z oprávněného prvního odeslání) druhé zapisující odeslání. Doplňuje TC-02-86, 88, 90 a 91, které jmenují rezervaci, přihlášení, odhlášení a potvrzení: AK14 až AK17 jsou ale z Z-3/AK1 „odeslání, která mění data“, takže matice pokrývá všechny akce. Smysl: u cizího Origin může odmítnout už Next.js a `isFromThisSite` se nespustí; test zapíše vrstvu a porovná s jinak totožnou platnou kopií (Společné zásady, „podoba B“).
- **Kroky:**
  1. Test připraví cíle akcí a přečte dotčené řádky.
  2. Smyčka přes 25 akcí: test pošle kopii s `Origin: https://evil.example`, přečte stav HTTP, tělo a hlavičky a zapíše vrstvu (`framework` nebo `aplikace`).
  3. Kontrolní větev: totožná kopie se správným Origin na kontrolní záznam (u vícefázových akcí s otiskem získaným oprávněným prvním odesláním na tento kontrolní záznam) vrátí HTTP 200 a účinek; u akcí s přesměrováním HTTP 200 s hlavičkou `x-action-redirect`.
  4. Test po každé akci přečte dotčený řádek a `audit_log` cíle.
- **Očekávaný výsledek:** Všech 25 odeslání je odmítnuto a nic se nezmění; žádná odpověď neobsahuje data z databáze. Odpověď 4xx/5xx se uzná jen proti kontrolní větvi téže akce.
- **Důkaz:** pro každou akci vlastní odpověď, zapsaná vrstva a dotčený řádek před a po shodný, 0 řádků `audit_log` s `entity_id` cíle; `sessions`, `login_attempts`, `booking_submissions` adresy testu beze změny; kontrolní větev: platný protějšek provedl účinek podle matice
