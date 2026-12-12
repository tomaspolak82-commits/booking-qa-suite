# Test casy: Rezervace klientem: odolnost odeslání (ALTCHA, opakované odeslání, výpadky, stránka bez JavaScriptu)

Story: US-05, US-07

## Rozsah

- US-05/AK4
- US-05/AK11
- US-05/AK16
- US-05/AK17
- US-05/AK18
- US-05/AK19
- US-05/AK22
- US-05/AK23
- US-07/AK6

## Odloženo

- US-05/AK1: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-05/AK2: pokryté v dávce `docs/test-cases/US-05-rezervace-u-nas.md`
- US-05/AK3: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-05/AK5: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-05/AK6: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-05/AK7: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-05/AK8: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-05/AK9: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-05/AK10: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-05/AK12: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-05/AK13: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-05/AK14: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-05/AK15: pokryté v dávce `docs/test-cases/US-05-rezervace-u-nas.md`
- US-05/AK20: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-05/AK21: pokryté v dávce `docs/test-cases/US-05-formular-a-kontroly.md`
- US-07/AK1: pokryté v dávce `docs/test-cases/US-05-rezervace-u-nas.md`
- US-07/AK2: pokryté v dávce `docs/test-cases/US-05-rezervace-u-nas.md`
- US-07/AK3: pokryté v dávce `docs/test-cases/US-05-rezervace-u-nas.md`
- US-07/AK4: pokryté v dávce `docs/test-cases/US-05-rezervace-u-nas.md`
- US-07/AK5: pokryté v dávce `docs/test-cases/US-05-rezervace-u-nas.md`

## Otázky pro zadavatele

- **Q1:** AK23 říká „Když klient otevře stránku bez JavaScriptu, pak … stránka ukáže kontaktní telefon majitelky“. Kód ukazuje větu s telefonem jen uvnitř formuláře rezervace (`app_src/src/app/booking-form.tsx:66-70`), tedy až poté, co klient zvolil místo a kliknul na „Zobrazit volné časy“ (to funguje i bez JavaScriptu) a pro zvolený den je nějaký volný čas. Na úvodní stránce před volbou místa (`app_src/src/app/booking-section.tsx:98-100`) žádný telefon není a nikde jinde na stránce také ne (`app_src/src/app/layout.tsx` má jen větu o ukázkovém projektu). Navíc ve dni bez volného času formulář vůbec nevznikne (`booking-form.tsx:53` vrátí jen „V tento den není volný termín.“), takže klient bez JavaScriptu, který zvolí plný den, telefon neuvidí nikde (druhý názor Codexu 2026-12-11, ověřeno v kódu). Varianty: (a) stačí věta ve formuláři, TC-05-40 zůstane, jak je; (b) AK23 platí doslova, telefon má být vidět hned po otevření stránky: TC-05-40 ověří telefon na úvodní stránce před volbou místa a po volbě dne bez volného času; test spadne a vznikne report chyby aplikace. Návrh Clauda: (b), protože znění schváleného AK je jednoznačné a varianta (a) nechá klienta s plným dnem bez kontaktu.
  - **Odpověď (Tomáš, 2026-12-11):** (b), doslovné čtení: telefon má být vidět hned po otevření stránky bez JavaScriptu. Doplněn TC-05-43; TC-05-40 dál ověřuje větu ve formuláři a nedokončenou rezervaci.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich.

