# Test casy: Integrita dat a souběžná odeslání

Story: TK-04

## Rozsah

- TK-04/AK1
- TK-04/AK2
- TK-04/AK3
- TK-04/AK4
- TK-04/AK5
- TK-04/AK6
- TK-04/AK7
- TK-04/AK8
- TK-04/AK9
- TK-04/AK10

## Odloženo

Žádné: všech deset kritérií TK-04 je v Rozsahu.

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich.

- **Číslování.** README předepisuje `TC-<číslo story>-<pořadí>`, kontrola (`scripts/lib/test-cases.mjs:9`) přijímá jen tvar `TC-nn-nn` a pro technická kritéria nemá vlastní předponu. TK-04 má proto číslo 04 stejně jako US-04, jejíž dávky používají `TC-04-01` až `TC-04-14` a `TC-04-21` až `TC-04-36`. Aby tag `@TC-04-nn` v testu neznamenal dvě věci, má tato dávka čísla od 61 (`TC-04-61` až `TC-04-79`; volná čísla pro další test casy jsou `TC-04-80` až `TC-04-99`).
- **Databáze a role.** Test má jedinou databázovou roli, vlastníka `massage_app` (fixtura `db`, `support/fixtures.ts:59-67`, adresa z `playwright.config.ts:35`). Adresa role `massage_runtime`, pod kterou běží aplikace, jde jen do aplikace (`playwright.config.ts:50`) a test nesmí sahat na `process` (`scripts/lib/lint-tests.mjs:20`). Omezení z AK1 až AK3 a AK9 platí pro každou roli (ani vlastník tabulky je neobejde), proto tam stačí vlastník. AK8 mluví o účtu aplikace: test case ho dělá tak, že na spojení vlastníka otevře transakci a přepne ji příkazem `SET LOCAL ROLE massage_runtime`. Smí to, protože vlastník je členem té role (`grant massage_runtime to massage_app`, `scripts/setup/pg-install.mjs:107`) a volba SET je u členství ve výchozím stavu zapnutá (dokumentace PostgreSQL, GRANT a SET ROLE, Context7). Práva role nastavuje `app_src/scripts/db/runtime-grants.sql` (volá ho `app_src/scripts/db/migrate.mjs:25`): mazání ze `services` je jí dovolené (řádek 10), takže odmítnutí musí přijít z omezení tabulky, ne z chybějícího práva. Když databáze přepnutí role odmítne jakoukoli chybou (např. SQLSTATE `42501`, nebo role neexistuje), je výsledek `BLOKOVÁNO: role massage_runtime není pro vlastníka dostupná`; týká se to jen samotného příkazu přepnutí. Transakce s přepnutou rolí je celá v bloku `try` s `finally`, který ji zruší (`ROLLBACK`) a spojení ukončí, i když krok mezi tím spadne (např. smazání služby na mutantovi bez cizího klíče projde): jinak by otevřená transakce držela zámek řádku a úklid fixtur by na něm čekal.
- **Omezení, o která se test cases opírají (z migrací, štítek `kód`).** `bookings_no_overlap`: `EXCLUDE USING gist (tstzrange(starts_at, ends_at, '[)') WITH &&) WHERE status <> 'cancelled'` (`app_src/migrations/0005_booking-location-and-overlap-guard.sql:6-7`), chyba `23P01`; platí přes celou tabulku, bez ohledu na službu a místo, a konec rozsahu se nepočítá (`[)`), takže navazující časy se nepřekrývají (dokumentace PostgreSQL, rozsahové typy, Context7). `bookings_service_id_services_id_fk`: cizí klíč bez `ON DELETE`, tedy `NO ACTION` (`0001_service-seed-and-booking-service-key.sql:3`), chyba `23503`. `blocks_ends_after_start`: `CHECK (ends_at > starts_at)` (`0004_settings.sql:5`), chyba `23514`. Jiné omezení na `blocks` a na překryv blokace s rezervací v databázi není (rezervaci přes blokaci zastavuje jen aplikace, `app_src/docs/spec.md`, rozhodnutí 2026-11-07). AK žádá jen „odmítne chybou“. Kód chyby a název omezení jsou proto z kódu a test je ověřuje navíc, aby zápis nespadl z jiného důvodu (špatné pole): ostatní pole zapisované řádky plní podle kontrol z `0010_phase5-location-address-phone.sql:13-17` a `0013_phase6-cancel-source-version.sql:7` (jméno 1 až 100 znaků bez mezer na krajích, telefon `NNN NNN NNN`, adresa 5 až 200 znaků jen u „u klienta doma“, zrušená rezervace má `cancelled_by`).
- **Sdílená tabulka.** Překryv hlídá databáze přes všechny rezervace, ne jen přes ty z testu. Test case proto před prvním zápisem ověří, že v rozsahu dne, který použije, není žádná nezrušená rezervace; zbytek jiného testu je `BLOKOVÁNO: v použitém čase je cizí rezervace`, ne pád (příprava dat není splněna). Tahle kontrola hlídá jen nezrušené rezervace, proto závěrečné čtení v test casech s přímým zápisem počítá jen řádky testu (podle zapsaných `id` a jmen z pokusů), ne všechny řádky rozsahu: cizí zrušená rezervace v rozsahu test neshodí.
- **Den, služby, jména.** Den „D“ je první otevřený den od pozítří (pomocná funkce `firstOpenDayFromDayAfterTomorrow`; zítřek se po uzávěrce zavírá). Každý test si připraví vlastní aktivní službu „A“ (délka 60 minut, jedinečný název) a tam, kde je to řečeno, službu „B“ (90 minut). Každá zapisovaná nebo odesílaná rezervace má jedinečné jméno (jen ASCII, např. `QA Soubeh <jedinečný>`) a jedinečný telefon ve tvaru `NNN NNN NNN` s první číslicí 1 až 9 (databáze i formulář nulou začínající číslo odmítnou: `schema.ts:49`, `contracts.ts:8`); jména se zaregistrují k úklidu před zápisem nebo odesláním. Časy se píší v pražském čase, `HH:MM` od půlnoci dne D.
- **Zápis přímo do databáze (AK1 až AK3, AK8, AK9).** Rezervace i blokace zapisuje test přímo do tabulek (příprava a zkoušený zápis); zapisuje je pomocnými funkcemi `support/`, které umožní libovolný začátek, konec a stav (`insertOccupying`, `cancelByOwner`, blokace `support/blocks.ts`). Zápis, který databáze odmítne, vrátí chybu `pg` s polem `code` (SQLSTATE) a `constraint`; test ji zachytí a tato dvě pole porovná. „Zachytí“ znamená bez `catch` v kódu testu (lint `scripts/lib/lint-tests.mjs:13` ho zakazuje v `tests/`, `pages/`, `data/` i `support/`): přes `expect(...).rejects` s kontrolou `code` a `constraint`, nebo přes pomocnou funkci v `support/` bez `catch` (např. `try`/`finally` a výsledek vrácený jako hodnota; konkrétní tvar volí implementátor). Zápis, který projde, test dokládá čtením řádku zpět; zapsané blokace si test pamatuje podle `id` a hledá je podle něj. Hodiny serveru se tu nepoužívají, protože server se nevolá.
- **Čas serveru (AK4 až AK7).** Souběžná odeslání nepotřebují skutečný čas: test nastaví hodiny serveru fixturou `serverClock` na dnešek 12:00 v Praze před první akcí, která volá server (včetně výzvy ALTCHA), a nechá je do konce testu (po testu je fixtura vrátí). Den D se spočítá ze stejného „dneška“, ze kterého se hodiny nastavují, takže test nezávisí na tom, kdy běh začal (např. těsně před půlnocí). Hodiny serveru působí i na ALTCHA (preload nahrazuje `Date` v celém procesu, `docs/decisions.md`, Řízení času a Druhý názor na koncept dávky 2 v US-05), proto se všechna řešení vyžádají až po nastavení hodin a hodiny se pak už nemění. Pracovní dobu dne D (9:00 až 17:00) a pravidla (mřížka 30 minut, pauza na přesun 30, pauza u nás 0, uzávěrka 18:00, 90 dní) si test zapíše sám (`setWeekday`, `useRules` v `support/settings.ts`) a po testu vrátí původní stav, i když spadne.
- **Souběžné odeslání: jak vznikne a jak test pozná, že souběh nastal (AK4 až AK7).** Server souběh nezajistí za test: Next.js posílá serverové akce z jednoho prohlížeče po jedné a server je neřadí (dokumentace Next.js, Server Actions, Context7), proto vzniká souběh jen z oddělených HTTP požadavků. Zároveň `Promise.all` nezaručí, že se požadavky na serveru opravdu překrývají (stejné upozornění je v TC-05-37, `docs/test-cases/US-05-odolnost-odeslani.md`). Test proto souběh vynutí a pozná podle stavu databáze, ne podle času:
  - Zdroj požadavků: test nechá v prohlížeči proběhnout běžný postup až po klik na „Odeslat rezervaci“ (skutečný widget ALTCHA), požadavek serverové akce zachytí a odeslání v prohlížeči zruší (`page.route` s `abort`, jako v TC-05-37), takže se nic neuloží. Z něj vyrobí kopie (`support/replay.ts`, `withFields`): každá kopie má vlastní `formToken` (nový UUID), jméno, telefon a vlastní řešení ALTCHA spočítané v Node (`support/altcha.ts`, `solvedAltcha`; všechna řešení se spočítají před odesláním), a podle test casu `time`, `serviceId`, `location`. Pole, které zachycené tělo nemá, je `BLOKOVÁNO` (už to dělá `withFields`: příprava testu nejde provést). U kopie pro místo „u nás“ vyrobené ze zachyceného odeslání „u klienta doma“ zůstane v těle pole `address`; server ho u „u nás“ zahodí (`app_src/src/modules/bookings/api.ts:259-266`).
  - Vstupní kontrola dne D: protože kopie poběží proti sdílené tabulce, test před odesláním ověří, že na dni D (celý den) není žádná nezrušená rezervace ani blokace (`blocks`); jinak `BLOKOVÁNO: v použitém dni je cizí rezervace nebo blokace`. Cizí rezervace nebo blokace by totiž změnila výsledek kontroly času a mezery (`availability.ts:113, 117-124`), i když na čase testu samém není. Kontrola je součástí kroku 1 každého z TC-04-67 až 72 a 79 (u TC-04-69 kroku 2) a je před prvním odesláním, včetně vzorového uložení.
  - Vynucení překryvu (štítek `kód`: zámek je interní řešení aplikace, ne požadavek AK4 až AK7; zvolený postup viz `docs/decisions.md`, Souběh v testech): aplikace bere před každým zápisem rezervace jeden společný zámek, `pg_advisory_xact_lock(4210001)` (`app_src/src/db/transaction.ts:25-28`, volá ho `lockBookingWrites` v `app_src/src/modules/bookings/db/repository.ts:12-14` hned na začátku transakce odeslání, `api.ts:167`; jiné použití advisory zámku v aplikaci není). Test si ten zámek vezme sám: na spojení vlastníka otevře transakci, příkazem `select pg_advisory_xact_lock(4210001)` zámek získá, pak všechny kopie odešle najednou a zámek drží, dokud server nepotvrdí souběh. Zámek se uvolní zrušením transakce a spojení se při úklidu v každém případě ukončí (i když test spadne), aby jiné testy nezůstaly viset.
  - Důkaz souběhu: test čeká na stav databáze (`expect.poll`, ne pevný čas), dokud v `pg_locks` nejsou aspoň dvě neudělené žádosti o zámek `advisory` s klíčem 4210001 (`classid = 0`, `objid = 4210001`, `objsubid = 1`, `granted = false`, v databázi testu; význam sloupců podle dokumentace PostgreSQL, pg_locks, Context7). To znamená, že aspoň dvě transakce serveru čekají na zámek současně, tedy se opravdu překrývají; teprve pak test transakci zruší a zámek se uvolní. Žádný požadavek přitom nesmí být dřív zodpovězen (odpověď před uvolněním zámku je pád testu: server požadavek odmítl dřív, než došel k zámku; před zámkem odmítá jen kontrola původu `isFromThisSite` (`app_src/src/app/actions.ts:39`) a kontrola tvaru vstupu (`api.ts:160-161`), neplatné řešení ALTCHA se vrací až po zámku, `api.ts:163, 179`, aby prošlo opakované odeslání téhož `formToken`). Aplikace má spojení do databáze jen dvě (`app_src/src/db/client.ts:26`), proto u dvaceti požadavků čekají na zámku nejvýš dva a ostatní čekají na volné spojení; „souběh“ tu znamená aspoň dvě čekající transakce a všechny ostatní požadavky odeslané dřív, než se zámek uvolní.
  - Když se kopie na zámku do limitu nezařadí do fronty (v `pg_locks` nejsou aspoň dvě čekající žádosti), je to pád testu se zprávou „aplikace nečeká na zámek zápisů“ (zpráva uvede, kolik žádostí čekalo a kolik odpovědí už přišlo), ne `BLOKOVÁNO`: zámek drží test sám, takže jediná rozumná příčina je aplikace (zámek chybí nebo je jinde). Mutant, který zámek z aplikace odstraní, tak test zabije na tomto čekání (README: test se musí na mutantovi vidět spadnout). Že aplikace jinak souběh zvládne, dokládají řádky databáze a odpovědi po uvolnění zámku.
  - Limit čekání na frontu na zámku je 5 s (stejně jako `expect.timeout` v `playwright.config.ts:26`), tedy s rezervou pod 10 s: žádost o spojení, která čeká na volné spojení déle než `connectionTimeoutMillis: 10_000` poolu aplikace (`app_src/src/db/client.ts:25-26`), skončí chybou spojení. Kdyby test držel zámek déle, kopie by padaly na tom limitu a ne na logice aplikace a výsledek by nešlo posuzovat. Zámek se proto drží jen do prvního důkazu souběhu.
  - Úklid při pádu: celé držení zámku, odeslání kopií a čekání je v bloku `try` s `finally`. `finally` (1) zruší transakci se zámkem a ukončí spojení, (2) počká na `Promise.allSettled` všech přísliby odeslaných kopií (každá skončí odpovědí nebo chybou spojení, nejvýš do limitu testu), a teprve (3) se obnoví fixtury (hodiny serveru, pravidla, rozvrh, služby, rezervace). Jinak by kopie, která na zámku ještě čeká, mohla po úklidu zapsat rezervaci ke službě, která už neexistuje, nebo za jiných hodin a pravidel, a rozbít další test.
  - Pořadí přidělení zámku: dokumentace PostgreSQL pořadí, v jakém se čekajícím přidělí zámek, nezaručuje (Context7: o pořadí mluví jen u funkcí v dotazu, ne u fronty). Test proto vítěze neočekává předem, ale zaznamená ho a posuzuje výsledek vůči oběma možnostem. Kde záleží na tom, která kopie dorazí k zámku první (TC-04-70 a TC-04-79), test je posílá postupně (první kopie, čekání na jednu čekající žádost, druhá kopie, čekání na dvě) a pořadí zkouší opakováním, viz tam.
  - Vzorové uložení: aby se tvar odpovědi ověřil dřív, než na něm test cokoli staví, pošle test po zachycení (bez zámku, s vlastním jménem, telefonem, `formToken` a řešením) kopii požadavku na čas daleko od zkoušených (15:00 dne D, stejná služba a místo jako zachycené odeslání) a ověří, že odpověď je HTTP 200 a nese `"status":"saved"` a hodnoty shrnutí vlastního požadavku (název služby, jméno, telefon; pole `when` odpověď také nese, ale test ho neporovnává, `actions.ts:62`). Rezervace se uklidí a zkoušených časů se netýká (pauza je nejvýš 60 minut, rezervace 15:00 je od 09:00 až 11:30 vzdálená víc). Když vzorové uložení neprojde, test spadne (nejde o souběh, ale o základní odeslání); po něm je každá odpověď HTTP 200, která nenese ani `"status":"saved"`, ani `"status":"error"`, pád testu.
  - Po uvolnění zámku server vyřizuje požadavky jeden po druhém a každý další už vidí rezervaci předchozího (`api.ts:189`, `dayInput` se čte až po zámku). Pořadí vyřízení se nepředpokládá: test nezná předem, který požadavek uspěje, a posuzuje výsledek vůči oběma možnostem.
