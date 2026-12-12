# Test casy: Ruční zápis nové rezervace majitelkou

Story: US-12

## Rozsah

- US-12/AK1
- US-12/AK2
- US-12/AK3
- US-12/AK4
- US-12/AK5
- US-12/AK6
- US-12/AK21
- US-12/AK23

## Odloženo

- US-12/AK7: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK8: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK9: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK10: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK11: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK12: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK13: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK14: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK15: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK16: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK17: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK18: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK19: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK20: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK22: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK24: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK25: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK26: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK27: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK28: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK29: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK30: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK31: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK32: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK33: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK34: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK35: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich. Dávka navazuje na `docs/test-cases/US-08-prihlaseni-majitelky.md` (přihlášení), `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (odpověď serveru, zachycení a opakování požadavku, souběh, tvar auditu) a `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md` (souběh) a jejich zásady nepřekrývá. Upozornění na porušená pravidla a jejich potvrzení (kroky Z1 až Z5) jsou v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`; tady se zapisuje čas, který žádné pravidlo neporušuje (kromě TC-12-10 a TC-12-15, kde je upozornění jen prostředek).

- **Přihlášená majitelka.** Každý test se přihlásí správným heslem z fixtury `ownerPassword` jako v US-10, Společné zásady, bod „Přihlášená majitelka“ (fixtura `testOwner`, úklid session). Přihlášení se tu nezkouší.
- **Data.** Test si připraví aktivní službu „A“ (60 minut, 800 Kč, jedinečný název). Den „D“ je první otevřený den od pozítří (`firstOpenDayFromDayAfterTomorrow`; zítřek se po uzávěrce zavírá). Výchozí pravidla (mřížka 30 minut, pauza na přesun 30, pauza u nás 0, uzávěrka 18:00, nejzazší termín 90 dní) a rozvrh pondělí až pátek 9:00 až 17:00 si test zapíše (`useRules`, `requireOpeningHours` v `support/settings.ts`) a po testu vrátí, i když spadne. Rezervace „u klienta“ má vždy adresu 5 až 200 znaků. Každá rezervace, která se má uložit, má jedinečné jméno (jen ASCII, např. `QA Zapis <jedinečné>`) a jedinečný telefon `NNN NNN NNN`: karta klienta z prvního zápisu by u druhého zápisu se stejným jménem nebo telefonem vyvolala nabídku karet (`needs_client`, `app_src/src/modules/bookings/api.ts:462-469`), což patří US-16. Jména a telefony se zaregistrují k úklidu před zápisem. Před zápisem test ověří, že ve dni D není cizí nezrušená rezervace ani blokace (`requireEmptyDays`), jinak je výsledek `BLOKOVÁNO: v použitém čase je cizí rezervace`.
- **Čas.** Test nepotřebuje skutečný čas: před první akcí, která volá server, nastaví fixturou `serverClock` hodiny serveru na dnešek 12:00 v Praze a den D počítá ze stejného „dneška“. Výjimka je TC-12-17: počítadlo uložených rezervací adresy porovnává `saved_at` s hodinami serveru (`app_src/src/modules/protection/db/repository.ts:18-24`), takže tam hodiny serveru zůstanou skutečné; den D z `firstOpenDayFromDayAfterTomorrow()` je vhodný při jakémkoli skutečném čase.
- **Jak majitelka zapisuje.** Formulář je na `/sprava/rezervace/nova` (odkaz „Zapsat rezervaci“ v navigaci správy; `manual-form.tsx`). Pole: „Služba“ (výchozí je první služba v seznamu, test vybírá podle jedinečného názvu), „Místo“ (volby „u nás“ a „u klienta“, `texts.admin.places`), „Den“, „Čas (po 5 minutách)“, „Jméno“, „Telefon“, „Adresa“, „Poznámka“, „Klient“ (výchozí „Nový klient“, test ho nemění) a tlačítko „Zapsat rezervaci“. Formulář nemá ALTCHA (`manual-form.tsx`, žádný widget). Prohlížeč hlídá část omezení (pole času má krok 5 minut, adresa `maxlength` 200, jméno 100, poznámka 500; `booking-fields.tsx:47-64`), takže hodnoty mimo ně test posílá kopií požadavku (vrstva API), ne psaním do pole. Texty a hlášky se berou z `data/` (zdroj `app_src/src/texts/cs.ts`, štítek `kód`: specifikace znění nepředepisuje).
- **Odpověď serveru.** Každá akce majitelky je serverová akce Next.js. U každého odeslání test před kliknutím začne čekat na odpověď právě tohoto odeslání (POST s hlavičkou `next-action`), přečte její stav HTTP (musí být 200) a výsledek jako strukturovaný (viz dále); starou hláškou se odeslání nedokládá (jako v US-10, Společné zásady, bod „Odpověď serveru a hlášky“). Uložení končí přesměrováním (`admin-actions.ts:210-234`): test přečte odpověď akce i cílovou adresu. Adresu `/sprava/rezervace/<id>` nese hlavička `x-action-redirect` ve tvaru `<cesta>;<typ>`, cíl se porovnává podle části před středníkem (`action-handler.js:860-865, 267`; HTTP 303 je jen bez JavaScriptu) (Next.js předává cíl přesměrování serverové akce v této hlavičce, `server-action-reducer.ts`, Context7); tvar odpovědi ověří builder na prvním platném zápisu (TC-12-01). Odpověď se čte jako strukturovaný výsledek právě toho POST (`status`, `code`, pole `violations`, `fingerprint`, hlavička s cílem přesměrování; typ výsledku v `admin-actions.ts:36-56, 61-65, 83-87`), ne jako podřetězce v těle: kódy a otisk mohou být v těle i v odeslaných hodnotách (`values`). Zápisy typu `"status":"confirm"` nebo `"code":"SLOT_TAKEN"` v Důkazech jsou jen zkratka pro hodnotu pole `status` nebo `code` ve strukturovaném výsledku. Od prvního platného zápisu je chybějící očekávaný výsledek nebo přesměrování **pád testu**, ne `BLOKOVÁNO`; `BLOKOVÁNO` je jen to, že tvar nejde přečíst ani u prvního platného zápisu. Odmítnutí nese `status` `error` a `code`, upozornění `status` `confirm`.
- **Kontrola údajů dělá aplikace, ne databáze (kód: `api.ts:250-270`, `contracts.ts:8-11, 91-93`).** Odmítnutí musí přijít kódem z aplikace: `INVALID_PHONE` (telefon), `INVALID_ADDRESS` (adresa u klienta), `INVALID_INPUT` (čas mimo krok 5 minut a ostatní pole). Databáze má vlastní kontroly (`bookings_phone_format`, `bookings_address_by_location`, `schema.ts:49-53`), ale jejich porušení by aplikace vrátila jako obecné `UNEXPECTED` (`admin-actions.ts:77-82`); test by pak nepoznal, že aplikace kontrolu vynechala (stejný důvod jako v US-05, Společné zásady). AK říká jen „neuloží se“, kódy jsou z kódu (štítek `kód`). Odpověď s jiným kódem je pád testu.
- **Uložení (Du).** Po uložení test přečte řádek `bookings` podle jedinečného jména: `status = 'confirmed'`, `source = 'owner'`, `version = 1`, `client_id` vyplněné, snímek služby (název, 60 minut, 800 Kč), začátek a konec v pražském čase podle test casu (počítá se z dne a času, ne z aplikace), místo, jméno, telefon ve tvaru `NNN NNN NNN`, adresa a poznámka podle vstupu (`null`, když nejsou). Právě jeden záznam `audit_log` s akcí `booking.created`, `actor = 'owner'`, `entity_id` = `id` rezervace, `before` null, `after` `{"status":"confirmed","source":"owner","serviceId":"<id služby A>","startsAt":"<začátek jako ISO UTC>","location":"<místo>","clientId":"<id karty>"}` (kód: `api.ts:481-482`; `clientId` patří US-16, jiný klíč tu být nesmí, osobní údaje klienta tam nejsou). Důkaz uložení je databáze, ne hláška.
- **Zachycení a opakování požadavku (vrstva API).** Jako v US-10: požadavek akce majitelky vznikne skutečným kliknutím, test ho zachytí a odeslání v prohlížeči zruší (`page.route` s `abort`), takže nic neodejde; kopie jde přes `context.request` (nese přihlášení majitelky), s původními hlavičkami `origin`, `next-action` a `content-type` a se změněnými poli v těle (pole `client` zůstane z originálu). Kopie, která se má uložit, dostane vlastní `formToken`, jméno a telefon; kopie bez změny `formToken` by vrátila dřívější rezervaci (`api.ts:431-433`). Kopie, kterou aplikace odmítne, nic neuložila, takže jí nový `formToken` nevadí.
- **Odpověď, která není očekávaná.** Odpověď aplikace, která není HTTP 200 nebo nese jiný stav nebo kód, než test case říká (např. `UNEXPECTED`, `FOREIGN_REQUEST`, `NOT_LOGGED_IN`), je pád testu, ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen chybějící prostředí nebo příprava (databáze, cookie, tvar odpovědi, který nejde přečíst ani u prvního platného zápisu, cizí rezervace v použitém čase).
- **Úklid.** Rezervace uklízí fixtura `testBookings`, vlastní službu test uklidí až po rezervacích (`testServices`); karty klientů, které zápis vytvořil (`clients`, podle jedinečného telefonu), a jejich záznamy `client.created` smaže test po rezervacích (rezervace na kartu odkazuje); záznamy `audit_log` vlastních rezervací (podle `entity_id`) smaže vlastník databáze; řádky `booking_submissions`, které test vložil, smaže podle adresy testu. Úklid běží i při pádu a jen nad vlastními řádky (podle `id`, jmen, telefonů a adresy testu), nikdy plošně.
- **Pro buildera (pomocníci, které sada zatím nemá, jen pojmenování).** Page object zápisu rezervace (`/sprava/rezervace/nova`: pole, tlačítko „Zapsat rezervaci“ a „Přesto uložit“, `alert`, `violations`); fixtura `testOwner` z US-08; zachycení akce majitelky, její kopie, změna pole a čtení hlaviček odpovědi včetně `x-action-redirect` (rozšíření `support/replay.ts`: `Answer` hlavičky zatím nenese); čtení `source`, `version`, `client_id` a konce rezervace (rozšíření `TestBookings`); čtení záznamů `audit_log` podle `entity_id` v pořadí zápisu (`TestAudit` umí jen počítat `booking.created`); počet řádků `altcha_used_challenges` a zápis řádků `booking_submissions` pro adresu testu (TC-12-17); úklid karet klientů vzniklých zápisem; držení zámku zápisů a čekání na `pg_locks` podle TK-04 (TC-12-14); zápis rezervace s libovolným začátkem, koncem a stavem a zdrojem `web` (`insertOccupying` už je, bez volby zdroje: výchozí je `web`).