- **Data a úklid.** Každý běh má jedinečné jméno klienta, jedinečný telefon a vlastní službu připravenou přímo v databázi; den je první otevřený den od pozítří (relativně k dnešku v pražském čase). Klient posílá vlastní adresu v hlavičce `x-forwarded-for`, aby ho nezastavil limit 10 rezervací za hodinu na adresu. Jméno se zaregistruje k úklidu před odesláním; kontaktní telefon majitelky, který test změní (tabulka `contact`, jediný řádek `id = 1`), se po testu vrátí i při pádu. Hodnoty textů hlášek se berou z `data/` (zdroj `app_src/src/texts/cs.ts`, štítek `kód`: specifikace znění nepředepisuje), ne psané v testu.
- **Co dokazuje uložení a neuložení.** Databáze (tabulka `bookings` podle jedinečného jména klienta), ne hláška klientovi. Tam, kde se dokazuje, že se nic nezapsalo do `audit_log` nebo `booking_submissions`, se nepoužívá absolutní počet, ale rozdíl proti stavu těsně před odesláním (`audit_log`: počet řádků s akcí `booking.created`; `booking_submissions`: řádky s adresou klienta z hlavičky `x-forwarded-for`), protože tyto tabulky po jiných testech nejsou uklizené (uklízí se až před testy auditního logu US-18, `docs/decisions.md`, Údržba soudců). Uložená rezervace se v `audit_log` hledá podle `entity_id` = její `id`. Žádný test case této dávky na tomto úklidu nezávisí.
- **Zachycený požadavek a jeho opakování.** Odeslání formuláře je serverová akce Next.js: požadavek POST s hlavičkou `next-action` a tělem `multipart/form-data` (stejně ho rozpoznává `pages/booking-page.ts`). Test case, který potřebuje „tentýž formulář znovu“, nechá první odeslání proběhnout v prohlížeči (skutečný widget ALTCHA), zachytí požadavek (adresa, všechny hlavičky včetně `origin` a `content-type` s hranicí, tělo) a pošle jeho kopii mimo prohlížeč (`request` fixture Playwrightu, bez změny aplikace). U kopie se podle potřeby vymění hodnota pole `formToken` nebo pole `altcha` v těle. Odpověď serverové akce je text ve formátu Next.js; test v ní hledá jen podřetězce, ne celou strukturu: u vrácené rezervace stav `saved` a všechny čtyři hodnoty shrnutí (název služby, termín, jméno, telefon; `app_src/src/app/actions.ts:20-23,61-62`) shodné s uloženou rezervací, aby neprošla odpověď se správným jménem a službou, ale jiným termínem; u odmítnutí stav `error` a přesný kód chyby (druhý názor Codexu 2026-12-11). Než test cokoli tvrdí, ověří na prvním odeslání, že odpověď po uložení tyto podřetězce opravdu nese a odpověď po odmítnutí nese kód chyby (`"code"`); když ne, je výsledek `BLOKOVÁNO`, ne zelený test. Přesný tvar odpovědi se z kódu určit nedá (`app_src/src/app/actions.ts:20-23` ukazuje jen typ `BookingState`).
- **Druhé platné řešení ALTCHA.** Kde test potřebuje další platné řešení, vyžádá výzvu z `/api/altcha` a spočítá řešení v Node knihovnou `altcha` ve stejné verzi jako aplikace (`docs/decisions.md`, ALTCHA v testech); řešení se spočítají před souběžným odesláním. Řešení z widgetu se použije jednou, spotřebuje se při uložení (`app_src/src/modules/protection/api.ts:76-77`).
- **Zadržení výzvy.** Kde test potřebuje, aby ověření ALTCHA trvalo dost dlouho na kontrolu, zadrží odpověď na `GET /api/altcha` (Playwright `page.route`) a pustí ji, až skončí kontroly. Aplikace se nemění, jen síť je pomalá. Widget je podle dokumentace v stavu „verifying“ od začátku ověření, tedy i když čeká na výzvu (Context7, ALTCHA: `verify()` přechází do stavu `VERIFYING` a teprve pak stahuje výzvu); jinak by „Ověřujeme…“ trvalo jen krátký výpočet (výchozí `minDuration` widgetu je 500 ms, aplikace ho nemění) a spolehlivě by se nedalo ukázat.
- **Čas ALTCHA.** Výzva platí 10 minut (`app_src/src/modules/protection/domain/rules.ts:5`, štítek `kód`). Prošlé řešení se vyrobí posunem hodin serveru fixturou `serverClock` o 11 minut dopředu po uložení rezervace; hodiny se po testu vrátí.
- **Selhání zápisu auditu.** Test vloží do tabulky `qa.audit_fail_rules` pravidlo s akcí `booking.created` a začátkem jména klienta (mechanismus z `docs/decisions.md`, Vyvolání chyby zápisu auditu; pravidlo bez omezení databáze nepřijme). Pravidlo test po sobě smaže i při pádu. Selhání zápisu auditu v praxi ještě nikdo nevyvolal (rozhodnutí hlásí „Neověřeno“); když rezervace přes zapnuté pravidlo projde, je výsledek `BLOKOVÁNO`.
- **Co se neautomatizuje.** (1) Skutečný výpadek databáze před potvrzením uložení: sada nemá právo ji za běhu zastavit a spolehlivě to nejde; cesta kódu je stejná jako při selhání auditu (výjimka v transakci, zpět všechno, `actions.ts:63-65`), proto jedna část AK16 stojí na selhání auditu (TC-05-32) a výpadek má jen kontrolu kódu (TC-05-33, vrstva `kód`). (2) Ztracená odpověď po uložení v prohlížeči (síť přeruší odpověď): co stránka po takové chybě ukáže, z AK ani z kódu nevyplývá (aplikace nemá vlastní stránku chyby, `app_src/src/app` obsahuje jen `not-found.tsx`), takže se nezkouší; opakování téhož formuláře po ztracené odpovědi dokládají TC-05-34, TC-05-35 a TC-05-37 až TC-05-39, které pošlou tentýž požadavek znovu.

## TC-05-28: Prázdné pole adresy odeslané u „U nás“ rezervaci nezastaví a adresa se neuloží

- **AK:** US-05/AK11
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** aktivní služba připravená testem s jedinečným jménem; první den od pozítří, který je podle rozvrhu otevřený; jedinečné jméno a telefon klienta. Doplňuje TC-05-01 (formulář bez pole `address`) a TC-05-03 až TC-05-04 (pole s neprázdnou adresou): tady v požadavku pole `address` je a je prázdné (přenesený bod z `docs/decisions.md`, Údržba soudců). Kód: u místa „U nás“ se adresa zahodí bez kontroly (`app_src/src/modules/bookings/api.ts:259-266`).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test do formuláře doplní skryté pole `address` s prázdnou hodnotou (stejným zásahem jako v TC-05-03, jen bez textu).
  3. Klient vybere první nabízený čas a vyplní jméno a telefon.
  4. Klikne na „Odeslat rezervaci“, test zachytí odeslaný požadavek a počká na výsledek odeslání.
  5. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
- **Očekávaný výsledek:** Prázdná adresa odeslání u „U nás“ nebrání (AK11). Rezervace se uloží ve stavu `pending` a adresa v ní není.
- **Důkaz:** zachycený požadavek obsahuje pole `address` s prázdnou hodnotou (pole v těle je, jeho hodnota má délku 0; bez toho je výsledek `BLOKOVÁNO`); nadpis potvrzení „Děkujeme, rezervaci jsme přijali“ (`data-testid="confirmation"`); řádek v tabulce `bookings`: `status = 'pending'`, `location = 'studio'`, `customer_address is null`; počet řádků s tímto jménem = 1

## TC-05-29: Ověření ALTCHA proběhne samo, klient neklikne na žádnou hádanku

