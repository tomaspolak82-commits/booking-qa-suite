# Test casy: Limit rezervací na telefon

Story: US-06

## Rozsah

- US-06/AK1
- US-06/AK2
- US-06/AK3
- US-06/AK4
- US-06/AK5
- US-06/AK6
- US-06/AK7
- US-06/AK8

## Odloženo

Žádné.

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich.

- **Co se počítá (z dotazu `countFutureByPhone`, `app_src/src/modules/bookings/db/repository.ts:80-88`, štítek `kód` jen u hranic, které AK a specifikace neurčují).** Do limitu se počítá řádek `bookings`, který má stejný uložený telefon, `source = 'web'`, stav jiný než `cancelled` a `starts_at` přísně později než okamžik odeslání podle hodin serveru. Telefon se porovnává v uloženém tvaru `NNN NNN NNN`; klientův zápis se před kontrolou převede na tento tvar (`app_src/src/modules/bookings/domain/phone.ts:4-7`, `api.ts:266`). Do počtu se nebere místo, služba ani den (limit platí přes obě místa). Limit z nastavení `max_bookings_per_phone` (výchozí 2, `app_src/migrations/0011_phase5-phone-limit.sql:1`) se čte při každém odeslání (`api.ts:194`) a odmítne se, když je počet větší nebo roven limitu (`domain/phone.ts:11-13`). Kontrola limitu běží až po ověření ALTCHA, po zámku zápisů a po kontrole, že čas je volný (`api.ts:167-194`); odmítnutí limitem je proto možné jen u času, který by jinak prošel. Přesný okamžik „začátek rovný okamžiku odeslání“ (AK3: nepočítá se) se neověřuje: hodiny serveru po nastavení běží dál a odeslání trvá sekundy, takže rovnost nejde zajistit. Hranici ověřují časy 10 minut před a 10 minut po začátku rezervace.
- **Den, rozvrh, služba, místo.** Den „D“ je první otevřený den od pozítří podle výchozího rozvrhu (pondělí až pátek 9:00–17:00; test před během ověří řádek `weekly_schedule` a když se liší, je výsledek `BLOKOVÁNO`, ne tichá úprava). Den „E“ je další otevřený den po D (D2 z dávek US-02). Výchozí pravidla: mřížka 30 minut, pauza u nás 0, pauza u klienta 30, uzávěrka 18 hodin. Místo je „U nás“, pokud test case neříká jinak (u nás je pauza 0, takže na sebe rezervace navazují). Služba je vlastní aktivní služba klienta připravená testem (jedinečný název, 60 minut).
- **Limit 2.** AK1 mluví o limitu 2, což je výchozí hodnota. Test před během ověří, že v `booking_rules` je `max_bookings_per_phone = 2`; jinak je výsledek `BLOKOVÁNO` (nastavení limitu je mimo rozsah, US-15). Sada na to zatím nemá pomocníka (`support/settings.ts`: `RuleValues` sloupec nezná), viz Pro buildera.
- **Hodiny serveru.** Tam, kde test nepotřebuje, aby rezervace přešla do minulosti, nastaví hodiny serveru fixturou `serverClock` na dnešek 12:00 pražského času (dnešek podle skutečného data, pro D a E to nevadí). Tam, kde potřebuje, aby rezervace „přešla do minulosti“ nebo začala probíhat (TC-06-06 a TC-06-07), posune hodiny serveru; data v databázi se nemění. Fixtura hodiny po testu vrátí, i když test spadne. Hodiny prohlížeče se nemění.
- **Telefon a jména.** Každý běh má jedinečný telefon „P“ (`uniquePhone()`, uložený tvar `NNN NNN NNN`) a jedinečná jména klientů. Kontrolní telefon „Q“ je jiné jedinečné číslo. Jména se zaregistrují k úklidu před zápisem nebo odesláním (`testBookings`).
- **Předem uložené rezervace.** Rezervace, které mají telefon už „obsadit“, test zapíše přímo do tabulky `bookings` (`insertOccupying`, stav `pending`, `confirmed` nebo `cancelled`; sloupec `source` má výchozí hodnotu `web`) jako přípravu, ne jako zkoušené chování; mají jiná jedinečná jména než klient. Kde AK mluví o rezervacích zapsaných majitelkou, mají `source = 'owner'` (TC-06-13, TC-06-14). Kde je zkoušené chování samotné vytvoření rezervací klientem, vzniknou odesláním formuláře (TC-06-03, TC-06-09, TC-06-13).
- **Každé odeslání se dokládá vlastní odpovědí serveru.** Test u každého odeslání zachytí požadavek serverové akce a přečte odpověď na právě toto odeslání (`answerTextOf`, `support/replay.ts`), ne hlášku z dřívějšího pokusu. Odmítnutí limitem = stav `error` a kód `PHONE_LIMIT` (`refusedMarkers`; kód i text jsou z `app_src/src/texts/cs.ts:434`, štítek `kód`: specifikace znění nepředepisuje, AK říká jen „neprojde“; přesný kód zajistí, že odmítnutí z jiné příčiny neprojde jako úspěch testu). Uložení = stav `saved` a hodnoty shrnutí (`savedMarkers`). Obojí doplňuje to, co klient vidí: u odmítnutí prvek s rolí `alert` s celým textem hlášky a bez potvrzení; u uložení potvrzení (`data-testid="confirmation"`). Jiný kód chyby (např. `SLOT_TAKEN`, `BOT_CHECK_*`, `IP_LIMIT`, `UNEXPECTED`) než očekávaný je pád testu.
- **Celý text hlášky.** Prvek s rolí `alert` obsahuje text chyby, větu o telefonu a telefon majitelky: `texts.errors.PHONE_LIMIT` + „ “ + `texts.booking.errorContact` + „: “ + telefon (`app_src/src/app/booking-form.tsx:62-64`). Test porovná celý text prvku, ne jeho část. Text se skládá v `data/` (`errorAlertText`; kód `PHONE_LIMIT` tam chybí, viz Pro buildera) z hodnoty telefonu, kterou vrací fixtura `testContact` (`current()`), ne z textu zapsaného v testu.
- **Co dokazuje odmítnutí a uložení.** Odmítnutí dokazují dvě věci dohromady: odpověď s kódem `PHONE_LIMIT` (a hláška) a databáze, ve které není žádná rezervace s jedinečným jménem klienta z tohoto pokusu. Uložení dokazuje řádek v databázi (stav, telefon v uloženém tvaru, den a čas v pražském čase), ne zelená hláška. Samotné odmítnutí by mohlo mít jinou příčinu (obsazený čas, ověření proti robotům), proto má každé odmítnutí v témže test casu protějšek, který stejný čas a stejná ostatní pole pošle s jiným telefonem a projde: příčinou odmítnutí je tedy telefon, ne čas.
- **Odmítnutí limitem odčerpá řešení ALTCHA.** Kontrola limitu běží po ověření ALTCHA a odpověď není výjimka (transakce skončí návratovou hodnotou, ne chybou), takže se řešení uloží jako použité (`app_src/src/modules/protection/api.ts:73-81`, `bookings/api.ts:178-194`; stejné zjištění jako v US-02 dávce 2, TC-02-47). Další odeslání po odmítnutí proto test dělá z nové nabídky (nové otevření úvodní stránky, výběr místa, služby a dne), ne z téhož formuláře.
- **Adresa klienta a limit z IP.** Klient posílá vlastní adresu v hlavičce `x-forwarded-for` (fixtura `extraHTTPHeaders`), aby ho nezastavil limit 10 uložených rezervací za hodinu na adresu (TK-03, mimo rozsah). Kopie požadavku se posílá se stejnou adresou jako původní odeslání.
- **Odpověď kopie požadavku.** U kopií poslaných mimo prohlížeč (TC-06-11, TC-06-12) je odpověď, která není HTTP 200, pádem testu, ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen to, že se požadavek v prohlížeči nepodařilo zachytit nebo nemá očekávané hlavičky a tělo (`CapturedSubmission.of`). Tvar odpovědi (`"status":"saved"`) test ověří na odpovědi prvního odeslání z prohlížeče, stejně jako v US-05 dávce 2.
- **Úklid.** Každý test po sobě uklidí rezervace (podle jmen), službu a vrátí hodiny serveru a kontaktní telefon; po testu nezůstává řádek s telefonem P.

