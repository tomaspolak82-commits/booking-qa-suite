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

- **Co se počítá (z dotazu `countFutureByPhone`, `app_src/src/modules/bookings/db/repository.ts:80-88`, štítek `kód` jen u hranic, které AK a specifikace neurčují).** Do limitu se počítá řádek `bookings`, který má stejný uložený telefon, `source = 'web'`, stav jiný než `cancelled` a `starts_at` přísně později než okamžik odeslání podle hodin serveru. Telefon se porovnává v uloženém tvaru `NNN NNN NNN`; klientův zápis se před kontrolou převede na tento tvar (`app_src/src/modules/bookings/domain/phone.ts:4-7`, `api.ts:266`). Do počtu se nebere místo, služba ani den (limit platí přes obě místa). Limit z nastavení `max_bookings_per_phone` (výchozí 2, `app_src/migrations/0011_phase5-phone-limit.sql:1`) se čte při každém odeslání (`api.ts:194`) a odmítne se, když je počet větší nebo roven limitu (`domain/phone.ts:11-13`). Kontrola limitu běží až po ověření ALTCHA, po zámku zápisů a po kontrole, že čas je volný (`api.ts:167-194`); kód `PHONE_LIMIT` je proto možný jen u času, který by jinak prošel. Přesný okamžik „začátek rovný okamžiku odeslání“ (AK3: nepočítá se) se zvenku neověřuje: hodiny serveru po nastavení běží dál a odeslání trvá sekundy, takže rovnost nejde zajistit. Hranici ověřují časy 1 minutu před a 1 minutu po začátku rezervace (viz „Pojistka hodin“); samotnou rovnost (`gt`, ne `gte`, `repository.ts:85`) a to, že „okamžik odeslání“ je čas přečtený po získání zámku (`api.ts:178`, `actions.ts:54`), dokládá jen odkaz na kód v TC-06-21 (vrstva `kód`, nejde o automatizovaný test).
- **Den, rozvrh, služba, místo.** Den „D“ je první otevřený den od pozítří podle výchozího rozvrhu (pondělí až pátek 9:00–17:00; test před během ověří řádek `weekly_schedule` a když se liší, je výsledek `BLOKOVÁNO`, ne tichá úprava). Den „E“ je další otevřený den po D (`openDayAfter`). Výchozí pravidla: mřížka 30 minut, pauza u nás 0, pauza u klienta 30, uzávěrka 18 hodin. Místo je „U nás“, pokud test case neříká jinak (u nás je pauza 0, takže na sebe rezervace navazují). Služba je vlastní aktivní služba klienta připravená testem (jedinečný název, 60 minut).
- **Limit 2.** AK1 mluví o limitu 2, což je výchozí hodnota. Test před během ověří, že v `booking_rules` je `max_bookings_per_phone = 2`; jinak je výsledek `BLOKOVÁNO` (nastavení limitu je mimo rozsah, US-15). Sada na to zatím nemá pomocníka (`support/settings.ts`: `RuleValues` sloupec nezná), viz Pro buildera.
- **Hodiny serveru.** Tam, kde test nepotřebuje, aby rezervace přešla do minulosti, nastaví hodiny serveru fixturou `serverClock` na dnešek 12:00 pražského času (dnešek podle skutečného data, pro D a E to nevadí) před první akcí, která volá server (včetně výzvy ALTCHA). Tam, kde potřebuje, aby rezervace „přešla do minulosti“ nebo začala probíhat (TC-06-06 a TC-06-07), posune hodiny serveru; data v databázi se nemění. Fixtura hodiny po testu vrátí, i když test spadne. Hodiny prohlížeče se nemění.
- **Pojistka hodin (TC-06-06, TC-06-07).** Po nastavení hodin serveru běží čas dál. Test si těsně před nastavením hodin na D 8:59 poznamená skutečný čas (hodiny testu, ne serveru) a po přečtení odpovědi prvního odeslání ověří, že uplynulo méně než 50 sekund; jinak by rezervace A mohla mezitím začít a výsledek by nebyl o budoucí rezervaci. Pořadí vyhodnocení: (1) odpověď na první odeslání má HTTP 200 a nese stav `saved` nebo `error`, jinak je to pád (vada aplikace se nesmí schovat za pojistku); (2) uplynulo méně než 50 sekund, jinak `BLOKOVÁNO` (podmínka přípravy není splněna), ne pád; (3) teprve potom se vyhodnotí důkaz prvního odeslání (`PHONE_LIMIT`, `alert`, databáze). Druhé nastavení hodin (D 9:01, D 10:01) je po začátku rezervace A s rezervou celé minuty, takže pojistku nepotřebuje. Rozdíl přesně v okamžiku začátku zvenku pozorovat nejde a test ho neřeší.
- **Telefon a jména.** Každý běh má jedinečný telefon „P“ (`uniquePhone()`, uložený tvar `NNN NNN NNN`) a jedinečná jména klientů. Kontrolní telefon „Q“ je jiné jedinečné číslo. Jména se zaregistrují k úklidu před zápisem nebo odesláním (`testBookings`).
- **Předem uložené rezervace.** Rezervace, které mají telefon už „obsadit“, test zapíše přímo do tabulky `bookings` (`insertOccupying`, stav `pending`, `confirmed` nebo `cancelled`; sloupec `source` má výchozí hodnotu `web`) jako přípravu, ne jako zkoušené chování; mají jiná jedinečná jména než klient. Rezervace „u klienta doma“ má platnou adresu (5 až 200 znaků), rezervace „u nás“ adresu nemá (databáze ji u „u nás“ nedovolí, `app_src/migrations/0010_phase5-location-address-phone.sql:15`). Kde AK mluví o rezervacích zapsaných majitelkou, mají `source = 'owner'` (TC-06-13, TC-06-14). Kde je zkoušené chování samotné vytvoření rezervací klientem, vzniknou odesláním formuláře (TC-06-03, TC-06-09, TC-06-13, TC-06-14).
- **Každé odeslání se dokládá vlastní odpovědí serveru.** Test u každého odeslání zachytí požadavek serverové akce a přečte odpověď na právě toto odeslání (`answerTextOf`, `support/replay.ts`), ne hlášku z dřívějšího pokusu. Odmítnutí limitem = stav `error` a kód `PHONE_LIMIT` (`refusedMarkers`; kód i text jsou z `app_src/src/texts/cs.ts:434`, štítek `kód`: specifikace znění nepředepisuje, AK říká jen „neprojde“; přesný kód zajistí, že odmítnutí z jiné příčiny neprojde jako úspěch testu). Uložení = stav `saved` a hodnoty shrnutí (`savedMarkers`). Obojí doplňuje to, co klient vidí: u odmítnutí prvek s rolí `alert` s celým textem hlášky a bez potvrzení; u uložení potvrzení (`data-testid="confirmation"`). Jiný kód chyby (např. `SLOT_TAKEN`, `BOT_CHECK_*`, `IP_LIMIT`, `UNEXPECTED`) než očekávaný je pád testu. Kde se odpověď neukáže klientovi (kopie požadavků v TC-06-11 a TC-06-12) nebo je odpovědí administračního formuláře majitelky (TC-06-14, TC-06-18, stav `saved` bez shrnutí), `alert` a potvrzení se nedokládají: test posoudí každou odpověď proti požadavku, který ji vyvolal, a uložení dokládá řádek v databázi podle ID nebo jedinečného jména.
- **Celý text hlášky.** Prvek s rolí `alert` obsahuje text chyby, větu o telefonu a telefon majitelky: `texts.errors.PHONE_LIMIT` + „ “ + `texts.booking.errorContact` + „: “ + telefon (`app_src/src/app/booking-form.tsx:62-64`). Test porovná celý text prvku, ne jeho část. Text se skládá v `data/` (`errorAlertText`; kód `PHONE_LIMIT` tam chybí, viz Pro buildera) z hodnoty telefonu, kterou vrací fixtura `testContact` (`current()`), ne z textu zapsaného v testu.
- **Co dokazuje odmítnutí a uložení.** Odmítnutí dokazují dvě věci dohromady: odpověď s kódem `PHONE_LIMIT` (a hláška) a databáze, ve které není žádná rezervace s jedinečným jménem klienta z tohoto pokusu. Uložení dokazuje řádek v databázi (stav, telefon v uloženém tvaru, den a čas v pražském čase), ne zelená hláška.
- **Jak se dokládá, že termín byl volný.** Odmítnutí kódem `PHONE_LIMIT` by mohlo mít jinou příčinu, a proto každý test case s odmítnutím uvádí, kterým ze tří způsobů se dokládá volný čas (písmeno je v textu test casu): (a) **protějšek**: tentýž čas, služba a místo se pošlou z nové nabídky s jiným telefonem Q (a jiným jedinečným jménem, aby šly pokusy v databázi rozlišit) a rezervace se uloží a řádek v databázi se shoduje s časem, místem a telefonem Q; (b) **uvolnění limitu**: tentýž čas a tentýž telefon projdou poté, co se limit uvolní (zrušením rezervace nebo posunem hodin serveru, TC-06-05 až TC-06-07); (c) **pořadí kontrol v kódu**: kontrola času běží před limitem (`api.ts:189-194`), takže kód `PHONE_LIMIT` sám znamená, že čas prošel (jediný způsob, kdy se (a) nehodí, jsou souběžné kopie s vlastními časy, TC-06-11; tam se navíc čas dokládá řádkem uložené kopie). Test case smí použít (c) samostatně jen tam, kde je to řečeno.
- **Odmítnutí limitem odčerpá řešení ALTCHA.** Kontrola limitu běží po ověření ALTCHA a odpověď není výjimka (transakce skončí návratovou hodnotou, ne chybou), takže se řešení uloží jako použité (`app_src/src/modules/protection/api.ts:73-81`, `bookings/api.ts:178-194`; stejné zjištění jako v US-02 dávce 2, TC-02-47). Další odeslání po odmítnutí proto test dělá z nové nabídky (nové otevření úvodní stránky, výběr místa, služby a dne), ne z téhož formuláře.
- **Adresa klienta a limit z IP (TK-03, mimo rozsah).** Server odmítne odeslání kódem `IP_LIMIT`, když z jedné adresy bylo za hodinu uloženo 10 rezervací (`app_src/src/modules/protection/api.ts:78-79`; počítají se uložené, `:83-85`), a tato kontrola běží před limitem na telefon. Každý test proto posílá vlastní adresu v hlavičce `x-forwarded-for` (fixtura `extraHTTPHeaders`) a uloží z ní méně než 10 rezervací. Souběhové testy (TC-06-11, TC-06-12) mají vlastní adresu pro každé kolo, obě kopie téhož kola mají tutéž adresu. Žádná odpověď žádného test casu nenese `IP_LIMIT`.
- **Odpověď kopie požadavku.** U kopií poslaných mimo prohlížeč (TC-06-11, TC-06-12) je odpověď, která není HTTP 200, pádem testu, ne `BLOKOVÁNO`. Stejně je pádem odpověď s HTTP 200, která nenese ani stav `saved`, ani `error` (tvar ověřilo vzorové uložení v TC-06-11 a TC-06-12, jako v TK-04 a v `docs/decisions.md`, Souběh v testech); to platí i při překročení časových pojistek. `BLOKOVÁNO` je jen to, že se požadavek v prohlížeči nepodařilo zachytit nebo nemá očekávané hlavičky a tělo (`CapturedSubmission.of`), a nesplněná podmínka přípravy (rozvrh, limit, pojistka hodin); vada aplikace (rozbitý tvar odpovědi, chybějící vrácené hodnoty) je vždy pád.
- **Úklid.** Každý test po sobě uklidí rezervace (podle jmen), službu a vrátí hodiny serveru a kontaktní telefon; po testu nezůstává řádek s telefonem P. Vedlejší zápisy, které `bookings` nepokrývá, uklidí test jako v TK-04 (Úklid): řádky `audit_log` podle `entity_id` svých rezervací, záznamy `booking_submissions` podle adresy testu a výzvy v `altcha_used_challenges` podle `nonce`; v ověřeních hledá jen své řádky (podle ID, jmen, adresy a identifikátorů výzev), ne absolutní počty, protože databáze je společná pro celý běh.