- **AK:** US-05/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** aktivní služba připravená testem; první otevřený den od pozítří; jedinečné jméno a telefon klienta; skutečný widget ALTCHA bez zásahu (bez zadržení výzvy).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test zkontroluje formulář rezervace: nemá žádné viditelné zaškrtávací pole ani hádanku k řešení.
  3. Klient vybere první nabízený čas a vyplní jméno a telefon.
  4. Klient klikne jednou na „Odeslat rezervaci“, žádný další prvek nepoužije; test zachytí odeslaný požadavek a počká na výsledek odeslání.
  5. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
- **Očekávaný výsledek:** Ověření ALTCHA se vyřeší samo a rezervace se uloží; klient nemusel dělat nic víc než odeslat formulář (AK4).
- **Důkaz:** ve formuláři před odesláním není žádný prvek s rolí `checkbox` (viditelný); zachycený požadavek obsahuje pole `altcha` s neprázdnou hodnotou (řešení spočítal widget); nadpis potvrzení; v tabulce `bookings` právě 1 řádek s tímto jménem, `status = 'pending'`

## TC-05-30: Během ověření ALTCHA je tlačítko vypnuté a formulář ukazuje „Ověřujeme…“

- **AK:** US-05/AK4, US-05/AK22
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-29; test zadrží odpověď na `GET /api/altcha` podle Společných zásad, takže ověření trvá, dokud ho test nepustí. Chování bez opory ve specifikaci je dané kódem (AK22: `app_src/src/app/booking-form.tsx:114-118`, `app_src/src/texts/cs.ts:37`): text „Ověřujeme, že formulář neposílá robot…“ je stavový řádek ve formuláři, ne popisek tlačítka (popisek zůstává „Odeslat rezervaci“).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test nastaví zadržení odpovědi na výzvu ALTCHA.
  3. Klient vybere první nabízený čas a vyplní jméno a telefon.
  4. Test zkontroluje, že tlačítko „Odeslat rezervaci“ je povolené a text začínající „Ověřujeme“ na stránce není.
  5. Klient klikne jednou na „Odeslat rezervaci“ a test na výsledek nečeká.
  6. Test zkontroluje, že tlačítko je vypnuté a ve formuláři je text začínající „Ověřujeme“.
  7. Test zkontroluje, že požadavek odeslání formuláře zatím neodešel a v databázi rezervace s tímto jménem není.
  8. Test odpověď na výzvu pustí a počká na výsledek odeslání.
  9. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
- **Očekávaný výsledek:** Dokud ověření běží, tlačítko je vypnuté a formulář ukazuje text začínající „Ověřujeme“ (AK22); formulář se mezitím neodešle. Po skončení ověření se formulář odešle sám a rezervace se uloží (AK4). Před odesláním tlačítko vypnuté není a text tam není, takže je způsobilo ověření, ne stav stránky.
- **Důkaz:** krok 4: tlačítko povolené, text „Ověřujeme“ chybí; krok 6: tlačítko vypnuté (`disabled`) a text začínající „Ověřujeme“ viditelný; krok 7: počet požadavků serverové akce = 0 a 0 řádků v tabulce `bookings` s tímto jménem; po kroku 8 nadpis potvrzení a počet požadavků serverové akce = 1; v tabulce `bookings` právě 1 řádek s tímto jménem

## TC-05-31: Po skončení ověření ALTCHA je tlačítko zase povolené a text „Ověřujeme…“ zmizí

- **AK:** US-05/AK22
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-30 (zadržení výzvy); místo „U nás“; telefon z písmen `777abc456` (neplatný, aplikace ho odmítne po ověření ALTCHA); hodnota telefonu a texty hlášek z `data/`. Chrání před stavem, kdy by tlačítko zůstalo vypnuté nebo by text zůstal po ověření (formulář by se po odmítnutí nedal opravit).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test nastaví zadržení odpovědi na výzvu ALTCHA.
  3. Klient vybere první nabízený čas a vyplní jméno a telefon `777abc456`.
  4. Klient klikne na „Odeslat rezervaci“; test ověří, že tlačítko je vypnuté a text „Ověřujeme“ je vidět.
  5. Test odpověď na výzvu pustí a počká na výsledek odeslání.
  6. Test ověří hlášku o chybě, stav tlačítka a text „Ověřujeme“.
  7. Klient přepíše telefon na platný, odešle formulář (výzva už není zadržená) a počká na výsledek.
  8. Test se podívá do databáze na rezervace podle jedinečného jména klienta.
- **Očekávaný výsledek:** Po skončení ověření není tlačítko vypnuté a text „Ověřujeme“ na stránce není, i když aplikace údaje odmítla (AK22 platí jen během ověření). Odmítnutí přišlo od aplikace (výzva k zápisu telefonu o 9 číslicích). Po opravě telefonu se rezervace uloží, takže formulář zůstal použitelný.
- **Důkaz:** po kroku 6 tlačítko „Odeslat rezervaci“ povolené, text začínající „Ověřujeme“ není, prvek s rolí `alert` obsahuje text `INVALID_PHONE` z `data/` a potvrzení na stránce není; po kroku 7 nadpis potvrzení; v tabulce `bookings` právě 1 řádek s tímto jménem a platným telefonem

## TC-05-32: Při selhání zápisu auditu se rezervace neuloží, klient dostane hlášku s telefonem a stejný formulář pak projde