## TC-06-01: Třetí rezervace na telefon se dvěma čekajícími rezervacemi neprojde

- **AK:** US-06/AK1
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi dvě budoucí čekající rezervace s telefonem P ve dni D, 9:00–10:00 a 10:00–11:00 (jiná jedinečná jména, vlastní služba); den D má dál volné časy od 11:00. Kontrolní telefon Q.
- **Kroky:**
  1. Test ověří v databázi, že telefon P má právě dvě budoucí čekající rezervace a že limit je 2.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas „T“ a zapamatuje si ho.
  4. Klient vyplní nové jedinečné jméno a telefon P a klikne na „Odeslat rezervaci“; test zachytí požadavek a jeho odpověď.
  5. Test se podívá do databáze na rezervace podle jména klienta a podle telefonu P.
  6. Klient otevře novou nabídku, zvolí stejné místo, službu a den D a čas T, vyplní jiné jedinečné jméno a telefon Q a odešle formulář; test zachytí odpověď.
  7. Test se podívá do databáze na rezervace podle obou jmen.
- **Očekávaný výsledek:** Třetí rezervace na telefon P neprojde (AK1). Čas T je volný, takže se stejným časem a jiným telefonem rezervace projde.
- **Důkaz:** po kroku 4 odpověď se stavem `error` a kódem `PHONE_LIMIT`, prvek s rolí `alert` s celým textem hlášky, potvrzení na stránce není; po kroku 5 v tabulce `bookings` právě dvě rezervace s telefonem P (obě připravené testem, `pending`) a žádný řádek s jménem klienta; po kroku 6 odpověď se stavem `saved`; po kroku 7 právě 1 řádek se jménem z kroku 6, telefon Q, `status = 'pending'`, začátek ve dni D v čase T