## TC-12-01: Ruční zápis u klienta se všemi poli se uloží rovnou jako potvrzená, s auditem a bez ALTCHA

- **AK:** US-12/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; místo „u klienta“ s adresou `QA Ulice 12, Praha`; čas 10:00 (na mřížce, uvnitř pracovní doby, bez sousedních rezervací); poznámka `QA poznamka`; jedinečné jméno a telefon. Žádné pravidlo není porušené.
- **Kroky:**
  1. Test přečte počet záznamů `booking.created`, počet řádků `altcha_used_challenges` a počet řádků `booking_submissions` adresy testu.
  2. Majitelka otevře „Zapsat rezervaci“ z navigace správy; test ověří, že formulář nemá žádný prvek ověření ALTCHA (ani text „Ověřujeme“).
  3. Majitelka vyplní službu A, místo „u klienta“, den D, čas 10:00, jméno, telefon, adresu a poznámku a klikne na „Zapsat rezervaci“; test před kliknutím začne čekat na odpověď akce a zachytávat požadavek.
  4. Test vyhodnotí odpověď akce (HTTP 200, bez `"status":"confirm"` a bez `"status":"error"`, přesměrování na `/sprava/rezervace/<id>`) a stránku po přesměrování.
  5. Test přečte databázi (Du).