## TC-06-01: Třetí rezervace na telefon se dvěma čekajícími rezervacemi neprojde

- **AK:** US-06/AK1
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi dvě budoucí čekající rezervace s telefonem P ve dni D, 9:00–10:00 a 10:00–11:00 (jiná jedinečná jména, vlastní služba); den D má dál volné časy od 11:00. Kontrolní telefon Q. Volný čas se dokládá způsobem (a) a (c).
- **Kroky:**
  1. Test ověří v databázi, že telefon P má právě dvě budoucí čekající rezervace a že limit je 2.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas „T“ a zapamatuje si ho.
  4. Klient vyplní nové jedinečné jméno a telefon P a klikne na „Odeslat rezervaci“; test zachytí požadavek a jeho odpověď.
  5. Test se podívá do databáze na rezervace podle jména klienta a podle telefonu P.
  6. Klient otevře novou nabídku, zvolí stejné místo, službu a den D a čas T, vyplní jiné jedinečné jméno a telefon Q a odešle formulář; test zachytí odpověď.
  7. Test se podívá do databáze na rezervace podle obou jmen.
- **Očekávaný výsledek:** Třetí rezervace na telefon P neprojde (AK1). Čas T je volný, takže se stejným časem a jiným telefonem rezervace projde.
- **Důkaz:** po kroku 4 odpověď se stavem `error` a kódem `PHONE_LIMIT`, prvek s rolí `alert` s celým textem hlášky, potvrzení na stránce není; po kroku 5 v tabulce `bookings` právě dvě rezervace s telefonem P (obě připravené testem, `pending`) a žádný řádek s jménem klienta; po kroku 6 odpověď se stavem `saved` (způsob (a)); po kroku 7 právě 1 řádek se jménem z kroku 6, telefon Q, `status = 'pending'`, začátek ve dni D v čase T

## TC-06-02: Třetí rezervace na telefon s čekající a potvrzenou rezervací neprojde