## TC-06-02: Třetí rezervace na telefon s čekající a potvrzenou rezervací neprojde

- **AK:** US-06/AK1
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-06-01, ale první předem uložená rezervace (9:00–10:00) je čekající a druhá (10:00–11:00) potvrzená (`confirmed`). Spolu s TC-06-01 dokládá, že se počítají oba stavy: čekající i potvrzená.
- **Kroky:**
  1. Test ověří v databázi, že telefon P má právě jednu čekající a jednu potvrzenou budoucí rezervaci.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas „T“.
  4. Klient vyplní nové jedinečné jméno a telefon P a klikne na „Odeslat rezervaci“; test zachytí požadavek a jeho odpověď.
  5. Test se podívá do databáze na rezervace podle jména klienta a podle telefonu P.
  6. Klient otevře novou nabídku, vybere týž čas T, vyplní jiné jedinečné jméno a telefon Q a odešle formulář; test zachytí odpověď.
- **Očekávaný výsledek:** Třetí rezervace na telefon P neprojde, i když jedna z předchozích je potvrzená (AK1). Se stejným časem a jiným telefonem projde.
- **Důkaz:** po kroku 4 odpověď `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky, potvrzení není; po kroku 5 dvě rezervace s telefonem P (`pending` a `confirmed`) a žádný řádek se jménem klienta; po kroku 6 odpověď `saved` a v databázi řádek s telefonem Q ve stavu `pending` v čase T

## TC-06-03: Dvě rezervace přes formulář projdou, třetí na stejný telefon ne

- **AK:** US-06/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi žádná rezervace s telefonem P. Všechny tři rezervace vznikají odesláním formuláře (jedinečná jména, telefon P zadaný jako `NNN NNN NNN`), každá z nové nabídky na den D s prvním nabízeným časem (po každém uložení se nabídka zkrátí).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  2. Test se podívá do databáze na rezervace s telefonem P.
  3. Klient otevře novou nabídku, vybere první nabízený čas, vyplní jméno 2 a telefon P a odešle formulář; test zachytí odpověď.
  4. Test se podívá do databáze na rezervace s telefonem P.
  5. Klient otevře novou nabídku, vybere první nabízený čas „T3“, vyplní jméno 3 a telefon P a odešle formulář; test zachytí odpověď.
  6. Test se podívá do databáze na rezervace s telefonem P.
- **Očekávaný výsledek:** První a druhá rezervace na telefon P se uloží (do limitu 2 se vejdou), třetí neprojde (AK1). Hranice je přesně mezi druhou a třetí.
- **Důkaz:** odpověď po kroku 1 a 3 `saved`; po kroku 2 právě 1 řádek a po kroku 4 právě 2 řádky s telefonem P (`pending`, jména 1 a 2, různé časy); po kroku 5 odpověď `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky, potvrzení není; po kroku 6 stále právě 2 řádky s telefonem P a žádný se jménem 3

## TC-06-04: Zrušená rezervace se do limitu nepočítá

- **AK:** US-06/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi dvě rezervace s telefonem P ve dni D: zrušená (`cancelled`, zrušila majitelka) 9:00–10:00 a čekající 10:00–11:00 (jiná jedinečná jména). Zrušená rezervace nezabírá čas ani pauzu, takže je 9:00 volné.
- **Kroky:**
  1. Test ověří v databázi, že telefon P má jednu zrušenou a jednu čekající rezervaci.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas, vyplní nové jedinečné jméno a telefon P a odešle formulář; test zachytí odpověď.
  4. Test se podívá do databáze na rezervace podle jména klienta a podle telefonu P.
- **Očekávaný výsledek:** Zrušená rezervace se do limitu nepočítá, takže druhá aktivní rezervace na telefon P projde (AK2).
- **Důkaz:** odpověď `saved`; v tabulce `bookings` řádek se jménem klienta (počet = 1), `status = 'pending'`, telefon P; s telefonem P jsou celkem tři řádky: zrušený, čekající z přípravy a nový

## TC-06-05: Po zrušení rezervace se uvolní místo v limitu