- **Odpovědi serveru.** Odpověď serverové akce je text ve formátu Next.js; test v ní hledá jen podřetězce (`savedMarkers`, `refusedMarkers` v `support/replay.ts`), ne celou strukturu. Uložení: `"status":"saved"` a hodnoty shrnutí vlastního požadavku (název služby, jméno, telefon). Odmítnutí: `"status":"error"` a kód chyby. Odpověď, která není HTTP 200, je pád testu, ne `BLOKOVÁNO`. Odpověď s HTTP 200, která nenese ani `"status":"saved"`, ani `"status":"error"`, je pád testu (tvar odpovědi ověřilo vzorové uložení, viz Souběžné odeslání). Odpověď s jiným kódem chyby, než test case uvádí (např. `BOT_CHECK_FAILED`, `BOT_CHECK_USED`, `IP_LIMIT`, `PHONE_LIMIT`, `FOREIGN_REQUEST`, `UNEXPECTED`), je pád testu: odmítnutí nepřišlo z důvodu, který test zkouší, nebo aplikace spadla (např. výjimka databáze místo kontroly). Kód `SLOT_TAKEN` je z kódu (`app_src/src/modules/bookings/domain/availability.ts:113-133`, text pro klienta `app_src/src/texts/cs.ts:440`, štítek `kód`: AK říká jen „odmítne se“); zajišťuje, že odmítnutí vzniklo kontrolou obsazeného času nebo mezery.
- **Co dokazuje uložení a odmítnutí.** Databáze (tabulka `bookings` podle jedinečných jmen z testu a podle začátku v čase testu), ne hláška klientovi. U souběhu se odpovědi serveru a řádky databáze porovnávají: rezervace, kterou odpověď označila za uloženou, je v databázi právě jednou s jménem a telefonem svého požadavku; rezervace, kterou odmítla, v databázi není. Počet rezervací „v čase“ se počítá funkcí `countOpenStartingAt` (nezrušené rezervace s daným začátkem).
- **Klient a adresa.** Každý test má vlastní adresu v `x-forwarded-for` (fixtura `extraHTTPHeaders`, `support/fixtures.ts:123-128`) a požadavky z Node posílají stejnou adresu jako zachycené odeslání (`support/replay.ts:29-40`); adresy testů se tedy nesdílejí a prázdná adresa `unknown` (`request-guard.ts:24`) se nepoužije. Limit 10 uložených rezervací za hodinu na adresu se u těchto test casů nedotkne (nejvíc uloží TC-04-70 a TC-04-79: vzorové uložení a nejvýš tři opakování, tedy čtyři rezervace) a limit 2 budoucích rezervací na telefon také ne (každá rezervace má vlastní telefon), takže jediná příčina odmítnutí je obsazený čas nebo mezera.
- **Úklid.** Všechny rezervace, blokace a služby zapsané testem se po testu uklidí fixturami (`testBookings`, `testBlocks`, `testServices`), i když test spadne; řádek, který omezení nechalo projít, se smaže stejně. Pravidla a rozvrh vrací `testSettings`, kontaktní údaje se tu nemění. Pořadí při pádu souběhu viz „Úklid při pádu“ výše. Mimo `bookings` zůstává po souběhu: řádky `audit_log` (akce `booking.created` uložených rezervací; tabulka je jen pro přidávání, aplikační role je nemůže smazat), záznamy pro limit adresy v `booking_submissions` (adresa testu z `x-forwarded-for`) a spotřebované výzvy ALTCHA v `altcha_used_challenges` (i odmítnuté kopie je spotřebují, `app_src/src/modules/protection/api.ts:69-77`). Test si zapamatuje `id` svých rezervací (i těch, které sám smaže v průběhu, např. v opakováních TC-04-70 a TC-04-79, a rezervace vzorového uložení: `id` se zapíše před smazáním, aby šly z `audit_log` uklidit i řádky z dřívějších opakování), adresu testu a identifikátory výzev (`nonce`), tyto řádky po sobě smaže jako vlastník (podle `entity_id`, adresy a identifikátorů, nikdy plošně) a v ověřeních hledá jen své řádky, ne absolutní počty. Databáze se navíc zakládá znovu při každém běhu (`docs/decisions.md`, Údržba soudců, Testovací databáze znovu v každém běhu), takže případný zbytek po pádu přežije nejvýš do konce běhu.