- **Očekávaný výsledek:** Rezervace se uloží rovnou jako potvrzená, bez upozornění, s auditním záznamem, že ji zapsala majitelka, a bez ALTCHA (AK1). Detail ukazuje stav „potvrzená“, zapsáno „majitelkou“, místo „u klienta“, adresu a poznámku.
- **Důkaz:** krok 3: zachycený požadavek nenese pole `altcha`; krok 4: odpověď HTTP 200 s adresou přesměrování `/sprava/rezervace/<id>`, žádné `violations`, žádný „Přesto uložit“; krok 5: řádek a audit podle bodu Uložení (Du) se začátkem D 10:00 a koncem 11:00, `location = 'client_home'`, adresa a poznámka podle vstupu; počet řádků `altcha_used_challenges` a `booking_submissions` adresy testu je stejný jako v kroku 1; pohled majitelky: detail s `id` z databáze

## TC-12-02: Zápis u nás bez poznámky v 9:00 se uloží rovnou; adresa a poznámka zůstanou prázdné

- **AK:** US-12/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; místo „u nás“; čas 9:00 (začátek přesně v otevírací době); adresa i poznámka prázdné; jedinečné jméno a telefon. Žádné pravidlo není porušené.
- **Kroky:**
  1. Test přečte počet záznamů `booking.created`.
  2. Majitelka vyplní službu A, místo „u nás“, den D, čas 09:00, jméno a telefon (adresu a poznámku nechá prázdné) a klikne na „Zapsat rezervaci“; test čeká na odpověď akce.
  3. Test vyhodnotí odpověď akce a cílovou adresu a přečte databázi (Du).
- **Očekávaný výsledek:** Rezervace se uloží rovnou jako potvrzená a bez upozornění, s auditem majitelky a bez adresy a poznámky (AK1).
- **Důkaz:** odpověď HTTP 200 s přesměrováním, žádné `confirm`; řádek podle Du s časem 9:00 až 10:00, `location = 'studio'`, `customer_address is null`, `note is null`; právě jeden záznam `booking.created` s `after.location = 'studio'`; pohled majitelky: detail bez řádků „Adresa“ a „Poznámka“

## TC-12-03: Poslední možný začátek (konec přesně v 17:00) se uloží rovnou, bez upozornění

- **AK:** US-12/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“ (60 minut); den D; pracovní doba 9:00 až 17:00; místo „u nás“; čas 16:00 (konec přesně v zavírací době, kód: konec se porovnává „větší než zavírací doba“, `availability.ts:107-108`). Žádné pravidlo není porušené.
- **Kroky:**
  1. Test přečte počet záznamů `booking.created`.
  2. Majitelka vyplní službu A, místo „u nás“, den D, čas 16:00, jméno a telefon a klikne na „Zapsat rezervaci“; test čeká na odpověď akce.
  3. Test vyhodnotí odpověď akce a cílovou adresu a přečte databázi (Du).