- **AK:** US-06/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi dvě budoucí čekající rezervace s telefonem P ve dni D, 9:00–10:00 a 10:00–11:00. Zrušení majitelkou provede test přímo v databázi (`cancelByOwner`) jako přípravu; zkoušené chování je limit, ne zrušení (to je US-10).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas „T“, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  2. Test zruší v databázi jednu z obou předem uložených rezervací (`cancelByOwner`).
  3. Klient otevře novou nabídku, vybere týž čas T, vyplní jméno 2 a telefon P a odešle formulář; test zachytí odpověď.
  4. Test se podívá do databáze na rezervace podle jmen klienta a podle telefonu P.
- **Očekávaný výsledek:** Dokud jsou obě rezervace aktivní, rezervace neprojde; po zrušení jedné z nich se do limitu počítá jen jedna a další rezervace projde (AK2). Čas T je při obou pokusech týž a volný, takže rozdíl dělá jen zrušení.
- **Důkaz:** odpověď po kroku 1 `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky, žádný řádek se jménem 1; po kroku 3 odpověď `saved`; v databázi řádek se jménem 2 (`pending`, čas T), jeden řádek přípravy `cancelled`, jeden `pending`, žádný řádek se jménem 1

## TC-06-06: Rezervace, která právě probíhá, se do limitu nepočítá

- **AK:** US-06/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, dny D a E; v databázi dvě čekající rezervace s telefonem P: „A“ ve dni D 9:00–10:00 a „B“ ve dni E 9:00–10:00 (jiná jedinečná jména, vlastní služba). Pro oba pokusy se klient rezervuje na den E (první nabízený čas je 10:00, rezervace B končí v 10:00 a pauza u nás je 0). Hodiny serveru nastaví test fixturou: nejdřív D 8:50 (A začne za 10 minut, je budoucí), potom D 9:10 (A už 10 minut probíhá). Den E je v obou případech nabízený (nejdřív zítřek před uzávěrkou, jinak další dny).
- **Kroky:**
  1. Test nastaví hodiny serveru na D 8:50 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den E a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas „T“, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  4. Test nastaví hodiny serveru na D 9:10.
  5. Klient otevře novou nabídku, zvolí „U nás“, svou službu a den E, vybere týž čas T, vyplní jméno 2 a telefon P a odešle formulář; test zachytí odpověď.
  6. Test se podívá do databáze na rezervace podle jmen klienta a podle telefonu P.
- **Očekávaný výsledek:** Dokud A začíná v budoucnu, počítá se (A i B) a rezervace neprojde. Když A už probíhá (začátek je dřív než okamžik odeslání), nepočítá se a rezervace projde, protože do limitu se počítá jen B (AK3).
- **Důkaz:** odpověď po kroku 3 `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky, žádný řádek se jménem 1; odpověď po kroku 5 `saved`; v databázi řádek se jménem 2 (`pending`, den E, čas T), řádky A a B beze změny; hodiny serveru jsou po testu zpět (fixtura)

## TC-06-07: Rezervace, která už skončila, se do limitu nepočítá

- **AK:** US-06/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-06-06 (stejné rezervace A a B, stejný klient a den E), jen druhé nastavení hodin je D 10:30, tedy A už skončila (končila v 10:00).
- **Kroky:**
  1. Test nastaví hodiny serveru na D 8:50 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den E a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas „T“, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  4. Test nastaví hodiny serveru na D 10:30.
  5. Klient otevře novou nabídku, zvolí „U nás“, svou službu a den E, vybere týž čas T, vyplní jméno 2 a telefon P a odešle formulář; test zachytí odpověď.
  6. Test se podívá do databáze na rezervace podle jmen klienta a podle telefonu P.
- **Očekávaný výsledek:** Před začátkem A se počítá a rezervace neprojde; po skončení A se nepočítá a rezervace projde (AK3).
- **Důkaz:** odpověď po kroku 3 `error` s kódem `PHONE_LIMIT`, žádný řádek se jménem 1; odpověď po kroku 5 `saved`; v databázi řádek se jménem 2 (`pending`, den E, čas T); hodiny serveru jsou po testu zpět

## TC-06-08: Telefon s +420 a mezerami se počítá společně s uloženým telefonem

- **AK:** US-06/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi dvě budoucí čekající rezervace s telefonem P v uloženém tvaru `NNN NNN NNN` (např. `777 123 456` v duchu AK, číslo je jedinečné pro běh) ve dni D, 9:00–10:00 a 10:00–11:00. Klient zadá totéž číslo ve tvaru `+420 NNN NNN NNN`. Kontrolní číslo Q je totéž číslo se změněnou poslední číslicí, také ve tvaru `+420 NNN NNN NNN`.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas „T“, vyplní jméno 1 a telefon `+420 NNN NNN NNN` (číslo P) a odešle formulář; test zachytí odpověď.
  2. Test se podívá do databáze na rezervace podle jména 1 a podle telefonu P.
  3. Klient otevře novou nabídku, vybere týž čas T, vyplní jméno 2 a telefon Q ve tvaru `+420 NNN NNN NNN` a odešle formulář; test zachytí odpověď.
  4. Test se podívá do databáze na rezervace podle jména 2.