## TC-04-61: Zápis rezervace, která se překrývá s čekající rezervací, databáze odmítne (pět podob překryvu)

- **AK:** TK-04/AK1
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** den D; aktivní služba „A“ (60 minut) připravená testem; čekající rezervace „R0“ u nás od 09:00 do 10:00 zapsaná přímo (stav `pending`). Zkoušené zápisy jsou všechny „u nás“, služba „A“, stav `pending` (v kroku 8 `confirmed`), každý s vlastním jménem a telefonem, ostatní pole platná. Zápis přímo do tabulky obchází aplikaci, jak AK předpokládá (zdroj R-01/AK6).
- **Kroky:**
  1. Test ověří, že v rozsahu 08:00 až 12:00 dne D není žádná nezrušená rezervace (sdílená tabulka).
  2. Test zapíše rezervaci R0 (09:00 až 10:00, `pending`).
  3. Test se pokusí zapsat rezervaci 09:00 až 10:00 (stejný čas) a zachytí chybu databáze.
  4. Test se pokusí zapsat rezervaci 09:30 až 10:30 (začíná uvnitř R0) a zachytí chybu databáze.
  5. Test se pokusí zapsat rezervaci 09:15 až 09:45 (celá uvnitř R0) a zachytí chybu databáze.
  6. Test se pokusí zapsat rezervaci 08:30 až 10:30 (R0 je celá uvnitř ní) a zachytí chybu databáze.
  7. Test se pokusí zapsat rezervaci 08:30 až 09:30 (zasahuje do R0 na začátku) a zachytí chybu databáze.
  8. Test se pokusí zapsat rezervaci 09:30 až 10:30 ve stavu `confirmed` (potvrzená rezervace přes čekající) a zachytí chybu databáze.
  9. Test načte z databáze rezervace dne D v rozsahu 08:00 až 12:00, které patří testu (R0 podle `id`), a rezervace se jmény ze svých šesti pokusů.
- **Očekávaný výsledek:** Databáze každý ze šesti zápisů (pět ve stavu `pending`, jeden ve stavu `confirmed`) odmítne chybou a v tabulce zůstane jen původní rezervace R0 (AK1).
- **Důkaz:** v krocích 3 až 8 pokaždé chyba se SQLSTATE `23P01` a omezením `bookings_no_overlap` (kód, viz Společné zásady); v kroku 9 mezi řádky testu právě jeden, a to R0 se stejným `id`, stavem `pending` a časem 09:00 až 10:00; žádné ze šesti jmen z pokusů v tabulce `bookings` není

## TC-04-62: Zápis, který se překrývá s potvrzenou rezervací, databáze odmítne i pro jiné místo a jinou službu

- **AK:** TK-04/AK1
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** den D; aktivní služby „A“ (60 minut) a „B“ (90 minut) připravené testem; potvrzená rezervace „R0“ služby „A“ u klienta doma (adresa 5 až 200 znaků) od 09:00 do 10:00 zapsaná přímo (stav `confirmed`). Kód: omezení nezná místo ani službu, jen čas a stav (`0005_booking-location-and-overlap-guard.sql:6-7`); test ověří, že to tak i funguje.
- **Kroky:**
  1. Test ověří, že v rozsahu 08:00 až 12:00 dne D není žádná nezrušená rezervace.
  2. Test zapíše rezervaci R0 (09:00 až 10:00, `confirmed`, u klienta doma, služba „A“).
  3. Test se pokusí zapsat rezervaci u nás, služba „A“, 09:30 až 10:30 (jiné místo, stav `pending`) a zachytí chybu databáze.
  4. Test se pokusí zapsat rezervaci u nás, služba „B“, 09:00 až 10:30 (jiné místo, jiná služba, stejný začátek, stav `pending`) a zachytí chybu databáze.
  5. Test se pokusí zapsat rezervaci u klienta doma, služba „A“, 09:00 až 10:00 (stejné místo, stejný čas, stav `pending`) a zachytí chybu databáze.
  6. Test načte z databáze rezervace dne D v rozsahu 08:00 až 12:00, které patří testu (R0 podle `id`), a rezervace se jmény ze svých tří pokusů.