- **AK:** US-06/AK1
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-06-01, ale první předem uložená rezervace (9:00–10:00) je čekající a druhá (10:00–11:00) potvrzená (`confirmed`). Spolu s TC-06-01 dokládá, že se počítají oba stavy: čekající i potvrzená. Volný čas se dokládá způsobem (a).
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
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi žádná rezervace s telefonem P. Všechny rezervace vznikají odesláním formuláře (jedinečná jména, telefon P zadaný jako `NNN NNN NNN`), každá z nové nabídky na den D s prvním nabízeným časem (po každém uložení se nabídka zkrátí). Volný čas třetího pokusu se dokládá způsobem (a).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  2. Test se podívá do databáze na rezervace s telefonem P.
  3. Klient otevře novou nabídku, vybere první nabízený čas, vyplní jméno 2 a telefon P a odešle formulář; test zachytí odpověď.
  4. Test se podívá do databáze na rezervace s telefonem P.
  5. Klient otevře novou nabídku, vybere první nabízený čas „T3“, vyplní jméno 3 a telefon P a odešle formulář; test zachytí odpověď.
  6. Test se podívá do databáze na rezervace s telefonem P a na rezervace podle jména 3 (bez ohledu na telefon).
  7. Klient otevře novou nabídku, vybere týž čas T3, vyplní jméno 4 a telefon Q a odešle formulář; test zachytí odpověď.
  8. Test se podívá do databáze na rezervace podle jména 4.
- **Očekávaný výsledek:** První a druhá rezervace na telefon P se uloží (do limitu 2 se vejdou), třetí neprojde (AK1). Hranice je přesně mezi druhou a třetí. Čas T3 je volný, takže ho jiný telefon obsadí.
- **Důkaz:** odpověď po kroku 1 a 3 `saved`; po kroku 2 právě 1 řádek a po kroku 4 právě 2 řádky s telefonem P (`pending`, jména 1 a 2, různé časy); po kroku 5 odpověď `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky, potvrzení není; po kroku 6 stále právě 2 řádky s telefonem P a žádný řádek se jménem 3 pod žádným telefonem; po kroku 7 odpověď `saved` a po kroku 8 řádek se jménem 4, telefon Q, čas T3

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
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi dvě budoucí čekající rezervace s telefonem P ve dni D, 9:00–10:00 a 10:00–11:00. Zrušení majitelkou provede test přímo v databázi (`cancelByOwner`) jako přípravu; zkoušené chování je limit, ne zrušení (to je US-10). Volný čas se dokládá způsobem (b): tentýž čas T a tentýž telefon P projdou po zrušení.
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
- **Předpoklady:** limit 2, dny D a E; v databázi dvě čekající rezervace s telefonem P: „A“ ve dni D 9:00–10:00 a „B“ ve dni E 9:00–10:00 (jiná jedinečná jména, vlastní služba). Pro oba pokusy se klient rezervuje na den E (první nabízený čas je 10:00, rezervace B končí v 10:00 a pauza u nás je 0). Hodiny serveru nastaví test fixturou: nejdřív D 8:59 (A začne za minutu, je budoucí; pojistka hodin podle Společných zásad), potom D 9:01 (A už minutu probíhá). Den E je v obou případech nabízený (nejdřív zítřek před uzávěrkou, jinak další dny). Volný čas se dokládá způsobem (b): tentýž čas T a tentýž telefon P projdou po posunu hodin.
- **Kroky:**
  1. Test si poznamená skutečný čas a nastaví hodiny serveru na D 8:59 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den E a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas „T“, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  4. Test ověří podle Společných zásad (Pojistka hodin): tvar odpovědi z kroku 3 (jinak pád), pak že od kroku 1 uplynulo méně než 50 sekund (jinak `BLOKOVÁNO`), a teprve potom vyhodnotí důkaz kroku 3.
  5. Test nastaví hodiny serveru na D 9:01.
  6. Klient otevře novou nabídku, zvolí „U nás“, svou službu a den E, vybere týž čas T, vyplní jméno 2 a telefon P a odešle formulář; test zachytí odpověď.
  7. Test se podívá do databáze na rezervace podle jmen klienta a podle telefonu P.
- **Očekávaný výsledek:** Dokud A začíná v budoucnu, počítá se (A i B) a rezervace neprojde. Když A už probíhá (začátek je dřív než okamžik odeslání), nepočítá se a rezervace projde, protože do limitu se počítá jen B (AK3).
- **Důkaz:** odpověď po kroku 3 `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky, žádný řádek se jménem 1; odpověď po kroku 6 `saved`; v databázi řádek se jménem 2 (`pending`, den E, čas T), řádky A a B beze změny; hodiny serveru jsou po testu zpět (fixtura)

## TC-06-07: Rezervace, která už skončila, se do limitu nepočítá

- **AK:** US-06/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-06-06 (stejné rezervace A a B, stejný klient a den E, pojistka hodin pro první nastavení D 8:59), jen A je potvrzená (`confirmed`, B zůstává čekající; AK3 platí pro oba stavy) a druhé nastavení hodin je D 10:01, tedy A skončila před minutou (končila v 10:00). Volný čas se dokládá způsobem (b).
- **Kroky:**
  1. Test si poznamená skutečný čas a nastaví hodiny serveru na D 8:59 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den E a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas „T“, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  4. Test ověří podle Společných zásad (Pojistka hodin): tvar odpovědi z kroku 3 (jinak pád), pak že od kroku 1 uplynulo méně než 50 sekund (jinak `BLOKOVÁNO`), a teprve potom vyhodnotí důkaz kroku 3.
  5. Test nastaví hodiny serveru na D 10:01.
  6. Klient otevře novou nabídku, zvolí „U nás“, svou službu a den E, vybere týž čas T, vyplní jméno 2 a telefon P a odešle formulář; test zachytí odpověď.
  7. Test se podívá do databáze na rezervace podle jmen klienta a podle telefonu P.
- **Očekávaný výsledek:** Před začátkem A se počítá a rezervace neprojde; po skončení A se nepočítá a rezervace projde (AK3).
- **Důkaz:** odpověď po kroku 3 `error` s kódem `PHONE_LIMIT`, žádný řádek se jménem 1; odpověď po kroku 6 `saved`; v databázi řádek se jménem 2 (`pending`, den E, čas T); hodiny serveru jsou po testu zpět

## TC-06-08: Telefon s +420 a mezerami se počítá společně s uloženým telefonem

- **AK:** US-06/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi dvě budoucí čekající rezervace s telefonem P v uloženém tvaru `NNN NNN NNN` (jedinečné číslo pro běh; v AK je to `777 123 456`) ve dni D, 9:00–10:00 a 10:00–11:00. Klient zadá totéž číslo ve tvaru `+420 NNN NNN NNN`. Kontrolní číslo Q je totéž číslo se změněnou poslední číslicí, také ve tvaru `+420 NNN NNN NNN`. Volný čas se dokládá způsobem (a).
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
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi žádná rezervace s číslem P. Obě první rezervace vznikají odesláním formuláře: jméno 1 s telefonem `NNNNNNNNN` (bez mezer) a jméno 2 s telefonem `+420NNNNNNNNN`; třetí s telefonem `NNN NNN NNN`. Doplňuje TC-06-08, kde jsou předem uložené rezervace v uloženém tvaru: tady se ověří, že se různé zápisy převedou na stejný tvar i při ukládání. Volný čas třetího pokusu se dokládá způsobem (a).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas, vyplní jméno 1 a telefon `NNNNNNNNN` a odešle formulář; test zachytí odpověď.
  2. Klient otevře novou nabídku, vybere první nabízený čas, vyplní jméno 2 a telefon `+420NNNNNNNNN` a odešle formulář; test zachytí odpověď.
  3. Test se podívá do databáze na rezervace s telefonem P v uloženém tvaru.
  4. Klient otevře novou nabídku, vybere první nabízený čas „T3“, vyplní jméno 3 a telefon `NNN NNN NNN` a odešle formulář; test zachytí odpověď.
  5. Test se podívá do databáze na rezervace podle jména 3.
  6. Klient otevře novou nabídku, vybere týž čas T3, vyplní jméno 4 a telefon Q a odešle formulář; test zachytí odpověď.
  7. Test se podívá do databáze na rezervace podle jména 4.