- **Očekávaný výsledek:** `+420 777 123 456` a uložené `777 123 456` jsou stejné číslo a počítají se společně, takže třetí rezervace neprojde (AK4). Číslo lišící se poslední číslicí se počítá zvlášť a projde.
- **Důkaz:** odpověď po kroku 1 `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky, potvrzení není; po kroku 2 dvě rezervace s telefonem P z přípravy a žádný řádek se jménem 1; odpověď po kroku 3 `saved`; po kroku 4 řádek se jménem 2, `customer_phone` v tvaru `NNN NNN NNN` s číslicemi Q, `pending`

## TC-06-09: Rezervace uložené z různých zápisů telefonu se počítají společně

- **AK:** US-06/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi žádná rezervace s číslem P. Obě první rezervace vznikají odesláním formuláře: jméno 1 s telefonem `NNNNNNNNN` (bez mezer) a jméno 2 s telefonem `+420NNNNNNNNN`; třetí s telefonem `NNN NNN NNN`. Doplňuje TC-06-08, kde jsou předem uložené rezervace v uloženém tvaru: tady se ověří, že se různé zápisy převedou na stejný tvar i při ukládání.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas, vyplní jméno 1 a telefon `NNNNNNNNN` a odešle formulář; test zachytí odpověď.
  2. Klient otevře novou nabídku, vybere první nabízený čas, vyplní jméno 2 a telefon `+420NNNNNNNNN` a odešle formulář; test zachytí odpověď.
  3. Test se podívá do databáze na rezervace s telefonem P v uloženém tvaru.
  4. Klient otevře novou nabídku, vybere první nabízený čas „T3“, vyplní jméno 3 a telefon `NNN NNN NNN` a odešle formulář; test zachytí odpověď.
  5. Test se podívá do databáze na rezervace podle jména 3.
- **Očekávaný výsledek:** První dvě rezervace se uloží s telefonem v jednotném tvaru a počítají se společně; třetí neprojde, ať je číslo zapsané jakkoli (AK4).
- **Důkaz:** odpovědi po kroku 1 a 2 `saved`; po kroku 3 právě 2 řádky s `customer_phone` = P v tvaru `NNN NNN NNN`; po kroku 4 odpověď `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky; po kroku 5 žádný řádek se jménem 3

## TC-06-10: Všechny další zápisy téhož čísla se počítají jako stejné číslo

- **AK:** US-06/AK4
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-06-08 (dvě předem uložené čekající rezervace s telefonem P ve dni D, limit 2, hodiny serveru dnešek 12:00). Klient zkouší tři další zápisy téhož čísla (po sobě, každý z nové nabídky): `NNNNNNNNN`, `+420NNNNNNNNN` a jiné seskupení `NNN NNNNNN` (`OTHER_ACCEPTED_PHONE_SPELLINGS`, `support/phones.ts`; chování formuláře je dané kódem, `app_src/src/modules/bookings/contracts.ts:8`, štítek `kód`). Jako protějšek slouží kontrolní číslo Q (poslední číslice jiná) v zápisu `NNNNNNNNN`.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a vybere první nabízený čas „T“.
  2. Klient vyplní jméno a první zápis čísla P a odešle formulář; test zachytí odpověď.
  3. Klient otevře novou nabídku, vybere týž čas T a zopakuje krok 2 s druhým a potom třetím zápisem.
  4. Test se podívá do databáze na rezervace podle jmen z kroků 2 a 3.
  5. Klient otevře novou nabídku, vybere týž čas T, vyplní jméno a telefon Q a odešle formulář; test zachytí odpověď.
- **Očekávaný výsledek:** Každý z tří zápisů je stejné číslo jako P, takže se počítá s oběma předem uloženými rezervacemi a rezervace neprojde (AK4). Jiné číslo projde.
- **Důkaz:** pro každý ze tří zápisů odpověď `error` s kódem `PHONE_LIMIT` a `alert` s celým textem hlášky; po kroku 4 žádný řádek s jedním z těchto tří jmen; po kroku 5 odpověď `saved` a řádek s telefonem Q

## TC-06-11: Dvě současná odeslání na telefon s jedním volným místem uloží právě jedno