- **Očekávaný výsledek:** Překryv s potvrzenou rezervací databáze odmítne stejně jako s čekající, bez ohledu na místo a službu; v tabulce zůstane jen R0 (AK1).
- **Důkaz:** v krocích 3 až 5 pokaždé SQLSTATE `23P01` a omezení `bookings_no_overlap`; v kroku 6 mezi řádky testu právě jeden, R0, se stavem `confirmed` a stejným `id`; žádné ze tří jmen z pokusů v tabulce není

## TC-04-63: Rezervace začínající přesně v čase konce jiné se zapíše, začínající o minutu dřív se odmítne

- **AK:** TK-04/AK2
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** den D; aktivní služba „A“ připravená testem; dvě čekající rezervace zapsané přímo, u nás: „R0“ od 09:00 do 10:00 a „R1“ od 13:00 do 14:00 (jsou daleko od sebe, takže zápisy u R0 a u R1 se navzájem neovlivní). Z R-01/AK5: konec rozsahu se nepočítá, navazující rezervace se nepřekrývají, překryv o 1 minutu ano.
- **Kroky:**
  1. Test ověří, že v rozsahu 08:00 až 16:00 dne D není žádná nezrušená rezervace.
  2. Test zapíše rezervace R0 (09:00 až 10:00) a R1 (13:00 až 14:00).
  3. Test zapíše rezervaci „N0“ od 10:00 do 11:00 (začíná přesně v čase konce R0).
  4. Test zapíše rezervaci „N1“ od 13:59 do 14:59 (začíná o 1 minutu před koncem R1) a zachytí chybu databáze.
  5. Test načte z databáze rezervace dne D v rozsahu 08:00 až 16:00, které patří testu (R0, R1 a N0 podle `id`), a rezervaci se jménem z kroku 4.
- **Očekávaný výsledek:** Zápis N0 projde; zápis N1 databáze odmítne, protože se s R1 překrývá o 1 minutu (AK2).
- **Důkaz:** krok 3 skončí bez chyby; krok 4 skončí SQLSTATE `23P01` a omezením `bookings_no_overlap`; krok 5: z řádků testu jsou v tabulce právě tři, R0, R1 a N0 (N0 s časem 10:00 až 11:00 a stavem `pending`), jméno N1 tam není

## TC-04-64: Rezervace končící přesně v čase začátku jiné se zapíše, končící o minutu později se odmítne

- **AK:** TK-04/AK2
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** jako TC-04-63, ale z opačné strany: čekající rezervace „R0“ od 10:00 do 11:00 a „R1“ od 14:00 do 15:00, obě u nás. AK2 jmenuje začátek nové rezervace v čase konce existující; tento test case doplňuje stejnou hranici pro konec nové rezervace v čase začátku existující, protože omezení je souměrné a změna hraničního znaku (`[)` na `[]`) by se projevila na obou stranách (štítek `kód`: `0005_booking-location-and-overlap-guard.sql:6-7`).
- **Kroky:**
  1. Test ověří, že v rozsahu 08:00 až 16:00 dne D není žádná nezrušená rezervace.
  2. Test zapíše rezervace R0 (10:00 až 11:00) a R1 (14:00 až 15:00).
  3. Test zapíše rezervaci „N0“ od 09:00 do 10:00 (končí přesně v čase začátku R0).
  4. Test zapíše rezervaci „N1“ od 13:01 do 14:01 (končí o 1 minutu po začátku R1) a zachytí chybu databáze.
  5. Test načte z databáze rezervace dne D v rozsahu 08:00 až 16:00, které patří testu (R0, R1 a N0 podle `id`), a rezervaci se jménem z kroku 4.
- **Očekávaný výsledek:** Zápis N0 projde; zápis N1 databáze odmítne (překryv o 1 minutu) (AK2, zdroj R-01/AK5).
- **Důkaz:** krok 3 bez chyby; krok 4 SQLSTATE `23P01` a omezení `bookings_no_overlap`; krok 5: z řádků testu právě tři, R0, R1 a N0 (09:00 až 10:00), jméno N1 tam není

## TC-04-65: Na čas, který obsazuje jen zrušená rezervace, jde zapsat novou; dokud byla rezervace čekající, zápis se odmítal

- **AK:** TK-04/AK3
- **Typ:** pozitivní
- **Vrstva:** databáze
- **Předpoklady:** den D; aktivní služba „A“ připravená testem; čekající rezervace „R0“ u nás od 09:00 do 10:00 zapsaná přímo. Zrušení dělá test přímo v tabulce (`cancelByOwner`: stav `cancelled`, `cancelled_by = 'owner'`, jak vyžaduje `0013_phase6-cancel-source-version.sql:7`); je to příprava, ne zkoušené chování.
- **Kroky:**
  1. Test ověří, že v rozsahu 08:00 až 12:00 dne D není žádná nezrušená rezervace.
  2. Test zapíše rezervaci R0 (09:00 až 10:00, `pending`).
  3. Kontrola příčiny: test se pokusí zapsat rezervaci „N0“ na stejný čas 09:00 až 10:00 a zachytí chybu databáze.
  4. Test zruší rezervaci R0.
  5. Test zapíše rezervaci „N1“ na stejný čas 09:00 až 10:00 (jiné jméno a telefon než v kroku 3).
  6. Test načte z databáze rezervace dne D v rozsahu 08:00 až 12:00, které patří testu (R0 a N1 podle `id`), a rezervaci se jménem N0.
- **Očekávaný výsledek:** Dokud je R0 čekající, zápis na její čas databáze odmítne; po zrušení R0 zápis na stejný čas projde, protože čas obsazuje jen zrušená rezervace (AK3).
- **Důkaz:** krok 3: SQLSTATE `23P01` a omezení `bookings_no_overlap`; krok 5: bez chyby; krok 6: z řádků testu právě dva, R0 se stavem `cancelled` (stejné `id`, čas 09:00 až 10:00) a N1 se stavem `pending` (09:00 až 10:00); jméno N0 v tabulce není

## TC-04-66: Čas obsazený jen zrušenými rezervacemi je pro zápis volný a nová rezervace ho obsadí

- **AK:** TK-04/AK3
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** den D; aktivní služba „A“ připravená testem. Dvě zrušené rezervace na týž čas a částečný překryv s nimi jsou hraniční případy: podmínka omezení (`WHERE status <> 'cancelled'`, `0005_booking-location-and-overlap-guard.sql:7`) vynechává zrušené rezervace úplně, takže ani dvě zrušené se navzájem nemusí vylučovat.
- **Kroky:**
  1. Test ověří, že v rozsahu 08:00 až 12:00 dne D není žádná nezrušená rezervace.
  2. Test zapíše přímo ve stavu `cancelled` rezervaci „Z0“ od 09:00 do 10:00 u nás.
  3. Test zapíše přímo ve stavu `cancelled` rezervaci „Z1“ od 09:00 do 10:00 u nás (týž čas jako Z0).
  4. Test zapíše rezervaci „N0“ ve stavu `pending` od 09:30 do 10:30 (překrývá obě zrušené jen částečně).
  5. Kontrola, že nová rezervace čas teď obsazuje: test se pokusí zapsat rezervaci „N1“ od 10:00 do 10:30 (uvnitř N0) a zachytí chybu databáze.
  6. Test načte z databáze rezervace dne D v rozsahu 08:00 až 12:00, které patří testu (Z0, Z1 a N0 podle `id`), a rezervaci se jménem N1.
- **Očekávaný výsledek:** Zápis druhé zrušené rezervace na týž čas i zápis nové rezervace přes zrušené projdou (AK3); nová rezervace pak čas obsazuje a další překrývající se zápis databáze odmítne.
- **Důkaz:** kroky 3 a 4 bez chyby; krok 5: SQLSTATE `23P01` a omezení `bookings_no_overlap`; krok 6: z řádků testu právě tři, Z0 a Z1 se stavem `cancelled` a N0 se stavem `pending` (09:30 až 10:30); jméno N1 v tabulce není

