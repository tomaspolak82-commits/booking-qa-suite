# Test casy: Úprava existující rezervace majitelkou

Story: US-12

## Rozsah

- US-12/AK14
- US-12/AK15
- US-12/AK16
- US-12/AK17
- US-12/AK18
- US-12/AK19
- US-12/AK20
- US-12/AK22
- US-12/AK28
- US-12/AK29
- US-12/AK30
- US-12/AK31
- US-12/AK32
- US-12/AK33
- US-12/AK34

## Odloženo

- US-12/AK1: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK2: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK3: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK4: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK5: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK6: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK7: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK8: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK9: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK10: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK11: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK12: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK13: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK21: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK23: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK24: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK25: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK26: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK27: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK35: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`

## Otázky pro zadavatele

- **Q1:** Když majitelka u rezervace změní službu, zapíše aplikace do auditního logu jen ty údaje služby, které se opravdu změnily (`app_src/src/modules/bookings/api.ts:380-397`: do záznamu před a po se dá název, délka a cena jen tehdy, když se liší). Specifikace M-3/AK6 říká „audit zapíše název, délku a cenu služby před a po“ a L-1/AK4 u změn služeb, rozvrhu a pravidel říká „jen se změněnými hodnotami“; případ, kdy nová služba má stejnou délku nebo cenu, výslovně neřeší. Příklad: z masáže „A“ (60 minut, 800 Kč) na masáž „B“ se stejnou délkou i cenou, jen s jiným názvem: audit by měl jen název služby. Výpis auditu navíc ID služby neukazuje (`app_src/src/app/sprava/audit/audit-text.ts:52, 59`), takže přechod mezi dvěma službami se stejným názvem, délkou i cenou by majitelce ukázal záznam bez jediného řádku změny. Návrh: audit při změně služby nese vždy název, délku i cenu před a po, i když se délka nebo cena nezměnila; chování kódu (`api.ts:380-397`, jen změněné hodnoty) je pak chyba aplikace. Důvod: M-3/AK6 tři údaje výslovně vyjmenovává, zatímco L-1/AK4 ve stejné specifikaci výslovně říká „jen se změněnými hodnotami“, takže jde o rozpor uvnitř specifikace. Druhá možnost: přijmout jen změněné hodnoty (chování kódu). TC-12-33 očekává podle Návrhu (vždy všechny tři); po odpovědi se případně přepíše. Rozhodnutí o druhém názoru viz `docs/decisions.md`, oddíl Noční běh. Hlavní případ (služby se liší názvem, délkou i cenou, TC-12-32) na odpovědi nezávisí.
  - **Odpověď (Tomáš, 2026-12-12):** podle Návrhu („ať tam jsou tři údaje a je to sjednocené“): audit při změně služby nese vždy název, délku i cenu před a po. TC-12-33 platí, jak je; na současné aplikaci spadne a vznikne report chyby aplikace.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich. Dávka navazuje na `docs/test-cases/US-08-prihlaseni-majitelky.md` (přihlášení), `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (odpověď serveru, zachycení požadavku, tvar auditu, zrušená rezervace) a `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md` (dvoukrokové odeslání, překryv, neexistující čas) a jejich zásady nepřekrývá. Hranice jednotlivých pravidel pro klienta (mřížka, uzávěrka, nejzazší termín, pracovní doba, pauza) jsou v US-02, US-03 a US-04. Ruční zápis nové rezervace je v `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`.