- **AK:** US-06/AK5
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** limit 2, hodiny serveru dnešek 12:00, dny D a E. Test pomocí jednoho odeslání z prohlížeče (telefon Q jiný než P, jedinečné jméno, den D, první nabízený čas) zachytí požadavek serverové akce jako vzor; tuto rezervaci s telefonem Q po testu uklidí. Pak připraví kolo pokusů (návrh 10 kol, počet určí builder tak, aby mutant bez zámku zápisů padl ve třech bězích ze tří, jako TC-05-37): v každém kole nový telefon P a v databázi jedna čekající rezervace s tímto P ve dni D (jedno místo z limitu 2 je obsazené, jedno zbývá), dvě kopie vzoru s týmž P a s různými volnými časy ve dni E (9:00 a 11:00; oba jsou volné a nepřekrývají se, takže odmítnutí obsazeným časem je vyloučeno), každá s vlastním jedinečným jménem, novým `formToken` a čerstvým řešením ALTCHA spočítaným v Node dopředu (`support/altcha.ts`). Obě kopie se pošlou souběžně (`Promise.all`) se stejnou adresou v `x-forwarded-for` jako vzor; mezi koly test rezervace klienta uklidí.
- **Kroky:**
  1. Test pošle jedno odeslání z prohlížeče, zachytí požadavek a ověří odpověď `saved`.
  2. Test pro kolo připraví telefon P a předem uloženou čekající rezervaci a spočítá dvě řešení ALTCHA.
  3. Test pošle obě kopie souběžně a přečte obě odpovědi.
  4. Test se podívá do databáze na rezervace s telefonem P a podle jmen obou kopií.
  5. Test uklidí rezervace kola a zopakuje kroky 2 až 4.
- **Očekávaný výsledek:** V každém kole se uloží právě jedna z obou rezervací a druhá je odmítnuta; jediný důvod odmítnutí je limit na telefon (AK5). Která z kopií uspěje, není dané: obě pořadí jsou přípustná.
- **Důkaz:** v každém kole jsou obě odpovědi HTTP 200; právě jedna nese stav `saved`, druhá stav `error` s kódem `PHONE_LIMIT` (ne `SLOT_TAKEN`, ne jiný kód); v tabulce `bookings` jsou s telefonem P právě dvě nezrušené rezervace (jedna z přípravy, jedna uložená) a řádek se jménem odmítnuté kopie neexistuje; uložená kopie má čas, který odeslala

## TC-06-12: Dvě současná odeslání na telefon s dvěma volnými místy uloží obě

- **AK:** US-06/AK5
- **Typ:** pozitivní
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-06-11, ale v kolech je telefon P bez rezervace (do limitu 2 zbývají dvě místa). Protějšek TC-06-11: dokazuje, že souběh sám rezervaci neodmítá a že v TC-06-11 odmítl druhou rezervaci právě limit.
- **Kroky:**
  1. Test pošle jedno odeslání z prohlížeče, zachytí požadavek a ověří odpověď `saved`.
  2. Test pro kolo vybere nový telefon P bez rezervace a spočítá dvě řešení ALTCHA.
  3. Test pošle obě kopie souběžně (různé volné časy ve dni E, 9:00 a 11:00) a přečte obě odpovědi.
  4. Test se podívá do databáze na rezervace s telefonem P.
  5. Test uklidí rezervace kola a zopakuje kroky 2 až 4.
- **Očekávaný výsledek:** Obě rezervace se uloží, protože se do limitu 2 vejdou (AK5 mluví o souběhu jen tehdy, když zbývá místo pro jednu).
- **Důkaz:** v každém kole obě odpovědi HTTP 200 se stavem `saved`; s telefonem P v databázi právě dva řádky `pending` s časy obou kopií

## TC-06-13: Rezervace zapsané majitelkou se do limitu nepočítají

- **AK:** US-06/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi dvě budoucí potvrzené rezervace s telefonem P zapsané majitelkou (`source = 'owner'`, `status = 'confirmed'`) ve dni D, 9:00–10:00 a 10:00–11:00. Zápis přes formulář majitelky je zkoušen v US-12; zde je jen příprava přímo v databázi (pomocník s `source` zatím chybí, viz Pro buildera). Klient pak sám vytvoří dvě rezervace z formuláře a třetí neprojde.
- **Kroky:**
  1. Test ověří v databázi, že telefon P má dvě rezervace se `source = 'owner'`.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  3. Klient otevře novou nabídku, vybere první nabízený čas, vyplní jméno 2 a telefon P a odešle formulář; test zachytí odpověď.
  4. Klient otevře novou nabídku, vybere první nabízený čas, vyplní jméno 3 a telefon P a odešle formulář; test zachytí odpověď.
  5. Test se podívá do databáze na rezervace s telefonem P.