- **AK:** US-05/AK16
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** aktivní služba připravená testem; první otevřený den od pozítří; jedinečné jméno a telefon klienta; test nastaví vlastní kontaktní telefon majitelky z `data/` odlišný od výchozího z migrace (např. `+420 602 111 222`); před odesláním zapíše pravidlo selhání auditu podle Společných zásad (akce `booking.created`, začátek jména = jedinečné jméno klienta) a zapamatuje si počet řádků `audit_log` s akcí `booking.created`. Hláška z `data/`: `UNEXPECTED` („Něco se pokazilo. Zkuste to prosím znovu.“) s větou „Pokud si nevíte rady, zavolejte nám“ a telefonem. Znění hlášky specifikace nepředepisuje (štítek `kód`: `app_src/src/app/actions.ts:63-65`, `app_src/src/texts/cs.ts:450`).
- **Kroky:**
  1. Test zapíše kontaktní telefon majitelky a pravidlo selhání auditu.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas a vyplní jméno a telefon.
  4. Klikne na „Odeslat rezervaci“ a počká na výsledek odeslání.
  5. Test přečte hlášku o chybě, odkaz s telefonem a hodnoty polí formuláře.
  6. Test se podívá do databáze: rezervace podle jedinečného jména klienta, počet řádků `audit_log` s akcí `booking.created`, řádky `booking_submissions` s adresou klienta.
  7. Test pravidlo selhání auditu smaže.
  8. Klient na téže stránce znovu klikne na „Odeslat rezervaci“ (formulář je vyplněný a čas zůstal vybraný) a počká na výsledek odeslání.
  9. Test se podívá do databáze znovu: rezervace, řádky `audit_log` této rezervace, řádky `booking_submissions` s adresou klienta.
- **Očekávaný výsledek:** Když se zápis auditu nepovede, rezervace se neuloží a klient uvidí srozumitelnou hlášku s kontaktním telefonem majitelky (AK16). Nezůstane po ní žádná stopa: ani rezervace, ani řádek auditu, ani započtení rezervace pro adresu klienta. Formulář zůstane vyplněný (AK3). Po odstranění příčiny téhož formuláře se rezervace uloží, takže selhání nezablokovalo následující odeslání.
- **Důkaz:** po kroku 4 prvek s rolí `alert` s textem `UNEXPECTED` z `data/` a odkazem, jehož text se rovná telefonu z tabulky `contact` (dotaz v testu) a jehož cíl odpovídá tomuto telefonu bez mezer; potvrzení na stránce není; pole jména a telefonu mají odeslané hodnoty; po kroku 6: 0 řádků v tabulce `bookings` s tímto jménem, počet řádků `audit_log` s akcí `booking.created` se nezměnil, 0 řádků `booking_submissions` pro adresu klienta; po kroku 8 nadpis potvrzení a po kroku 9: právě 1 řádek v tabulce `bookings` s tímto jménem, právě 1 řádek `audit_log` s akcí `booking.created` a `entity_id` = `id` rezervace, právě 1 řádek `booking_submissions` pro adresu klienta

## TC-05-33: Výpadek databáze před potvrzením uložení vede k hlášce s telefonem a rezervace se neuloží (kontrola kódu)

- **AK:** US-05/AK16
- **Typ:** negativní
- **Vrstva:** kód
- **Předpoklady:** skutečný výpadek databáze za běhu sada nevyvolá (nemá právo databázi zastavit a spolehlivý postup bez zásahu do aplikace neexistuje); část AK16 o selhání auditu dokládá automatizovaně TC-05-32. Tento test case je vedený zvlášť, ne jako automatizovaný test.
- **Kroky:**
  1. Reviewer v `app_src/src/modules/bookings/api.ts:163-212` ověří, že kontrola podpisu a platnosti řešení ALTCHA běží před transakcí bez databáze (`api.ts:163`) a že spotřebování řešení, rezervace a audit běží v jedné transakci (`api.ts:165` a dál), takže chyba databáze kdekoli před potvrzením vrátí všechno zpět.
  2. Reviewer v `app_src/src/app/actions.ts:63-65` ověří, že každá výjimka z uložení skončí hláškou `UNEXPECTED` a že po ní kód nic neukáže jako uloženou rezervaci.
  3. Reviewer v `app_src/src/app/booking-section.tsx:32` a `app_src/src/app/booking-form.tsx:16,63` ověří, že kontaktní telefon se čte při vykreslení stránky (ne při odeslání), takže ho hláška ukáže i při nedostupné databázi.
- **Očekávaný výsledek:** Při chybě databáze před potvrzením se nic neuloží (jedna transakce) a klient uvidí hlášku s kontaktním telefonem, který nezávisí na databázi v okamžiku odeslání (AK16).
- **Důkaz:** odkazy na místa v kódu z kroků 1 až 3 s krátkým zdůvodněním; neověřeno během běhu, jen čtením kódu

## TC-05-34: Tentýž formulář odeslaný znovu po uložení vrátí uloženou rezervaci, i když je jeho řešení ALTCHA už spotřebované

- **AK:** US-05/AK17
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** aktivní služba připravená testem; první otevřený den od pozítří; jedinečné jméno a telefon klienta; zachycený požadavek podle Společných zásad. Řešení ALTCHA z prvního odeslání je tím spotřebované (`app_src/src/modules/protection/api.ts:77`). Kód: dvojí odeslání se pozná podle `formToken` dřív než kontrola řešení (`app_src/src/modules/bookings/api.ts:175-176`).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první nabízený čas, vyplní jméno a telefon a odešle formulář v prohlížeči; test zachytí odeslaný požadavek a počká na potvrzení.
  3. Test se podívá do databáze na rezervaci podle jedinečného jména klienta a zapamatuje si její `id`.
  4. Test pošle zachycený požadavek znovu beze změny (stejný `formToken`, stejné spotřebované řešení ALTCHA) a přečte odpověď.
  5. Test se podívá do databáze: rezervace podle jména a řádky `audit_log` této rezervace.
  6. Kontrola příčiny: test pošle zachycený požadavek s novým `formToken` (jiná hodnota `formToken`, stejné spotřebované řešení) a přečte odpověď.
  7. Test se podívá do databáze na rezervace podle jedinečného jména klienta a podle jedinečného telefonu.
