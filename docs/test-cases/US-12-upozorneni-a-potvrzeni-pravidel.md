# Test casy: Ruční zápis, upozornění na porušená pravidla a jejich potvrzení

Story: US-12

## Rozsah

- US-12/AK7
- US-12/AK8
- US-12/AK9
- US-12/AK10
- US-12/AK11
- US-12/AK12
- US-12/AK13
- US-12/AK24
- US-12/AK25
- US-12/AK26
- US-12/AK27
- US-12/AK35

## Odloženo

- US-12/AK1: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK2: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK3: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK4: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK5: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK6: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK14: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK15: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK16: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK17: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK18: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK19: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK20: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK21: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK22: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK23: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK28: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK29: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK30: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK31: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK32: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK33: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK34: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich. Dávka navazuje na `docs/test-cases/US-08-prihlaseni-majitelky.md` (přihlášení), `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (odpověď serveru, zachycení a opakování požadavku, souběh a tvar auditu) a `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md` (překryv v databázi) a jejich zásady nepřekrývá. Hranice jednotlivých pravidel pro klienta (mřížka, uzávěrka, nejzazší termín, pracovní doba, pauza) jsou v US-02, US-03 a US-04. Tady jde o to, že je majitelka smí porušit jen po upozornění a potvrzení a že překryv a neexistující čas nesmí nikdy.

- **Přihlášená majitelka.** Každý test se přihlásí správným heslem z fixtury `ownerPassword` jako v US-10, Společné zásady, bod „Přihlášená majitelka“ (fixtura `testOwner`, úklid session). Přihlášení se tu nezkouší.
- **Data.** Test si připraví aktivní službu „A“ (60 minut, 800 Kč, jedinečný název). Den „D“ je první otevřený den od pozítří (`firstOpenDayFromDayAfterTomorrow`), „D2“ je další otevřený den po D (`openDayAfter`). Výchozí pravidla (mřížka 30 minut, pauza na přesun 30, pauza u nás 0, uzávěrka 18:00, nejzazší termín 90 dní) a rozvrh pondělí až pátek 9:00 až 17:00 si test zapíše (`useRules`, `setWeekday`, `requireOpeningHours` v `support/settings.ts`) a po testu vrátí, i když spadne. Test case, který potřebuje jiný den nebo jinou hodnotu, to uvádí. Rezervace „u klienta“ má vždy adresu 5 až 200 znaků. Každá rezervace, která se má uložit, má jedinečné jméno (jen ASCII, např. `QA Pravidla <jedinečné>`) a jedinečný telefon `NNN NNN NNN`: karta klienta z prvního zápisu by u druhého zápisu se stejným jménem nebo telefonem vyvolala nabídku karet (`needs_client`, `app_src/src/modules/bookings/api.ts:462-469`), což patří US-16. Před zápisem test ověří, že v rozsahu použitých dnů není cizí nezrušená rezervace ani blokace (`requireEmptyDays`), jinak je výsledek `BLOKOVÁNO: v použitém čase je cizí rezervace`. Čas „dnes“ je pražský den, ze kterého test nastavuje hodiny serveru.
- **Čas.** Test nepotřebuje skutečný čas: před první akcí, která volá server, nastaví fixturou `serverClock` hodiny serveru na dnešek 12:00 v Praze (kde test case neuvádí jinou hodinu) a den D počítá ze stejného „dneška“. Hodiny po nastavení běží dál, proto test case s hranicí 18:00 používá hodiny dostatečně daleko od hranice (viz TC-12-43). Hodiny serveru se po testu vrátí fixturou.
- **Jak majitelka zapisuje.** Formulář je na `/sprava/rezervace/nova` (odkaz „Zapsat rezervaci“ v navigaci správy; `app_src/src/app/sprava/rezervace/nova/manual-form.tsx`). Pole: „Služba“ (výběr; výchozí je první služba v seznamu, test vybírá podle jedinečného názvu), „Místo“ (volby „u nás“ a „u klienta“ podle `texts.admin.places`), „Den“, „Čas (po 5 minutách)“, „Jméno“, „Telefon“, „Adresa“, „Poznámka“, „Klient“ (výchozí „Nový klient“, test ho nemění) a tlačítko „Zapsat rezervaci“. Texty a hlášky se berou z `data/` (zdroj `app_src/src/texts/cs.ts`, štítek `kód`: specifikace znění nepředepisuje).
- **Dvoukrokové odeslání (kroky Z1 až Z5, kód: `api.ts:282-291, 416-485`, `manual-form.tsx:19-55`).** Když čas porušuje pravidlo, které smí majitelka porušit, první odeslání nic neuloží a vrátí upozornění; uloží až odeslání s otiskem (`fingerprint`) z upozornění. Test case na kroky odkazuje takto:
  - **Z1.** Majitelka vyplní formulář a klikne na „Zapsat rezervaci“. Test před kliknutím začne čekat na odpověď právě tohoto odeslání (POST s hlavičkou `next-action`).
  - **Z2.** Odpověď prvního kroku, přečtená jako strukturovaný výsledek právě tohoto POST (viz „Čtení odpovědi“): HTTP 200, `status` rovný `confirm`, pole `violations` přesně s těmi porušeními, která test case uvádí (celý seznam, žádné další z šesti kódů `BOOKING_CLOSED`, `TOO_FAR_AHEAD`, `DAY_CLOSED`, `OUTSIDE_HOURS`, `NOT_ON_GRID`, `PAUSE`, každý jednou) a neprázdný `fingerprint`. Stránka ukáže prvek `violations` (`data-testid`, role `alert`) s texty těchto pravidel, tlačítko „Přesto uložit“, zůstane na `/sprava/rezervace/nova` a pole drží odeslané hodnoty.
  - **Z3.** Po prvním kroku není nic uloženo: žádný řádek `bookings` s jedinečným jménem, žádná karta klienta (karta vzniká až po upozornění, `api.ts:460-474`), počet záznamů `booking.created` je stejný jako těsně před tímto odesláním (výchozí stav auditu se čte těsně před každým odesláním, které má jen upozornit, ne jen na začátku testu: test case má mezi odesláními vlastní zápisy).
  - **Z4.** Majitelka klikne na „Přesto uložit“. Tlačítko posílá stejné hodnoty a otisk z odpovědi (`manual-form.tsx:48-52`).
  - **Z5.** Odpověď druhého kroku: HTTP 200 a přesměrování na detail uložené rezervace. Test přečte odpověď akce i cílovou adresu: adresu `/sprava/rezervace/<id>` nese hlavička `x-action-redirect` ve tvaru `<cesta>;<typ>`, cíl se porovnává podle části před středníkem (`action-handler.js:860-865, 267`; HTTP 303 je jen bez JavaScriptu) (Next.js předává cíl přesměrování serverové akce v této hlavičce, `server-action-reducer.ts`, Context7; tvar odpovědi ověří builder na prvním platném zápisu, viz „Čtení odpovědi“) a stránka po přesměrování stojí na detailu s `id` rezervace z databáze (detail ukazuje stav „potvrzená“ a zapsáno „majitelkou“).
- **Upozornění při úpravě (kroky U1 až U3, kód: `api.ts:301-406`, `detail-forms.tsx:67-94`).** Úprava má stejný dvoukrokový postup, jen formulář „Upravit rezervaci“ je na detailu `/sprava/rezervace/<id>`, tlačítko je „Uložit změny“ a druhý krok „Přesto uložit“. **U1:** majitelka změní pole a klikne na „Uložit změny“ (test čeká na odpověď akce). **U2:** odpověď prvního kroku (strukturovaně, viz „Čtení odpovědi“) je HTTP 200 se `status` rovným `confirm`, celým polem `violations` podle test casu a neprázdným `fingerprint`; stránka zůstane na detailu a ukáže `violations` a „Přesto uložit“; rezervace je v databázi beze změny (začátek, konec, `version`, pole) a nevznikl žádný záznam auditu rezervace. **U3:** po kliknutí na „Přesto uložit“ je odpověď HTTP 200 se `status` rovným `saved` bez přesměrování, stránka zůstane na detailu a ukáže nové hodnoty. Pravidla se u úpravy kontrolují jen při změně času, délky (nová služba) nebo místa (`api.ts:341-368`).
- **Jedno porušení na jeden důvod.** Každý test case zapisuje rozvrh a pravidla tak, aby porušil jen pravidlo, které zkouší (jinak by upozornění vyjmenovalo víc pravidel, `availability.ts:81-126`). Na zavřený den se nekontroluje mřížka ani pracovní doba (`availability.ts:89-99`). Dnešek, minulost a zítřek po uzávěrce dávají týž kód `BOOKING_CLOSED` a týž text „Termín je dnes, v minulosti nebo zítra po uzávěrce…“ (`availability.ts:53-59`, `texts.violations`, štítek `kód`), takže je od sebe test rozliší jen situací (a kontrolní větví), ne textem.
- **Tvrdá odmítnutí.** Překryv s nezrušenou rezervací nebo blokací (`SLOT_TAKEN`) a čas, který v Praze neexistuje nebo se opakuje (`TIME_NOT_OFFERED`), vrátí chybu hned při prvním odeslání, bez upozornění a bez tlačítka „Přesto uložit“ (`availability.ts:140-147`, kód). Odpověď má HTTP 200, `status` rovný `error` a pole `code` s kódem; stránka ukáže prvek s rolí `alert` s textem chyby z `data/`.
- **Uložení (Du).** Po uložení test přečte řádek `bookings` podle jedinečného jména: `status = 'confirmed'`, `source = 'owner'`, `version = 1`, `client_id` vyplněné, snímek služby (název, 60 minut, 800 Kč), začátek a konec v pražském čase podle test casu (počítá se z dne a času, ne z aplikace), místo, jméno, telefon `NNN NNN NNN`, adresa a poznámka podle vstupu. Právě jeden záznam `audit_log` s akcí `booking.created`, `actor = 'owner'`, `entity_id` = `id` rezervace, `before` null, `after` `{"status":"confirmed","source":"owner","serviceId":"<id služby A>","startsAt":"<začátek jako ISO UTC>","location":"<místo>","clientId":"<id karty>"}` (kód: `api.ts:481-482`; `clientId` patří US-16, jiný klíč tu být nesmí). Důkaz uložení je databáze, ne hláška.
- **Zachycení a opakování požadavku (vrstva API).** Jako v US-10: požadavek akce majitelky vznikne skutečným kliknutím, test ho zachytí a odeslání v prohlížeči zruší; kopie jde přes `context.request` (nese přihlášení), s původními hlavičkami `origin`, `next-action` a `content-type` a se změněnými poli v těle. Kopie, která se má uložit, dostane vlastní `formToken`, jméno a telefon; kopie bez změny `formToken` by vrátila dřívější rezervaci (`api.ts:431-433`). Kopie s potvrzením (`confirm`) se dělá z požadavku, který pole `confirm` už nese, tedy z kliknutí na „Přesto uložit“ (`name="confirm"`, `manual-form.tsx:49`, `detail-forms.tsx:88`), jehož odeslání test v prohlížeči zruší; POST z „Zapsat rezervaci“ a „Uložit změny“ pole nenese a pomocník `withFields` pole, které tělo nemá, odmítne (`support/replay.ts:64`). Hlavičky kopie přebírá pomocník z původního požadavku všechny kromě `content-length`, `host` a `connection` (`support/replay.ts:11, 34-36`), takže nese i `accept` a odpověď na přesměrování je stejná jako v prohlížeči.
- **Čtení odpovědi.** Test čte odpověď konkrétního POST jako strukturovaný výsledek (`status`, `code`, pole `violations`, `fingerprint`; u zápisu hlavičku s cílem přesměrování; typ výsledku v `app_src/src/app/sprava/admin-actions.ts:36-56, 61-65, 83-87`), ne jako podřetězce v těle: kódy porušení a otisk mohou být v těle i v odeslaných hodnotách (`values`), takže podřetězec by prošel i při chybné odpovědi. Zápisy typu `"status":"confirm"` nebo `"code":"SLOT_TAKEN"` v Důkazech jsou jen zkratka pro hodnotu pole `status` nebo `code` ve strukturovaném výsledku, ne pokyn hledat text v těle. Tvar těla se nedá z kódu určit; builder ho ověří na prvním platném zápisu (TC-12-41). Od té chvíle je chybějící očekávaný výsledek nebo chybějící přesměrování **pád testu**, ne `BLOKOVÁNO`; `BLOKOVÁNO` je jen to, že tvar nejde přečíst ani u prvního platného zápisu. Každé odeslání v test casu (i přípravné a opakované) má vlastní zachycený POST a vlastní vyhodnocenou odpověď.
- **Odpověď, která není očekávaná.** Odpověď aplikace, která není HTTP 200 nebo nese jiný stav nebo kód, než test case říká (např. `UNEXPECTED`, `FOREIGN_REQUEST`, `NOT_LOGGED_IN`), je pád testu, ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen chybějící prostředí nebo příprava (databáze, cookie, cizí rezervace v použitém čase).
- **Úklid.** Rezervace uklízí fixtura `testBookings` a blokace `testBlocks`; vlastní služby test uklidí až po rezervacích (`testServices`); karty klientů, které zápis vytvořil (`clients`, podle jedinečného telefonu), a jejich záznamy `client.created` smaže test po rezervacích (rezervace na kartu odkazuje); záznamy `audit_log` vlastních rezervací (podle `entity_id`) smaže vlastník databáze. Úklid běží i při pádu a jen nad vlastními řádky (podle `id`, jmen a telefonů testu), nikdy plošně.
- **Pro buildera (pomocníci, které sada zatím nemá, jen pojmenování).** Page object zápisu rezervace (`/sprava/rezervace/nova`: pole, tlačítka „Zapsat rezervaci“ a „Přesto uložit“, `violations`, `alert`) a úpravy (formulář na detailu, „Uložit změny“, „Přesto uložit“); fixtura `testOwner` z US-08; zachycení akce majitelky, její kopie, změna a vyjmutí pole a čtení hlaviček odpovědi včetně `x-action-redirect` (rozšíření `support/replay.ts`: `Answer` hlavičky zatím nenese); čtení `source`, `version`, `client_id` a konce rezervace (rozšíření `TestBookings`); čtení záznamů `audit_log` podle `entity_id` v pořadí zápisu (`TestAudit` umí jen počítat `booking.created`); úklid karet klientů vzniklých zápisem; pomocník na „poslední neděle v březnu a v říjnu“ první, která je v budoucnosti (pro TC-12-57 a TC-12-58) a na „první sobotu od pozítří“; zápis rezervace s libovolným začátkem, koncem a stavem (`insertOccupying`) a blokace (`testBlocks.insert`) už sada má.

## TC-12-41: Čas mimo mřížku: aplikace upozorní a uloží až po potvrzení

- **AK:** US-12/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; místo „u nás“; čas 9:15 při mřížce po 30 minutách od otevření v 9:00 (kód: `(9:15 − 9:00) % 30 ≠ 0`, `availability.ts:98`); poznámka „QA poznamka“; ve dni D žádná jiná rezervace. Porušené je jen pravidlo mřížky. Část B (ukotvení mřížky na otevření, kód: `(začátek − otevření) % interval`, `availability.ts:98`): den D2 otevřený od 9:15 do 17:15 (`setWeekday`; otevření není násobek 30 minut od půlnoci), „u nás“; čas 9:45 leží na mřížce od otevření a uloží se rovnou, čas 9:30 na ní neleží (rozdíl 15 minut) a upozorní, ačkoli leží na půlhodině od půlnoci.
- **Kroky:**
  1. Test přečte počet záznamů `booking.created`.
  2. Majitelka vyplní formulář (služba A, „u nás“, den D, čas 09:15, jedinečné jméno a telefon, poznámka) a odešle ho (Z1).
  3. Test vyhodnotí odpověď prvního kroku a stránku (Z2, kód `NOT_ON_GRID`).
  4. Test ověří, že nic není uloženo (Z3).
  5. Majitelka klikne na „Přesto uložit“ (Z4).
  6. Test vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du).
  7. Část B: test nastaví den D2 jako otevřený 9:15 až 17:15 a přečte počet záznamů `booking.created`; majitelka vyplní formulář (den D2, „u nás“, 09:30, jiné jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `NOT_ON_GRID`) a ověří, že nic není uloženo (Z3). Majitelka formulář dál neodesílá.
  8. Část B (až po kroku 7, jinak by uložená rezervace 9:45 až 10:45 překrývala čas 9:30 až 10:30 a aplikace by vrátila `SLOT_TAKEN`, ne upozornění): majitelka vyplní formulář (den D2, „u nás“, 09:45, další jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí odpověď a přečte databázi (Du, 9:45 až 10:45).
- **Očekávaný výsledek:** Rezervace se neuloží hned: aplikace vyjmenuje porušené pravidlo (čas mimo mřížku) a uloží ji až po potvrzení (AK7). Uložená rezervace začíná 9:15 a končí 10:15. Mřížka se počítá od otevření dne: při otevření v 9:15 je 9:45 na mřížce (uloží se rovnou) a 9:30 mimo ni.
- **Důkaz:** krok 3: odpověď `"status":"confirm"` s `NOT_ON_GRID` a neprázdným otiskem, na stránce text pravidla mřížky a „Přesto uložit“; krok 4: žádný řádek rezervace, žádná karta, počet `booking.created` beze změny; krok 6: odpověď akce s přesměrováním na `/sprava/rezervace/<id>`, řádek a audit podle bodu Uložení (Du) se začátkem 09:15 a koncem 10:15, poznámka `QA poznamka`, adresa `null`; krok 7: `"status":"confirm"` jen s `NOT_ON_GRID`, žádný řádek s tímto jménem, počet `booking.created` beze změny; krok 8: přesměrování bez kroku `confirm`, řádek podle Du 9:45 až 10:45

## TC-12-42: Zápis na dnešek: aplikace upozorní a uloží až po potvrzení

- **AK:** US-12/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny serveru dnes 12:00. Dnešní den je pro tento test otevřený 9:00 až 17:00 (`setWeekday` pro dnešní den týdne; bez toho by byla v sobotu a v neděli porušená i zavřený den). Služba „A“, místo „u nás“, čas dnes 14:00 (na mřížce, uvnitř pracovní doby, bez sousedních rezervací). Porušené je jen pravidlo „dnešek“ (kód `BOOKING_CLOSED`, `availability.ts:55`).
- **Kroky:**
  1. Test nastaví hodiny serveru a dnešní den týdne jako otevřený a přečte počet záznamů `booking.created`.
  2. Majitelka vyplní formulář (služba A, „u nás“, dnešní den, čas 14:00, jedinečné jméno a telefon) a odešle ho (Z1).
  3. Test vyhodnotí odpověď prvního kroku a stránku (Z2, kód `BOOKING_CLOSED`) a ověří, že nic není uloženo (Z3).
  4. Majitelka klikne na „Přesto uložit“ (Z4).
  5. Test vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du).
- **Očekávaný výsledek:** Rezervace na dnešek se neuloží hned: aplikace upozorní na porušené pravidlo (dnešek) a uloží ji až po potvrzení (AK8). Uložená rezervace je dnes od 14:00 do 15:00.
- **Důkaz:** krok 3: `"status":"confirm"` s `BOOKING_CLOSED`, text pravidla se slovem „dnes“, žádný řádek ani karta; krok 5: řádek a audit podle Du s dnešním dnem a časem 14:00 až 15:00

## TC-12-43: Zítra po uzávěrce: v 18:00 upozornění, před uzávěrkou bez upozornění

- **AK:** US-12/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** zítřek je pro tento test otevřený 9:00 až 17:00 (`setWeekday`). Služba „A“, místo „u nás“. Část A: hodiny serveru dnes 18:00, zápis na zítra 10:00. Část B (kontrolní větev na hranici): hodiny serveru dnes 17:59:00, zápis na zítra 14:00 (jiný čas, aby se části nepřekrývaly). Hodiny po nastavení běží dál, proto je test nastaví hned před odesláním (poslední akce před kliknutím) a odpověď přečte bez dalších kroků; zápis proběhne do několika sekund, tedy ještě v 17:59 (kód: porovnání `>= 18:00`, `availability.ts:56`). Kdyby odpověď došla až po 18:00, byla by odpověď upozornění a test by spadl; to je zamýšlené, protože test s hranicí musí být rychlý. Porušené je jen pravidlo uzávěrky (`BOOKING_CLOSED`).
- **Kroky:**
  1. Test nastaví hodiny serveru na dnes 18:00 a zítřek jako otevřený a přečte počet záznamů `booking.created`.
  2. Část A: majitelka vyplní formulář (zítra, 10:00, jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `BOOKING_CLOSED`) a ověří, že nic není uloženo (Z3).
  3. Majitelka klikne na „Přesto uložit“ (Z4); test vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du).
  4. Majitelka formulář vyplní (zítra, 14:00, jiné jedinečné jméno a telefon); test nastaví hodiny serveru na dnes 17:59:00.
  5. Část B: majitelka hned klikne na „Zapsat rezervaci“ (Z1).
  6. Test vyhodnotí odpověď a stránku a přečte databázi.
- **Očekávaný výsledek:** Zápis na zítra po uzávěrce (v 18:00 na 10:00) se neuloží hned: aplikace upozorní na porušené pravidlo (uzávěrka) a uloží ho až po potvrzení (AK9). Tentýž zápis o minutu před uzávěrkou (17:59) se uloží rovnou, bez upozornění.
- **Důkaz:** krok 2: `"status":"confirm"` s `BOOKING_CLOSED`, nic uloženo; krok 3: řádek a audit podle Du, zítra 10:00 až 11:00; krok 6: odpověď s přesměrováním bez předchozího kroku `confirm`, na stránce není `violations` ani „Přesto uložit“, řádek podle Du, zítra 14:00 až 15:00

## TC-12-44: Nejzazší termín: den „dnes + 91“ s upozorněním, den „dnes + 90“ bez upozornění

- **AK:** US-12/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** nejzazší termín 90 dní (výchozí, `useRules()`), hodiny serveru dnes 12:00. Dny „dnes + 91“ a „dnes + 90“ (`dayFromToday`) jsou pro tento test otevřené 9:00 až 17:00 (`setWeekday` pro jejich dny týdne). Služba „A“, místo „u nás“, čas 10:00. Porušené je jen pravidlo nejzazšího termínu (`TOO_FAR_AHEAD`, `availability.ts:57`: dnů dopředu > 90).
- **Kroky:**
  1. Test nastaví pravidla, hodiny serveru a oba dny jako otevřené.
  2. Část A: test přečte počet záznamů `booking.created` těsně před odesláním; majitelka vyplní formulář (den dnes + 91, 10:00) a odešle ho (Z1); test vyhodnotí první krok (Z2, `TOO_FAR_AHEAD`) a ověří, že nic není uloženo (Z3).
  3. Majitelka klikne na „Přesto uložit“ (Z4); test vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du).
  4. Část B: majitelka vyplní formulář (den dnes + 90, 10:00, jiné jedinečné jméno a telefon) a odešle ho (Z1).
  5. Test vyhodnotí odpověď a stránku a přečte databázi.
- **Očekávaný výsledek:** Zápis na den „dnes + 91“ se neuloží hned: aplikace upozorní na porušené pravidlo (nejzazší termín) a uloží ho až po potvrzení (AK10). Zápis na den „dnes + 90“ se uloží rovnou, bez upozornění.
- **Důkaz:** krok 2: `"status":"confirm"` s `TOO_FAR_AHEAD`, nic uloženo; krok 3: řádek a audit podle Du ve dni dnes + 91; krok 5: přesměrování bez kroku `confirm`, bez `violations`, řádek podle Du ve dni dnes + 90

## TC-12-45: Zápis na zavřený den: aplikace upozorní a uloží až po potvrzení

- **AK:** US-12/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** den „S“ je první sobota od pozítří; test ho výslovně zavře (`setWeekday` s `closed: true`), aby výsledek nezávisel na výchozím rozvrhu. Služba „A“, místo „u nás“, čas 10:00. Na zavřeném dni se mřížka ani pracovní doba nekontrolují (`availability.ts:89-99`), proto je porušené jen pravidlo zavřeného dne (`DAY_CLOSED`).
- **Kroky:**
  1. Test zavře den S a přečte počet záznamů `booking.created`.
  2. Majitelka vyplní formulář (den S, 10:00, jedinečné jméno a telefon) a odešle ho (Z1).
  3. Test vyhodnotí odpověď prvního kroku a stránku (Z2, `DAY_CLOSED`) a ověří, že nic není uloženo (Z3).
  4. Majitelka klikne na „Přesto uložit“ (Z4).
  5. Test vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du).
- **Očekávaný výsledek:** Zápis na zavřený den se neuloží hned: aplikace upozorní na porušené pravidlo (zavřený den) a uloží ho až po potvrzení (AK11).
- **Důkaz:** krok 3: `"status":"confirm"` s `DAY_CLOSED` a bez dalších kódů, text „V tento den podle pracovní doby nepracujete“, nic uloženo; krok 5: řádek a audit podle Du ve dni S 10:00 až 11:00

## TC-12-46: Zčásti mimo pracovní dobu: 16:30 s upozorněním, 16:00 bez upozornění, 8:30 s upozorněním

- **AK:** US-12/AK12
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** pracovní doba dne D i D2 je 9:00 až 17:00 (`requireOpeningHours`), mřížka 30 minut, služba „A“ (60 minut), místo „u nás“. Část A: den D, 16:30 (konec 17:30 je po zavření, `availability.ts:106-108`). Část B (kontrolní větev): den D2, 16:00 (konec přesně 17:00). Část C: den D2, 8:30 (začátek před otevřením, `availability.ts:97`; 8:30 leží na mřížce, takže je porušené jen pracovní doba). V částech A a C je porušené jen pravidlo pracovní doby (`OUTSIDE_HOURS`).
- **Kroky:**
  1. Test ověří rozvrh a přečte počet záznamů `booking.created`.
  2. Část A: test přečte počet záznamů `booking.created` těsně před odesláním; majitelka vyplní formulář (den D, 16:30, jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `OUTSIDE_HOURS`) a ověří, že nic není uloženo (Z3).
  3. Majitelka klikne na „Přesto uložit“ (Z4); test vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du).
  4. Část B: majitelka vyplní formulář (den D2, 16:00, jiné jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí odpověď a přečte databázi.
  5. Část C: test znovu přečte počet záznamů `booking.created` těsně před odesláním; majitelka vyplní formulář (den D2, 08:30, další jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `OUTSIDE_HOURS`) a ověří, že nic není uloženo (Z3). Majitelka formulář dál neodesílá.
- **Očekávaný výsledek:** Rezervace zčásti mimo pracovní dobu (60 minut od 16:30 při zavření v 17:00) se neuloží hned: aplikace upozorní na porušené pravidlo (pracovní doba) a uloží ji až po potvrzení (AK12). Rezervace končící přesně v 17:00 se uloží rovnou. Začátek před otevřením upozorní stejně.
- **Důkaz:** krok 2: `"status":"confirm"` s `OUTSIDE_HOURS`, nic uloženo; krok 3: řádek a audit podle Du ve dni D, 16:30 až 17:30; krok 4: přesměrování bez kroku `confirm`, řádek ve dni D2, 16:00 až 17:00; krok 5: `"status":"confirm"` s `OUTSIDE_HOURS`, žádný řádek s tímto jménem

## TC-12-47: Kratší pauza mezi masážemi u klienta: upozornění na 11:15, bez upozornění na 11:30

- **AK:** US-12/AK13
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** pauza na přesun 30 minut, mřížka **15 minut** (`useRules({ slotIntervalMinutes: 15 })`), aby 11:15 ležel na mřížce a upozornění se týkalo jen pauzy; při mřížce 30 minut by aplikace vyjmenovala i `NOT_ON_GRID` (kód, `availability.ts:98`). Služba „A“ (60 minut); místo „u klienta“ s adresou 5 až 200 znaků u všech rezervací. Den D: potvrzená rezervace „P“ u klienta 10:00 až 11:00 (zapsaná přímo, `insertOccupying`). Část A: nová rezervace u klienta ve dni D od 11:15 (mezera 15 minut). Část B (kontrolní větev): den D2, „P2“ u klienta 10:00 až 11:00 a nová rezervace u klienta od 11:30 (mezera přesně 30 minut). Část C: v D2 další nová rezervace **u nás** od 12:45 po části B (jedna z masáží u klienta pauzu platí, R-02/AK3; kód, `availability.ts:119`), jen první krok. Část D (kladná pauza mezi dvěma masážemi ve studiu): pauza u nás 15 minut (`useRules({ slotIntervalMinutes: 15, homePauseMinutes: 15 })`), den D3 (další otevřený den po D2, `openDayAfter`), „P3“ u nás 10:00 až 11:00; nová rezervace u nás od 11:00 (mezera 0) upozorní na `PAUSE` (jen první krok), od 11:15 (mezera přesně 15 minut) se uloží rovnou (kód: pauza u nás se bere z `homePauseMinutes`, `availability.ts:121`).
- **Kroky:**
  1. Test nastaví pravidla `useRules({ slotIntervalMinutes: 15 })` (pauza u nás zůstává 0, pro části A až C), zapíše P, P2 a P3 a přečte počet záznamů `booking.created`.
  2. Část A: test přečte počet záznamů `booking.created` těsně před odesláním; majitelka vyplní formulář (den D, „u klienta“, adresa, 11:15, jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `PAUSE`) a ověří, že nic není uloženo (Z3).
  3. Majitelka klikne na „Přesto uložit“ (Z4); test vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du).
  4. Část B: majitelka vyplní formulář (den D2, „u klienta“, adresa, 11:30, jiné jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí odpověď a přečte databázi.
  5. Část C: test znovu přečte počet záznamů `booking.created` těsně před odesláním; majitelka vyplní formulář (den D2, „u nás“, 12:45, další jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `PAUSE`) a ověří, že nic není uloženo (Z3). Majitelka formulář dál neodesílá.
  6. Část D: test přepne pravidla na `useRules({ slotIntervalMinutes: 15, homePauseMinutes: 15 })` (pauza u nás 15 minut; bez přepnutí by se 11:00 uložilo rovnou) a přečte počet záznamů `booking.created`; majitelka vyplní formulář (den D3, „u nás“, 11:00, další jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `PAUSE`) a ověří, že nic není uloženo (Z3).
  7. Část D: majitelka vyplní formulář (den D3, „u nás“, 11:15, další jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí odpověď a přečte databázi (Du).
- **Očekávaný výsledek:** Rezervace s kratší pauzou, než je nastavená (u klienta od 11:15 po masáži do 11:00 při pauze 30 minut), se neuloží hned: aplikace upozorní na porušené pravidlo (pauza) a uloží ji až po potvrzení (AK13). Mezera přesně 30 minut upozornění nevyvolá. Pauza platí i pro masáž u nás vedle masáže u klienta.
- **Důkaz:** krok 2: `"status":"confirm"` s `PAUSE` a bez dalších kódů, nic uloženo; krok 3: řádek a audit podle Du ve dni D, 11:15 až 12:15, `location = 'client_home'`; krok 4: přesměrování bez kroku `confirm`, bez `violations`, řádek 11:30 až 12:30; krok 5: `"status":"confirm"` s `PAUSE`, žádný řádek s tímto jménem; krok 6: `"status":"confirm"` jen s `PAUSE`, nic uloženo; krok 7: přesměrování bez kroku `confirm`, řádek 11:15 až 12:15 u nás

## TC-12-48: Víc porušených pravidel najednou: upozornění je vyjmenuje všechna, každé jednou

- **AK:** US-12/AK7
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny serveru dnes 12:00; dnešní den otevřený 9:00 až 17:00 (`setWeekday`); mřížka 30 minut, pauza na přesun 30. Dnes je potvrzená rezervace „P“ u klienta 15:30 až 16:30 (zapsaná přímo). Nová rezervace: služba „A“ (60 minut), „u klienta“ s adresou, dnes 16:45 (konec 17:45). Porušená jsou čtyři pravidla: dnešek (`BOOKING_CLOSED`), mřížka (16:45 − 9:00 = 465 minut, `NOT_ON_GRID`), pracovní doba (`OUTSIDE_HOURS`) a pauza (mezera 15 minut, `PAUSE`); překryv s P není (P končí 16:30). Pořadí výpisu AK nepředepisuje a test ho neověřuje.
- **Kroky:**
  1. Test nastaví hodiny serveru a dnešní den, zapíše P a přečte počet záznamů `booking.created`.
  2. Majitelka vyplní formulář (dnes, „u klienta“, adresa, 16:45, jedinečné jméno a telefon) a odešle ho (Z1).
  3. Test vyhodnotí odpověď prvního kroku a stránku (Z2) a ověří, že nic není uloženo (Z3).
  4. Majitelka klikne na „Přesto uložit“ (Z4).
  5. Test vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du).
- **Očekávaný výsledek:** Aplikace vyjmenuje všechna čtyři porušená pravidla a každé jen jednou (AK7: „vyjmenuje porušené pravidlo“; R-07/AK1: seznam porušených pravidel); jedno potvrzení uloží rezervaci.
- **Důkaz:** krok 3: odpověď `"status":"confirm"`, kódy `BOOKING_CLOSED`, `NOT_ON_GRID`, `OUTSIDE_HOURS` a `PAUSE`, každý právě jednou, a žádný další; na stránce čtyři položky seznamu `violations` s texty těchto pravidel; krok 5: řádek a audit podle Du, dnes 16:45 až 17:45

## TC-12-49: Zápis, který se překrývá s čekající rezervací, se neuloží ani po upozornění na jiné pravidlo

- **AK:** US-12/AK24
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; „P“ je čekající rezervace „u nás“ 10:00 až 11:00 (zapsaná přímo). Část A: nová rezervace „u nás“ ve dni D od 10:30 (překryv 30 minut, jinak bez porušení). Část B: nová rezervace „u nás“ od 10:15 (překryv a zároveň mimo mřížku). Kód: překryv je tvrdé odmítnutí a má přednost před upozorněními (`availability.ts:140-147`).
- **Kroky:**
  1. Test zapíše P a přečte počet záznamů `booking.created`.
  2. Část A: majitelka vyplní formulář (den D, „u nás“, 10:30, jedinečné jméno a telefon) a odešle ho (Z1).
  3. Test vyhodnotí odpověď a stránku a přečte databázi.
  4. Část B: majitelka vyplní formulář (den D, „u nás“, 10:15, jiné jedinečné jméno a telefon) a odešle ho (Z1).
  5. Test vyhodnotí odpověď a stránku a přečte databázi.
- **Očekávaný výsledek:** Rezervace se překrývá s čekající rezervací, a proto se neuloží ani po potvrzení upozornění (AK24): aplikace odmítne hned a tlačítko „Přesto uložit“ nenabídne ani u zápisu, který porušuje i mřížku.
- **Důkaz:** kroky 3 a 5: odpověď HTTP 200 s `"status":"error"` a `"code":"SLOT_TAKEN"` (ne `confirm`), na stránce prvek `alert` s textem chyby `SLOT_TAKEN`, žádné tlačítko „Přesto uložit“, žádný `violations`; databáze: žádný řádek s oběma jmény, žádná karta klienta, počet `booking.created` beze změny, P beze změny (`pending`, 10:00 až 11:00, `version = 1`)

## TC-12-50: Překryv s potvrzenou rezervací a s blokací se neuloží (různé podoby překryvu)

- **AK:** US-12/AK24
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** služba „A“; den D; „C“ je potvrzená rezervace „u nás“ 10:00 až 11:30 (zapsaná přímo); na D je blokace 14:00 až 15:00 (`testBlocks.insert`); na D2 je blokace na celý den (`insertWholeDay`). Kopie zachyceného požadavku (vzor: platný zápis „u nás“ ve dni D, který se v prohlížeči neodešle) mají vlastní `formToken`, jméno a telefon a mění `date` a `time`. Zkouší se: C od 10:00 (stejný začátek), 10:30 (uvnitř), 09:30 (konec zasahuje do začátku C), 11:00 (začátek uvnitř C); blokace od 14:00, 14:30, 13:30 (konec zasahuje do blokace); celodenní blokace ve dni D2 v 10:00. U 10:30 a 13:30 jsou ostatní pravidla splněna; 09:30 a 11:00 jsou na mřížce.
- **Kroky:**
  1. Test zapíše C a blokace, přečte počet záznamů `booking.created`, vyrobí zachycený požadavek a ověří vzorové uložení kopie na čas daleko od zkoušených (15:30 dne D; uložení uklidí).
  2. Test pošle kopii s časem 10:00 a přečte odpověď.
  3. Test pošle kopie s časy 10:30, 09:30 a 11:00 a po každé přečte odpověď.
  4. Test pošle kopie na blokaci: 14:00, 14:30 a 13:30 dne D a po každé přečte odpověď.
  5. Test pošle kopii na den D2 v 10:00 a přečte odpověď.
  6. Po každé kopii test přečte databázi.
- **Očekávaný výsledek:** Překryv s potvrzenou rezervací a s blokací se neuloží (AK24), žádná z osmi kopií nevrátí upozornění k potvrzení ani nic neuloží.
- **Důkaz:** každá z osmi odpovědí je HTTP 200 s `"status":"error"` a `"code":"SLOT_TAKEN"` (kód: `availability.ts:113, 117`; AK říká jen „neuloží se“); po každé kopii žádný řádek s jejím jménem, C beze změny, počet `booking.created` beze změny od vzorového uložení; vzorové uložení: odpověď bez chyby a řádek podle Du

## TC-12-51: Úprava, která by se překrývala s jinou rezervací nebo blokací, se neuloží

- **AK:** US-12/AK24
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** služba „A“; den D; „R“ je čekající rezervace „u nás“ ve dni D 10:00 až 11:00; „P“ potvrzená „u nás“ 13:00 až 14:00; blokace 15:00 až 16:00 (`testBlocks.insert`); všechno zapsané přímo. Část A přes formulář „Upravit rezervaci“ (R na 13:30), část B a C kopiemi zachyceného požadavku úpravy (R na 15:00 a R na 13:15, tedy překryv a zároveň mimo mřížku).
- **Kroky:**
  1. Test zapíše R, P a blokaci a přečte řádek R a záznamy `audit_log` rezervace R.
  2. Část A: majitelka otevře detail R, změní čas na 13:30 a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď.
  3. Test z požadavku zachyceného v kroku 2 vyrobí kopie s časem 15:00 a potom 13:15, pošle je a po každé přečte odpověď.
  4. Po každém odeslání test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Úprava, která se překrývá s jinou rezervací nebo s blokací, se neuloží ani po potvrzení upozornění (AK24); rezervace zůstane na původním místě a čase.
- **Důkaz:** odpovědi na kroky 2 a 3: HTTP 200, `"status":"error"`, `"code":"SLOT_TAKEN"`, žádné `confirm`; po části A na detailu alert s textem `SLOT_TAKEN` a bez „Přesto uložit“; krok 4: R má začátek 10:00 a konec 11:00, `version = 1`, bez nových záznamů auditu, P a blokace beze změny

## TC-12-52: Hraniční případy překryvu: navazující čas, zrušená rezervace a blokace bez překryvu se uloží

- **AK:** US-12/AK24
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“ (60 minut); den D; výchozí pravidla (pauza u nás 0). Zapsané přímo: „P“ čekající „u nás“ 10:00 až 11:00; „K“ zrušená „u nás“ 13:00 až 14:00 (`cancelled_by = 'owner'`); blokace 15:00 až 16:00. Nové rezervace „u nás“: část A od 11:00 (začíná, když P končí), část B od 13:00 (čas zrušené rezervace), část C od 14:00 (končí přesně v 15:00, kdy začíná blokace). Všechny leží na mřížce a uvnitř pracovní doby; každá má jedinečné jméno a telefon.
- **Kroky:**
  1. Test zapíše P, K a blokaci a přečte počet záznamů `booking.created`.
  2. Část A: majitelka vyplní formulář (den D, „u nás“, 11:00) a odešle ho (Z1); test vyhodnotí odpověď a cílovou adresu a přečte databázi.
  3. Část B: majitelka vyplní formulář (den D, „u nás“, 13:00, jiné jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí odpověď a přečte databázi.
  4. Část C: majitelka vyplní formulář (den D, „u nás“, 14:00, další jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí odpověď a přečte databázi.
- **Očekávaný výsledek:** Rezervace, která s jinou jen sousedí (konec = začátek), rezervace přes čas zrušené rezervace a rezervace končící u začátku blokace se uloží rovnou, bez upozornění a bez chyby překryvu: pro AK24 se počítá jen překryv s čekající nebo potvrzenou rezervací nebo s blokací (R-01/AK4, R-01/AK5, R-02/AK7).
- **Důkaz:** kroky 2 až 4: odpověď s přesměrováním, bez `"status":"confirm"` a bez `"status":"error"`, řádky podle Du s časy 11:00 až 12:00, 13:00 až 14:00 a 14:00 až 15:00; K zůstala zrušená a beze změny

## TC-12-53: Mezi upozorněním a potvrzením přibude překrývající se rezervace: neuloží se nic

- **AK:** US-12/AK24, US-12/AK25
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; nový zápis „u nás“ 9:15 (jediné porušení je mřížka, jako TC-12-41). Část A: mezi prvním a druhým krokem test zapíše přímo čekající rezervaci „X“ ve dni D 9:00 až 10:00 (překryje zapisovaný čas 9:15 až 10:15). Část B (hard odmítnutí po skutečném potvrzení, AK24): totéž na dni D2 se zápisem 9:15, ale mezi kroky test vloží vlastní blokaci D2 9:30 až 10:30 (`testBlocks.insert`, uklidí se podle vlastního `id`). V obou částech se potvrzuje původním otiskem z upozornění. Kód: překryv se kontroluje při každém odeslání znovu a má přednost před otiskem (`api.ts:439-457`).
- **Kroky:**
  1. Test přečte počet záznamů `booking.created`.
  2. Část A: majitelka vyplní formulář (den D, „u nás“, 09:15, jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `NOT_ON_GRID`) a ověří, že nic není uloženo (Z3).
  3. Test zapíše rezervaci X.
  4. Majitelka klikne na „Přesto uložit“ (Z4); test zachytí POST, ověří, že jeho pole `confirm` je otisk z odpovědi v kroku 2, a čeká na odpověď tohoto odeslání.
  5. Test vyhodnotí odpověď a stránku a přečte databázi.
  6. Část B: majitelka vyplní formulář (den D2, „u nás“, 09:15, jiné jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `NOT_ON_GRID`), ověří, že nic není uloženo (Z3), a zapamatuje otisk.
  7. Test vloží blokaci D2 9:30 až 10:30.
  8. Majitelka klikne na „Přesto uložit“ (původní otisk); test zachytí POST, ověří otisk v poli `confirm`, vyhodnotí odpověď a stránku a přečte databázi.
- **Očekávaný výsledek:** Když mezi upozorněním a potvrzením přibude rezervace, která zapisovaný čas překryje, neuloží se nic (AK25): ani rezervace z formuláře, ani karta klienta. Totéž platí pro blokaci: překryv se neuloží ani po skutečném potvrzení původním otiskem (AK24).
- **Důkaz:** kroky 5 a 8: odpověď HTTP 200, `status` rovný `error`, `code` rovný `SLOT_TAKEN`, na stránce alert s textem `SLOT_TAKEN`; databáze: žádný řádek s jedinečným jménem obou částí, žádná karta klienta, počet `booking.created` beze změny, X beze změny (`pending`, 9:00 až 10:00), blokace beze změny

## TC-12-54: Při úpravě přibude mezi upozorněním a potvrzením překrývající se rezervace: nic se nezmění

- **AK:** US-12/AK25
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; „R“ čekající „u nás“ 10:00 až 11:00 (zapsaná přímo); úprava přesouvá R na 9:15 (porušená je jen mřížka). Mezi krokem upozornění a potvrzení test zapíše přímo „X“ čekající „u nás“ 9:00 až 10:00 (překryje 9:15 až 10:15; sama R s X nesousedí a X nemění `version` rezervace R). Kód: `api.ts:349-364`.
- **Kroky:**
  1. Test přečte řádek R a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R, změní čas na 09:15 a klikne na „Uložit změny“ (U1); test vyhodnotí první krok (U2, `NOT_ON_GRID`).
  3. Test zapíše rezervaci X.
  4. Majitelka klikne na „Přesto uložit“; test čekal na odpověď tohoto odeslání.
  5. Test vyhodnotí odpověď a stránku a přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Když mezi upozorněním a potvrzením přibude rezervace, která upravovaný čas překryje, neuloží se nic (AK25): R zůstane na 10:00 až 11:00.
- **Důkaz:** krok 5: odpověď HTTP 200 s `"status":"error"` a `"code":"SLOT_TAKEN"`, na detailu alert s textem `SLOT_TAKEN`; R: začátek 10:00, konec 11:00, `version = 1`, bez záznamu auditu; X beze změny

## TC-12-55: Změní-li se mezi upozorněním a potvrzením odeslané hodnoty, aplikace upozornění ukáže znovu

- **AK:** US-12/AK26
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; zápis „u klienta“ s adresou (u „u nás“ se adresa zahodí a změna adresy by otisk neměnila, `api.ts:259-266`), čas 9:15 s poznámkou „QA poznamka puvodni“ (porušená je jen mřížka; žádné sousední rezervace, takže `PAUSE` nehrozí). Majitelka mezi kroky v témž formuláři mění **vždy jednu** hodnotu a seznam porušení se nemění (stále jen `NOT_ON_GRID`): postupně poznámku, jméno, telefon, adresu a čas (9:45). Kód: otisk zahrnuje všechny odeslané hodnoty (`api.ts:441-455`), proto každá změna vyvolá nové upozornění. Před každým druhým odesláním test zachytí POST a ověří, že jeho pole `confirm` je otisk z bezprostředně předchozí odpovědi (a ne otisk starší nebo prázdný).
- **Kroky:**
  1. Test přečte počet záznamů `booking.created`.
  2. Majitelka vyplní formulář (den D, „u klienta“, adresa, 09:15, jedinečné jméno a telefon, poznámka „QA poznamka puvodni“) a odešle ho (Z1); test vyhodnotí první krok (Z2, `NOT_ON_GRID`) a zapamatuje otisk F1.
  3. Majitelka změní poznámku na „QA poznamka nova“ a klikne na „Přesto uložit“; test zachytí POST (`confirm` = F1), vyhodnotí odpověď jako Z2 (HTTP 200, `confirm`, celý seznam jen `NOT_ON_GRID`, nový otisk F2 ≠ F1) a ověří, že nic není uloženo (Z3).
  4. Majitelka změní jméno na jiné jedinečné a klikne na „Přesto uložit“; test zachytí POST (`confirm` = F2) a vyhodnotí odpověď i databázi jako v kroku 3 (otisk F3).
  5. Majitelka změní telefon na jiný jedinečný, klikne na „Přesto uložit“ a test vyhodnotí odpověď i databázi stejně (`confirm` = F3, otisk F4).
  6. Majitelka změní adresu, klikne na „Přesto uložit“ a test vyhodnotí odpověď i databázi stejně (`confirm` = F4, otisk F5).
  7. Majitelka změní čas na 09:45, klikne na „Přesto uložit“ a test vyhodnotí odpověď i databázi stejně (`confirm` = F5, otisk F6).
  8. Majitelka klikne na „Přesto uložit“ s posledním otiskem (Z4; `confirm` = F6); test vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du).
- **Očekávaný výsledek:** Po každé změně jedné odeslané hodnoty (poznámka, jméno, telefon, adresa, čas) aplikace ukáže upozornění znovu s novým otiskem a nic neuloží (AK26). Uloží až odeslání beze změny od posledního upozornění, s posledními hodnotami (všechny nové, čas 9:45 až 10:45).
- **Důkaz:** kroky 3 až 7: zachycený POST nese v `confirm` otisk předchozí odpovědi; odpověď HTTP 200, `status` `confirm`, `violations` přesně `["NOT_ON_GRID"]`, otisky F1 až F6 jsou navzájem různé, na stránce `violations` a „Přesto uložit“; po každém kroku žádný řádek s žádným z použitých jmen ani telefonů, žádná karta, počet `booking.created` beze změny; krok 8: řádek podle Du s posledním jménem, telefonem, adresou, poznámkou `QA poznamka nova` a časem 9:45 až 10:45

## TC-12-56: Změní-li se mezi upozorněním a potvrzením seznam porušení nebo služba, aplikace upozornění ukáže znovu

- **AK:** US-12/AK26
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; pauza na přesun 30 minut, mřížka 30 minut; místo „u klienta“ s adresou. Část A (den D): zápis od 11:15 (porušená je mřížka, `NOT_ON_GRID`); mezi kroky test zapíše přímo potvrzenou rezervaci „P“ u klienta 10:00 až 11:00, kvůli které přibude `PAUSE` (mezera 15 minut) a seznam má dvě pravidla. Část B (den D2): zápis od 11:15 bez sousedů (`NOT_ON_GRID`); mezi kroky test přejmenuje službu „A“ přímo v tabulce `services` (`testServices.edit`, stejná délka a cena); seznam porušení se nemění, mění se služba, ze které se rezervace uloží (kód: otisk obsahuje název, délku a cenu služby, jak ji server čte teď, `api.ts:441-448`; AK říká „jiné odeslané hodnoty“, štítek `kód`). Část C (porušení po upozornění zmizí; **AK26 tímto TC splněné není**, ověřují ho části A a B a TC-12-55 a TC-12-60 se změnou na jiný neprázdný seznam): den D3 (další otevřený den po D2), mřížka 15 minut (`useRules({ slotIntervalMinutes: 15 })` před částí C). Varianta C1: potvrzená „Q“ u klienta 10:00 až 11:00, zápis u klienta od 11:15 (upozornění jen na `PAUSE`); po upozornění test Q zruší (`cancelByOwner`, vlastní data) a majitelka potvrdí původním otiskem. Varianta C2: potvrzená „Q2“ u klienta 14:00 až 15:00, zápis u klienta od 15:15 (jen `PAUSE`); po upozornění majitelka změní čas na 16:00 (bez porušení) a potvrdí původním otiskem. Očekávání se štítkem `kód`: když je po novém posouzení seznam porušení prázdný, server otisk nekontroluje a uloží bez dalšího upozornění (`api.ts:285-289`). Plyne ze souhry R-07/AK1 („bez porušení se uloží bez upozornění“) a R-07/AK3; rozhodnutí v `docs/decisions.md`, oddíl Noční běh (noční rozhodnutí, Tomáš může změnit).
- **Kroky:**
  1. Test přečte počet záznamů `booking.created`.
  2. Část A: majitelka vyplní formulář (den D, „u klienta“, adresa, 11:15, jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `violations` přesně `["NOT_ON_GRID"]`) a zapamatuje otisk F1.
  3. Test zapíše rezervaci P.
  4. Test přečte počet záznamů `booking.created` těsně před odesláním; majitelka klikne na „Přesto uložit“ s otiskem F1; test zachytí POST (`confirm` = F1), vyhodnotí odpověď jako Z2 (celý seznam) a ověří, že nic není uloženo (Z3).
  5. Majitelka klikne na „Přesto uložit“ s novým otiskem (Z4; zachycený POST nese `confirm` = nový otisk); test vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du).
  6. Část B: test přečte počet záznamů `booking.created`; majitelka vyplní formulář (den D2, „u klienta“, adresa, 11:15, jiné jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `violations` přesně `["NOT_ON_GRID"]`) a zapamatuje otisk F2.
  7. Test přejmenuje službu „A“ (nový jedinečný název; do kroku 9 se používá jen ten).
  8. Test přečte počet záznamů `booking.created` těsně před odesláním; majitelka klikne na „Přesto uložit“ s otiskem F2; test zachytí POST (`confirm` = F2), vyhodnotí odpověď jako Z2 a ověří, že nic není uloženo (Z3).
  9. Majitelka klikne na „Přesto uložit“ s novým otiskem (Z4); test vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du). Potom test vrátí službě „A“ původní název (`testServices.edit`), aby části C vybíraly službu i kontrolovaly snímek pod původním názvem.
  10. Část C1: test zapíše Q a nastaví mřížku 15 minut; test přečte počet záznamů `booking.created`; majitelka vyplní formulář (den D3, „u klienta“, adresa, 11:15, jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `violations` přesně `["PAUSE"]`) a zapamatuje otisk F.
  11. Test zruší Q; majitelka klikne na „Přesto uložit“ (Z4); test zachytí POST (`confirm` = F), vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du) a záznamy `audit_log` rezervace.
  12. Část C2: test zapíše Q2 a přečte počet záznamů `booking.created`; majitelka vyplní formulář (den D3, „u klienta“, adresa, 15:15, jiné jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `["PAUSE"]`) a zapamatuje otisk F.
  13. Majitelka změní čas na 16:00 a klikne na „Přesto uložit“; test zachytí POST (`confirm` = F), vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du).
- **Očekávaný výsledek:** Když se mezi upozorněním a potvrzením změní seznam porušení, aplikace ukáže upozornění znovu s novým seznamem a neuloží nic (AK26). Stejně se zachová, když se změní služba, ze které by se rezervace uložila. Uloží až potvrzení s posledním otiskem. Část C (kód): když po upozornění žádné porušení nezbude, uloží se rezervace při potvrzení rovnou, bez dalšího upozornění, a v C2 s novými odeslanými hodnotami.
- **Důkaz:** krok 4: odpověď `confirm` s `violations` přesně `["NOT_ON_GRID","PAUSE"]` (pořadí neověřuje), otisk odlišný od F1, na stránce dvě pravidla; žádný řádek s jménem části A; krok 5: řádek podle Du ve dni D, 11:15 až 12:15, `location = 'client_home'`; krok 8: `"status":"confirm"` jen s `NOT_ON_GRID`, otisk odlišný od F2, žádný řádek s jménem části B; krok 9: řádek podle Du ve dni D2 s novým názvem služby ve snímku (rezervace vzniká ze služby, jak ji server čte při uložení); kroky 10 a 11: odpověď HTTP 200 s přesměrováním, bez `confirm`, řádek podle Du ve dni D3 11:15 až 12:15 a právě jeden záznam `booking.created` s `entity_id` = `id`; kroky 12 a 13: totéž s časem 16:00 až 17:00 (ne 15:15), `confirm` = F v zachyceném POST

## TC-12-57: Čas, který při přechodu na letní čas neexistuje, se neuloží ani po potvrzení

- **AK:** US-12/AK27
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** den „M“ je nejbližší poslední neděle v březnu, která je po dnešku (v roce 2027 je to 28. 3.; počítá test, nikoli pevné datum; v noci na ni se čas posune z 2:00 na 3:00, takže časy 2:00 až 2:55 v Praze neexistují). Hodiny serveru test nastaví na 12:00 pražského času **dva dny před dnem M** (den M je pak „pozítří“, v rámci výchozích 90 dní; nejzazší termín se nemění) a den D je první otevřený den po M (`openDayAfter(M)`, spočítaný z rozvrhu, v němž je neděle M ještě zavřená; v pátek dva dny před M by „první otevřený den od pozítří“ byl po otevření M sám den M a „změna dne na M“ v kroku 8 by den neměnila). Den M test výslovně otevře 0:00 až 24:00 (`setWeekday`) a před prvním odesláním přečte rozvrh zpět z databáze (`requireOpeningHours(M, '00:00', '24:00')`), aby neexistence času byla jediná překážka a jinak by zápis proběhl. Služba „A“ (60 minut), místo „u nás“. Zkouší se 2:30 (z AK), potom hranice mezery 2:00 a 2:55 a platné časy kolem mezery 1:00 (konec 1:00 + 60 minut = 3:00 letního času, kdy další rezervace začíná) a 3:00 (kód: `existsOnce`, `availability.ts:62-67, 102`). Zápisy 2:00 a 2:55 jsou kopie požadavku zachyceného při odeslání 2:30 (to nic neuložilo, takže jeho `formToken` zůstává volný; každá kopie ho přesto dostane nový).
- **Kroky:**
  1. Test nastaví hodiny serveru dva dny před M, rozvrh dne M a ověří ho, a přečte počet záznamů `booking.created`.
  2. Majitelka vyplní formulář (den M, „u nás“, 02:30, jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí odpověď a stránku a přečte databázi.
  3. Test z požadavku zachyceného v kroku 2 vyrobí kopie s časy 02:00 a 02:55 a po každé přečte odpověď a databázi.
  4. Majitelka vyplní formulář (den M, „u nás“, 03:05, jiné jedinečné jméno a telefon; čas 03:05 existuje a je mimo mřížku) a odešle ho (Z1); test vyhodnotí první krok (Z2, `NOT_ON_GRID`) a zapamatuje otisk F.
  5. Majitelka klikne na „Přesto uložit“; test odeslání zachytí (jeho pole `confirm` je F) a v prohlížeči zruší. Z tohoto POST vyrobí kopii s časem změněným na 02:30 (ostatní pole beze změny), pošle ji a přečte odpověď a databázi (skutečné potvrzení pro platný čas, cíl změněn na neexistující). POST prvního odeslání pole `confirm` nenese (tlačítko „Zapsat rezervaci“ nemá `name`, `manual-form.tsx:45-47`), proto se kopie dělá z kliknutí na „Přesto uložit“ (`manual-form.tsx:49`). Zrušené odeslání nechá formulář v rozpracovaném stavu, proto test před krokem 6 stránku `/sprava/rezervace/nova` načte znovu.
  6. Majitelka vyplní formulář (den M, „u nás“, 01:00, jiné jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí odpověď a cílovou adresu a přečte databázi.
  7. Majitelka vyplní formulář (den M, „u nás“, 03:00, další jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí odpověď a cílovou adresu a přečte databázi.
  8. Úprava: „R“ je čekající rezervace „u nás“ ve dni D 10:00 až 11:00 (zapsaná přímo); majitelka otevře detail R, změní den na M a čas na 04:05 (ne 03:05: čas 03:00 až 04:00 by se překrýval s rezervací uloženou v kroku 7 a aplikace by vrátila `SLOT_TAKEN`; 04:05 existuje, je mimo mřížku a s ničím se nepřekrývá) a klikne na „Uložit změny“ (U1); test vyhodnotí první krok (U2, `NOT_ON_GRID`) a zapamatuje otisk F2.
  9. Majitelka klikne na „Přesto uložit“; test odeslání zachytí (jeho pole `confirm` je F2; POST z „Uložit změny“ pole `confirm` nenese, `detail-forms.tsx:84-91`) a v prohlížeči zruší. Z tohoto POST vyrobí kopii s časem 02:30, pošle ji a přečte odpověď, řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Čas, který v Praze neexistuje (2:30 v den přechodu na letní čas), se neuloží ani po potvrzení upozornění (AK27): aplikace odmítne hned a „Přesto uložit“ nenabídne. Totéž platí pro celou mezeru (2:00 až 2:55). Časy těsně před mezerou (1:00) a po ní (3:00) se uloží rovnou, takže odmítnutí způsobila jen neexistence času.
- **Důkaz:** krok 2: odpověď HTTP 200 s `"status":"error"` a `"code":"TIME_NOT_OFFERED"` (kód: `api.ts:456`; AK říká jen „neuloží se“), alert s textem chyby, žádné „Přesto uložit“, žádný řádek ani karta; krok 3: totéž u obou kopií; krok 4: `confirm` jen s `NOT_ON_GRID` a neprázdným otiskem, nic uloženo; krok 5: odpověď HTTP 200, `status` `error`, `code` `TIME_NOT_OFFERED` (ne `confirm`, ne `saved`), žádný řádek ani karta; kroky 8 a 9 (úprava): první krok `confirm`, kopie `TIME_NOT_OFFERED`, R: začátek 10:00 a konec 11:00 dne D, `version = 1`, bez záznamu auditu; kroky 6 a 7: přesměrování bez kroku `confirm`, řádky podle Du s začátky 1:00 (`00:00Z`) a 3:00 (`01:00Z`) v UTC (kód: v den přechodu platí před přechodem UTC+1 a po něm UTC+2; test počítá očekávané okamžiky nezávisle na aplikaci, např. v databázi výrazem `at time zone 'Europe/Prague'`) a konec 1:00 + 60 minut je 3:00 letního času

## TC-12-58: Čas, který se při přechodu na zimní čas opakuje, se neuloží ani po potvrzení (zápis i úprava)

- **AK:** US-12/AK27
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** den „O“ je nejbližší poslední neděle v říjnu, která je po dnešku (v roce 2027 je to 31. 10.; v noci na ni se čas vrací ze 3:00 na 2:00, takže časy 2:00 až 2:55 v Praze nastanou dvakrát). Příprava jako v TC-12-57 (hodiny serveru 12:00 dva dny před dnem O, den D je `openDayAfter(O)`, den O otevřený 0:00 až 24:00 a rozvrh přečtený zpět z databáze). Služba „A“ (60 minut), „u nás“. Část A: zápis 2:30 přes formulář, kopie téhož požadavku s časy 02:00 a 02:55 (hranice opakované hodiny, kód: `existsOnce` odmítne čas, který se po posunu o ±1 hodinu opakuje, `availability.ts:62-67`) a kopie požadavku „Přesto uložit“ s časem změněným na 02:30 a otiskem z upozornění pro platný čas 03:05. Část B (úprava): „R“ je čekající rezervace „u nás“ ve dni D 10:00 až 11:00 (zapsaná přímo); úprava ji přes formulář „Upravit rezervaci“ přesouvá na den O 2:30 (B1), potom na 04:05 s upozorněním (mimo mřížku, existuje jednou) a kopie požadavku „Přesto uložit“ s časem 02:30 a otiskem z upozornění (B2). Část C: platný čas 3:00 (po opakované hodině) se uloží rovnou; část C je poslední, aby její rezervace 3:00 až 4:00 nepřekrývala čas v jiné části.
- **Kroky:**
  1. Test nastaví hodiny serveru dva dny před O, rozvrh dne O a ověří ho, a přečte počet záznamů `booking.created`.
  2. Část A: majitelka vyplní formulář (den O, „u nás“, 02:30, jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí odpověď a stránku a přečte databázi.
  3. Část A: test z požadavku zachyceného v kroku 2 vyrobí kopie s časy 02:00 a 02:55 a po každé přečte odpověď a databázi.
  4. Část A: majitelka vyplní formulář (den O, „u nás“, 03:05, jiné jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `NOT_ON_GRID`) a zapamatuje otisk F. Majitelka klikne na „Přesto uložit“; test odeslání zachytí (jeho pole `confirm` je F) a v prohlížeči zruší, z POST vyrobí kopii s časem 02:30, pošle ji a přečte odpověď a databázi. (POST prvního odeslání pole `confirm` nenese, `manual-form.tsx:45-47`, proto kopie vzniká z kliknutí na „Přesto uložit“; stránku test potom načte znovu.)
  5. Část B1: majitelka otevře detail R, změní den na O a čas na 02:30, klikne na „Uložit změny“ (U1); test vyhodnotí odpověď a přečte řádek R a záznamy `audit_log` rezervace R.
  6. Část B2: majitelka otevře detail R znovu, změní den na O a čas na 04:05, klikne na „Uložit změny“ (U1); test vyhodnotí první krok (U2, `NOT_ON_GRID`) a zapamatuje otisk F2. Majitelka klikne na „Přesto uložit“; test odeslání zachytí (`confirm` = F2) a zruší, z POST vyrobí kopii s časem 02:30, pošle ji a přečte odpověď, řádek R a záznamy `audit_log` rezervace R.
  7. Část C: majitelka vyplní formulář (den O, „u nás“, 03:00, další jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí odpověď a cílovou adresu a přečte databázi.
- **Očekávaný výsledek:** Čas, který se v Praze opakuje (2:30 v den přechodu na zimní čas), se neuloží ani po potvrzení upozornění, ani při zápisu, ani při úpravě (AK27; R-07/AK4: „zápis nebo úprava“). Rezervace R zůstane na původním místě. Čas 3:00 po opakované hodině se uloží rovnou.
- **Důkaz:** krok 2: odpověď HTTP 200 s `"status":"error"` a `"code":"TIME_NOT_OFFERED"`, žádné „Přesto uložit“, žádný řádek ani karta; krok 3: obě kopie `error` s `TIME_NOT_OFFERED`, nic uloženo; krok 4: první krok `confirm` jen s `NOT_ON_GRID`, nic uloženo, kopie `error` s `TIME_NOT_OFFERED` (ne `confirm`, ne `saved`), nic uloženo; krok 5: totéž pro úpravu (`error` s `TIME_NOT_OFFERED`), R: začátek 10:00 a konec 11:00 dne D, `version = 1`, bez záznamu auditu; krok 6: první krok `confirm` jen s `NOT_ON_GRID`, kopie `error` s `TIME_NOT_OFFERED`, R beze změny jako v kroku 5; krok 7: přesměrování bez kroku `confirm`, řádek podle Du s začátkem 3:00 pražského času (`02:00Z`, po návratu na UTC+1; očekávaný okamžik spočítá test nezávisle na aplikaci)

## TC-12-59: Zápis na termín v minulosti: aplikace upozorní a po potvrzení ho uloží

- **AK:** US-12/AK35
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** AK35 termín v minulosti výslovně chce (upozornění a po potvrzení uložení). Z kódu (štítek `kód`) je jen to, kterým kódem a textem se upozornění ohlásí: `app_src/src/modules/bookings/domain/availability.ts:55`, `daysAhead <= 0` dává `BOOKING_CLOSED` i pro minulost, text pravidla „Termín je dnes, v minulosti nebo zítra po uzávěrce…“ (`texts.violations`). Hodiny serveru dnes 12:00. Část A: včerejšek 10:00. Část B: den před 30 dny 10:00, jen první krok. Dny části A a B jsou pro test otevřené 9:00 až 17:00 (`setWeekday`), aby bylo porušené jen pravidlo „minulost“. Služba „A“, místo „u nás“.
- **Kroky:**
  1. Test nastaví hodiny serveru a oba dny jako otevřené a přečte počet záznamů `booking.created`.
  2. Část A: majitelka vyplní formulář (včerejšek, „u nás“, 10:00, jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `BOOKING_CLOSED`) a ověří, že nic není uloženo (Z3).
  3. Majitelka klikne na „Přesto uložit“ (Z4); test vyhodnotí odpověď a cílovou adresu (Z5) a přečte databázi (Du).
  4. Část B: majitelka vyplní formulář (den před 30 dny, „u nás“, 10:00, jiné jedinečné jméno a telefon) a odešle ho (Z1); test vyhodnotí první krok (Z2, `BOOKING_CLOSED`) a ověří, že nic není uloženo (Z3). Majitelka formulář dál neodesílá.
- **Očekávaný výsledek:** Zápis na termín v minulosti aplikace upozorní a po potvrzení rezervaci v minulosti uloží (AK35). Uložená rezervace je včera 10:00 až 11:00, potvrzená, zapsaná majitelkou.
- **Důkaz:** kroky 2 a 4: `"status":"confirm"` s `BOOKING_CLOSED`, nic uloženo; krok 3: řádek a audit podle Du s včerejším dnem a časem 10:00 až 11:00

## TC-12-60: Změní-li se při úpravě mezi upozorněním a potvrzením odeslané hodnoty, aplikace upozornění ukáže znovu

- **AK:** US-12/AK26
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“; den D; „R“ je čekající rezervace „u klienta“ s adresou ve dni D 10:00 až 11:00 s poznámkou „QA poznamka puvodni“ (zapsaná přímo). Úprava přesouvá R na 9:15 (porušená je jen mřížka) a R je „u klienta“, aby změna adresy měnila otisk. Mezi kroky majitelka v témž formuláři mění vždy jednu hodnotu (poznámka, jméno, telefon, adresa) a nakonec samotný seznam porušení (čas 16:45: kromě `NOT_ON_GRID` přibude `OUTSIDE_HOURS`, konec 17:45). Kód: otisk úpravy zahrnuje všechna odeslaná pole a verzi (`api.ts:350-363`). Před každým druhým odesláním test zachytí POST a ověří, že jeho pole `confirm` je otisk z bezprostředně předchozí odpovědi.
- **Kroky:**
  1. Test přečte řádek R a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R, změní čas na 09:15 a klikne na „Uložit změny“ (U1); test vyhodnotí první krok (U2, `violations` přesně `["NOT_ON_GRID"]`) a zapamatuje otisk F1.
  3. Majitelka změní poznámku na „QA poznamka nova“, klikne na „Přesto uložit“; test zachytí POST (`confirm` = F1), vyhodnotí odpověď jako U2 (HTTP 200, `confirm`, celý seznam, otisk F2 ≠ F1) a přečte řádek R a záznamy auditu.
  4. Majitelka změní jméno, klikne na „Přesto uložit“; test stejně vyhodnotí odpověď (`confirm` = F2, nový otisk F3) a databázi.
  5. Majitelka změní telefon, klikne na „Přesto uložit“; test stejně vyhodnotí odpověď (`confirm` = F3, nový otisk F4) a databázi.
  6. Majitelka změní adresu, klikne na „Přesto uložit“; test stejně vyhodnotí odpověď (`confirm` = F4, nový otisk F5) a databázi.
  7. Majitelka změní čas na 16:45 (změní se seznam porušení), klikne na „Přesto uložit“; test zachytí POST (`confirm` = F5), vyhodnotí odpověď: `confirm`, `violations` přesně `["NOT_ON_GRID","OUTSIDE_HOURS"]` (pořadí se neověřuje), nový otisk F6, a přečte databázi.
  8. Majitelka klikne na „Přesto uložit“ s otiskem F6 (U3; `confirm` = F6); test vyhodnotí odpověď a přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Po každé změně jedné odeslané hodnoty i po změně samotného seznamu porušení aplikace upozornění ukáže znovu a neuloží nic (AK26); uloží až odeslání bez další změny.
- **Důkaz:** kroky 3 až 7: odpověď `confirm` s otiskem odlišným od předchozího (F1 až F6 navzájem různé); po každém z nich R beze změny proti kroku 1 (začátek 10:00, `version = 1`, původní pole, žádný záznam auditu); krok 8: odpověď `"status":"saved"`, R začíná 16:45 a končí 17:45, poslední jméno, telefon, adresa a poznámka `QA poznamka nova`, `version = 2`, právě jeden záznam `booking.updated` s `actor = 'owner'`, `before` `{"startsAt":"<původní začátek jako ISO UTC>"}` a `after` `{"startsAt":"<nový začátek>","changedPersonal":"customerName,customerPhone,customerAddress,note"}` (kód: `api.ts:380-403`, bez osobních hodnot)