- **Očekávaný výsledek:** Rezervace končící přesně v čase zavření porušuje pravidlo jen o nic, takže se uloží rovnou a bez upozornění (AK1: „bez porušení pravidel“).
- **Důkaz:** odpověď HTTP 200 s přesměrováním, žádné `"status":"confirm"`; řádek podle Du s časem 16:00 až 17:00

## TC-12-04: Telefon o osmi číslicích: rezervace se neuloží a formulář zůstane vyplněný

- **AK:** US-12/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; místo „u nás“; čas 10:00; jedinečné jméno; telefon `77712345` (8 číslic). Ostatní pole jsou platná.
- **Kroky:**
  1. Test přečte počet záznamů `booking.created` a počet řádků `bookings` s jménem.
  2. Majitelka vyplní formulář s telefonem `77712345` a klikne na „Zapsat rezervaci“; test čeká na odpověď akce.
  3. Test vyhodnotí odpověď a stránku a přečte databázi.
- **Očekávaný výsledek:** Rezervace s telefonem o 8 číslicích se neuloží (AK2). Majitelka dostane hlášku o telefonu a ve formuláři zůstanou hodnoty, které zadala.
- **Důkaz:** odpověď HTTP 200 s `"status":"error"` a `"code":"INVALID_PHONE"`; prvek s rolí `alert` s textem `INVALID_PHONE` z `data/`; pole „Jméno“ a „Telefon“ mají odeslané hodnoty, adresa zůstává `/sprava/rezervace/nova`; databáze: žádný řádek s jménem, žádná karta klienta s telefonem, počet `booking.created` beze změny

## TC-12-05: U klienta s prázdnou adresou: rezervace se neuloží

- **AK:** US-12/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; místo „u klienta“; čas 10:00; jedinečné jméno a platný telefon; pole „Adresa“ prázdné (pole není povinné pro prohlížeč, `booking-fields.tsx:59`, zastaví ho až server).
- **Kroky:**
  1. Test přečte počet záznamů `booking.created`.
  2. Majitelka vyplní formulář s místem „u klienta“ a prázdnou adresou a klikne na „Zapsat rezervaci“; test čeká na odpověď akce.
  3. Test vyhodnotí odpověď a stránku a přečte databázi.
- **Očekávaný výsledek:** Rezervace u klienta s prázdnou adresou se neuloží (AK2) a majitelka dostane hlášku, že u masáže u klienta vyplní adresu.
- **Důkaz:** odpověď HTTP 200 s `"status":"error"` a `"code":"INVALID_ADDRESS"`; prvek s rolí `alert` s textem `INVALID_ADDRESS`; databáze: žádný řádek s jménem, žádná karta klienta, počet `booking.created` beze změny

## TC-12-06: Telefony, které stejná kontrola jako u klienta odmítne, se neuloží; správný zápis telefonu se uloží v jednom tvaru

- **AK:** US-12/AK2, US-12/AK3
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** služba „A“; den D; místo „u nás“; čas 10:00. Kopie zachyceného požadavku (vzor: platný zápis, který se v prohlížeči neodešle) mění jen pole `phone`, a to na: `77712345` (8 číslic), `7771234567` (10 číslic), `00420777123456` (předvolba `00420`), `+421777123456` (předvolba `+421`), `077123456` (první číslice 0), `777 12A 456` (písmeno). Kontrolní větev: jedinečný platný telefon zapsaný jako `+420` a devět číslic bez mezer.
- **Kroky:**
  1. Majitelka vyplní platný formulář a klikne na „Zapsat rezervaci“; test požadavek zachytí a odeslání v prohlížeči zruší; test přečte počet záznamů `booking.created`.
  2. Test pošle kopii s prvním z neplatných telefonů a přečte odpověď.
  3. Test zopakuje krok 2 pro každý z dalších pěti telefonů.
  4. Po každé kopii test přečte databázi.
  5. Kontrolní větev: test pošle kopii s platným telefonem v zápisu `+420` a devět číslic (jiné jedinečné jméno, nový `formToken`), přečte odpověď a databázi (Du).
- **Očekávaný výsledek:** Žádný ze šesti neplatných telefonů se neuloží (AK3, stejná kontrola jako u klienta). Platný telefon se uloží a v tabulce je v jednom tvaru `NNN NNN NNN`, takže odmítnutí způsobil jen telefon.
- **Důkaz:** každá ze šesti odpovědí HTTP 200 s `"status":"error"` a `"code":"INVALID_PHONE"`; po každé kopii žádný řádek se jménem kopie, žádná karta klienta, počet `booking.created` beze změny; krok 5: odpověď s přesměrováním, řádek podle Du s `customer_phone` ve tvaru `NNN NNN NNN`