- **Očekávaný výsledek:** Opakované odeslání téhož formuláře nevytvoří druhou rezervaci a vrátí tu uloženou, i když je jeho řešení ALTCHA spotřebované (AK17). Že rozhoduje stejný formulář, a ne to, že by aplikace spotřebované řešení přijímala: s novým `formToken` se spotřebované řešení odmítne a nic se neuloží.
- **Důkaz:** po kroku 2 nadpis potvrzení a 1 řádek v tabulce `bookings`; po kroku 4 odpověď bez chyby (stav OK), v jejím těle jméno klienta a název služby, žádný kód chyby; po kroku 5 stále právě 1 řádek v tabulce `bookings` s tímto jménem a `id` se nezměnilo, právě 1 řádek `audit_log` s `entity_id` = `id` rezervace; po kroku 6 odpověď nese kód chyby `BOT_CHECK_USED`; po kroku 7 stále právě 1 řádek s tímto jménem a žádný další s tímto telefonem

## TC-05-35: Tentýž formulář odeslaný znovu po uložení vrátí uloženou rezervaci, i když je jeho řešení ALTCHA už prošlé

- **AK:** US-05/AK17
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** jako TC-05-34; hodiny serveru se po prvním odeslání posunou o 11 minut dopředu fixturou `serverClock` (výzva platí 10 minut, Společné zásady) a po testu se vrátí. Posun nemění nic, co se u opakovaného odeslání čte: pravidla termínu se u opakovaného odeslání vůbec nekontrolují (`app_src/src/modules/bookings/api.ts:175-176`).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první nabízený čas, vyplní jméno a telefon a odešle formulář v prohlížeči; test zachytí odeslaný požadavek a počká na potvrzení.
  3. Test se podívá do databáze na rezervaci podle jedinečného jména klienta a zapamatuje si její `id`.
  4. Test posune hodiny serveru o 11 minut dopředu.
  5. Test pošle zachycený požadavek znovu beze změny a přečte odpověď.
  6. Test se podívá do databáze: rezervace podle jména a řádky `audit_log` této rezervace.
  7. Kontrola příčiny: test pošle zachycený požadavek s novým `formToken` (stejné prošlé řešení) a přečte odpověď.
  8. Test se podívá do databáze na rezervace podle jedinečného jména klienta a podle jedinečného telefonu.
- **Očekávaný výsledek:** Opakované odeslání téhož formuláře s prošlým řešením ALTCHA nevytvoří druhou rezervaci a vrátí tu uloženou (AK17). Nový formulář s týmž prošlým řešením se odmítne a nic se neuloží, takže prošlost řešení je skutečná.
- **Důkaz:** po kroku 5 odpověď bez chyby, v jejím těle jméno klienta a název služby; po kroku 6 právě 1 řádek v tabulce `bookings` s tímto jménem, stejné `id`, právě 1 řádek `audit_log` s `entity_id` = `id` rezervace; po kroku 7 odpověď nese kód chyby `BOT_CHECK_FAILED`; po kroku 8 stále právě 1 řádek s tímto jménem a žádný další s tímto telefonem

## TC-05-36: Dvojklik na „Odeslat rezervaci“ uloží jedinou rezervaci

- **AK:** US-05/AK18
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** aktivní služba připravená testem; první otevřený den od pozítří; jedinečné jméno a telefon klienta. Tlačítko je během ověření a odesílání vypnuté (`app_src/src/app/booking-form.tsx:118`), takže druhý klik se často vůbec neodešle; test case proto dokládá celkový výsledek dvojkliku (uživatelské chování), ne to, že dvojí odeslání zastaví právě server. Samotnou serverovou ochranu dokládá TC-05-37. Test počet odeslaných požadavků nepředepisuje (1 i 2 jsou v pořádku), jen zaznamená.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první nabízený čas a vyplní jméno a telefon.
  3. Klient udělá na „Odeslat rezervaci“ dvojklik a test počká na výsledek odeslání.
  4. Test se podívá do databáze na rezervace podle jedinečného jména klienta a podle jedinečného telefonu.
  5. Test se podívá do databáze na řádky `audit_log` rezervace a na řádky `booking_submissions` s adresou klienta.
- **Očekávaný výsledek:** Po dvojkliku se uloží jediná rezervace (AK18) a klient vidí hlášku o přijetí, ne chybovou hlášku (např. o obsazeném čase, kterou by dostal při druhém uložení).
- **Důkaz:** nadpis potvrzení je viditelný a prvek s rolí `alert` ve stránce není; v tabulce `bookings` právě 1 řádek s tímto jménem a právě 1 s tímto telefonem; právě 1 řádek `audit_log` s akcí `booking.created` a `entity_id` = `id` rezervace; právě 1 řádek `booking_submissions` s adresou klienta

## TC-05-37: Dvě odeslání téhož formuláře najednou, každé s vlastním řešením ALTCHA, uloží jedinou rezervaci