- **Přihlášená majitelka.** Každý test se přihlásí správným heslem z fixtury `ownerPassword` jako v US-10, Společné zásady, bod „Přihlášená majitelka“ (fixtura `testOwner`, úklid session). Přihlášení se tu nezkouší.
- **Data.** Test si připraví aktivní službu „A“ (60 minut, 800 Kč, jedinečný název) a tam, kde je to řečeno, službu „B“ (90 minut, 1200 Kč, jiný jedinečný název). Den „D“ je první otevřený den od pozítří (`firstOpenDayFromDayAfterTomorrow`), „D2“ je další otevřený den po D (`openDayAfter`). Výchozí pravidla (mřížka 30 minut, pauza na přesun 30, pauza u nás 0, uzávěrka 18:00, nejzazší termín 90 dní) a rozvrh pondělí až pátek 9:00 až 17:00 si test zapíše (`useRules`, `setWeekday`, `requireOpeningHours` v `support/settings.ts`) a po testu vrátí, i když spadne. Upravovaná rezervace „R“ je pokud není řečeno jinak čekající, „u nás“, ve dni D 10:00 až 11:00 se službou A, zapsaná přímo do tabulky `bookings` (`insertOccupying`; příprava, ne zkoušené chování; `source = web`, `version = 1`, bez záznamu auditu), s jedinečným jménem a telefonem `NNN NNN NNN`. Rezervace „u klienta“ má vždy adresu 5 až 200 znaků. Před zápisem test ověří, že v použitých dnech není cizí nezrušená rezervace ani blokace (`requireEmptyDays`), jinak je výsledek `BLOKOVÁNO: v použitém čase je cizí rezervace`.
- **Čas.** Test nepotřebuje skutečný čas: před první akcí, která volá server, nastaví fixturou `serverClock` hodiny serveru na dnešek 12:00 v Praze (kde test case neuvádí jinou hodinu) a dny počítá ze stejného „dneška“. Hodiny po nastavení běží dál, proto test case s hranicí 18:00 používá hodiny dostatečně daleko od hranice (TC-12-23). Hodiny serveru se po testu vrátí fixturou.
- **Jak majitelka upravuje (kód: `app_src/src/app/sprava/rezervace/[id]/detail-forms.tsx:67-94`, `admin-actions.ts:191-206`, `api.ts:301-406`).** Detail rezervace je na `/sprava/rezervace/<id>`. Formulář „Upravit rezervaci“ má pole „Služba“, „Místo“ (volby „u nás“ a „u klienta“), „Den“, „Čas (po 5 minutách)“, „Jméno“, „Telefon“, „Adresa“ a „Poznámka“ s uloženými hodnotami a tlačítko „Uložit změny“. Služba v seznamu je ta, ke které rezervace patří (pod uloženým názvem, i když se služba mezitím změnila), a ostatní aktivní služby. Po uložení ukáže formulář „Uloženo.“ (role `status`) a zůstane na detailu. Texty a hlášky se berou z `data/` (zdroj `app_src/src/texts/cs.ts`, štítek `kód`: specifikace znění nepředepisuje).
- **Upozornění při úpravě (kroky U1 až U3).** Změna času, délky (nová služba) nebo místa projde stejnými pravidly jako zápis; pravidla, která smí majitelka porušit, první odeslání nic neuloží a vrátí upozornění (`api.ts:341-368`). **U1:** majitelka změní pole a klikne na „Uložit změny“; test před kliknutím začne čekat na odpověď právě tohoto odeslání (POST s hlavičkou `next-action`). **U2:** odpověď prvního kroku, přečtená jako strukturovaný výsledek právě tohoto POST (viz „Čtení odpovědi“), je HTTP 200 se `status` rovným `confirm`, polem `violations` přesně s těmi porušeními, která test case uvádí (celý seznam, žádné další ze šesti kódů `BOOKING_CLOSED`, `TOO_FAR_AHEAD`, `DAY_CLOSED`, `OUTSIDE_HOURS`, `NOT_ON_GRID`, `PAUSE`), a neprázdným `fingerprint`; stránka zůstane na detailu a ukáže prvek `violations` (`data-testid`, role `alert`) s texty pravidel a tlačítko „Přesto uložit“; rezervace je v databázi beze změny (začátek, konec, `version`, pole) a nevznikl žádný záznam auditu rezervace. **U3:** po kliknutí na „Přesto uložit“ je odpověď HTTP 200 se `status` rovným `saved` (bez přesměrování), stránka ukáže „Uloženo.“ a nové hodnoty. Změna jen jména, telefonu, adresy nebo poznámky pravidla nekontroluje a uloží se rovnou (`api.ts:346`, kód).
- **Jedno porušení na jeden důvod.** Každý test case zapisuje rozvrh a pravidla tak, aby porušil jen pravidlo, které zkouší (jinak by upozornění vyjmenovalo víc pravidel, `availability.ts:81-126`). Na zavřený den se nekontroluje mřížka ani pracovní doba (`availability.ts:89-99`). Dnešek, minulost a zítřek po uzávěrce dávají týž kód `BOOKING_CLOSED` a týž text „Termín je dnes, v minulosti nebo zítra po uzávěrce…“ (`availability.ts:53-59`, štítek `kód`), takže je od sebe test rozliší situací a kontrolní větví, ne textem.
- **Uložení úpravy (Ud).** Po uložení test přečte řádek `bookings` rezervace R: nové hodnoty podle test casu (začátek a konec v pražském čase se počítají z dne a času, ne z aplikace), `version` o 1 vyšší než před úpravou (`app_src/src/modules/bookings/db/repository.ts:175`), `source` beze změny. Právě jeden nový záznam `audit_log` s akcí `booking.updated`, `actor = 'owner'`, `entity_id` = `id` rezervace R. Jeho `before` a `after` obsahují jen změněné hodnoty (`api.ts:380-403`, kód): čas jako `startsAt` (ISO UTC), místo jako `location`, služba jako `serviceId`, `serviceName`, `serviceDurationMinutes`, `servicePriceCzk` (hodnoty jako text; při změně služby se podle odpovědi na Q1 uvádí vždy název, délka i cena před a po, i když se délka nebo cena nezměnila, TC-12-33) a změněné osobní údaje jen jako výčet názvů `changedPersonal` v `after` (`customerName`, `customerPhone`, `customerAddress`, `note`, v tomto pořadí, oddělené čárkou). Žádná hodnota jména, telefonu, adresy ani poznámky v auditu není (spec L-1, M-11/AK2; databáze to hlídá omezením `audit_log_booking_without_personal_data`). Když se nic nezměnilo, `before` je `{}`. Důkaz uložení je databáze, ne hláška.
- **Čtení odpovědi.** Test čte odpověď konkrétního POST jako strukturovaný výsledek (`status`, `code`, pole `violations`, `fingerprint`; typ výsledku v `app_src/src/app/sprava/admin-actions.ts:36-56, 61-65, 83-87`), ne jako podřetězce v těle: kódy porušení a otisk mohou být v těle i v odeslaných hodnotách (`values`). Tvar těla ověří builder na prvním platném uložení úpravy (TC-12-21); od té chvíle je chybějící očekávaný výsledek **pád testu**, ne `BLOKOVÁNO`. Každé odeslání v test casu (i přípravné, i v druhé záložce, i úprava služby) má vlastní zachycený POST a vlastní vyhodnocenou odpověď a stav HTTP; test se nespoléhá jen na DOM.
- **Odpověď, která není očekávaná.** Odpověď aplikace, která není HTTP 200 nebo nese jiný stav nebo kód, než test case říká (např. `UNEXPECTED`, `FOREIGN_REQUEST`, `NOT_LOGGED_IN`), je pád testu, ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen chybějící prostředí nebo příprava (databáze, cookie, tvar odpovědi, který nejde přečíst ani u prvního platného uložení, cizí rezervace v použitém čase).
- **Zachycení a opakování požadavku (vrstva API).** Jako v US-10: požadavek akce majitelky vznikne skutečným kliknutím, test ho zachytí a kopie jde přes `context.request` (nese přihlášení majitelky), s původními hlavičkami `origin`, `next-action` a `content-type` a se změněnými poli v těle.
- **Úklid.** Rezervace uklízí fixtura `testBookings`, služby `testServices` (až po rezervacích), blokace `testBlocks`; záznamy `audit_log` vlastních rezervací (podle `entity_id`) smaže vlastník databáze. Karty klientů, které test vytvořil (TC-12-40: zápis M i potvrzení W; `clients`, podle jedinečného telefonu), a jejich záznamy `client.created` (podle `entity_id` = `id` karty) smaže test až po rezervacích, protože `bookings.client_id` odkazuje na kartu cizím klíčem (`migrations/0017_phase7-clients.sql:38`); záznamy `service.updated` služby A (podle `entity_id` = `id` služby) smaže test při úklidu služby. Řádky `booking_submissions` smaže test jen tam, kde je sám vložil (tato dávka je nevkládá). Úklid běží i při pádu a jen nad vlastními řádky (podle `id`, jmen, telefonů a adresy testu), nikdy plošně.
- **Pro buildera (pomocníci, které sada zatím nemá, jen pojmenování).** Page object detailu a formuláře „Upravit rezervaci“ (pole, „Uložit změny“, „Přesto uložit“, `violations`, `alert`, `status`), page object „Zapsat rezervaci“ (`/sprava/rezervace/nova`, TC-12-40), přehledu dne (`pending-row`, `booking-row`) a správy služeb (`/sprava/sluzby`, karta služby, „Uložit změny“; patří US-14, tady jen TC-12-40); fixtura `testOwner` z US-08; zachycení akce majitelky, její kopie a změna pole (rozšíření `support/replay.ts`); čtení `version`, `source`, `client_id` a konce rezervace (rozšíření `TestBookings`); čtení záznamů `audit_log` podle `entity_id` v pořadí zápisu (`TestAudit` umí jen počítat `booking.created`); zápis rezervace s libovolným začátkem, koncem, stavem, místem a telefonem (`insertOccupying` už je) a se zdrojem `owner` (zatím jen výchozí `web`); „první sobota od pozítří“ a čtení `services` (název, délka, cena) pro TC-12-40; úprava služby v databázi (`testServices.edit`) a pravidla, rozvrh a hodiny serveru (`useRules`, `setWeekday`, `serverClock`) už sada má.