## TC-12-07: Adresa u klienta: prázdná, jen z mezer, o 4 znacích a o 201 znacích se neuloží; o 5 znacích po ořezání mezer se uloží

- **AK:** US-12/AK2, US-12/AK4
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** služba „A“; den D; místo „u klienta“; čas 10:00; platné jméno a telefon. Kopie zachyceného požadavku (vzor: platný zápis u klienta, který se v prohlížeči neodešle) mění jen pole `address`: prázdná; osm mezer; `Dom1` (4 znaky); `  Dom1  ` (4 znaky po ořezání mezer); 201 znaků (jeden opakovaný znak, z `data/`). Kontrolní větev: `  Dom 1  ` (5 znaků po ořezání). Kód: adresa se ořezává a musí mít 5 až 200 znaků (`contracts.ts:11`, `api.ts:261-265`).
- **Kroky:**
  1. Majitelka vyplní platný formulář u klienta a klikne na „Zapsat rezervaci“; test požadavek zachytí a odeslání v prohlížeči zruší; test přečte počet záznamů `booking.created`.
  2. Test pošle kopii s prázdnou adresou a přečte odpověď.
  3. Test zopakuje krok 2 pro osm mezer, `Dom1`, `  Dom1  ` a 201 znaků.
  4. Po každé kopii test přečte databázi.
  5. Kontrolní větev: test pošle kopii s adresou `  Dom 1  ` (jiné jedinečné jméno a telefon, nový `formToken`), přečte odpověď a databázi (Du).
- **Očekávaný výsledek:** Žádná z pěti neplatných adres se neuloží (AK4). Adresa, která má po ořezání mezer 5 znaků, se uloží, takže o odmítnutí rozhodla délka po ořezání.
- **Důkaz:** pět odpovědí HTTP 200 s `"status":"error"` a `"code":"INVALID_ADDRESS"`; po každé kopii žádný řádek s jejím jménem, žádná karta klienta, počet `booking.created` beze změny; krok 5: přesměrování, řádek podle Du s `customer_address = 'Dom 1'` (bez okrajových mezer)

## TC-12-08: Adresa o 200 znacích se uloží celá

- **AK:** US-12/AK4
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; místo „u klienta“; čas 10:00; platné jméno a telefon; adresa o přesně 200 znacích (jeden opakovaný znak bez mezer na okrajích, z `data/`; pole „Adresa“ má `maxlength` 200, `booking-fields.tsx:59`, takže ji jde napsat celou). Doplňuje TC-12-07, kde se 201 znaků odmítá.
- **Kroky:**
  1. Majitelka vyplní formulář s adresou o 200 znacích a klikne na „Zapsat rezervaci“; test čeká na odpověď akce.
  2. Test vyhodnotí odpověď a cílovou adresu a přečte databázi (Du).
- **Očekávaný výsledek:** Adresa o 200 znacích se uloží (AK4), celá a beze změny.
- **Důkaz:** odpověď HTTP 200 s přesměrováním; řádek podle Du s `char_length(customer_address) = 200`, rovná se zadané adrese; detail ukazuje adresu

## TC-12-09: U nás se adresa nekontroluje a neukládá, ani když je napsaná krátká nebo příliš dlouhá

- **AK:** US-12/AK4
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** služba „A“; den D; místo „u nás“; platná jména a telefony (každá uložená rezervace má jiné jedinečné jméno a telefon); časy 10:00 a 12:00 (aby se rezervace nepřekrývaly). Spec: adresa je povinná jen u místa „u klienta“ (R-09). Kopie zachyceného požadavku (vzor: platný zápis „u nás“ s adresou, který se v prohlížeči neodešle) mění pole `address`: `Dom1` (4 znaky) s časem 10:00 a 201 znaků s časem 12:00 (kód: u místa „u nás“ se adresa zahodí, `api.ts:259-266`).
- **Kroky:**
  1. Majitelka vyplní formulář „u nás“ s jakoukoli adresou a klikne na „Zapsat rezervaci“; test požadavek zachytí a odeslání v prohlížeči zruší.
  2. Test pošle kopii s adresou `Dom1` a časem 10:00, přečte odpověď a databázi (Du).
  3. Test pošle kopii s adresou o 201 znacích a časem 12:00 (jiné jedinečné jméno a telefon, nový `formToken`), přečte odpověď a databázi (Du).
- **Očekávaný výsledek:** U místa „u nás“ se adresa nekontroluje, obě rezervace se uloží a adresa se neuloží (AK4: kontrola adresy platí jen u místa „u klienta“).
- **Důkaz:** obě odpovědi s přesměrováním, bez `"status":"error"`; řádky podle Du s `location = 'studio'` a `customer_address is null` (uložení adresy u „u nás“ vyloučí jen kontrola uložených dat)

## TC-12-10: Čas mimo krok 5 minut se neuloží; čas na kroku 5 minut mimo mřížku vyvolá jen upozornění