- **AK:** US-05/AK18
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** aktivní služba připravená testem; první otevřený den od pozítří; jedinečné jméno a telefon klienta. Platný požadavek vznikne v prohlížeči (widget vyřeší ALTCHA), test ho ale zachytí a odeslání v prohlížeči zruší dřív, než dorazí na server (`page.route` s `abort`), takže řešení ze widgetu zůstane nespotřebované a nic se neuloží. Druhé a třetí platné řešení spočítá test podle Společných zásad. Souběh nevytváří test uměle: oba požadavky vyjdou naráz (`Promise.all`) a aplikace je zpracuje jeden po druhém pod zámkem (`app_src/src/modules/bookings/api.ts:167`). Stejný příběh jako TK-04/AK4 se tu nezkouší: to je souběh dvou různých formulářů na týž čas, tady je to týž formulář (`formToken`). Že se oba požadavky na serveru opravdu překrývají, `Promise.all` nezaručí (druhý názor Codexu 2026-12-11). Test case proto dokládá výsledek opakovaného odeslání, ne sílu zámku: když se požadavky překryjí a zámek chybí, druhý zápis odmítne databáze (`form_token` je `unique`, `app_src/src/modules/bookings/db/schema.ts:30`), odpověď nese chybu a test spadne; když se nepřekryjí, je jediná rezervace správný výsledek. Měřit, jestli test chybějící zámek spolehlivě chytí, patří do samostatného repa booking-qa-evaluator, ne do této sady (`docs/decisions.md`, oddíl „2026-12-12: Mutanti z této sady pryč (Tomáš)“).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test nastaví zachycení a zrušení odeslání formuláře.
  3. Klient vybere první nabízený čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“; test zachytí požadavek (s řešením ze widgetu).
  4. Test si vyžádá a spočítá druhé a třetí platné řešení ALTCHA.
  5. Test pošle najednou dva požadavky: zachycený s řešením ze widgetu a jeho kopii s druhým řešením (stejný `formToken`, stejné ostatní pole); počká na obě odpovědi.
  6. Test pošle po nich třetí požadavek, kopii se třetím řešením, a přečte odpověď.
  7. Test se podívá do databáze na rezervace podle jedinečného jména klienta a podle jedinečného telefonu, na řádky `audit_log` rezervace a na řádky `booking_submissions` s adresou klienta.
- **Očekávaný výsledek:** Obě souběžná odeslání i následné opakování skončí bez chyby a vrátí tutéž uloženou rezervaci; uloží se jediná (AK18). Ani opakování s novým platným řešením nevytvoří druhou.
- **Důkaz:** po kroku 3 zachycený požadavek obsahuje pole `altcha` a v tabulce `bookings` ještě není žádný řádek s tímto jménem; odpovědi z kroků 5 a 6 jsou bez chyby a v těle mají jméno klienta; v tabulce `bookings` právě 1 řádek s tímto jménem a právě 1 s tímto telefonem; právě 1 řádek `audit_log` s akcí `booking.created` a `entity_id` = `id` rezervace; právě 1 řádek `booking_submissions` s adresou klienta

## TC-05-38: Po úpravě služby se opakovaným odesláním vrátí původní rezervace s původním názvem služby

- **AK:** US-05/AK19
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** aktivní služba připravená testem (jedinečný název, 60 minut, 700 Kč); první otevřený den od pozítří; jedinečné jméno a telefon klienta; zachycený požadavek podle Společných zásad. Úpravu služby „majitelkou“ nahradí zápis do tabulky `services` přímo v databázi (příprava, ne zkoušené chování): nový jedinečný název, délka 90 minut a cena 900 Kč, vše platné podle kontrol tabulky.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první nabízený čas, vyplní jméno a telefon a odešle formulář v prohlížeči; test zachytí odeslaný požadavek a počká na potvrzení.
  3. Test se podívá do databáze na rezervaci podle jedinečného jména klienta a zapamatuje si její `id`, název služby, délku a cenu.
  4. Test změní službu v tabulce `services` (název, délka, cena).
  5. Test pošle zachycený požadavek znovu beze změny a přečte odpověď.
  6. Test se podívá do databáze na rezervace podle jedinečného jména klienta.
- **Očekávaný výsledek:** Opakované odeslání vrátí původní rezervaci s názvem služby z doby vzniku a nevytvoří novou (AK19). Uložený snímek služby (název, délka, cena) se úpravou služby nezměnil.
- **Důkaz:** po kroku 5 odpověď bez chyby, v jejím těle jméno klienta a původní název služby, ne nový název; po kroku 6 právě 1 řádek v tabulce `bookings` s tímto jménem, stejné `id`, `service_name` = původní název, `service_duration_minutes = 60`, `service_price_czk = 700`

## TC-05-39: Po vypnutí služby se opakovaným odesláním vrátí původní rezervace a nový formulář na tutéž službu se odmítne

- **AK:** US-05/AK19
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** jako TC-05-38; místo úpravy test službu vypne (`active = false`) zápisem do tabulky `services`. Kontrola příčiny potřebuje třetí platné řešení ALTCHA spočítané podle Společných zásad. Odpověď na nový formulář nese kód `SERVICE_NOT_FOUND` (text pro klienta „Tuto službu už nenabízíme.“, `app_src/src/texts/cs.ts:446`; test ověřuje kód v těle odpovědi, protože tento formulář se v prohlížeči nezobrazuje).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první nabízený čas, vyplní jméno a telefon a odešle formulář v prohlížeči; test zachytí odeslaný požadavek a počká na potvrzení.
  3. Test se podívá do databáze na rezervaci podle jedinečného jména klienta a zapamatuje si její `id` a název služby.
  4. Test vypne službu v tabulce `services`.
  5. Test pošle zachycený požadavek znovu beze změny a přečte odpověď.
  6. Kontrola příčiny: test pošle kopii zachyceného požadavku s novým `formToken` a novým platným řešením ALTCHA a přečte odpověď.
  7. Test se podívá do databáze na rezervace podle jedinečného jména klienta a podle jedinečného telefonu.