- **Očekávaný výsledek:** Rezervace majitelky se do limitu nepočítají, takže klient přes web rezervuje dvakrát (AK6); třetí rezervace už limit zastaví, takže je vidět, že se počítaly jen dvě webové.
- **Důkaz:** odpovědi po kroku 2 a 3 `saved`, po kroku 4 `error` s kódem `PHONE_LIMIT` a `alert` s celým textem hlášky; s telefonem P v databázi dva řádky se `source = 'owner'` (beze změny), dva se `source = 'web'` (jména 1 a 2, `pending`) a žádný se jménem 3

## TC-06-14: Rezervace majitelky se do limitu nepočítají ani po její úpravě

- **AK:** US-06/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi dvě potvrzené rezervace majitelky (`source = 'owner'`) ve dni D: „R1“ s telefonem P (9:00–10:00) a „R2“ s kontrolním telefonem Q (10:00–11:00). Majitelka je přihlášená heslem běhu (`ownerPassword`). Úpravu dělá test přes rozhraní majitelky (úprava rezervace, M-3): R1 změní poznámku, u R2 změní telefon z Q na P. Do rozhraní majitelky se zde jen vstupuje kvůli přípravě; zkoušené chování je limit u klienta. Po úpravě mají obě rezervace stále `source = 'owner'` (`app_src/src/modules/bookings/db/repository.ts:78`: `source` se nikdy nemění; kód popisuje chování, test ho zjišťuje z databáze).
- **Kroky:**
  1. Majitelka se přihlásí, otevře detail R1, změní poznámku a uloží.
  2. Majitelka otevře detail R2, změní telefon na P a uloží.
  3. Test se podívá do databáze na rezervace s telefonem P.
  4. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  5. Klient otevře novou nabídku, vybere první nabízený čas, vyplní jméno 2 a telefon P a odešle formulář; test zachytí odpověď.
  6. Klient otevře novou nabídku, vybere první nabízený čas, vyplní jméno 3 a telefon P a odešle formulář; test zachytí odpověď.
  7. Test se podívá do databáze na rezervace s telefonem P.
- **Očekávaný výsledek:** Upravené rezervace majitelky se do limitu dál nepočítají (AK6): klient rezervuje dvakrát, třetí rezervace neprojde.
- **Důkaz:** po kroku 3 s telefonem P dva řádky se `source = 'owner'` (R1 s upravenou poznámkou, R2 s přepsaným telefonem); odpovědi po kroku 4 a 5 `saved`, po kroku 6 `error` s kódem `PHONE_LIMIT`; po kroku 7 dva řádky `owner`, dva `web` a žádný se jménem 3

## TC-06-15: Hláška o limitu neprozradí jméno, čas ani službu jiných rezervací na číslo

- **AK:** US-06/AK7
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00. V databázi dvě cizí budoucí rezervace s telefonem P ve dni D: čekající 11:10–12:10 „u klienta doma“ a potvrzená 13:25–14:25 „u nás“, každá s jedinečným jménem „QA Cizi jmeno …“, poznámkou, adresou a s neaktivní službou s jedinečným názvem „QA Cizi sluzba …“ (neaktivní služba se v nabídce neukáže, takže její název na stránce být nemůže). Údaje jsou jen z ASCII znaků bez znaků, které HTML a JSON přepisují, a časy jsou mimo mřížku 30 minut (podle Společných zásad US-02 dávky 2, `docs/test-cases/US-02-pracovni-doba-a-soukromi.md`; stejný prohledávač `support/exposure.ts`). Telefon P jako hodnotu cizích rezervací nehledáme: klient ho sám zadal a odpověď serverové akce ho vrací.
- **Kroky:**
  1. Test ověří v databázi, že telefon P má dvě cizí rezervace s těmito údaji.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, klikne na „Zobrazit volné časy“ a vybere první nabízený čas.
  3. Klient vyplní nové jedinečné jméno a telefon P a klikne na „Odeslat rezervaci“; test zachytí požadavek a přečte odpověď serverové akce.
  4. Test přečte celý text prvku s rolí `alert` a obsah stránky po vykreslení (`page.content()`).
  5. Test prohledá text hlášky, vykreslenou stránku a odpověď serverové akce na jména obou cizích rezervací, názvy obou služeb, poznámky, adresu a oba časy každé cizí rezervace (začátek i konec) ve všech zápisech podle Společných zásad US-02 dávky 2.
  6. Test se podívá do databáze na rezervace podle jména klienta.
- **Očekávaný výsledek:** Rezervace neprojde (AK1) a hláška ani nic dalšího, co klient po odmítnutí dostal, neobsahuje jméno, čas ani službu (ani poznámku nebo adresu) jiných rezervací na toto číslo (AK7). Hláška říká jen to, že na číslo už další termín přes web nejde.
- **Důkaz:** odpověď `error` s kódem `PHONE_LIMIT`; text prvku `alert` je celý text podle Společných zásad; 0 shod všech cizích hodnot v textu hlášky, ve vykreslené stránce a v odpovědi serverové akce; kontrolní větev hledání: v odpovědi se najde jméno klienta (vrací ho sama akce) a ve vykreslené stránce název služby klienta, jinak je výsledek `BLOKOVÁNO` (hledání by nic nedokazovalo); v tabulce `bookings` žádný řádek se jménem klienta