- **Očekávaný výsledek:** První dvě rezervace se uloží s telefonem v jednotném tvaru a počítají se společně; třetí neprojde, ať je číslo zapsané jakkoli (AK4). Čas T3 je volný, takže ho jiný telefon obsadí.
- **Důkaz:** odpovědi po kroku 1 a 2 `saved`; po kroku 3 právě 2 řádky s `customer_phone` = P v tvaru `NNN NNN NNN`; po kroku 4 odpověď `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky; po kroku 5 žádný řádek se jménem 3; po kroku 6 odpověď `saved` a po kroku 7 řádek se jménem 4, telefon Q, čas T3

## TC-06-10: Všechny další zápisy téhož čísla se počítají jako stejné číslo

- **AK:** US-06/AK4
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-06-08 (dvě předem uložené čekající rezervace s telefonem P ve dni D, limit 2, hodiny serveru dnešek 12:00). Klient zkouší všech zbývajících osm zápisů téhož čísla (po sobě, každý z nové nabídky). Výraz `contracts.ts:8` (štítek `kód`: AK4 uvádí jen příklad) připouští dvanáct zápisů: předvolba žádná, `+420` nebo `+420 ` krát mezera nebo žádná po 3. číslici krát mezera nebo žádná po 6. číslici. Čtyři už zkouší TC-06-08 (`+420 NNN NNN NNN`) a TC-06-09 (`NNNNNNNNN`, `+420NNNNNNNNN`, `NNN NNN NNN`); zde zbývá `NNN NNNNNN`, `NNNNNN NNN`, `+420NNN NNNNNN`, `+420NNNNNN NNN`, `+420NNN NNN NNN`, `+420 NNNNNNNNN`, `+420 NNN NNNNNN` a `+420 NNNNNN NNN` (`OTHER_ACCEPTED_PHONE_SPELLINGS`, `support/phones.ts`, builder doplní úplný seznam podle výrazu). Volný čas se dokládá způsobem (a): kontrolní číslo Q (poslední číslice jiná) v zápisu `NNNNNNNNN`, tentýž čas.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a vybere první nabízený čas „T“.
  2. Klient vyplní jméno a první zápis čísla P a odešle formulář; test zachytí odpověď.
  3. Klient otevře novou nabídku, vybere týž čas T a zopakuje krok 2 s každým dalším ze zbývajících zápisů (vždy nové jedinečné jméno). Novou nabídku smí test otevřít přímo adresou `/?misto=studio&sluzba=<id služby>&den=<D>` (místo, služba a den jdou v adrese, `app_src/src/app/booking-section.tsx:22-29`), aby se devět odeslání vešlo do časového limitu testu.
  4. Test se podívá do databáze na rezervace podle jmen z kroků 2 a 3.
  5. Klient otevře novou nabídku, vybere týž čas T, vyplní jméno a telefon Q a odešle formulář; test zachytí odpověď.
  6. Test se podívá do databáze na rezervace podle jména z kroku 5.
- **Očekávaný výsledek:** Každý z osmi zápisů je stejné číslo jako P, takže se počítá s oběma předem uloženými rezervacemi a rezervace neprojde (AK4). Jiné číslo projde.
- **Důkaz:** pro každý z osmi zápisů odpověď `error` s kódem `PHONE_LIMIT` a `alert` s celým textem hlášky (odpověď `INVALID_PHONE` je pád: zápis výraz připouští); po kroku 4 žádný řádek s jedním z těchto osmi jmen pod žádným telefonem; po kroku 5 odpověď `saved` a po kroku 6 řádek s telefonem Q v uloženém tvaru, `pending`, čas T

## TC-06-11: Dvě současná odeslání na telefon s jedním volným místem uloží právě jedno

- **AK:** US-06/AK5
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** postup „Souběžné odeslání: jak vznikne a jak test pozná, že souběh nastal“ ze Společných zásad dávky `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md` (zdroj požadavků zachycený a v prohlížeči zrušený, kopie přes `support/replay.ts`, zámek `pg_advisory_xact_lock(4210001)` držený testem, čekání v `pg_locks` na aspoň dvě čekající žádosti, jinak pád testu „aplikace nečeká na zámek zápisů“, protože zámek drží sám test; zámek drží vlastní spojení testu, ne spojení z poolu aplikace, takže obě čekající transakce serveru mají každá své; úklid při pádu (`finally`, `Promise.allSettled` všech kopií před obnovou fixtur) a odpověď, která přijde ještě před uvolněním zámku (např. `INVALID_*`, `FOREIGN_REQUEST`, `BOT_CHECK_*` nebo HTTP 500 před zámkem), je pád testu s kódem té odpovědi, ne s hláškou o zámku, vše podle TK-04; builder to staví jednou pro obě dávky). Hodiny serveru dnešek 12:00 před první akcí, která volá server (i výzva ALTCHA); limit 2; dny D a E. Kol je 3: souběh vynucuje zámek a spolehlivě nastane v každém kole. Která z kopií uspěje, test nezná předem, zaznamená ji a posuzuje výsledek vůči oběma možnostem; PostgreSQL pořadí čekajících nezaručuje (TK-04), takže test nevyžaduje, aby se vystřídala obě pořadí, a více kol to jen nechává pozorovat. V každém kole: nový telefon P, předem uložená jedna čekající rezervace s tímto P ve dni D (jedno místo z limitu 2 je obsazené, jedno zbývá), dvě kopie požadavku s týmž P a s různými volnými časy ve dni E (`09:00` a `11:00`, zápis s dvěma číslicemi hodiny podle `contracts.ts:18`; oba volné a nepřekrývající se, takže odmítnutí obsazeným časem je vyloučeno), každá s vlastním jedinečným jménem a novým `formToken`. **Adresa:** každé kolo má vlastní jedinečnou adresu v `x-forwarded-for` (jiná než ostatní kola a než adresa původního odeslání z prohlížeče), obě kopie téhož kola mají tutéž; uložených rezervací z jedné adresy je tak nejvýš 1 (limit 10 za hodinu se nedosáhne). **ALTCHA:** dvě kopie mají dvě různá nespotřebovaná řešení spočítaná v Node předem (`support/altcha.ts`); server je eviduje podle identifikátoru výzvy (nonce) a platnost kontroluje znovu pod zámkem podle `Date.now()` serveru (`app_src/src/modules/protection/api.ts:76`; hodiny serveru `serverClock` posouvají i `Date.now()`, `scripts/app-clock/preload.mjs`), proto se výzvy berou ze serveru až po nastavení hodin, test před odesláním ověří, že oba identifikátory výzev se liší, a po odpovědích, že žádná nenese `BOT_CHECK_USED` ani `BOT_CHECK_FAILED`. Volný čas obou kopií se dokládá způsobem (c) a řádkem uložené kopie. **Vzorové uložení** (jako TK-04, Společné zásady): po zachycení pošle test bez zámku kopii požadavku s vlastním jménem, kontrolním telefonem Q, vlastním řešením ALTCHA a časem `15:00` dne E (od časů `09:00` a `11:00` je daleko, pauza u nás je 0; stejná služba a místo); ověří HTTP 200, `"status":"saved"` a hodnoty shrnutí a řádek uklidí. Teprve potom se tvar odpovědí používá k verdiktům; když vzorové uložení neprojde, je to pád.
- **Kroky:**
  1. Test nastaví hodiny serveru na dnešek 12:00, ověří limit 2 a připraví službu.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den E, klikne na „Zobrazit volné časy“, vybere `09:00`, vyplní jméno a telefon a klikne na „Odeslat rezervaci“; test odeslání zachytí a zruší (nic se neuloží).
  3. Test pošle vzorové uložení (Předpoklady): kopii na `15:00` dne E s telefonem Q, a ověří HTTP 200, `saved` a hodnoty shrnutí.
  4. Test pro kolo vybere nový telefon P, novou adresu pro `x-forwarded-for` a zapíše předem uloženou čekající rezervaci s telefonem P ve dni D.
  5. Test spočítá dvě různá řešení ALTCHA, ověří různé identifikátory výzev a vyrobí dvě kopie požadavku (jména K1 a K2, telefon P, časy `09:00` a `11:00` dne E, různé `formToken`).
  6. Test otevře transakci a získá zámek zápisů rezervací.
  7. Test odešle obě kopie najednou a na odpovědi zatím nečeká.
  8. Test počká, až na zámku čekají aspoň dvě transakce serveru (důkaz souběhu).
  9. Test transakci zruší, zámek se uvolní, a přečte obě odpovědi.
  10. Test se podívá do databáze na rezervace s telefonem P a podle jmen K1 a K2 (bez ohledu na telefon).
  11. Test rezervace kola uklidí a zopakuje kroky 4 až 10 (celkem 3 kola).
- **Očekávaný výsledek:** V každém kole se uloží právě jedna z obou rezervací a druhá je odmítnuta; jediný důvod odmítnutí je limit na telefon, ne obsazený čas (AK5). Která z kopií uspěje, není dané: obě pořadí jsou přípustná.
- **Důkaz:** krok 3: vzorové uložení `saved`; krok 8: aspoň dvě neudělené žádosti o zámek v `pg_locks`, jinak pád testu podle TK-04 (odpověď před uvolněním zámku je pád s jejím kódem); krok 9: každá odpověď se posoudí proti vlastnímu požadavku (jméno, čas a `formToken` kopie): obě HTTP 200, právě jedna se stavem `saved` a hodnotami shrnutí svého požadavku, druhá se stavem `error` a kódem `PHONE_LIMIT` (ne `SLOT_TAKEN`) a žádná nenese `IP_LIMIT`, `BOT_CHECK_USED` ani `BOT_CHECK_FAILED`; `alert` ani potvrzení se nedokládají (kopie se v prohlížeči nevykreslí); krok 10: s telefonem P právě dvě nezrušené rezervace (jedna z přípravy, jedna uložená, její jméno, telefon P a čas se shodují s uloženou kopií), žádný řádek se jménem odmítnuté kopie pod žádným telefonem

## TC-06-12: Dvě současná odeslání na telefon s dvěma volnými místy uloží obě

- **AK:** US-06/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** jako TC-06-11 (stejný postup souběhu včetně vzorového uložení, hodiny, adresa vlastní pro každé kolo, různá řešení ALTCHA s různými identifikátory výzev, pád při odpovědi před uvolněním zámku a úklid při pádu), ale v kolech je telefon P bez rezervace (do limitu 2 zbývají dvě místa) a kol jsou 2. Protějšek TC-06-11: dokazuje, že souběh sám rezervaci neodmítá a že v TC-06-11 odmítl druhou rezervaci právě limit.
- **Kroky:**
  1. Test nastaví hodiny serveru na dnešek 12:00, ověří limit 2 a připraví službu.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den E, klikne na „Zobrazit volné časy“, vybere `09:00`, vyplní jméno a telefon a klikne na „Odeslat rezervaci“; test odeslání zachytí a zruší.
  3. Test pošle vzorové uložení (jako v TC-06-11, `15:00` dne E, telefon Q) a ověří HTTP 200, `saved` a hodnoty shrnutí.
  4. Test pro kolo vybere nový telefon P bez rezervace a novou adresu pro `x-forwarded-for`.
  5. Test spočítá dvě různá řešení ALTCHA, ověří různé identifikátory výzev a vyrobí dvě kopie (jména K1 a K2, telefon P, časy `09:00` a `11:00` dne E, různé `formToken`).
  6. Test otevře transakci a získá zámek zápisů rezervací.
  7. Test odešle obě kopie najednou a na odpovědi zatím nečeká.
  8. Test počká, až na zámku čekají aspoň dvě transakce serveru.
  9. Test transakci zruší a přečte obě odpovědi.
  10. Test se podívá do databáze na rezervace s telefonem P a podle jmen K1 a K2.
  11. Test rezervace kola uklidí a zopakuje kroky 4 až 10 (celkem 2 kola).
- **Očekávaný výsledek:** Obě rezervace se uloží, protože se do limitu 2 vejdou (AK5 mluví o souběhu jen tehdy, když zbývá místo pro jednu).
- **Důkaz:** krok 3: vzorové uložení `saved`; krok 8: aspoň dvě neudělené žádosti o zámek, jinak pád testu podle TK-04; krok 9: každá odpověď se posoudí proti vlastnímu požadavku: obě HTTP 200 se stavem `saved` a hodnotami shrnutí svého požadavku, žádná nenese `IP_LIMIT`, `BOT_CHECK_USED` ani `BOT_CHECK_FAILED` (`alert` se nedokládá, kopie se nevykreslí); krok 10: s telefonem P v databázi právě dva řádky `pending` se jmény K1 a K2 a s časy obou kopií

## TC-06-13: Rezervace zapsané majitelkou se do limitu nepočítají

- **AK:** US-06/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi dvě budoucí potvrzené rezervace s telefonem P zapsané majitelkou (`source = 'owner'`, `status = 'confirmed'`) ve dni D, 9:00–10:00 a 10:00–11:00. Zápis přes formulář majitelky je zkoušen v US-12; zde je jen příprava přímo v databázi (pomocník s `source` zatím chybí, viz Pro buildera). Klient pak sám vytvoří dvě rezervace z formuláře a třetí neprojde. Volný čas třetího pokusu se dokládá způsobem (a).
- **Kroky:**
  1. Test ověří v databázi, že telefon P má dvě rezervace se `source = 'owner'`.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  3. Klient otevře novou nabídku, vybere první nabízený čas, vyplní jméno 2 a telefon P a odešle formulář; test zachytí odpověď.
  4. Klient otevře novou nabídku, vybere první nabízený čas „T3“, vyplní jméno 3 a telefon P a odešle formulář; test zachytí odpověď.
  5. Test se podívá do databáze na rezervace s telefonem P a na rezervace podle jména 3 (bez ohledu na telefon).
  6. Klient otevře novou nabídku, vybere týž čas T3, vyplní jméno 4 a telefon Q a odešle formulář; test zachytí odpověď.
  7. Test se podívá do databáze na rezervace podle jména 4.
- **Očekávaný výsledek:** Rezervace majitelky se do limitu nepočítají, takže klient přes web rezervuje dvakrát (AK6); třetí rezervace už limit zastaví, takže je vidět, že se počítaly jen dvě webové. Čas T3 je volný, takže ho jiný telefon obsadí.
- **Důkaz:** odpovědi po kroku 2 a 3 `saved`, po kroku 4 `error` s kódem `PHONE_LIMIT` a `alert` s celým textem hlášky; po kroku 5 s telefonem P v databázi dva řádky se `source = 'owner'` (beze změny), dva se `source = 'web'` (jména 1 a 2, `pending`) a žádný řádek se jménem 3 pod žádným telefonem; po kroku 6 odpověď `saved` a po kroku 7 řádek se jménem 4, telefon Q, `pending`, čas T3

## TC-06-14: Rezervace majitelky se do limitu nepočítají ani po její úpravě

- **AK:** US-06/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi dvě potvrzené rezervace majitelky (`source = 'owner'`) ve dni D: „R1“ s telefonem P (9:00–10:00) a „R2“ s kontrolním telefonem Q (10:00–11:00); test si poznamená jejich ID. Majitelka je přihlášená heslem běhu (`ownerPassword`). Úpravu dělá test přes rozhraní majitelky (úprava rezervace, M-3): R1 změní poznámku, u R2 změní telefon z Q na P. Do rozhraní majitelky se zde jen vstupuje kvůli přípravě; zkoušené chování je limit u klienta. Že po úpravě mají obě rezervace stále `source = 'owner'`, test zjišťuje z databáze (`repository.ts:78` to říká v komentáři, kód ale není důkaz). Volný čas třetího pokusu se dokládá způsobem (a).
- **Kroky:**
  1. Majitelka se přihlásí, otevře detail R1, změní poznámku a uloží; test zachytí odpověď akce (stav `saved`, ne upozornění ani chyba).
  2. Majitelka otevře detail R2, změní telefon na P a uloží; test zachytí odpověď akce (stav `saved`, ne upozornění ani chyba).
  3. Test se podívá do databáze na řádky R1 a R2 podle jejich ID (čte i sloupec `source`).
  4. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  5. Klient otevře novou nabídku, vybere první nabízený čas, vyplní jméno 2 a telefon P a odešle formulář; test zachytí odpověď.
  6. Klient otevře novou nabídku, vybere první nabízený čas „T3“, vyplní jméno 3 a telefon P a odešle formulář; test zachytí odpověď.
  7. Test se podívá do databáze na rezervace s telefonem P a na rezervace podle jména 3 (bez ohledu na telefon).
  8. Klient otevře novou nabídku, vybere týž čas T3, vyplní jméno 4 a telefon Q a odešle formulář; test zachytí odpověď.
  9. Test se podívá do databáze na rezervace podle jména 4.
- **Očekávaný výsledek:** Upravené rezervace majitelky se do limitu dál nepočítají (AK6): klient rezervuje dvakrát, třetí rezervace neprojde. Čas T3 je volný, takže ho jiný telefon obsadí.
- **Důkaz:** odpovědi po kroku 1 a 2 `saved` (administrační akce shrnutí nenese, uložení dokládá databáze); po kroku 3 řádek R1 s upravenou poznámkou a `source = 'owner'` a řádek R2 s telefonem P a `source = 'owner'` (čteno podle ID, změněná pole podle ID); odpovědi po kroku 4 a 5 `saved`, po kroku 6 `error` s kódem `PHONE_LIMIT`; po kroku 7 s telefonem P dva řádky `owner` (R1, R2), dva `web` a žádný řádek se jménem 3 pod žádným telefonem; po kroku 8 odpověď `saved` a po kroku 9 řádek se jménem 4, telefon Q, `pending`, čas T3

## TC-06-15: Hláška o limitu neprozradí jméno, čas ani službu jiných rezervací na číslo

- **AK:** US-06/AK7
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00. V databázi dvě cizí budoucí rezervace s telefonem P ve dni D: čekající 11:10–12:10 „u klienta doma“ s platnou adresou a potvrzená 13:25–14:25 „u nás“ bez adresy (databáze ji u „u nás“ nedovolí, `0010_phase5-location-address-phone.sql:15`), každá s jedinečným jménem „QA Cizi jmeno …“, poznámkou a s neaktivní službou s jedinečným názvem „QA Cizi sluzba …“ (neaktivní služba se v nabídce neukáže, takže její název na stránce být nemůže). Údaje jsou jen z ASCII znaků bez znaků, které HTML a JSON přepisují, a časy jsou mimo mřížku 30 minut (podle Společných zásad US-02 dávky 2, `docs/test-cases/US-02-pracovni-doba-a-soukromi.md`; stejný prohledávač `support/exposure.ts`). Telefon P jako hodnotu cizích rezervací nehledáme: klient ho sám zadal a odpověď serverové akce ho vrací. Volný čas se dokládá způsobem (a).
- **Kroky:**
  1. Test přečte obě cizí rezervace z databáze a ověří, že skutečně uložené hodnoty (jméno, poznámka, adresa nebo její nepřítomnost, název služby, začátek a konec v pražském čase, stav) se rovnají tomu, co připravil; tyto přečtené hodnoty jsou kontrolní hodnoty hledání.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, klikne na „Zobrazit volné časy“ a vybere první nabízený čas „T“.
  3. Klient vyplní nové jedinečné jméno a telefon P a klikne na „Odeslat rezervaci“; test zachytí požadavek a přečte odpověď serverové akce.
  4. Test přečte celý text prvku s rolí `alert` a obsah stránky po vykreslení (`page.content()`).
  5. Test prohledá text hlášky, vykreslenou stránku a odpověď serverové akce na neprázdné jedinečné hodnoty: jména obou cizích rezervací, názvy obou služeb, poznámky, adresu domácí rezervace a oba časy každé cizí rezervace (začátek i konec) ve všech zápisech podle Společných zásad US-02 dávky 2. Stav a nepřítomnost adresy u rezervace „u nás“ se nehledají (prázdná adresa se klientovi legitimně vrací), slouží jen ke kontrole přípravy v kroku 1.
  6. Test se podívá do databáze na rezervace podle jména klienta.
  7. Klient otevře novou nabídku, vybere týž čas T, vyplní nové jedinečné jméno a telefon Q a odešle formulář; test zachytí odpověď.
  8. Test se podívá do databáze na rezervace podle jména z kroku 7.
- **Očekávaný výsledek:** Rezervace neprojde (AK1) a hláška ani nic dalšího, co klient po odmítnutí dostal, neobsahuje jméno, čas ani službu (ani poznámku nebo adresu) jiných rezervací na toto číslo (AK7). Hláška říká jen to, že na číslo už další termín přes web nejde. Čas T je volný, takže ho jiný telefon obsadí.
- **Důkaz:** odpověď `error` s kódem `PHONE_LIMIT`; text prvku `alert` je celý text podle Společných zásad; 0 shod všech neprázdných cizích hodnot (z kroku 1 podle kroku 5) v textu hlášky, ve vykreslené stránce a v odpovědi serverové akce; kontrolní větev hledání: v odpovědi se najde jméno klienta (vrací ho sama akce, `actions.ts:34, 58`) a ve vykreslené stránce název služby klienta; když se nenajdou, je to pád (vada tvaru odpovědi nebo stránky, ne chybějící prostředí; hledání by nic nedokazovalo); v tabulce `bookings` žádný řádek se jménem klienta; po kroku 7 odpověď `saved` a po kroku 8 řádek se jménem z kroku 7, telefon Q, `pending`, čas T

## TC-06-16: Hláška o limitu obsahuje kontaktní telefon majitelky

- **AK:** US-06/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; dvě budoucí čekající rezervace s telefonem P ve dni D (9:00–10:00, 10:00–11:00). Test si před během uloží původní kontaktní telefon z tabulky `contact` (řádek `id = 1`), nastaví vlastní platnou hodnotu z `data/` odlišnou od výchozí z migrace (např. `+420 602 111 222`) a po testu původní vrátí, i při pádu (`testContact`, jako TC-05-16). Kód: `app_src/src/app/booking-form.tsx:63` (štítek `kód` u AK8). Volný čas se dokládá způsobem (a).
- **Kroky:**
  1. Test zapíše vlastní kontaktní telefon do tabulky `contact`.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a vybere první nabízený čas „T“.
  3. Klient vyplní nové jedinečné jméno a telefon P a odešle formulář; test zachytí odpověď.
  4. Test přečte celý text prvku s rolí `alert` a jeho odkaz.
  5. Test se podívá do databáze na rezervaci podle jména klienta.
  6. Klient otevře novou nabídku, vybere týž čas T, vyplní jiné jedinečné jméno a telefon Q a odešle formulář; test zachytí odpověď.
  7. Test se podívá do databáze na rezervace podle jména z kroku 6.
- **Očekávaný výsledek:** Hláška o limitu obsahuje kontaktní telefon majitelky z jejího nastavení, tedy hodnotu, kterou test zapsal (AK8). Výchozí telefon z migrace se v hlášce neukáže. Čas T je volný, takže ho jiný telefon obsadí.
- **Důkaz:** odpověď `error` s kódem `PHONE_LIMIT`; celý text prvku `alert` se rovná textu složenému podle Společných zásad z hodnoty `contact.phone` (dotaz v testu); v něm odkaz s textem rovným této hodnotě a cílem `tel:` s tímto telefonem bez mezer; text odkazu se nerovná výchozímu telefonu z migrace; v tabulce `bookings` není řádek s jménem klienta (pod žádným telefonem); po kroku 6 odpověď `saved` a po kroku 7 řádek se jménem z kroku 6, telefon Q, `pending`, čas T

## TC-06-17: Limit se počítá společně pro obě místa

- **AK:** US-06/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, dny D a E, hodiny serveru dnešek 12:00; v databázi dvě budoucí čekající rezervace s telefonem P: jedna „u nás“ ve dni D 9:00–10:00 bez adresy, jedna „u klienta doma“ ve dni E 11:00–12:00 s platnou adresou. Každé místo se zkouší na jiném dni, aby kontrolní rezervace telefonu Q z jednoho místa neobsadila čas ani pauzu druhého (ve stejném dni by pauza 30 minut u klienta posunula první volný čas obou míst na 12:30 a kontrola Q u druhého místa by narazila na rezervaci Q z prvního). První nabízený čas je ve dni D „u nás“ 10:00 (pauza u nás je 0) a ve dni E „u klienta“ 9:00 (konec 10:00 + pauza 30 minut = 10:30, rezervace začíná v 11:00). Kód počítá řádky bez ohledu na místo (`repository.ts:85`); AK1 mluví o rezervacích „na stejný telefon“ a místo nezmiňuje. Klient zkouší obě místa po sobě, každé z nové nabídky. Volný čas se dokládá způsobem (a): u každého místa se stejný čas pošle s telefonem Q.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas „T1“, vyplní jméno 1 a telefon P a odešle formulář; test zachytí odpověď.
  2. Klient otevře novou nabídku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a den E, vybere první nabízený čas „T2“, vyplní jméno 2, telefon P a platnou adresu a odešle formulář; test zachytí odpověď.
  3. Test se podívá do databáze na rezervace podle obou jmen (bez ohledu na telefon) a podle telefonu P.
  4. Klient otevře novou nabídku „U nás“, den D, vybere čas T1, vyplní jméno 3 a telefon Q a odešle formulář; test zachytí odpověď.
  5. Klient otevře novou nabídku „U vás doma“, den E, vybere čas T2, vyplní jméno 4, telefon Q a platnou adresu a odešle formulář; test zachytí odpověď.
  6. Test se podívá do databáze na rezervace podle jmen 3 a 4.
- **Očekávaný výsledek:** Obě rezervace na telefon P neprojdou: limit platí na telefon, ne na telefon a místo (AK1). Oba časy jsou volné, takže je jiný telefon obsadí.
- **Důkaz:** odpovědi po kroku 1 i 2 `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky; po kroku 3 s telefonem P právě dva řádky z přípravy a žádný řádek se jménem 1 ani 2 pod žádným telefonem; odpovědi po kroku 4 a 5 `saved`; po kroku 6 řádek se jménem 3 (telefon Q, „u nás“, den D, čas T1, `pending`) a řádek se jménem 4 (telefon Q, „u klienta doma“, den E, čas T2, adresa, `pending`)