## TC-12-21: Přesun začátku mimo mřížku (9:15): upozornění a uložení až po potvrzení

- **AK:** US-12/AK14
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** R „u nás“ ve dni D 10:00 až 11:00. Úprava mění čas na 9:15 (mřížka po 30 minutách od 9:00, kód: `(9:15 − 9:00) % 30 ≠ 0`, `availability.ts:98`); nic jiného se nemění a žádné jiné pravidlo není porušené.
- **Kroky:**
  1. Test přečte řádek R a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R; test ověří formulář „Upravit rezervaci“ s časem 10:00 a dnem D.
  3. Majitelka změní čas na 09:15 a klikne na „Uložit změny“ (U1).
  4. Test vyhodnotí odpověď a stránku (U2, kód `NOT_ON_GRID`) a přečte řádek R a záznamy auditu.
  5. Majitelka klikne na „Přesto uložit“.
  6. Test vyhodnotí odpověď (U3) a přečte řádek R a záznamy auditu (Ud).
- **Očekávaný výsledek:** Přesun začátku mimo mřížku se neuloží hned: aplikace upozorní na porušené pravidlo a uloží úpravu až po potvrzení (AK14). R pak začíná 9:15 a končí 10:15.
- **Důkaz:** krok 4: `"status":"confirm"` s `NOT_ON_GRID`, text pravidla mřížky a „Přesto uložit“ na stránce; R beze změny proti kroku 1 (10:00 až 11:00, `version = 1`), žádný záznam auditu; krok 6: `"status":"saved"`, R 9:15 až 10:15, `version = 2`, právě jeden záznam `booking.updated` s `before` `{"startsAt":"<původní začátek>"}` a `after` `{"startsAt":"<nový začátek>"}`; pohled majitelky: detail s novým časem a „Uloženo.“

## TC-12-22: Přesun rezervace na dnešek: upozornění a uložení až po potvrzení

- **AK:** US-12/AK15
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny serveru dnes 12:00; dnešní den je pro test otevřený 9:00 až 17:00 (`setWeekday`, jinak by se v sobotu a v neděli přidal zavřený den). R „u nás“ ve dni D 10:00 až 11:00. Úprava mění den na dnešek a čas na 14:00 (na mřížce, uvnitř pracovní doby). Porušené je jen pravidlo „dnešek“ (`BOOKING_CLOSED`, `availability.ts:55`).
- **Kroky:**
  1. Test nastaví hodiny serveru a dnešní den týdne jako otevřený a přečte řádek R a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R, změní den na dnešek a čas na 14:00 a klikne na „Uložit změny“ (U1).
  3. Test vyhodnotí odpověď a stránku (U2, `BOOKING_CLOSED`) a přečte řádek R a záznamy auditu.
  4. Majitelka klikne na „Přesto uložit“.
  5. Test vyhodnotí odpověď (U3) a přečte řádek R a záznamy auditu (Ud).
- **Očekávaný výsledek:** Přesun na dnešek se neuloží hned: aplikace upozorní na porušené pravidlo (dnešek) a uloží úpravu až po potvrzení (AK15). R je pak dnes od 14:00 do 15:00.
- **Důkaz:** krok 3: `"status":"confirm"` s `BOOKING_CLOSED`, text se slovem „dnes“, R beze změny, žádný záznam auditu; krok 5: `"status":"saved"`, R dnes 14:00 až 15:00, `version = 2`, právě jeden záznam `booking.updated` s `startsAt` před a po

## TC-12-23: Přesun na zítra po uzávěrce: v 18:00 upozornění, před uzávěrkou bez upozornění

- **AK:** US-12/AK16
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** zítřek je pro test otevřený 9:00 až 17:00 (`setWeekday`). R „u nás“ ve dni D 10:00 až 11:00 a „R2“ „u nás“ ve dni D 14:00 až 15:00. Část A: hodiny serveru dnes 18:00, úprava přesouvá R na zítra 10:00. Část B (kontrolní větev na hranici): hodiny serveru dnes 17:59:00, úprava přesouvá R2 na zítra 14:00. Hodiny po nastavení běží dál, proto je test nastaví hned před kliknutím (poslední akce) a odpověď přečte bez dalších kroků; odeslání proběhne v několika sekundách, ještě v 17:59 (kód: porovnání `>= 18:00`, `availability.ts:56`). Porušené je jen pravidlo uzávěrky (`BOOKING_CLOSED`).
- **Kroky:**
  1. Test nastaví hodiny serveru na dnes 18:00 a zítřek jako otevřený a přečte řádky R a R2 a záznamy auditu obou.
  2. Část A: majitelka otevře detail R, změní den na zítra a čas na 10:00 a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď a stránku (U2, `BOOKING_CLOSED`) a přečte řádek R.
  3. Majitelka klikne na „Přesto uložit“; test vyhodnotí odpověď (U3) a přečte řádek R a záznamy auditu (Ud).
  4. Majitelka otevře detail R2 a změní den na zítra a čas na 14:00; test nastaví hodiny serveru na dnes 17:59:00.
  5. Část B: majitelka hned klikne na „Uložit změny“ (U1).
  6. Test vyhodnotí odpověď a přečte řádek R2 a záznamy auditu.
- **Očekávaný výsledek:** Přesun na zítra po uzávěrce (úprava v 18:00 na 10:00) se neuloží hned: aplikace upozorní na porušené pravidlo (uzávěrka) a uloží úpravu až po potvrzení (AK16). Tentýž přesun o minutu před uzávěrkou (17:59) se uloží rovnou, bez upozornění.
- **Důkaz:** krok 2: `"status":"confirm"` s `BOOKING_CLOSED`, R beze změny; krok 3: `"status":"saved"`, R zítra 10:00 až 11:00, `version = 2`, jeden záznam `booking.updated`; krok 6: `"status":"saved"` bez předchozího kroku `confirm`, na stránce není `violations` ani „Přesto uložit“, R2 zítra 14:00 až 15:00, `version = 2`, jeden záznam `booking.updated`

## TC-12-24: Přesun na den „dnes + 91“: upozornění; na den „dnes + 90“ bez upozornění

- **AK:** US-12/AK17
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** nejzazší termín 90 dní (výchozí, `useRules()`), hodiny serveru dnes 12:00. Dny „dnes + 91“ a „dnes + 90“ (`dayFromToday`) jsou pro test otevřené 9:00 až 17:00 (`setWeekday` pro jejich dny týdne). R „u nás“ ve dni D 10:00 až 11:00 a „R2“ „u nás“ ve dni D 14:00 až 15:00. Část A: úprava přesouvá R na den dnes + 91 v 10:00. Část B: úprava přesouvá R2 na den dnes + 90 v 10:00. Porušené je jen pravidlo nejzazšího termínu (`TOO_FAR_AHEAD`, `availability.ts:57`: dnů dopředu > 90).
- **Kroky:**
  1. Test nastaví pravidla, hodiny serveru a oba dny jako otevřené a přečte řádky R a R2 a záznamy auditu obou.
  2. Část A: majitelka otevře detail R, změní den na dnes + 91 a čas na 10:00 a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď a stránku (U2, `TOO_FAR_AHEAD`) a přečte řádek R.
  3. Majitelka klikne na „Přesto uložit“; test vyhodnotí odpověď (U3) a přečte řádek R a záznamy auditu (Ud).
  4. Část B: majitelka otevře detail R2, změní den na dnes + 90 a čas na 10:00 a klikne na „Uložit změny“ (U1).
  5. Test vyhodnotí odpověď a přečte řádek R2 a záznamy auditu.