## TC-06-16: Hláška o limitu obsahuje kontaktní telefon majitelky

- **AK:** US-06/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; dvě budoucí čekající rezervace s telefonem P ve dni D (9:00–10:00, 10:00–11:00). Test si před během uloží původní kontaktní telefon z tabulky `contact` (řádek `id = 1`), nastaví vlastní platnou hodnotu z `data/` odlišnou od výchozí z migrace (např. `+420 602 111 222`) a po testu původní vrátí, i při pádu (`testContact`, jako TC-05-16). Kód: `app_src/src/app/booking-form.tsx:63` (štítek `kód` u AK8).
- **Kroky:**
  1. Test zapíše vlastní kontaktní telefon do tabulky `contact`.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a vybere první nabízený čas.
  3. Klient vyplní nové jedinečné jméno a telefon P a odešle formulář; test zachytí odpověď.
  4. Test přečte celý text prvku s rolí `alert` a jeho odkaz.
  5. Test se podívá do databáze na rezervaci podle jména klienta.
- **Očekávaný výsledek:** Hláška o limitu obsahuje kontaktní telefon majitelky z jejího nastavení, tedy hodnotu, kterou test zapsal (AK8). Výchozí telefon z migrace se v hlášce neukáže.
- **Důkaz:** odpověď `error` s kódem `PHONE_LIMIT`; celý text prvku `alert` se rovná textu složenému podle Společných zásad z hodnoty `contact.phone` (dotaz v testu); v něm odkaz s textem rovným této hodnotě a cílem `tel:` s tímto telefonem bez mezer; text odkazu se nerovná výchozímu telefonu z migrace; v tabulce `bookings` není řádek s jménem klienta

## TC-06-17: Limit se počítá společně pro obě místa

- **AK:** US-06/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi dvě budoucí čekající rezervace s telefonem P ve dni D: jedna „u nás“ 9:00–10:00, jedna „u klienta doma“ 11:00–12:00 s platnou adresou. Kód počítá řádky bez ohledu na místo (`repository.ts:85`); AK1 mluví o rezervacích „na stejný telefon“ a místo nezmiňuje. Klient zkouší obě místa po sobě, každé z nové nabídky, s časem volným při obou místech.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  2. Klient otevře novou nabídku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a den D, vybere první nabízený čas, vyplní jméno 2, telefon P a platnou adresu a odešle formulář; test zachytí odpověď.
  3. Test se podívá do databáze na rezervace podle obou jmen a podle telefonu P.
- **Očekávaný výsledek:** Obě rezervace neprojdou: limit platí na telefon, ne na telefon a místo (AK1).
- **Důkaz:** odpovědi po kroku 1 i 2 `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky; po kroku 3 s telefonem P právě dva řádky z přípravy a žádný se jménem 1 ani 2

## Pro buildera

Chybějící pomocníci, které test casy předpokládají (jen pojmenováno, `support/`, `pages/` a `data/` se tady nemění):

- `support/settings.ts`: `RuleValues` a `readRules` neznají `max_bookings_per_phone`. Potřeba kontrola „limit je 2, jinak `BLOKOVÁNO`“ (jako `requireOpeningHours`), případně rozšíření `useRules` s vrácením původní hodnoty.
- `support/bookings.ts`: `insertOccupying` nemá volbu `source` (`'web'` výchozí, `'owner'` pro TC-06-13 a TC-06-14); `insertOccupying` už umí stav `cancelled` a čas v minutách mimo mřížku.
- `data/booking-data.ts`: `ERROR_TEXT` nemá `PHONE_LIMIT` (text `app_src/src/texts/cs.ts:434`), takže `errorAlertText('PHONE_LIMIT', …)` nejde volat; doplnit i odpovídající text jako štítek `kód`.
- `pages/`: stránka majitelky (přihlášení, otevření detailu rezervace, změna poznámky a telefonu, uložení) pro TC-06-14; `pages/` takovou dnes nemá.
- Souběžné odeslání dvou kopií s různými hodnotami polí a řešeními ALTCHA, jak je dělá TC-05-37 (`support/replay.ts`: `withFields`, `send`; `support/altcha.ts`); builder ověří, že `withFields` umí výměnu `phone`, `name`, `date`, `time` a `formToken` u zachyceného požadavku.
- Odvození kontrolního telefonu Q z P (změna poslední číslice) a zápisu `+420 NNN NNN NNN` z uloženého tvaru (`ACCEPTED_PHONE_SPELLINGS` v `support/phones.ts`).