- **Očekávaný výsledek:** Opakované odeslání téhož formuláře vrátí původní rezervaci i po vypnutí služby a nevytvoří novou (AK19). Nový formulář (jiný `formToken`) na vypnutou službu se odmítne, takže služba je opravdu vypnutá a původní rezervaci vrátila právě shoda `formToken`.
- **Důkaz:** po kroku 5 odpověď bez chyby, v těle jméno klienta a původní název služby; po kroku 6 odpověď nese kód chyby `SERVICE_NOT_FOUND` (kód chyby je jen v těle odpovědi serveru, v DOM stránky není); po kroku 7 stále právě 1 řádek v tabulce `bookings` s tímto jménem (stejné `id`, původní `service_name`) a žádný další s tímto telefonem

## TC-05-40: Bez JavaScriptu formulář ukáže větu s telefonem majitelky a rezervace se nedokončí

- **AK:** US-05/AK23
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** aktivní služba připravená testem; první otevřený den od pozítří; jedinečné jméno a telefon klienta; test nastaví vlastní kontaktní telefon majitelky z `data/` odlišný od výchozího (např. `+420 602 111 222`). Prohlížeč bez JavaScriptu (Playwright `javaScriptEnabled: false` na kontextu, Context7) pro první část, druhý kontext s JavaScriptem pro kontrolní běh. Věta „Rezervace přes web potřebuje zapnutý JavaScript. Termín si můžete domluvit i po telefonu“ je z `data/` (`app_src/src/texts/cs.ts:39`, štítek `kód`). Výběr místa, služby a dne je obyčejný formulář GET (`app_src/src/app/booking-section.tsx:55-56`) a funguje i bez JavaScriptu. Telefon hned po otevření stránky a ve dni bez volného času ověřuje TC-05-43 (odpověď na Q1).
- **Kroky:**
  1. Test zapíše vlastní kontaktní telefon majitelky.
  2. Test otevře úvodní stránku v kontextu bez JavaScriptu, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  3. Test přečte stránku: větu o zapnutém JavaScriptu a odkaz s telefonem.
  4. Klient vybere první nabízený čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“; test počká na dokončení případné navigace.
  5. Test se podívá do databáze na rezervace podle jedinečného jména klienta a podle jedinečného telefonu.
  6. Kontrolní běh: test zopakuje kroky 2 a 4 se stejnými údaji v kontextu s JavaScriptem a počká na výsledek odeslání.
  7. Test se podívá do databáze na rezervace podle jedinečného jména klienta.
- **Očekávaný výsledek:** Bez JavaScriptu rezervaci přes web nelze dokončit a stránka ukáže kontaktní telefon majitelky (AK23). Že důvodem je chybějící JavaScript, a ne neplatné údaje, ukáže kontrolní běh: stejné údaje s JavaScriptem se uloží.
- **Důkaz:** po kroku 3 na stránce věta z `data/` a odkaz, jehož text se rovná telefonu z tabulky `contact` (dotaz v testu) a jehož cíl odpovídá tomuto telefonu bez mezer; po kroku 5 žádný řádek v tabulce `bookings` s tímto jménem ani telefonem a potvrzení (`data-testid="confirmation"`) na stránce není; po kroku 7 právě 1 řádek s tímto jménem. Co přesně prohlížeč bez JavaScriptu po kliknutí odešle a co stránka ukáže, z kódu určit nelze; test to nepředepisuje, tvrdí jen výsledek v databázi a chybějící potvrzení.

## TC-05-41: Úvodní stránka ani formulář nenabízejí zrušení nebo změnu rezervace

- **AK:** US-07/AK6
- **Typ:** negativní
- **Vrstva:** E2E
- **Předpoklady:** aktivní služba připravená testem; první otevřený den od pozítří. Nic se neodesílá.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Test prohledá stránku: tlačítka a odkazy.
  3. Klient zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  4. Test prohledá stránku s formulářem rezervace: tlačítka a odkazy.
- **Očekávaný výsledek:** Na úvodní stránce ani u formuláře není žádné ovládání pro zrušení nebo změnu rezervace (AK6).
- **Důkaz:** v krocích 2 a 4 se seznam všech viditelných tlačítek a odkazů na stránce (přístupný název a u odkazu cíl) rovná seznamu, který stránka podle kódu má (`app_src/src/app/layout.tsx`, `booking-section.tsx`, `booking-form.tsx`; seznam v `data/`), takže neprojde ani ovládání s jiným názvem, např. „Správa termínu“ (druhý názor Codexu 2026-12-11); navíc žádné tlačítko ani odkaz, jehož přístupný název obsahuje „zruš“, „změn“, „storno“, „upravit“ nebo „přesun“ (bez ohledu na velikost písmen); v kroku 4 je tlačítko „Odeslat rezervaci“ (kontrola, že stránka s formulářem se opravdu načetla)

## TC-05-42: Potvrzení po uložení nemá žádné ovládání pro zrušení ani změnu, jen telefon

- **AK:** US-07/AK6
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** aktivní služba připravená testem; první otevřený den od pozítří; jedinečné jméno a telefon klienta; test nastaví vlastní kontaktní telefon majitelky z `data/` odlišný od výchozího (např. `+420 602 111 222`) a po testu ho vrátí.
- **Kroky:**
  1. Test zapíše vlastní kontaktní telefon majitelky.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas, vyplní jméno a telefon a odešle formulář.
  4. Test počká na potvrzení a prohledá jeho obsah: tlačítka, odkazy, formuláře a pole.
  5. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