- **AK:** US-12/AK5
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** služba „A“; den D; místo „u nás“; platné jméno a telefon. Kopie zachyceného požadavku (vzor: platný zápis, který se v prohlížeči neodešle) mění jen pole `time`: `09:01`, `09:03`, `09:04`, `09:06`, `09:59`, `9:03` a `24:00`. Kód: čas musí mít tvar `HH:MM` s minutami končícími 0 nebo 5 (`contracts.ts:91-93`). Kontrolní větev: `09:05` (na kroku 5 minut, mimo mřížku 30 minut).
- **Kroky:**
  1. Majitelka vyplní platný formulář a klikne na „Zapsat rezervaci“; test požadavek zachytí a odeslání v prohlížeči zruší; test přečte počet záznamů `booking.created`.
  2. Test pošle kopii s časem `09:03` a přečte odpověď.
  3. Test zopakuje krok 2 pro zbylých šest hodnot.
  4. Po každé kopii test přečte databázi.
  5. Kontrolní větev: test pošle kopii s časem `09:05` (nový `formToken`), přečte odpověď a databázi.
- **Očekávaný výsledek:** Rezervace s časem, který není na 5minutovém kroku, se neuloží (AK5). Čas `09:05` je na kroku 5 minut, takže ho aplikace nezamítne jako neplatný; jen upozorní, že leží mimo mřížku, a nic neuloží (to je AK7, tady jen kontrola, že hranice kroku je správná).
- **Důkaz:** sedm odpovědí HTTP 200 s `"status":"error"` a `"code":"INVALID_INPUT"` (kód: `api.ts:253-258`; AK říká jen „neuloží se“); po každé kopii žádný řádek, žádná karta, počet `booking.created` beze změny; krok 5: odpověď `"status":"confirm"` s `NOT_ON_GRID` a neprázdným otiskem, žádný řádek ani karta

## TC-12-11: Prohlížeč nepustí čas 9:03 do odeslání

- **AK:** US-12/AK5
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; místo „u nás“; platné jméno a telefon; čas 09:03. Pole „Čas (po 5 minutách)“ má krok 300 sekund (`booking-fields.tsx:47`). Server totéž hlídá zvlášť (TC-12-10).
- **Kroky:**
  1. Majitelka vyplní formulář s časem 09:03; test zachytává požadavky akce.
  2. Majitelka klikne na „Zapsat rezervaci“.
  3. Test ověří stav stránky a že neodešel žádný požadavek POST s hlavičkou `next-action`.
  4. Test přečte databázi.
- **Očekávaný výsledek:** Rezervace s časem, který není na 5minutovém kroku, se neodešle ani neuloží (AK5). Stránka zůstane na formuláři a pole času je neplatné (HTML kontrola kroku).
- **Důkaz:** žádný požadavek akce; pole času neplatné (`validity.stepMismatch`); databáze: žádný řádek s jménem, žádná karta klienta

## TC-12-12: Dvojklik na „Zapsat rezervaci“ uloží jedinou rezervaci

- **AK:** US-12/AK6
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; místo „u nás“; čas 10:00; platné jméno a telefon. Tlačítko je během odesílání vypnuté (`manual-form.tsx:45`), druhý klik tedy může zůstat bez účinku; jeho účinek, pokud odejde druhý požadavek, hlídá `formToken` na serveru (TC-12-13 a TC-12-14).
- **Kroky:**
  1. Test přečte počet záznamů `booking.created`.
  2. Majitelka vyplní formulář; test eviduje všechny zahájené požadavky POST s hlavičkou `next-action` (každý má vlastní zachycenou odpověď).
  3. Majitelka dvojklikne na „Zapsat rezervaci“.
  4. Test ověří, že byl zahájen aspoň jeden POST (jinak pád), počká, až stránka stojí na detailu rezervace, a vyhodnotí odpověď každého zahájeného POST (HTTP 200, přesměrování) ještě před čtením databáze.
  5. Test přečte databázi.
- **Očekávaný výsledek:** Po dvojkliku se uloží jediná rezervace (AK6): jeden řádek, jeden auditní záznam a jedna karta klienta.
- **Důkaz:** zahájený je aspoň jeden POST a odpověď každého zahájeného POST (jednoho, nebo dvou) je HTTP 200 a bez `"status":"error"`; přesměrování vedou na tentýž `/sprava/rezervace/<id>`; v `bookings` právě 1 řádek s jedinečným jménem, právě 1 záznam `booking.created` s `entity_id` = `id`, právě 1 karta `clients` s telefonem

## TC-12-13: Týž požadavek odeslaný dvakrát po sobě vrátí tutéž rezervaci a nic nepřidá

- **AK:** US-12/AK6
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** služba „A“; den D; místo „u nás“; čas 10:00; platné jméno a telefon. Kód: druhé odeslání téhož `formToken` odpoví dřívější rezervací dřív, než se cokoli kontroluje (`api.ts:431-433`).
- **Kroky:**
  1. Majitelka vyplní platný formulář a klikne na „Zapsat rezervaci“; test požadavek zachytí a odeslání v prohlížeči zruší; test přečte počet záznamů `booking.created`.
  2. Test pošle kopii zachyceného požadavku beze změny (stejný `formToken`) a přečte odpověď (první).
  3. Test pošle stejnou kopii znovu a přečte odpověď (druhá).
  4. Test přečte databázi (Du).