- **Očekávaný výsledek:** Přesun na den „dnes + 91“ se neuloží hned: aplikace upozorní na porušené pravidlo (nejzazší termín) a uloží úpravu až po potvrzení (AK17). Přesun na den „dnes + 90“ se uloží rovnou, bez upozornění.
- **Důkaz:** krok 2: `"status":"confirm"` s `TOO_FAR_AHEAD`, R beze změny; krok 3: `"status":"saved"`, R ve dni dnes + 91 od 10:00, `version = 2`, jeden záznam `booking.updated`; krok 5: `"status":"saved"` bez kroku `confirm`, R2 ve dni dnes + 90 od 10:00, `version = 2`, jeden záznam `booking.updated`

## TC-12-25: Přesun na zavřený den: upozornění a uložení až po potvrzení

- **AK:** US-12/AK18
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** den „S“ je první sobota od pozítří; test ho výslovně zavře (`setWeekday` s `closed: true`), aby výsledek nezávisel na výchozím rozvrhu. R „u nás“ ve dni D 10:00 až 11:00. Úprava mění den na S a čas zůstává 10:00. Na zavřeném dni se mřížka ani pracovní doba nekontrolují (`availability.ts:89-99`), proto je porušené jen pravidlo zavřeného dne (`DAY_CLOSED`).
- **Kroky:**
  1. Test zavře den S a přečte řádek R a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R, změní den na S a klikne na „Uložit změny“ (U1).
  3. Test vyhodnotí odpověď a stránku (U2, `DAY_CLOSED`) a přečte řádek R a záznamy auditu.
  4. Majitelka klikne na „Přesto uložit“.
  5. Test vyhodnotí odpověď (U3) a přečte řádek R a záznamy auditu (Ud).
- **Očekávaný výsledek:** Přesun na zavřený den se neuloží hned: aplikace upozorní na porušené pravidlo (zavřený den) a uloží úpravu až po potvrzení (AK18).
- **Důkaz:** krok 3: `"status":"confirm"` s `DAY_CLOSED` a bez dalších kódů, text „V tento den podle pracovní doby nepracujete“, R beze změny, žádný záznam auditu; krok 5: `"status":"saved"`, R ve dni S 10:00 až 11:00, `version = 2`, jeden záznam `booking.updated`

## TC-12-26: Přesun zčásti mimo pracovní dobu: 16:30 s upozorněním, 16:00 bez upozornění

- **AK:** US-12/AK19
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** pracovní doba dne D i D2 je 9:00 až 17:00 (`requireOpeningHours`), mřížka 30 minut, služba „A“ (60 minut). R „u nás“ ve dni D 10:00 až 11:00 a „R2“ „u nás“ ve dni D2 10:00 až 11:00. Část A: úprava přesouvá R na 16:30 (konec 17:30 je po zavření, `availability.ts:106-108`). Část B (kontrolní větev): úprava přesouvá R2 na 16:00 (konec přesně 17:00). Část C (samotné prodloužení služby spouští kontrolu, `api.ts:341-343`): ve dni D3 (další otevřený den po D2, `openDayAfter`) je „R3“ „u nás“ 16:00 až 17:00 se službou A; úprava mění jen pole „Služba“ na B (90 minut; konec 17:30). Porušené je jen pravidlo pracovní doby (`OUTSIDE_HOURS`).
- **Kroky:**
  1. Test ověří rozvrh a přečte řádky R a R2 a záznamy auditu obou.
  2. Část A: majitelka otevře detail R, změní čas na 16:30 a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď a stránku (U2, `OUTSIDE_HOURS`) a přečte řádek R.
  3. Majitelka klikne na „Přesto uložit“; test vyhodnotí odpověď (U3) a přečte řádek R a záznamy auditu (Ud).
  4. Část B: majitelka otevře detail R2, změní čas na 16:00 a klikne na „Uložit změny“ (U1).
  5. Test vyhodnotí odpověď a přečte řádek R2 a záznamy auditu.
  6. Část C: test zapíše R3 a služby A a B, majitelka otevře detail R3, vybere službu B a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď a stránku (U2, `OUTSIDE_HOURS`) a přečte řádek R3 (snímek služby, konec) a záznamy auditu.
  7. Majitelka klikne na „Přesto uložit“; test vyhodnotí odpověď (U3) a přečte řádek R3 a záznamy auditu (Ud).
- **Očekávaný výsledek:** Přesun zčásti mimo pracovní dobu (60 minut od 16:30 při zavření v 17:00) se neuloží hned: aplikace upozorní na porušené pravidlo (pracovní doba) a uloží úpravu až po potvrzení (AK19). Přesun, který končí přesně v 17:00, se uloží rovnou.
- **Důkaz:** krok 2: `"status":"confirm"` s `OUTSIDE_HOURS`, R beze změny; krok 3: `"status":"saved"`, R 16:30 až 17:30, `version = 2`, jeden záznam `booking.updated`; krok 5: `"status":"saved"` bez kroku `confirm`, R2 16:00 až 17:00, `version = 2`, jeden záznam `booking.updated`; krok 6: `confirm` s `OUTSIDE_HOURS`, R3 před potvrzením beze změny (snímek A, 60 minut, konec 17:00, `version = 1`, žádný záznam auditu); krok 7: `saved`, R3 se snímkem B, 90 minut, konec 17:30, `version = 2`, jeden záznam `booking.updated` se změnou služby; rozšířená rezervace končí po zavření a ukládá se až po potvrzení

## TC-12-27: Zkrácení pauzy mezi masážemi u klienta: upozornění na 11:15, bez upozornění na 11:30