## TC-06-18: Rezervace skutečně zapsané majitelkou se do limitu nepočítají

- **AK:** US-06/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** limit 2, den D, hodiny serveru dnešek 12:00; v databázi žádná rezervace s telefonem P. Majitelka je přihlášená heslem běhu (`ownerPassword`). Doplňuje TC-06-13, kde je `source = 'owner'` připraveno přímo v databázi: tady se ověří, že skutečný ruční zápis majitelky `source = 'owner'` nastaví. Zápis jako takový zkouší US-12; zde je jen cesta k řádkům. Volný čas třetího pokusu se dokládá způsobem (a).
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní svou službu, místo „u nás“, den D, čas `09:00`, jméno 1 a telefon P a klikne na „Zapsat rezervaci“; test zachytí odpověď akce (stav `saved`, ne upozornění ani chyba).
  2. Majitelka zapíše stejným formulářem druhou rezervaci: čas `10:00` dne D, jméno 2, telefon P. Kartotéka už má po kroku 1 klienta s telefonem P, takže první odeslání nic neuloží a vrátí výběr klienta (server `needs_client`, odpověď akce stav `confirm`; `app_src/src/modules/bookings/api.ts:462-466`, `admin-actions.ts:223-226`). Majitelka zvolí „Nový klient“ (kartotéka tu není předmětem testu) a odešle znovu; test zachytí obě odpovědi.
  3. Test se podívá do databáze na rezervace s telefonem P (čte `source`).
  4. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas, vyplní jméno 3 a telefon P a odešle formulář; test zachytí odpověď.
  5. Klient otevře novou nabídku, vybere první nabízený čas, vyplní jméno 4 a telefon P a odešle formulář; test zachytí odpověď.
  6. Klient otevře novou nabídku, vybere první nabízený čas „T3“, vyplní jméno 5 a telefon P a odešle formulář; test zachytí odpověď.
  7. Test se podívá do databáze na rezervace s telefonem P a na rezervace podle jména 5 (bez ohledu na telefon).
  8. Klient otevře novou nabídku, vybere týž čas T3, vyplní jméno 6 a telefon Q a odešle formulář; test zachytí odpověď.
  9. Test se podívá do databáze na rezervace podle jména 6.