- **Očekávaný výsledek:** Obě odeslání skončí uloženou rezervací a jedinou rezervací v tabulce (AK6): druhé odeslání nevytvoří novou.
- **Důkaz:** obě odpovědi HTTP 200 s přesměrováním na tentýž `/sprava/rezervace/<id>` a bez chyby; v `bookings` právě 1 řádek s jedinečným jménem (`id` z odpovědi), právě 1 záznam `booking.created` s `entity_id` = `id`, právě 1 karta klienta s telefonem; počet `booking.created` vzrostl právě o 1

## TC-12-14: Dvě současná odeslání téhož požadavku uloží jedinou rezervaci

- **AK:** US-12/AK6
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-12-13. Souběh se vynutí podle TK-04: test si vezme společný zámek zápisů rezervací (`pg_advisory_xact_lock(4210001)`, `app_src/src/db/transaction.ts:25-28`, v akci `api.ts:430`) na vlastním spojení mimo pool aplikace i pool fixtury `db` (samostatný klient `pg` pro zámek a čtení `pg_locks`, aby ani jedno nečekalo na volné spojení), odešle obě kopie (stejný `formToken`) a zámek drží, dokud v `pg_locks` nejsou aspoň dvě neudělené žádosti o ten zámek (`expect.poll`, limit 5 s); teprve potom transakci zruší. Když se do limitu žádosti nezařadí, je to pád „aplikace nečeká na zámek zápisů“, ne `BLOKOVÁNO`. Pořadí přidělení zámku PostgreSQL nezaručuje, test proto vítěze neočekává: obě odpovědi musí být stejné bez ohledu na to, která kopie uspěje. Před koncem se vždy (i při pádu) zruší transakce se zámkem, ukončí spojení a počká se na obě odpovědi, a teprve potom se uklízí. Pool aplikace má 2 spojení, souběh je tedy doložený pro 2 transakce.
- **Kroky:**
  1. Majitelka vyplní platný formulář a klikne na „Zapsat rezervaci“; test požadavek zachytí a odeslání v prohlížeči zruší; test přečte počet záznamů `booking.created`.
  2. Test otevře transakci a získá zámek zápisů.
  3. Test odešle dvě kopie zachyceného požadavku beze změny (stejný `formToken`) najednou.
  4. Test počká, až na zámku čekají aspoň dvě transakce serveru, transakci zruší a přečte obě odpovědi.
  5. Test přečte databázi (Du).
- **Očekávaný výsledek:** Dvě současná odeslání téhož formuláře uloží jedinou rezervaci (AK6) a obě odpovědi vedou na ni.
- **Důkaz:** krok 4: aspoň dvě neudělené žádosti o zámek, jinak pád „aplikace nečeká na zámek zápisů“; obě odpovědi HTTP 200, bez `"status":"error"`, přesměrování na tentýž `/sprava/rezervace/<id>`; krok 5: v `bookings` právě 1 řádek s jedinečným jménem, právě 1 záznam `booking.created` s `entity_id` = `id`, právě 1 karta klienta

## TC-12-15: Potvrzení upozornění odeslané dvakrát (dvojklik na „Přesto uložit“, opakovaný požadavek) uloží jedinou rezervaci

- **AK:** US-12/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** služba „A“; den D; místo „u nás“; čas 9:15 (jediné porušení je mřížka, `NOT_ON_GRID`, takže první krok jen upozorní; kroky Z1 až Z5 jsou v `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`); jedinečné jméno a telefon. Kód: i druhé potvrzení se stejným `formToken` odpoví dřívější rezervací (`api.ts:431-433`, komentář „„Přesto uložit“ twice“).
- **Kroky:**
  1. Test přečte počet záznamů `booking.created`.
  2. Majitelka vyplní formulář a klikne na „Zapsat rezervaci“; test vyhodnotí odpověď prvního kroku (`"status":"confirm"`, `NOT_ON_GRID`, otisk) a ověří, že nic není uloženo.
  3. Test zachytí požadavek, který odejde s tlačítkem „Přesto uložit“ (zachytávání je zapnuté, odeslání se neruší).
  4. Majitelka dvojklikne na „Přesto uložit“; test eviduje všechny zahájené POST a požaduje aspoň jeden.
  5. Test počká na detail rezervace a vyhodnotí odpověď každého zahájeného POST (HTTP 200, přesměrování) ještě před čtením databáze.
  6. Test pošle zachycený požadavek potvrzení znovu beze změny (kopie) a přečte odpověď.
  7. Test přečte databázi (Du).