- **AK:** US-12/AK20
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** pauza na přesun 30 minut, mřížka **15 minut** (`useRules({ slotIntervalMinutes: 15 })`), aby 11:15 ležel na mřížce a upozornění se týkalo jen pauzy; při mřížce 30 minut by aplikace vyjmenovala i `NOT_ON_GRID` (kód, `availability.ts:98`). Služba „A“ (60 minut); všechny rezervace „u klienta“ s adresou. Den D: potvrzená „P“ 10:00 až 11:00 a „R“ 14:00 až 15:00. Den D2: potvrzená „P2“ 10:00 až 11:00 a „R2“ 14:00 až 15:00. Část A: úprava přesouvá R na 11:15 (mezera po P 15 minut). Část B (kontrolní větev): úprava přesouvá R2 na 11:30 (mezera po P2 přesně 30 minut). Část C (samotná změna místa spouští kontrolu, `api.ts:341-343`; pauza u nás je 0, mezi dvěma masážemi u nás stačí navazující čas): den D3 (další otevřený den po D2, `openDayAfter`); „R3“ „u nás“ 10:00 až 11:00 a potvrzená „Y“ „u nás“ 11:00 až 12:00; úprava mění jen pole „Místo“ na „u klienta“ a doplní adresu (pauza na přesun 30 minut proti Y, mezera 0).
- **Kroky:**
  1. Test zapíše P, R, P2 a R2 a přečte řádky R a R2 a záznamy auditu obou.
  2. Část A: majitelka otevře detail R, změní čas na 11:15 a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď a stránku (U2, `PAUSE`) a přečte řádek R.
  3. Majitelka klikne na „Přesto uložit“; test vyhodnotí odpověď (U3) a přečte řádek R a záznamy auditu (Ud).
  4. Část B: majitelka otevře detail R2, změní čas na 11:30 a klikne na „Uložit změny“ (U1).
  5. Test vyhodnotí odpověď a přečte řádek R2 a záznamy auditu.
  6. Část C: test zapíše R3 a Y; majitelka otevře detail R3, změní místo na „u klienta“, vyplní adresu a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď a stránku (U2, `PAUSE`) a přečte řádek R3 a záznamy auditu.
  7. Majitelka klikne na „Přesto uložit“; test vyhodnotí odpověď (U3) a přečte řádek R3 a záznamy auditu (Ud).
- **Očekávaný výsledek:** Zkrácení pauzy pod nastavenou hodnotu (u klienta po masáži do 11:00 od 11:15 při pauze 30 minut) se neuloží hned: aplikace upozorní na porušené pravidlo (pauza) a uloží úpravu až po potvrzení (AK20). Mezera přesně 30 minut upozornění nevyvolá.
- **Důkaz:** krok 2: `"status":"confirm"` s `PAUSE` a bez dalších kódů, R beze změny; krok 3: `"status":"saved"`, R 11:15 až 12:15, `version = 2`, jeden záznam `booking.updated`; krok 5: `"status":"saved"` bez kroku `confirm`, R2 11:30 až 12:30, `version = 2`, jeden záznam `booking.updated`; krok 6: `confirm` jen s `PAUSE`, R3 před potvrzením beze změny (u nás, bez adresy, `version = 1`, žádný záznam auditu); krok 7: `saved`, R3 `location = 'client_home'`, adresa, čas beze změny, `version = 2`, jeden záznam `booking.updated` s `before` `{"location":"studio"}` a `after` `{"location":"client_home","changedPersonal":"customerAddress"}`

## TC-12-28: Úprava telefonu na číslo, které vyčerpalo limit rezervací přes web, se uloží

- **AK:** US-12/AK22
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit rezervací na telefon je výchozí 2 (test čte `booking_rules.max_bookings_per_phone`, `app_src/migrations/0011_phase5-phone-limit.sql:1`; když není 2, je výsledek `BLOKOVÁNO`). Telefon „P1“ jedinečný; ve dni D2 zapíše test přímo dvě budoucí rezervace „u nás“ s telefonem P1 a zdrojem `web`: čekající 10:00 až 11:00 a potvrzenou 13:00 až 14:00 (jiná jména). R (zdroj `web`, jiný telefon „P0“) je ve dni D 10:00 až 11:00. Úprava mění jen pole „Telefon“ na P1 zapsaný jako `+420` a devět číslic (stejné číslo v jiném zápisu, R-06/AK2). Kód: úprava limit nekontroluje (`api.ts:301-406` nevolá `countFutureByPhone`).
- **Kroky:**
  1. Test zapíše rezervace P1 a přečte, kolik budoucích nezrušených rezervací se zdrojem `web` P1 má, řádek R a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R, změní telefon a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď.
  3. Test přečte řádek R, záznamy auditu a znovu počet rezervací P1 se zdrojem `web`.
- **Očekávaný výsledek:** Změna telefonu se uloží, protože operace majitelky limit nekontrolují (AK22): žádná chyba `PHONE_LIMIT`, žádné upozornění.
- **Důkaz:** krok 1: právě 2 rezervace přes web a limit 2, tedy limit by webovému klientovi další zápis nepustil (samotné odmítnutí klienta patří US-06); krok 2: odpověď HTTP 200 s `"status":"saved"`, bez `"status":"confirm"` a bez `"code":"PHONE_LIMIT"`; krok 3: R má `customer_phone` rovný P1 ve tvaru `NNN NNN NNN`, `version = 2`, čas beze změny, právě jeden záznam `booking.updated` s `before` `{}` a `after` `{"changedPersonal":"customerPhone"}`; počet rezervací P1 přes web je nyní 3

## TC-12-29: Úprava jen telefonu u rezervace, která dnes porušuje pravidla, nevyvolá upozornění

- **AK:** US-12/AK22
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** chování je z kódu (štítek `kód`: `app_src/src/modules/bookings/api.ts:345-346`, komentář „Only a new time, length or place is checked: a change of the phone keeps a booking the rules no longer allow“); specifikace mlčí. Den „S“ je první sobota od pozítří, výslovně zavřená (`setWeekday` s `closed: true`). R je potvrzená „u nás“ ve dni S od 10:15 do 11:15 (zavřený den a čas mimo mřížku, zapsaná přímo). Úprava mění jen pole „Telefon“ na jiný jedinečný telefon; druhá úprava téže rezervace mění jen pole „Poznámka“ (samotná změna poznámky na zavřeném dni se rovnou uloží).
- **Kroky:**
  1. Test zavře den S, zapíše R a přečte řádek R a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R, změní jen telefon a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď.
  3. Test přečte řádek R a záznamy auditu.
  4. Majitelka změní jen poznámku na „QA poznamka nova“ a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď (`saved`, ne `confirm`).
  5. Test přečte řádek R a záznamy auditu.
- **Očekávaný výsledek:** Změna telefonu se uloží rovnou, bez upozornění na zavřený den ani mřížku, protože se čas, délka ani místo nemění (AK22: operace majitelky se neřídí pravidly pro klienta).
- **Důkaz:** krok 2: odpověď HTTP 200 s `"status":"saved"`, bez `"status":"confirm"`, na stránce není `violations`; krok 3: R má nový telefon, začátek ve dni S 10:15 a konec 11:15 beze změny, `version = 2`, právě jeden záznam `booking.updated` s `after` `{"changedPersonal":"customerPhone"}`; kroky 4 a 5: `saved` bez `confirm`, nová poznámka, `version = 3`, druhý záznam `booking.updated` s `before` `{}` a `after` `{"changedPersonal":"note"}`, čas beze změny