- **Očekávaný výsledek:** Rezervace zapsané majitelkou se do limitu nepočítají (AK6), takže klient přes web rezervuje dvakrát a třetí rezervace neprojde. Čas T3 je volný, takže ho jiný telefon obsadí.
- **Důkaz:** odpověď po kroku 1 `saved`; v kroku 2 první odpověď stav `confirm` bez přesměrování na uloženou rezervaci a viditelný výběr klienta, druhá odpověď `saved`; po kroku 3 právě dva řádky s telefonem P, oba `source = 'owner'`, `confirmed`, jména 1 a 2; odpovědi po kroku 4 a 5 `saved`, po kroku 6 `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky; po kroku 7 s telefonem P dva řádky `owner`, dva `web` (jména 3 a 4) a žádný řádek se jménem 5 pod žádným telefonem; po kroku 8 odpověď `saved` a po kroku 9 řádek se jménem 6, telefon Q, `pending`, čas T3

## TC-06-19: Dvě potvrzené rezervace na telefon vyčerpají limit

- **AK:** US-06/AK1
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-06-01, ale obě předem uložené rezervace (9:00–10:00 a 10:00–11:00) jsou potvrzené (`confirmed`). Spolu s TC-06-01 (dvě čekající) a TC-06-02 (čekající a potvrzená) pokrývá všechny kombinace stavů; chybu, která by započítala nejvýš jednu potvrzenou, zachytí jen tento případ. Volný čas se dokládá způsobem (a).
- **Kroky:**
  1. Test ověří v databázi, že telefon P má právě dvě budoucí potvrzené rezervace.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, vybere první nabízený čas „T“, vyplní nové jedinečné jméno a telefon P a odešle formulář; test zachytí odpověď.
  3. Test se podívá do databáze na rezervace podle jména klienta a podle telefonu P.
  4. Klient otevře novou nabídku, vybere týž čas T, vyplní jiné jedinečné jméno a telefon Q a odešle formulář; test zachytí odpověď.
  5. Test se podívá do databáze na rezervace podle jména z kroku 4.
- **Očekávaný výsledek:** Třetí rezervace na telefon P neprojde, i když obě předchozí jsou potvrzené (AK1). Se stejným časem a jiným telefonem projde.
- **Důkaz:** po kroku 2 odpověď `error` s kódem `PHONE_LIMIT`, `alert` s celým textem hlášky, potvrzení není; po kroku 3 dvě rezervace `confirmed` s telefonem P a žádný řádek se jménem klienta; po kroku 4 odpověď `saved` a po kroku 5 řádek s telefonem Q, `pending`, čas T

## TC-06-20: Rezervace zrušená na přání klienta se do limitu nepočítá

- **AK:** US-06/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-06-04, ale předem uložená zrušená rezervace (9:00–10:00) má `cancelled_by = 'client'` (druhý ze dvou povolených původů zrušení, `schema.ts:56`; klient přes web neruší, hodnota vzniká jen v databázi, spec Pojmy, M-3/AK5); čekající rezervace s telefonem P je 10:00–11:00. TC-06-04 a TC-06-05 zkoušejí zrušení majitelkou.
- **Kroky:**
  1. Test ověří v databázi, že telefon P má jednu rezervaci `cancelled` s `cancelled_by = 'client'` a jednu čekající.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas, vyplní nové jedinečné jméno a telefon P a odešle formulář; test zachytí odpověď.
  4. Test se podívá do databáze na rezervace podle jména klienta a podle telefonu P.
- **Očekávaný výsledek:** Zrušená rezervace se do limitu nepočítá bez ohledu na to, kdo ji zrušil, takže druhá aktivní rezervace na telefon P projde (AK2).
- **Důkaz:** odpověď `saved`; řádek se jménem klienta (počet = 1), `pending`, telefon P; s telefonem P jsou celkem tři řádky: zrušený (`cancelled_by = 'client'`), čekající z přípravy a nový

## TC-06-21: Hranice „začátek není později než okamžik odeslání“ a okamžik odeslání v kódu

- **AK:** US-06/AK3
- **Typ:** hraniční
- **Vrstva:** kód
- **Předpoklady:** žádné; neautomatizovaný záznam kontroly kódu (README: vrstva `kód` se vede zvlášť). Důvod: přesnou rovnost začátku a okamžiku odeslání zvenku nezajistí (hodiny serveru po nastavení běží dál, TC-06-06 a TC-06-07 ověřují jen minutu před a po) a testy nemohou volat funkce aplikace přímo (`server-only`, `docs/decisions.md`, 2026-12-12).
- **Kroky:**
  1. Reviewer otevře `app_src/src/modules/bookings/db/repository.ts:80-88` a ověří, že podmínka je `gt(bookings.startsAt, now)`: rezervace, která začíná právě v okamžiku `now`, se nepočítá (AK3: začátek „není později“).
  2. Reviewer ověří, že `now` je hodnota z hodin přečtená po získání zámku zápisů (`bookings/api.ts:167, 178, 194`; `app/actions.ts:54`), tedy okamžik, kdy server začíná zpracovávat odeslání, ne okamžik přijetí požadavku.
- **Očekávaný výsledek:** Podle AK3 se rezervace se začátkem rovným okamžiku odeslání nepočítá; okamžik odeslání AK ani specifikace blíž neurčují, platí kód (strategie: kritérium z kódu je záměr).
- **Důkaz:** záznam ruční kontroly kódu s odkazy na řádky z kroků 1 a 2

## Pro buildera

Chybějící pomocníci, které test casy předpokládají (jen pojmenováno, `support/`, `pages/` a `data/` se tady nemění):

- `support/settings.ts`: `RuleValues` a `readRules` neznají `max_bookings_per_phone`. Potřeba kontrola „limit je 2, jinak `BLOKOVÁNO`“ (jako `requireOpeningHours`), případně rozšíření `useRules` s vrácením původní hodnoty.
- `support/bookings.ts`: `insertOccupying` nemá volbu `source` (`'web'` výchozí, `'owner'` pro TC-06-13 a TC-06-14); umí už stav `cancelled` a čas v minutách mimo mřížku. `StoredBooking`, `findByPhone` a `findByCustomerName` nevracejí sloupec `source`; potřeba přidat `source` (ID už vracejí) a čtení jednoho řádku podle ID včetně `source` a poznámky (TC-06-13, TC-06-14).
- `data/booking-data.ts`: `ERROR_TEXT` nemá `PHONE_LIMIT` (text `app_src/src/texts/cs.ts:434`), takže `errorAlertText('PHONE_LIMIT', …)` nejde volat; doplnit i odpovídající text jako štítek `kód`.
- `pages/`: stránka majitelky (přihlášení, otevření detailu rezervace, změna poznámky a telefonu, uložení) pro TC-06-14; `pages/` takovou dnes nemá.
- Souběh (TC-06-11, TC-06-12): postaví builder jednou podle TK-04 (držení advisory zámku, čekání v `pg_locks`). Dále potřebuje: `CapturedSubmission.of` dnes dosazuje do kopie adresu z parametru (`support/replay.ts`); pro vlastní adresu každého kola chybí metoda, která adresu kopie změní. `withFields` musí umět výměnu `phone`, `name`, `date`, `time`, `formToken` a `altcha` a ověřit, že dvě řešení mají různé identifikátory výzev.
- `support/bookings.ts`: `insertOccupying` zapisuje zrušení vždy s `cancelled_by = 'owner'`; pro TC-06-20 potřeba volba `cancelledBy: 'client'`.
- `pages/`: formulář „Zapsat rezervaci“ majitelky (TC-06-18; sdílí se s US-12).
- Vzorové uložení a čtení odpovědí kopií (TC-06-11, TC-06-12) podle TK-04; odpověď administračních akcí (`AdminFormState`, stav `saved` bez shrnutí) pro TC-06-14 a TC-06-18.
- Odvození kontrolního telefonu Q z P (změna poslední číslice) a zápisu `+420 NNN NNN NNN` z uloženého tvaru (`ACCEPTED_PHONE_SPELLINGS` v `support/phones.ts`).
- Pojistka hodin (TC-06-06, TC-06-07): měření skutečného času mezi nastavením hodin serveru a odpovědí prvního odeslání.