## TC-04-67: Dva klienti odešlou současně rezervaci na stejný čas, uloží se jedna a druhá se odmítne

- **AK:** TK-04/AK4
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** postup „Souběžné odeslání“ ze Společných zásad; hodiny serveru na dnešek 12:00; den D s pracovní dobou 9:00 až 17:00 a výchozími pravidly; aktivní služba „A“ (60 minut); dva klienti „K1“ a „K2“, každý s vlastním jménem, telefonem, `formToken` a řešením ALTCHA; místo „U nás“, oba na 10:00. Další příčina odmítnutí než obsazený čas je vyloučená: časy jsou na mřížce, v pracovní době, telefony jsou různé a platné, řešení jsou různá a čerstvá.
- **Kroky:**
  1. Test nastaví hodiny serveru, zapíše pracovní dobu a pravidla, připraví službu „A“ a ověří, že na dni D není žádná nezrušená rezervace ani blokace (vstupní kontrola, Společné zásady).
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu „A“ a den D, klikne na „Zobrazit volné časy“, vybere 10:00, vyplní jméno a telefon a klikne na „Odeslat rezervaci“; test odeslání zachytí a zruší a pak pošle kopii na 15:00 jako vzorové uložení (Společné zásady).
  3. Test se podívá do databáze: rezervace s jmény K1 a K2 ještě nejsou.
  4. Test spočítá dvě různá řešení ALTCHA a vyrobí dvě kopie požadavku (K1 a K2) s různými `formToken`, jmény, telefony a řešeními, obě s časem 10:00.
  5. Test otevře transakci a získá zámek zápisů rezervací.
  6. Test odešle obě kopie najednou a na odpovědi zatím nečeká.
  7. Test počká, až na zámku čekají aspoň dvě transakce serveru (důkaz souběhu).
  8. Test transakci zruší, zámek se uvolní, a přečte obě odpovědi.
  9. Test se podívá do databáze na rezervace s jmény K1 a K2 a na řádky `audit_log` s akcí `booking.created` a `entity_id` rezervace, která se uložila.
- **Očekávaný výsledek:** Uloží se právě jedna ze dvou rezervací a druhé odeslání se odmítne (AK4); které z nich uspěje, test nepředpokládá.
- **Důkaz:** krok 7: aspoň dvě neudělené žádosti o zámek v `pg_locks`, jinak pád „aplikace nečeká na zámek zápisů“ podle Společných zásad; krok 8: obě odpovědi HTTP 200, právě jedna se stavem `saved` a hodnotami shrnutí svého požadavku a právě jedna se stavem `error` a kódem `SLOT_TAKEN`; krok 9: v tabulce `bookings` právě jeden řádek z obou jmen, jméno a telefon se shodují s požadavkem, který odpověď označila za uložený, se začátkem 10:00 a stavem `pending`; `countOpenStartingAt` pro den D a 10:00 je 1; právě jeden řádek `audit_log` s akcí `booking.created` a `entity_id` = `id` uložené rezervace; druhé jméno v tabulce není

## TC-04-68: Souběh na stejný začátek, každý požadavek s jiným místem a jinou službou, uloží jednu rezervaci

- **AK:** TK-04/AK4
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** jako TC-04-67, ale požadavek „K1“ je u klienta doma (adresa 5 až 200 znaků), služba „A“ (60 minut), 10:00 až 11:00, a požadavek „K2“ je u nás, služba „B“ (90 minut), 10:00 až 11:30; zachycené odeslání vzniká na formuláři „U vás doma (přijedeme za vámi)“, takže má pole `address`. Hledá se cesta, kde se chování může lišit (jiné místo, jiná délka služby): kontrola překryvu nesmí záviset na místě ani na službě (`availability.ts:113-133`).
- **Kroky:**
  1. Test nastaví hodiny serveru, zapíše pracovní dobu a pravidla, připraví služby „A“ a „B“ a ověří, že na dni D není žádná nezrušená rezervace ani blokace (vstupní kontrola, Společné zásady).
  2. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu „A“ a den D, klikne na „Zobrazit volné časy“, vybere 10:00, vyplní jméno, telefon a adresu a klikne na „Odeslat rezervaci“; test odeslání zachytí a zruší a pak pošle kopii na 15:00 jako vzorové uložení (Společné zásady).
  3. Test spočítá dvě různá řešení ALTCHA a vyrobí kopii K1 (služba „A“, u klienta doma, 10:00) a kopii K2 (služba „B“, `location` u nás, 10:00), každou s vlastním `formToken`, jménem, telefonem a řešením.
  4. Test otevře transakci a získá zámek zápisů rezervací.
  5. Test odešle obě kopie najednou a na odpovědi zatím nečeká.
  6. Test počká, až na zámku čekají aspoň dvě transakce serveru.
  7. Test transakci zruší a přečte obě odpovědi.
  8. Test se podívá do databáze na rezervace s jmény K1 a K2.
- **Očekávaný výsledek:** Uloží se právě jedna rezervace, druhá se odmítne, ať je u klienta nebo u nás a ať je to která služba (AK4).
- **Důkaz:** krok 6: aspoň dvě čekající žádosti o zámek; krok 7: právě jedna odpověď `saved` (shrnutí odpovídá jejímu požadavku včetně názvu služby) a právě jedna `error` s kódem `SLOT_TAKEN`; krok 8: právě jeden řádek z obou jmen; u uložené rezervace v tabulce `location`, `service_name` a `customer_address` podle jejího požadavku (u „u nás“ adresa `null`), začátek 10:00; `countOpenStartingAt` pro den D a 10:00 je 1

## TC-04-69: Dvacet požadavků naráz na stejný čas uloží právě jednu rezervaci

- **AK:** TK-04/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** jako TC-04-67, ale dvacet kopií „K1“ až „K20“, každá s vlastním `formToken`, jménem, telefonem a řešením ALTCHA, všechny „U nás“, služba „A“, 10:00. Řešení se spočítají před odesláním (podle `docs/decisions.md`, ALTCHA v testech, asi 0,6 s na dvacet). Aplikace má pro databázi jen dvě spojení (`app_src/src/db/client.ts:26`, čekání na spojení 10 s), takže na zámku čekají nejvýš dvě transakce a ostatní požadavky čekají na spojení; zámek test drží jen do prvního důkazu souběhu, tedy krátce. Poctivě: souběh jde doložit jen pro dvě transakce serveru (tolik jich na zámku čeká najednou), zbylých osmnáct požadavků čeká na spojení. Výsledek „právě jeden řádek“ platí pro všech dvacet kopií, ale souběh je doložený pro dvě z nich; ostatní se zařadí za ně.
- **Kroky:**
  1. Test nastaví hodiny serveru, zapíše pracovní dobu a pravidla a připraví službu „A“.
  2. Test zaregistruje k úklidu dvacet jedinečných jmen a ověří, že v tabulce `bookings` není žádný řádek se začátkem 10:00 dne D (v jakémkoli stavu) a že na dni D není žádná nezrušená rezervace ani blokace (vstupní kontrola, Společné zásady); jinak `BLOKOVÁNO: cílový čas není prázdný`.
  3. Klient otevře úvodní stránku, zvolí „U nás“, službu „A“ a den D, klikne na „Zobrazit volné časy“, vybere 10:00, vyplní jméno a telefon a klikne na „Odeslat rezervaci“; test odeslání zachytí a zruší a pak pošle kopii na 15:00 jako vzorové uložení (Společné zásady).
  4. Test spočítá dvacet různých řešení ALTCHA a vyrobí dvacet kopií požadavku.
  5. Test otevře transakci a získá zámek zápisů rezervací.
  6. Test odešle všech dvacet kopií najednou a na odpovědi zatím nečeká.
  7. Test počká, až na zámku čekají aspoň dvě transakce serveru.
  8. Test transakci zruší a přečte všech dvacet odpovědí.
  9. Test se podívá do databáze na rezervace se všemi dvaceti jmény a na rezervace s začátkem 10:00 dne D.