## TC-12-30: Úprava z detailu (čas, místo, jméno, telefon, adresa, poznámka) se zapíše do auditního logu bez osobních údajů

- **AK:** US-12/AK28
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** R „u nás“ ve dni D 10:00 až 11:00 s jménem „N1“, telefonem „P1“ a poznámkou „QA poznamka puvodni“. Úprava mění místo na „u klienta“, adresu na `QA Ulice 5, Praha`, čas na 11:00, jméno na „N2“, telefon na „P2“ a poznámku na „QA poznamka nova“ (jedinečné hodnoty). Žádné pravidlo není porušené (11:00 je na mřížce, žádné sousední rezervace), takže se úprava uloží rovnou.
- **Kroky:**
  1. Test přečte řádek R a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R, změní všechna uvedená pole a klikne na „Uložit změny“ (U1).
  3. Test vyhodnotí odpověď a přečte řádek R a záznamy auditu (Ud).
- **Očekávaný výsledek:** Úprava se uloží a zapíše se do auditního logu (AK28); záznam říká, kdo úpravu udělal, co se u času a místa změnilo a které osobní údaje se změnily, ale žádnou z jejich hodnot neobsahuje.
- **Důkaz:** krok 3: odpověď `"status":"saved"`; R: místo `client_home`, adresa, 11:00 až 12:00, jméno N2, telefon P2, poznámka nová, `version = 2`; právě jeden nový záznam `booking.updated` s `actor = 'owner'`, `before` `{"location":"studio","startsAt":"<původní začátek>"}` a `after` `{"location":"client_home","startsAt":"<nový začátek>","changedPersonal":"customerName,customerPhone,customerAddress,note"}`; v textu záznamu (`before` i `after`) se nevyskytuje N2, P2, adresa ani nová poznámka; pohled majitelky: detail s novými hodnotami

## TC-12-31: Úprava jen poznámky se zapíše do auditu s prázdným „před“ a s názvem pole

- **AK:** US-12/AK28
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** R „u nás“ ve dni D 10:00 až 11:00 s poznámkou „QA poznamka puvodni“. Úprava mění jen poznámku na „QA poznamka nova“; čas, služba ani místo se nemění, takže se pravidla nekontrolují.
- **Kroky:**
  1. Test přečte řádek R a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R, změní poznámku a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď.
  3. Test přečte řádek R a záznamy auditu (Ud).
- **Očekávaný výsledek:** Úprava se zapíše do auditního logu (AK28) i tehdy, když se změní jen osobní údaj: záznam nese jen název změněného pole.
- **Důkaz:** odpověď `"status":"saved"`; R: poznámka nová, čas beze změny, `version = 2`; právě jeden nový záznam `booking.updated` s `actor = 'owner'`, `before` `{}` a `after` `{"changedPersonal":"note"}`; v záznamu se nevyskytuje text poznámky

## TC-12-32: Změna služby uloží nový snímek služby a audit zapíše název, délku a cenu před a po

- **AK:** US-12/AK29
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“ (60 minut, 800 Kč) a služba „B“ (90 minut, 1200 Kč), obě aktivní, s jinými jedinečnými názvy. R „u nás“ se službou A ve dni D 10:00 až 11:00. Úprava mění jen pole „Služba“ na B. Nová délka se vejde do pracovní doby (10:00 až 11:30) a žádné pravidlo není porušené, takže se úprava uloží rovnou (kód: změna délky ověřuje pravidla, `api.ts:341-343`).
- **Kroky:**
  1. Test přečte řádek R (včetně snímku služby a konce) a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R; test ověří, že pole „Služba“ nabízí A i B.
  3. Majitelka vybere službu B a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď.
  4. Test přečte řádek R a záznamy auditu (Ud).
  5. Majitelka obnoví detail R.
- **Očekávaný výsledek:** Rezervace dostane nový snímek služby (název, délku a cenu služby B) a audit zapíše název, délku a cenu služby před a po (AK29). Detail ukazuje službu B, 90 min a 1200 Kč.
- **Důkaz:** odpověď `"status":"saved"`; R: `service_id` = id B, `service_name` = název B, `service_duration_minutes = 90`, `service_price_czk = 1200`, konec 11:30 (kód: konec se přepočítá z nové délky), `version = 2`; právě jeden nový záznam `booking.updated` s `before` `{"serviceName":"<název A>","serviceId":"<id A>","serviceDurationMinutes":"60","servicePriceCzk":"800"}` a `after` se stejnými klíči a hodnotami B (`"90"`, `"1200"`); pohled majitelky: detail se službou B, 90 min a 1200 Kč

## TC-12-33: Změna služby se stejnou délkou a cenou: audit nese název, délku i cenu před a po (podle Návrhu v Q1)

- **AK:** US-12/AK29
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** hlavní případ AK29 (služby se liší názvem, délkou i cenou) je TC-12-32 a na Q1 nezávisí. Tento test case je hraniční případ: služba „A“ (60 minut, 800 Kč) a služba „B2“ se stejnou délkou i cenou (60 minut, 800 Kč) a jiným jedinečným názvem. R „u nás“ se službou A ve dni D 10:00 až 11:00. Úprava mění jen pole „Služba“ na B2; čas, délka a místo se nemění, takže se pravidla nekontrolují. **Očekávání vychází z odpovědi Tomáše na Q1** (2026-12-12: audit nese vždy název, délku i cenu před a po, jak M-3/AK6 výslovně říká); kód dnes zapisuje jen změněné hodnoty (`api.ts:380-397`), takže tento test case na aplikaci spadne a vznikne report chyby aplikace; test se kvůli tomu nemění.
- **Kroky:**
  1. Test přečte řádek R a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R, vybere službu B2 a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď.
  3. Test přečte řádek R a záznamy auditu (Ud).
- **Očekávaný výsledek:** Rezervace dostane nový snímek (název B2, 60 minut, 800 Kč) a audit zapíše název, délku a cenu služby před a po (AK29), i když se délka a cena nezměnily (Návrh v Q1).
- **Důkaz:** odpověď `"status":"saved"`; R: `service_name` = název B2, 60 minut, 800 Kč, čas beze změny, `version = 2`; právě jeden nový záznam `booking.updated` s `before` `{"serviceName":"<název A>","serviceId":"<id A>","serviceDurationMinutes":"60","servicePriceCzk":"800"}` a `after` `{"serviceName":"<název B2>","serviceId":"<id B2>","serviceDurationMinutes":"60","servicePriceCzk":"800"}`

## TC-12-34: Úprava poznámky po změně služby nechá původní snímek služby