- **Očekávaný výsledek:** Potvrzení upozornění odeslané dvakrát uloží jedinou rezervaci (AK6).
- **Důkaz:** všechny odpovědi akce HTTP 200 a bez chyby; krok 6: odpověď s přesměrováním na tentýž `/sprava/rezervace/<id>`; v `bookings` právě 1 řádek s jedinečným jménem a časem 9:15 až 10:15, právě 1 záznam `booking.created` s `entity_id` = `id`, právě 1 karta klienta

## TC-12-16: Telefon, který už má dvě budoucí rezervace přes web, jde zapsat další rezervaci majitelkou

- **AK:** US-12/AK21
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit rezervací na telefon je výchozí 2 (test čte `booking_rules.max_bookings_per_phone`, `app_src/migrations/0011_phase5-phone-limit.sql:1`; když není 2, je výsledek `BLOKOVÁNO`). Telefon „P“ jedinečný. Ve dni D zapíše test přímo dvě budoucí rezervace „u nás“ s telefonem P a zdrojem `web`: čekající 10:00 až 11:00 a potvrzenou 13:00 až 14:00 (jiná jména). Nová rezervace majitelky: služba „A“, „u nás“, den D, čas 15:00, nové jedinečné jméno a telefon P zapsaný jako `+420` a devět číslic (stejné číslo v jiném zápisu, R-06/AK2). Kód: zápis majitelky počet rezervací na telefon nekontroluje (`api.ts:416-485` nevolá `countFutureByPhone`).
- **Kroky:**
  1. Test zapíše obě rezervace s telefonem P a přečte, kolik budoucích nezrušených rezervací se zdrojem `web` P má.
  2. Majitelka vyplní formulář (den D, „u nás“, 15:00, jméno, telefon `+420…`) a klikne na „Zapsat rezervaci“; test čeká na odpověď akce.
  3. Test vyhodnotí odpověď a cílovou adresu a přečte databázi (Du).
  4. Test znovu přečte počet budoucích rezervací P se zdrojem `web`.
- **Očekávaný výsledek:** Rezervace se uloží bez ohledu na limit rezervací na telefon (AK21): žádná chyba `PHONE_LIMIT`, třetí rezervace P (zdroj majitelka) se uloží. Počet rezervací přes web se tím nezměnil (R-06/AK5).
- **Důkaz:** krok 1: právě 2 rezervace přes web a limit 2, tedy limit by webovému klientovi další zápis nepustil (R-06/AK1; samotné odmítnutí klienta patří US-06); krok 3: odpověď s přesměrováním, bez `"code":"PHONE_LIMIT"`, řádek podle Du s `customer_phone` rovným telefonu P ve tvaru `NNN NNN NNN`, `source = 'owner'`; krok 4: stále 2 rezervace se zdrojem `web`

## TC-12-17: Z adresy, ze které za poslední hodinu přišlo 10 rezervací, jde zapsat další rezervaci majitelkou

- **AK:** US-12/AK23
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny serveru zůstanou skutečné (viz Společné zásady, Čas). Adresa testu je ta, kterou fixtura `extraHTTPHeaders` posílá v `x-forwarded-for`. Test zapíše do `booking_submissions` deset řádků pro adresu testu s `saved_at` před 30 minutami (příprava: limit adresy je 10 uložených rezervací za hodinu, `app_src/src/modules/protection/domain/rules.ts:8-9, 18-20`; počítá se každý řádek v posledních 60 minutách, `db/repository.ts:18-24`). Služba „A“, den D, „u nás“, čas 10:00, platné jméno a telefon.
- **Kroky:**
  1. Test ověří, že pro adresu testu není v `booking_submissions` žádný řádek, přečte počet řádků v celé tabulce `booking_submissions` (jeden worker, jiný zápis při testu neběží), zapíše deset řádků s vlastními `id` a přečte počet řádků za poslední hodinu pro adresu testu (10) a počet řádků `altcha_used_challenges`.
  2. Majitelka vyplní formulář (den D, „u nás“, 10:00, jméno, telefon) a klikne na „Zapsat rezervaci“; test čeká na odpověď akce.
  3. Test vyhodnotí odpověď a cílovou adresu a přečte databázi (Du).
  4. Test znovu přečte počet řádků `booking_submissions` adresy testu, počet řádků v celé tabulce `booking_submissions` (výsledek tak nezávisí na tom, jakou adresu server pro požadavek určil) a `altcha_used_challenges`; deset vložených řádků smaže podle jejich `id`.
- **Očekávaný výsledek:** Rezervace se uloží i při deseti rezervacích z téhož připojení za poslední hodinu (AK23): žádná chyba `IP_LIMIT`. Zápis majitelky se do počítadla adresy nezapisuje.
- **Důkaz:** krok 1: 10 řádků adresy za poslední hodinu (což je u klienta limit, takže kdyby aplikace limit u majitelky uplatnila, zápis by padl); krok 3: odpověď s přesměrováním, bez `"code":"IP_LIMIT"`, řádek podle Du; krok 4: pořád 10 řádků adresy, v celé tabulce `booking_submissions` právě o 10 víc než před přípravou (zápis majitelky nepřidal žádný řádek) a stejný počet `altcha_used_challenges`