- **Očekávaný výsledek:** Uloží se právě jedna rezervace a v tabulce je právě jeden řádek pro tento čas (AK5); devatenáct odeslání se odmítne.
- **Důkaz:** krok 7: aspoň dvě čekající žádosti o zámek; krok 8: dvacet odpovědí HTTP 200, právě jedna `saved` a devatenáct `error` s kódem `SLOT_TAKEN`; krok 9: právě jeden řádek z dvaceti jmen (jméno a telefon podle jediné odpovědi `saved`), počet všech řádků `bookings` se začátkem 10:00 dne D (bez filtru stavu) je 1 (vzorové uložení je v 15:00, nepočítá se), právě jeden řádek `audit_log` s akcí `booking.created` a `entity_id` = `id` této rezervace

## TC-04-70: Souběh rezervace u klienta 9:00 až 10:00 a u nás 10:00 až 11:00 při pauze na přesun 30 minut uloží jednu z nich

- **AK:** TK-04/AK6
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** postup „Souběžné odeslání“; hodiny serveru na dnešek 12:00; den D s pracovní dobou 9:00 až 17:00; pravidla zapsaná testem s pauzou na přesun 30 minut a pauzou u nás 0; aktivní služba „A“ (60 minut). Požadavek „K1“: u klienta doma (adresa 5 až 200 znaků), 09:00 až 10:00. Požadavek „K2“: u nás, 10:00 až 11:00. Mezera mezi nimi je 0 minut, pauza na přesun 30, takže se vylučují (spec R-02, R-01/AK8), ale nepřekrývají se (`availability.ts:117` jejich překryv nezachytí, jen kontrola mezery `availability.ts:118-124`). Databáze tu nepomůže: omezení `bookings_no_overlap` navazující rezervace nezakáže, takže jediná ochrana je kontrola v aplikaci pod zámkem; proto je potřeba souběh opravdu vynutit.
- **Kroky:**
  1. Test nastaví hodiny serveru, zapíše pracovní dobu a pravidla (pauza na přesun 30, pauza u nás 0), připraví službu „A“ a ověří, že na dni D není žádná nezrušená rezervace ani blokace (vstupní kontrola, Společné zásady).
  2. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu „A“ a den D, klikne na „Zobrazit volné časy“, vybere 09:00, vyplní jméno, telefon a adresu a klikne na „Odeslat rezervaci“; test odeslání zachytí a zruší a pak pošle kopii na 15:00 jako vzorové uložení (Společné zásady).
  3. Test spočítá dvě různá řešení ALTCHA a vyrobí kopii K1 (u klienta doma, 09:00) a kopii K2 (`location` u nás, 10:00), každou s vlastním `formToken`, jménem, telefonem a řešením.
  4. Test otevře transakci a získá zámek zápisů rezervací.
  5. Test odešle kopii K1 a počká, až na zámku čeká jedna transakce serveru.
  6. Test odešle kopii K2 a počká, až na zámku čekají dvě transakce serveru.
  7. Test transakci zruší a přečte obě odpovědi.
  8. Test se podívá do databáze na rezervace s jmény K1 a K2, zapamatuje si jejich `id` (pro úklid `audit_log`) a smaže je.
  9. Test zopakuje kroky 3 až 8 celkem třikrát za sebou (s novými jmény, telefony, `formToken` a řešeními) a zaznamená, která z rezervací v každém opakování uspěla.
- **Očekávaný výsledek:** V každém z opakování se uloží právě jedna z obou rezervací (AK6); druhá se odmítne, protože by porušila mezeru mezi masážemi. Pořadí, v jakém kopie dorazily k zámku, je tu nejdřív K1, potom K2.
- **Důkaz:** kroky 5 a 6: postupně jedna a dvě čekající žádosti o zámek (jinak pád „aplikace nečeká na zámek zápisů“); krok 7: právě jedna odpověď `saved` a právě jedna `error` s kódem `SLOT_TAKEN`; krok 8: právě jeden řádek z obou jmen, buď K1 (u klienta doma, 09:00 až 10:00), nebo K2 (u nás, 10:00 až 11:00), shodný s tím, který odpověď označila za uložený; druhé jméno v tabulce není; krok 9: ve všech třech opakováních tytéž výsledky. Která rezervace uspěje, test nepředepisuje: PostgreSQL pořadí přidělení zámku nezaručuje (Společné zásady). Běžně uspěje první ve frontě (K1); pokud by v některém opakování uspěla K2, test to zaznamená a nepadne, protože AK žádá jen „právě jedna“. Mutant, který bere ohled jen na místo příchozí rezervace (`availability.ts:119` bez `booking.location`), se projeví v tomto test casu, když K2 (u nás) přijde po K1 (u klienta): K2 by se uložila také a řádky by byly dva. Opačného mutanta (jen místo už uložené rezervace) tento test case nepozná, tam je to TC-04-79; spoléhá se na opakování, ne na zaručené pořadí

## TC-04-71: Souběh se mezerou přesně 30 minut (u klienta 9:00 až 10:00, u nás 10:30 až 11:30) uloží obě rezervace

- **AK:** TK-04/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** jako TC-04-70, ale druhý požadavek „K2“ je u nás od 10:30 do 11:30. Mezera 30 minut se rovná pauze na přesun, takže obě rezervace spolu nejsou v rozporu (spec R-02/AK2: mezera 30 minut projde); souběh to nesmí změnit. Kontrola příčiny k TC-04-70: odmítnutí tam vzniklo kvůli mezeře, ne kvůli souběhu jako takovému.
- **Kroky:**
  1. Test nastaví hodiny serveru, zapíše pracovní dobu a pravidla (pauza na přesun 30, pauza u nás 0), připraví službu „A“ a ověří, že na dni D není žádná nezrušená rezervace ani blokace (vstupní kontrola, Společné zásady).
  2. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu „A“ a den D, klikne na „Zobrazit volné časy“, vybere 09:00, vyplní jméno, telefon a adresu a klikne na „Odeslat rezervaci“; test odeslání zachytí a zruší a pak pošle kopii na 15:00 jako vzorové uložení (Společné zásady).
  3. Test spočítá dvě různá řešení ALTCHA a vyrobí kopii K1 (u klienta doma, 09:00) a kopii K2 (`location` u nás, 10:30), každou s vlastním `formToken`, jménem, telefonem a řešením.
  4. Test otevře transakci a získá zámek zápisů rezervací.
  5. Test odešle obě kopie najednou a na odpovědi zatím nečeká.
  6. Test počká, až na zámku čekají aspoň dvě transakce serveru.
  7. Test transakci zruší a přečte obě odpovědi.
  8. Test se podívá do databáze na rezervace s jmény K1 a K2.
- **Očekávaný výsledek:** Obě rezervace se uloží; souběh nezakáže mezeru, která je přesně dovolená.
- **Důkaz:** krok 6: aspoň dvě čekající žádosti o zámek; krok 7: obě odpovědi HTTP 200 a obě `saved` s hodnotami shrnutí svého požadavku; krok 8: dva řádky, K1 (u klienta doma, 09:00 až 10:00) a K2 (u nás, 10:30 až 11:30), oba `pending`

## TC-04-72: Souběh u nás 9:00 až 10:00 a u nás 10:00 až 11:00 při pauze u nás 0 uloží obě rezervace

- **AK:** TK-04/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** postup „Souběžné odeslání“; hodiny serveru na dnešek 12:00; den D s pracovní dobou 9:00 až 17:00; pravidla zapsaná testem s pauzou u nás 0 a pauzou na přesun 30; aktivní služba „A“ (60 minut); oba požadavky „U nás“, „K1“ na 09:00 a „K2“ na 10:00, každý s vlastním jménem, telefonem, `formToken` a řešením ALTCHA. Kontrolní případ k AK6: mezera 0 je dovolená (spec R-02/AK1), souběh ji nezakáže.
- **Kroky:**
  1. Test nastaví hodiny serveru, zapíše pracovní dobu a pravidla (pauza u nás 0, pauza na přesun 30), připraví službu „A“ a ověří, že na dni D není žádná nezrušená rezervace ani blokace (vstupní kontrola, Společné zásady).
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu „A“ a den D, klikne na „Zobrazit volné časy“, vybere 09:00, vyplní jméno a telefon a klikne na „Odeslat rezervaci“; test odeslání zachytí a zruší a pak pošle kopii na 15:00 jako vzorové uložení (Společné zásady).
  3. Test spočítá dvě různá řešení ALTCHA a vyrobí kopii K1 (09:00) a kopii K2 (10:00), každou s vlastním `formToken`, jménem, telefonem a řešením.
  4. Test otevře transakci a získá zámek zápisů rezervací.
  5. Test odešle obě kopie najednou a na odpovědi zatím nečeká.
  6. Test počká, až na zámku čekají aspoň dvě transakce serveru.
  7. Test transakci zruší a přečte obě odpovědi.
  8. Test se podívá do databáze na rezervace s jmény K1 a K2.