- **AK:** US-12/AK30
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“ (60 minut, 800 Kč, název „NA“). R „u nás“ se službou A ve dni D 10:00 až 11:00 s poznámkou „QA poznamka puvodni“ (snímek: „NA“, 60 minut, 800 Kč). Po zápisu R test změní službu A přímo v tabulce `services` (`testServices.edit`; příprava, ne zkoušené chování): nový jedinečný název „NB“, 90 minut, 1200 Kč. Úprava rezervace mění jen poznámku; pole „Služba“ zůstane na původní službě.
- **Kroky:**
  1. Test zapíše R, změní službu A a přečte řádek R (snímek) a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R; test ověří, že detail ukazuje „NA“, 60 min a 800 Kč a že pole „Služba“ je nastavené na „NA“.
  3. Majitelka změní poznámku na „QA poznamka nova“ a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď.
  4. Test přečte řádek R a záznamy auditu (Ud).
- **Očekávaný výsledek:** Úprava beze změny služby původní snímek služby nezmění (AK30): rezervace drží název, délku a cenu z doby vzniku, i když se služba mezitím změnila.
- **Důkaz:** krok 3: odpověď `"status":"saved"`; krok 4: `service_name = 'NA'`, `service_duration_minutes = 60`, `service_price_czk = 800`, konec 11:00, poznámka nová, `version = 2`; právě jeden záznam `booking.updated` s `before` `{}` a `after` `{"changedPersonal":"note"}` (žádný klíč služby); tabulka `services` má stále „NB“, 90, 1200

## TC-12-35: Přesun času po změně služby počítá s původní délkou a snímek nezmění

- **AK:** US-12/AK30
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-12-34 (R se snímkem 60 minut, služba A se mezitím změnila na 90 minut a 1200 Kč). Ve dni D je navíc potvrzená „X“ „u nás“ 12:00 až 13:00 (zapsaná přímo). Úprava mění jen čas na 11:00 a pole „Služba“ nechá na původní službě. S původní délkou 60 minut končí R ve 12:00 a s X pouze sousedí; s novou délkou služby (90 minut) by končila 12:30 a překrývala by X. Kód: pravidla se počítají s délkou ze snímku rezervace (`api.ts:323-349`).
- **Kroky:**
  1. Test zapíše R a X, změní službu A (název, 90 minut, 1200 Kč) a přečte řádek R a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R, změní čas na 11:00 a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď.
  3. Test přečte řádek R, řádek X a záznamy auditu (Ud).
- **Očekávaný výsledek:** Úprava času se uloží bez upozornění a bez chyby překryvu a snímek služby zůstane původní (AK30): R je 11:00 až 12:00, ne 11:00 až 12:30.
- **Důkaz:** odpověď `"status":"saved"` (ne `confirm`, ne `"code":"SLOT_TAKEN"`); R: 11:00 až 12:00, `service_duration_minutes = 60`, `service_price_czk = 800`, původní název, `version = 2`; právě jeden záznam `booking.updated` s `before` `{"startsAt":"<původní>"}` a `after` `{"startsAt":"<nový>"}` (žádný klíč služby); X beze změny

## TC-12-36: Uložení úpravy, v níž nic nezměnila, nezapíše auditní záznam ani nezvýší verzi

- **AK:** US-12/AK31
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** R „u nás“ ve dni D 10:00 až 11:00 s poznámkou „QA poznamka“ (zapsaná přímo; telefon v tabulce ve tvaru `NNN NNN NNN`). Část A: majitelka klikne na „Uložit změny“, aniž cokoli změnila. Část B (kód: stejné číslo v jiném zápisu je podle R-06/AK2 stejný telefon, `api.ts:266`, `domain/phone.ts:4-6`): kopie zachyceného požadavku s polem „Telefon“ zapsaným jako `+420` a devět číslic téhož čísla.
- **Kroky:**
  1. Test přečte řádek R (všechna pole, `version`) a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R a klikne na „Uložit změny“ bez jakékoli změny (U1); test vyhodnotí odpověď.
  3. Test přečte řádek R a záznamy auditu.
  4. Test z požadavku zachyceného v kroku 2 vyrobí kopii s telefonem ve tvaru `+420` a devět číslic téhož čísla, pošle ji a přečte odpověď.
  5. Test přečte řádek R a záznamy auditu.
- **Očekávaný výsledek:** Úprava, v níž majitelka nic nezměnila, nezapíše auditní záznam (AK31) a rezervace zůstane přesně taková, jaká byla. Totéž platí pro tentýž telefon v jiném zápisu.
- **Důkaz:** krok 2: odpověď HTTP 200 s `"status":"saved"`, bez `"status":"confirm"`; kroky 3 a 5: řádek R shodný s krokem 1 (`version = 1`, všechna pole), žádný záznam `audit_log` s `entity_id` R; krok 4: odpověď HTTP 200 s `"status":"saved"`

## TC-12-37: Úprava ze zastaralého formuláře se nepřepíše a stránka ukáže aktuální stav

- **AK:** US-12/AK32
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** R „u nás“ ve dni D 10:00 až 11:00 s telefonem „P“ a poznámkou „QA poznamka puvodni“; majitelka ve dvou záložkách A a B téhož kontextu. Záložka A zůstane otevřená na starém detailu (`version = 1`). Kód: úprava s jinou verzí skončí `STALE` a nic nezapíše (`api.ts:321`); po odmítnutí se stránka znovu vykreslí a formulář ukáže aktuální hodnoty s novou verzí, ne odeslané (`detail-forms.tsx:70-77`, `admin-actions.ts:157, 199`).
- **Kroky:**
  1. Majitelka otevře detail R v záložce A; test ověří formulář s telefonem P a původní poznámkou.
  2. Majitelka v záložce B otevře detail R, změní telefon na „P2“ (jiný jedinečný) a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď a přečte řádek R a záznamy `audit_log` rezervace R.
  3. V záložce A majitelka změní poznámku na „QA poznamka z A“ a klikne na „Uložit změny“; test začal čekat na odpověď tohoto odeslání.
  4. Test vyhodnotí odpověď a stránku záložky A a přečte řádek R a záznamy auditu.
  5. V záložce A majitelka znovu změní poznámku na „QA poznamka z A“ (formulář teď nese novou verzi) a klikne na „Uložit změny“; test vyhodnotí odpověď a přečte řádek R a záznamy auditu.
- **Očekávaný výsledek:** Úprava ze zastaralého formuláře neprojde a nic se nepřepíše: změna telefonu ze záložky B zůstane. Aplikace ukáže aktuální stav rezervace: formulář v záložce A má telefon P2 a původní poznámku (ne odeslanou). Po novém odeslání se úprava uloží (AK32).
- **Důkaz:** krok 2: `"status":"saved"`, `version = 2`, jeden záznam `booking.updated`; krok 4: odpověď HTTP 200 s `"status":"error"` a `"code":"STALE"`, alert s textem `STALE` z `data/`, pole „Telefon“ ve formuláři = P2 a pole „Poznámka“ = původní; R: telefon P2, původní poznámka, `version = 2`, stále jeden záznam auditu; krok 5: `"status":"saved"`, R: telefon P2, poznámka „QA poznamka z A“, `version = 3`, dva záznamy `booking.updated`