- **Očekávaný výsledek:** Na potvrzení není žádné ovládání pro zrušení nebo změnu; je tam jen telefon, na který má klient zavolat (AK6).
- **Důkaz:** v kontejneru `data-testid="confirmation"` není žádné tlačítko, žádný formulář a žádné vstupní pole; jediný odkaz je odkaz s telefonem (cíl `tel:` a text rovný telefonu z tabulky `contact`, dotaz v testu); žádný odkaz ani tlačítko nemá název obsahující „zruš“, „změn“, „storno“, „upravit“ nebo „přesun“ (bez ohledu na velikost písmen; odstavec s textem „Zrušení nebo změna termínu na telefonu“ je text, ne ovládání); v tabulce `bookings` právě 1 řádek s tímto jménem (potvrzení je opravdu po uložení)

## TC-05-43: Bez JavaScriptu je telefon majitelky vidět hned po otevření stránky i ve dni bez volného času

- **AK:** US-05/AK23
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Tomáš rozhodl k Q1 doslovné čtení AK23 (2026-12-11): telefon má stránka bez JavaScriptu ukázat hned po otevření, ne až ve formuláři. Aktivní služba připravená testem; první otevřený den od pozítří; test nastaví vlastní kontaktní telefon majitelky z `data/` odlišný od výchozího (např. `+420 602 111 222`) a po testu ho vrátí. Pro druhou část test obsadí všechny časy, které ten den pro jeho službu a místo „U nás“ nabízí, vlastními rezervacemi zapsanými přímo do databáze (příprava, uklidí je fixture), takže den nemá volný čas; když po obsazení den nějaký čas dál nabízí, je výsledek `BLOKOVÁNO`. Prohlížeč bez JavaScriptu (`javaScriptEnabled: false` na kontextu). Podle kódu dnes telefon na úvodní stránce není (`app_src/src/app/booking-section.tsx:98-100`, `layout.tsx`) a ve dni bez volného času formulář nevznikne (`app_src/src/app/booking-form.tsx:53`); test proto nejspíš spadne a podle pravidel sady zůstane, jak je, a vznikne report chyby aplikace v `docs/bugs/`.
- **Kroky:**
  1. Test zapíše vlastní kontaktní telefon majitelky.
  2. Test otevře úvodní stránku v kontextu bez JavaScriptu a nic nevolí.
  3. Test přečte stránku: odkaz s telefonem majitelky.
  4. Test obsadí všechny nabízené časy připraveného dne.
  5. Test zvolí „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  6. Test přečte stránku: hlášku o dni bez volného termínu a odkaz s telefonem majitelky.
- **Očekávaný výsledek:** Klient bez JavaScriptu vidí kontaktní telefon majitelky hned po otevření stránky (AK23) a vidí ho i po volbě dne, ve kterém není volný čas, takže se může objednat telefonem.
- **Důkaz:** po kroku 3 na stránce viditelný odkaz, jehož text se rovná telefonu z tabulky `contact` (dotaz v testu) a jehož cíl je `tel:` s tímto telefonem bez mezer; po kroku 6 na stránce text „V tento den není volný termín.“ z `data/` (kontrola, že den opravdu nemá volný čas) a stejný odkaz s telefonem

## TC-05-44: Dva formuláře otevřené zvlášť uloží dvě rezervace, každou s údaji svého klienta

- **AK:** US-05/AK18
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** aktivní služba připravená testem; první otevřený den od pozítří; dva klienti A a B, každý s jedinečným jménem, jedinečným telefonem a vlastní adresou v `x-forwarded-for`. Protějšek TC-05-36 a TC-05-37: opakované odeslání téhož formuláře se pozná podle `formToken` (`app_src/src/modules/bookings/api.ts:175-176`, `findByFormToken`), každý nově načtený formulář má dostat vlastní (`app_src/src/app/booking-section.tsx:95`). Kdyby dva různé formuláře nesly týž `formToken`, druhý klient by místo uložení dostal cizí uloženou rezervaci (`api.ts:175-176` vrátí rezervaci nalezenou podle tokenu dřív, než cokoli uloží).
- **Kroky:**
  1. Klient A otevře úvodní stránku, zvolí „U nás“, službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Klient B otevře úvodní stránku ve vlastní stránce prohlížeče, zvolí „U nás“, tutéž službu a tentýž den a klikne na „Zobrazit volné časy“.
  3. Klient A vybere první nabízený čas, vyplní jméno a telefon a odešle formulář; test počká na výsledek odeslání.
  4. Klient B vybere poslední nabízený čas, vyplní jméno a telefon a odešle formulář; test počká na výsledek odeslání.
  5. Test se podívá do databáze na rezervace podle jmen a telefonů klientů A a B.
- **Očekávaný výsledek:** Obě odeslání se uloží jako dvě samostatné rezervace (AK18 sjednocuje jen opakované odeslání téhož formuláře). Klient B vidí potvrzení své rezervace, ne rezervace klienta A.
- **Důkaz:** po kroku 3 i po kroku 4 nadpis potvrzení viditelný a prvek s rolí `alert` ve stránce není; odpověď serverové akce na odeslání B nese jméno klienta B a jeho čas a nenese jméno klienta A; v tabulce `bookings` právě 1 řádek se jménem A (jeho telefon a čas) a právě 1 řádek se jménem B (jeho telefon a čas), dvě různá `id`