- **Očekávaný výsledek:** Uloží se obě rezervace (AK7).
- **Důkaz:** krok 6: aspoň dvě čekající žádosti o zámek; krok 7: obě odpovědi HTTP 200 a obě `saved` s hodnotami shrnutí svého požadavku; krok 8: dva řádky, K1 (u nás, 09:00 až 10:00) a K2 (u nás, 10:00 až 11:00), oba `pending`; žádný kód chyby v žádné odpovědi

## TC-04-73: Službu s čekající rezervací nejde pod účtem aplikace smazat

- **AK:** TK-04/AK8
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** den D; aktivní služba „A“ připravená testem; k ní čekající rezervace „R0“ zapsaná přímo (09:00 až 10:00, u nás). Účet aplikace se dělá přepnutím role podle Společných zásad (`SET LOCAL ROLE massage_runtime` uvnitř transakce vlastníka). Cizí klíč `bookings_service_id_services_id_fk` bez `ON DELETE` (`0001_service-seed-and-booking-service-key.sql:3`) smazání zakáže; právo na `DELETE` ze `services` role má (`runtime-grants.sql:10`).
- **Kroky:**
  1. Test ověří, že v rozsahu 08:00 až 12:00 dne D není žádná nezrušená rezervace.
  2. Test zapíše rezervaci R0 ke službě „A“.
  3. Test otevře transakci na spojení vlastníka a přepne ji na roli `massage_runtime`.
  4. Test ověří, že aktuální uživatel transakce je `massage_runtime`.
  5. Test se pokusí smazat službu „A“ z tabulky `services` a zachytí chybu databáze.
  6. Test transakci zruší.
  7. Test se podívá do databáze na službu „A“ a na rezervaci R0.
- **Očekávaný výsledek:** Databáze smazání odmítne chybou; služba i rezervace zůstanou (AK8).
- **Důkaz:** krok 4: `current_user` = `massage_runtime`; krok 5: SQLSTATE `23503` a omezení `bookings_service_id_services_id_fk` (ne `42501`, tedy neodmítnuto kvůli právům); krok 7: v `services` je řádek služby „A“ se stejným názvem a v `bookings` rezervace R0 se stejným `id` a stavem `pending`

## TC-04-74: Službu jen se zrušenou rezervací nejde pod účtem aplikace smazat

- **AK:** TK-04/AK8
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** jako TC-04-73, ale rezervace „R0“ ke službě „A“ je zapsaná rovnou ve stavu `cancelled`. Cizí klíč nerozlišuje stav rezervace; AK8 to výslovně chce („i jen zrušenou“, spec R-15).
- **Kroky:**
  1. Test zapíše rezervaci R0 ke službě „A“ ve stavu `cancelled` (zrušená rezervace se s `bookings_no_overlap` nepotkává, vstupní kontrola času tu proto není potřeba).
  2. Test otevře transakci na spojení vlastníka a přepne ji na roli `massage_runtime`.
  3. Test ověří, že aktuální uživatel transakce je `massage_runtime`.
  4. Test se pokusí smazat službu „A“ z tabulky `services` a zachytí chybu databáze.
  5. Test transakci zruší.
  6. Test se podívá do databáze na službu „A“ a na rezervaci R0.
- **Očekávaný výsledek:** Databáze smazání odmítne chybou i když je jediná rezervace služby zrušená; služba i rezervace zůstanou (AK8).
- **Důkaz:** krok 3: `current_user` = `massage_runtime`; krok 4: SQLSTATE `23503` a omezení `bookings_service_id_services_id_fk`; krok 6: řádek služby „A“ v `services` a rezervace R0 se stejným `id` a stavem `cancelled` v `bookings`

## TC-04-75: Službu bez rezervací jde pod účtem aplikace smazat (kontrola, že smazání brání rezervace, ne práva)

- **AK:** TK-04/AK8
- **Typ:** pozitivní
- **Vrstva:** databáze
- **Předpoklady:** aktivní služba „C“ připravená testem, bez rezervace. Kontrolní případ k TC-04-73 a TC-04-74: bez něj by nešlo poznat, že odmítnutí tam dělá rezervace, a ne to, že by role aplikace mazat vůbec nesměla (spec R-15/AK2: službu bez rezervací smazat jde).
- **Kroky:**
  1. Test otevře transakci na spojení vlastníka a přepne ji na roli `massage_runtime`.
  2. Test ověří, že aktuální uživatel transakce je `massage_runtime`.
  3. Test smaže službu „C“ z tabulky `services` a spočítá smazané řádky.
  4. Test transakci potvrdí.
  5. Test se podívá do databáze na službu „C“.
- **Očekávaný výsledek:** Smazání služby bez rezervací projde a služba zmizí z tabulky (R-15/AK2, kontrola k AK8).
- **Důkaz:** krok 2: `current_user` = `massage_runtime`; krok 3: bez chyby, smazán právě jeden řádek; krok 5: řádek služby „C“ v `services` není

## TC-04-76: Blokace s koncem před začátkem databáze odmítne

- **AK:** TK-04/AK9
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** den D. Blokace se zapisují přímo do tabulky `blocks` (jen `starts_at` a `ends_at`, `0004_settings.sql:1-6`); test hledá jen blokace s časy ze svých pokusů (neobvyklé minuty, aby se nepletly s cizími).
- **Kroky:**
  1. Test se pokusí zapsat blokaci dne D se začátkem 14:20 a koncem 14:10 (10 minut před začátkem) a zachytí chybu databáze.
  2. Test se pokusí zapsat blokaci dne D se začátkem 14:20 a koncem 08:00 téhož dne (konec o hodiny dřív) a zachytí chybu databáze.
  3. Test se podívá do tabulky `blocks` po blokacích dne D s časy z kroků 1 a 2.
- **Očekávaný výsledek:** Databáze oba zápisy odmítne chybou a žádná z blokací v tabulce nevznikne (AK9).
- **Důkaz:** v krocích 1 a 2 pokaždé SQLSTATE `23514` a omezení `blocks_ends_after_start`; v kroku 3 žádná blokace s časy 14:20 až 14:10 ani 14:20 až 08:00

## TC-04-77: Blokace se stejným koncem jako začátkem nebo koncem o minutu dřív se odmítne, o minutu později projde

- **AK:** TK-04/AK9
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** den D; omezení je ostré (`ends_at > starts_at`, `0004_settings.sql:5`), takže rovnost se odmítá a o minutu později projde. Kontrolní zápis o minutu později dokazuje, že odmítnutí způsobuje právě pořadí časů, ne něco jiného v zápisu.
- **Kroky:**
  1. Test ověří, že v tabulce `blocks` není žádná blokace dne D s časy z kroků 2 až 4 (14:20 až 14:20, 14:20 až 14:19, 14:20 až 14:21); jinak `BLOKOVÁNO: v použitém čase je cizí blokace` (tabulka nemá omezení jedinečnosti).
  2. Test se pokusí zapsat blokaci dne D se začátkem 14:20 a koncem 14:20 (stejný konec jako začátek) a zachytí chybu databáze.
  3. Test se pokusí zapsat blokaci dne D se začátkem 14:20 a koncem 14:19 (o minutu dřív) a zachytí chybu databáze.
  4. Test zapíše blokaci dne D se začátkem 14:20 a koncem 14:21 (o minutu později) a zapamatuje si její `id`.
  5. Test se podívá do tabulky `blocks` po blokacích dne D s časy z kroků 2 až 4.