## TC-12-38: Zastaralý formulář po upozornění: potvrzení původním otiskem se odmítne dřív, než se zkoumají pravidla

- **AK:** US-12/AK32
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** čekající R „u nás“ ve dni D 10:00 až 11:00 s telefonem „P“; majitelka ve dvou záložkách A a B téhož kontextu. V záložce A majitelka změní čas na 9:15 a dostane upozornění na mřížku s otiskem F (`version = 1`). V záložce B majitelka mezitím uloží změnu telefonu na „P2“ (`version` se zvýší na 2). Záložka A pak odešle původní potvrzení s otiskem F. Kód: zastaralá verze se kontroluje před pravidly času (`api.ts:316-321` před `api.ts:349`), takže odpověď je `STALE`, ne nové upozornění ani uložení.
- **Kroky:**
  1. Test přečte řádek R a záznamy `audit_log` rezervace R.
  2. V záložce A majitelka otevře detail R, změní čas na 09:15 a klikne na „Uložit změny“ (U1); test vyhodnotí první krok (U2, `violations` přesně `["NOT_ON_GRID"]`) a zapamatuje otisk F.
  3. V záložce B majitelka otevře detail R, změní telefon na P2 a klikne na „Uložit změny“; test před kliknutím začal čekat na odpověď tohoto odeslání, vyhodnotí ji (HTTP 200, `saved`) a přečte řádek R a záznamy auditu.
  4. V záložce A majitelka klikne na „Přesto uložit“ (původní otisk F); test zachytí POST (`confirm` = F, `version` = 1), vyhodnotí odpověď a stránku záložky A a přečte řádek R a záznamy auditu.
- **Očekávaný výsledek:** Úprava ze zastaralého formuláře neprojde a nic se nepřepíše (AK32): aplikace nezačne znovu zkoumat pravidla ani uložit čas 9:15, ale odmítne zastaralý formulář a ukáže aktuální stav rezervace (telefon P2, čas 10:00).
- **Důkaz:** krok 3: odpověď `saved`, R s telefonem P2, `version = 2`, jeden záznam `booking.updated`; krok 4: odpověď HTTP 200, `status` `error`, `code` `STALE` (ne `confirm`, ne `saved`), alert s textem `STALE`, žádný `violations`; formulář v záložce A ukazuje čas 10:00 a telefon P2 a nese verzi 2; R beze změny proti kroku 3 (10:00 až 11:00, telefon P2, `version = 2`), stále jediný záznam auditu

## TC-12-39: Posun rezervace u klienta o 30 minut se uloží bez chyby překryvu a bez upozornění na pauzu

- **AK:** US-12/AK33
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** R „u klienta“ (adresa 5 až 200 znaků) ve dni D 10:00 až 11:00, služba A (60 minut), pauza na přesun 30 minut. Úprava mění jen čas na 10:30 (na mřížce). Bez vyloučení vlastní rezervace by se nový čas 10:30 až 11:30 překrýval s R samotnou (a porušoval by s ní pauzu); kód: úprava rezervaci z výpočtu vynechává (`api.ts:349`, `exceptId`). Ve dni D nejsou jiné rezervace ani blokace.
- **Kroky:**
  1. Test přečte řádek R a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R, změní čas na 10:30 a klikne na „Uložit změny“ (U1); test vyhodnotí odpověď.
  3. Test přečte řádek R a záznamy auditu (Ud).
- **Očekávaný výsledek:** Posun o 30 minut se uloží rovnou, bez chyby překryvu a bez upozornění, protože rezervace nekoliduje sama se sebou (AK33). R je pak od 10:30 do 11:30.
- **Důkaz:** odpověď HTTP 200 s `"status":"saved"` (ne `"status":"confirm"`, ne `"code":"SLOT_TAKEN"`); R: 10:30 až 11:30, `version = 2`, právě jeden záznam `booking.updated` s `before` `{"startsAt":"<původní>"}` a `after` `{"startsAt":"<nový>"}`

## TC-12-40: Po změně služby majitelkou rezervace v přehledu, v detailu i při potvrzení drží původní název, délku a cenu

- **AK:** US-12/AK34
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba „A“ (název „NA“, 60 minut, 800 Kč). Dvě rezervace ve dni D: „W“ čekající „u nás“ 13:00 až 14:00 (zapsaná přímo, zdroj `web`) a „M“, kterou majitelka zapíše formulářem „Zapsat rezervaci“ („u nás“, 10:00, jedinečné jméno a telefon; vznikne potvrzená). Obě mají snímek „NA“, 60 minut, 800 Kč. Službu A pak majitelka upraví ve správě služeb (`/sprava/sluzby`, karta služby A: název „NB“, délka 90, cena 1200, „Uložit změny“; správa služeb patří US-14, tady je jen prostředek). Potvrzení klientovi po odeslání formuláře (tatáž věta R-13/AK1 „ani na potvrzení“) dokládá US-05/AK19 (`docs/test-cases/US-05-odolnost-odeslani.md`, TC-05-38); tady se zkouší pohled majitelky a její potvrzení rezervace W.
- **Kroky:**
  1. Test zapíše W, majitelka zapíše M formulářem (Z1 podle `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`; bez porušení se uloží rovnou) a test přečte snímek služby W a M.
  2. Majitelka otevře `/sprava/sluzby`, v kartě služby A změní název, délku a cenu a klikne na „Uložit změny“; test před kliknutím začne čekat na odpověď tohoto odeslání, vyhodnotí ji (HTTP 200, `saved`) a přečte řádek služby A v tabulce `services`.
  3. Majitelka otevře přehled dne D (`/sprava?pohled=den&den=<D>`); test přečte řádky W a M (`booking-row`).
  4. Majitelka otevře detail W a detail M; test přečte název, délku a cenu.
  5. Majitelka v detailu W klikne na „Potvrdit: <jméno>“; test vyhodnotí odpověď a počká na stav „potvrzená“.
  6. Test znovu přečte detail W a snímek služby W a M v databázi.
- **Očekávaný výsledek:** Po úpravě služby se existující rezervace v přehledu majitelky ani při potvrzení nezmění a drží původní název, délku a cenu (AK34). Nový název, délka a cena platí jen pro další rezervace.
- **Důkaz:** krok 2: odpověď úpravy služby HTTP 200 s `status` `saved`, v `services` je „NB“, 90, 1200; krok 3: oba řádky obsahují „NA“ a neobsahují „NB“; krok 4: detail ukazuje „NA“, „60 min“ a „800 Kč“; krok 5: odpověď HTTP 200 s `"status":"saved"`, W je potvrzená; krok 6: detail W pořád „NA“, 60 min, 800 Kč; `service_name = 'NA'`, `service_duration_minutes = 60`, `service_price_czk = 800` u W i M, konce rezervací beze změny (W 14:00, M 11:00)