- **Očekávaný výsledek:** Zápisy se stejným koncem a s koncem o minutu dřív databáze odmítne a blokace nevzniknou; zápis s koncem o minutu později projde (AK9).
- **Důkaz:** kroky 2 a 3: SQLSTATE `23514` a omezení `blocks_ends_after_start`; krok 4 bez chyby; krok 5: právě jedna blokace, a to 14:20 až 14:21 se `id` z kroku 4; blokace 14:20 až 14:20 a 14:20 až 14:19 v tabulce nejsou

## TC-04-78: Po potvrzeném uložení akce odeslání už nic z databáze nečte (kontrola kódu)

- **AK:** TK-04/AK10
- **Typ:** negativní
- **Vrstva:** kód
- **Předpoklady:** automatizovat to bez zásahu do aplikace nebo databázového serveru nejde: test by musel způsobit chybu čtení přesně po potvrzení transakce uvnitř jednoho požadavku. PostgreSQL nemá hák „po potvrzení“ a sada nesmí měnit nastavení serveru (např. zapnout záznam příkazů); sledování dotazů z testu jsem nenašel ani nezkoušel. Ze stavu databáze po požadavku se „po uložení nebylo žádné čtení“ poznat nedá. Ověření chování, že se uložená rezervace nahlásí jako uložená (TC-05-01 a další), dokazuje jen to, že dnes nic nespadlo, ne že žádné čtení po potvrzení není. Proto se vlastnost ověřuje čtením kódu a vede se zvlášť, ne jako automatizovaný test (`docs/strategy.md`, oddíl 5: „vlastnost, kterou běh neukáže“). Specifikace: R-11/AK1 „po uložení už akce nic z databáze nečte“.
- **Kroky:**
  1. Reviewer v `app_src/src/modules/bookings/api.ts:165-212` ověří, že veškeré čtení a zápis databáze při odeslání (hledání podle `formToken` na řádku 175, služba 183, nastavení 186, `dayInput` 189, počet rezervací na telefon 194, `insertPending` 198, `recordSubmission` 201, `recordAudit` 203, a také `admitSubmission` 180, které čte `booking_submissions` a zapisuje `altcha_used_challenges`) běží uvnitř jedné funkce `withTransaction` a že návratová hodnota `summary(saved)` (řádek 211) se skládá jen z řádku, který vrátil sám zápis `insertPending` (`app_src/src/modules/bookings/db/repository.ts:125-131`, `returning(columns)`).
  2. Reviewer v `app_src/src/db/transaction.ts:14-16` a `app_src/src/modules/bookings/db/repository.ts:6-8` ověří, že `withTransaction` je `getDb().transaction(...)` a že za ním v `createBooking` už žádný příkaz nenásleduje (potvrzení transakce nastane po návratu z funkce; dokumentace Drizzle popisuje transakci jako celek, který se potvrdí nebo vrátí zpět, přesné pořadí „návrat z funkce, potom COMMIT“ se opírá o běžné chování knihovny a v jejích zdrojích se neověřovalo).
  3. Reviewer v `app_src/src/app/actions.ts:41-62` ověří, že po návratu z `createBooking` akce jen čte `result.data` a volá `formatDateTime` (čistá funkce nad `Intl.DateTimeFormat`, `app_src/src/app/format.ts:14-16`), a že kontaktní telefon do potvrzení přišel se stránkou, ne z nového čtení (`app_src/src/app/booking-section.tsx:32`, `booking-form.tsx:17,47`).
  4. Reviewer v `app_src/src/app/actions.ts:31-67` ověří, že `createBookingAction` nevolá `revalidatePath`, `redirect`, `cookies().set` ani `refresh` (volají je jen `loginAction`, `logoutAction` a `confirmAction`), takže podle dokumentace Next.js odpověď nese jen návratovou hodnotu a stránka se po akci znovu nevykreslí (Context7, Next.js, Server Actions); nenastane tedy žádné další čtení databáze při vykreslení po potvrzeném uložení.
  5. Reviewer ověří, že zachycení výjimky na řádcích 63 až 66 `actions.ts` by případné čtení po potvrzení proměnilo v hlášku `UNEXPECTED`, takže je důležité, aby žádné nebylo (to je rizikové místo, které AK10 hlídá).
- **Očekávaný výsledek:** Po potvrzení uložení akce nečte nic z databáze a uloženou rezervaci neohlásí jako chybu (AK10).
- **Důkaz:** odkazy na místa v kódu z kroků 1 až 5 s krátkým zdůvodněním u každého; neověřeno během běhu, jen čtením kódu; zvlášť zapsat, že krok 2 stojí na obvyklém chování transakce Drizzle, které se v kódu knihovny nečetlo

## TC-04-79: Souběh u nás 10:00 až 11:00 a u klienta 9:00 až 10:00 s opačným pořadím příchodu k zámku uloží jednu z nich

- **AK:** TK-04/AK6
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** jako TC-04-70 (stejné požadavky K1 u klienta doma 09:00 a K2 u nás 10:00, stejná pravidla, hodiny a příprava), ale ke kontrolní kopii K2 se zámek přidělí první: test pošle nejdřív K2, počká na jednu čekající žádost, pak K1 a počká na dvě. Důvod: mutant, který při kontrole mezery bere v úvahu jen místo už uložené rezervace (`availability.ts:119` bez `input.location`), by prošel, kdyby vždy dorazila první kopie u klienta a až po ní kopie u nás (TC-04-70 ho nepozná); tady K2 u nás přijde první a K1 u klienta druhá, takže by se K1 uložila také a řádky by byly dva. Opačného mutanta (jen místo příchozí rezervace) naopak pozná TC-04-70. Mezera platí v obou směrech (spec R-02/AK3). PostgreSQL pořadí přidělení zámku nezaručuje (Společné zásady), proto test vítěze neočekává předem, ale zaznamenává; pořadí zkouší opakováním.
- **Kroky:**
  1. Test nastaví hodiny serveru, zapíše pracovní dobu a pravidla (pauza na přesun 30, pauza u nás 0), připraví službu „A“ a ověří, že na dni D není žádná nezrušená rezervace ani blokace (vstupní kontrola, Společné zásady).
  2. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu „A“ a den D, klikne na „Zobrazit volné časy“, vybere 09:00, vyplní jméno, telefon a adresu a klikne na „Odeslat rezervaci“; test odeslání zachytí a zruší a pak pošle kopii na 15:00 jako vzorové uložení (Společné zásady).
  3. Test spočítá dvě různá řešení ALTCHA a vyrobí kopii K1 (u klienta doma, 09:00) a kopii K2 (`location` u nás, 10:00), každou s vlastním `formToken`, jménem, telefonem a řešením.
  4. Test otevře transakci a získá zámek zápisů rezervací.
  5. Test odešle kopii K2 a počká, až na zámku čeká jedna transakce serveru.
  6. Test odešle kopii K1 a počká, až na zámku čekají dvě transakce serveru.
  7. Test transakci zruší a přečte obě odpovědi.
  8. Test se podívá do databáze na rezervace s jmény K1 a K2, zapamatuje si jejich `id` (pro úklid `audit_log`) a smaže je.
  9. Test zopakuje kroky 3 až 8 celkem třikrát za sebou (s novými jmény, telefony, `formToken` a řešeními) a zaznamená, která z rezervací v každém opakování uspěla.
- **Očekávaný výsledek:** V každém z opakování se uloží právě jedna z obou rezervací (AK6) a druhá se odmítne kvůli mezeře, i když je teď první v pořadí kopie u nás.
- **Důkaz:** kroky 5 a 6: postupně jedna a dvě čekající žádosti o zámek (jinak pád „aplikace nečeká na zámek zápisů“); krok 7: právě jedna odpověď `saved` a právě jedna `error` s kódem `SLOT_TAKEN`; krok 8: právě jeden řádek z obou jmen, shodný s tím, který odpověď označila za uložený (K2 u nás 10:00 až 11:00, nebo K1 u klienta doma 09:00 až 10:00); krok 9: ve všech třech opakováních tytéž výsledky; vítěz každého opakování se zapíše do výstupu testu (běžně první ve frontě, K2), ale test ho nevyžaduje
