# Test casy: Mezery mezi masážemi (pauza na přesun, pauza u nás, blokace)

Story: US-04

## Rozsah

- US-04/AK1
- US-04/AK2
- US-04/AK3
- US-04/AK4
- US-04/AK5
- US-04/AK6
- US-04/AK7

## Odloženo

- US-04/AK8: dávka 2 `docs/test-cases/US-04-mrizka-zacatku.md` (mřížka začátků), píše se zvlášť
- US-04/AK9: dávka 2 `docs/test-cases/US-04-mrizka-zacatku.md` (mřížka počítaná od začátku pracovní doby dne), píše se zvlášť
- US-04/AK10: dávka 2 `docs/test-cases/US-04-mrizka-zacatku.md` (rezervace mimo mřížku mřížku neposune), píše se zvlášť
- US-04/AK11: dávka 2 `docs/test-cases/US-04-mrizka-zacatku.md` (mřížka v den přechodu času), píše se zvlášť
- US-04/AK12: dávka 2 `docs/test-cases/US-04-mrizka-zacatku.md` (neexistující a opakovaný čas v den přechodu), píše se zvlášť

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže. Dávka navazuje na Společné zásady dávky `docs/test-cases/US-02-nabidka-a-obsazenost.md` (den D a D2, nastavení pravidel, služby, zápis cizích rezervací a blokací do databáze, čtení nabídky, odeslání, zastaralá nabídka, podvržený čas, co dokazuje odmítnutí a přijetí); tady jsou jen odchylky a doplňky. Neopakuje, co řeší ona: překryv, zrušenou rezervaci, blokaci jako takovou a pauzu v seznamu u klienta nad rámec mezer. Tato dávka ověřuje jedinou věc: kolik volného času musí zůstat mezi dvěma masážemi.

- **Dny a rozvrh.** Den D je první otevřený den od pozítří, den D2 následující otevřený den (jako v US-02). Test před během ověří, že oba dny jsou otevřené 9:00–17:00 (`testSettings.requireOpeningHours`); při rozdílu je výsledek `BLOKOVÁNO`. Hodiny serveru se neřídí, stačí skutečný čas; výjimkou jsou TC-04-15 a TC-04-16 (viz tam). AK2 říká, že se kladná a záporná varianta liší „jen touto jednou minutou“, proto TC-04-03 a TC-04-04 běží v jednom dni: nejdřív soused s mezerou o minutu kratší (odmítnutí), potom test souseda smaže a zapíše ho s minutou rozdílu (přijetí), vše ostatní zůstane. Ostatní test casy, které potřebují dva stavy téhož pravidla (TC-04-12, 17, 18, 19), je dávají na dny D a D2 se stejným rozvrhem, stejnou službou a stejnými pravidly: nesrovnávají se v nich dva stavy lišící se jednou minutou jedné hodnoty, ale hranice pravidla, a druhý stav v témže dni by vyžadoval smazat a znovu zapsat data. Rozdíl mezi dny není pravidlem pod testem.
- **Pravidla.** Každý test nastaví `testSettings.useRules(...)`: interval 30 minut, uzávěrka 18, nejzazší termín 90 dní, pauza na přesun a pauza u nás podle test casu. Kde test case pauzy neuvádí, je pauza na přesun 30 a pauza u nás 0 (výchozí podle `app_src/migrations/0004_settings.sql`, štítek `kód`). Hodnoty se po testu vrátí i při pádu. Pauzu nastavuje test přímo v databázi jako předpoklad; samotná změna nastavení patří do US-15.
- **Služba.** Služba klienta je aktivní, jedinečně pojmenovaná, 60 minut (služba A z US-02). Sousední rezervace má začátek a konec podle test casu, nezávisle na délce služby (aplikace čte jen začátek a konec).
- **Místo.** „U nás“ je `studio`, „U vás doma (přijedeme za vámi)“ je `client_home` (`data/booking-data.ts`, `CLIENT_HOME_PLACE`). Kdo rezervuje u klienta, vyplní platnou adresu (`VALID_ADDRESS`); cizí rezervace u klienta má v databázi platnou adresu. Test case vždy říká, kde je sousední rezervace a kde nová. Pauza se počítá podle místa odeslané rezervace (`app_src/src/modules/bookings/api.ts:189`, `dayInput`; štítek `kód`), takže nabídka i odeslání musí mít týž výsledek jen tehdy, když klient pošle totéž místo, pro které nabídku vidí. Odeslání s jiným místem než nabídka patří US-01/AK11.
- **Mezera.** Mezera je čas mezi koncem jedné masáže a začátkem druhé. Aplikace ji hlídá s ostrým porovnáním (`app_src/src/modules/bookings/domain/availability.ts:69-70`, `overlaps`; štítek `kód`): mezera přesně rovná pauze projde, o minutu kratší ne. Konkrétní minuty 29 a 30 předepisuje AK2, ostatní minuty v test casech jsou z téhož pravidla. Pauza platí před sousední rezervací i za ní (`availability.ts:69-70`; obě nerovnosti). Která pauza platí: u dvojice, kde je aspoň jedna masáž u klienta, pauza na přesun; jinak pauza u nás (`availability.ts:118-123`); pauzy se nesčítají a neberou se „větší z obou“ (TC-04-18, TC-04-19).
- **Seznam nabízených časů.** Test porovnává celý seznam s očekávaným seznamem napsaným z pravidel: mřížka po 30 minutách od 9:00, 60minutová služba musí skončit do 17:00 (nejdřív 09:00, nejpozději 16:00, celkem 15 časů bez překážek, `data/offer-times.ts`, `ALL_STARTS_60`), bez překryvu a s mezerou podle místa. Mřížka zůstává stejná, dokud se nezmění interval (AK8 a dál patří druhé dávce). Seznam je po načtení stránky s nabídkou; test čeká na vykreslený formulář, ne na čas. Každé čtení seznamu po změně dat nebo pravidel (včetně změny pauzy v TC-04-07) je z nového načtení stránky (`BookingOffer.showOffer`, která počká na nový dokument), ne ze stránky otevřené před změnou.
- **Co dokazuje odmítnutí.** Tři věci dohromady. (1) Prvek s rolí `alert` ve formuláři s celým textem: text chyby `SLOT_TAKEN` (i odmítnutí pro krátkou mezeru vrací tento kód, `availability.ts:124, 133`; text z `data/`, `ERROR_TEXT`, štítek `kód`: specifikace znění nepředepisuje), mezera, „Pokud si nevíte rady, zavolejte nám“, „: “ a telefon majitelky, který si test nastaví (fixtura `testContact`, `OWNER_CONTACT_PHONE` z `data/`; `app_src/src/app/booking-form.tsx:62-64`), stejně jako v `docs/test-cases/US-02-pracovni-doba-a-soukromi.md` u AK11. (2) Odpověď serveru na právě toto odeslání: test po kliknutí na „Odeslat rezervaci“ počká na odpověď serverové akce (stav `error` a kód `SLOT_TAKEN`). (3) Databáze bez řádku s jedinečným jménem klienta. **Každé odeslání se dokládá vlastní odpovědí a vlastní hláškou:** po prvním odmítnutí je `alert` na stránce už viditelný, takže při dalším odeslání ve stejném test casu by ho „dokázal“ starý. Proto test před dalším odesláním načte stránku znovu (nová nabídka, formulář bez staré hlášky) nebo čeká na odpověď serverové akce po tomto kliknutí a ověřuje text hlášky až z ní. Každé odmítnutí má v témže test casu protějšek, který projde a uloží se (volný čas téhož dne, nebo týž čas po úpravě mezery o minutu): ostatní údaje jsou tedy platné a příčinou odmítnutí je jen mezera.
- **Co dokazuje přijetí.** U každého úspěšného odeslání právě 1 řádek v tabulce `bookings` s jedinečným jménem klienta (počet řádků = 1) a v něm: den, začátek a konec v pražském čase, místo, `status = 'pending'`; ne hláška „Děkujeme, rezervaci jsme přijali“. Test case u každého odeslání uvádí, co se v řádku porovná; kde to nestojí výslovně, platí tento odstavec celý.
- **Dvě cesty odmítnutí.** Tam, kde AK říká „neprojde“ u času, který se jinak nabízí, má test case dvě odeslání: se zastaralou nabídkou (klient vybral čas, teprve potom test zapsal sousední rezervaci) a s podvrženým časem, který se v nabídce nevyskytuje (jako v US-02). Kontrolu dělá jeden kód pro nabídku i odeslání (`availability.ts:5-6`, `checkStart`). Kde je čas pro mezeru jen o minutu od hranice a v nabídce není, stačí podvržený čas.
- **Co chybí v `support/` a `pages/`.** Nic, co by test casy nemohly vzít z existujícího: sousední rezervace s libovolným koncem, místem a stavem `TestBookings.insertOccupying`, smazání rezervace podle jména `TestBookings.removeByCustomerName` (`support/bookings.ts:267`), blokace `TestBlocks.insert`, pravidla `testSettings.useRules`, rozvrh `requireOpeningHours` a `setWeekday`, hodiny serveru `serverClock`, nabídka `BookingOffer.showOffer` a `offeredTimes`, podvržený čas `addTimeOption`, adresa `fillAddress`, kontakt `testContact`. Změnu pauzy uprostřed testu (TC-04-07) dělá opakované volání `useRules`. Jediná nejistota: konec sousední rezervace „24:00“ (TC-04-15) zapíše `insertOccupying` jako `($2::date + '24:00'::time)`; že PostgreSQL z toho udělá půlnoc následujícího dne, nebylo ověřeno během. Kdyby ne, je chybějícím pomocníkem zápis konce na 00:00 dalšího dne. Očekávané seznamy časů se píšou v testech nebo v `data/`.
- **Úklid a limity.** Každé odeslání má jedinečné jméno (zaregistrované k úklidu před odesláním) a jedinečný telefon, klient posílá vlastní adresu v `x-forwarded-for`, takže ho nezastaví limit 10 rezervací za hodinu na adresu ani limit rezervací na telefon (nastavení `max_bookings_per_phone`, výchozí 2: `app_src/migrations/0011_phase5-phone-limit.sql:1`, kontrola `app_src/src/modules/bookings/api.ts:194`; každé odeslání má jiný telefon).

## TC-04-01: Po rezervaci 9:00–10:00 u nás se nabídne 10:00 a odeslání na 10:00 projde

- **AK:** US-04/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza u nás 0 (`home_pause_minutes = 0`, nastaví test výslovně); v den D žádná jiná rezervace ani blokace. První rezervaci vytváří klient přes formulář (ne přímo v databázi, na rozdíl od TC-02-11): tím se ověřuje celý řetěz „klient uloží, další klient vidí“.
- **Kroky:**
  1. Klient A otevře úvodní stránku, zvolí „U nás“, službu A a den D, klikne na „Zobrazit volné časy“, vybere 09:00, vyplní jméno a telefon a odešle formulář.
  2. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta A.
  3. Klient B otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  4. Test přečte seznam nabízených časů.
  5. Klient B vybere 10:00, vyplní jméno a telefon a odešle formulář.
  6. Test počká na výsledek odeslání a načte z databáze rezervace podle jmen klientů A a B.
- **Očekávaný výsledek:** Rezervace A se uloží na 09:00–10:00. Klientovi B se nabídne právě 10:00, 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (09:00 a 09:30 se překrývají s rezervací A; mezi dvěma masážemi u nás není při pauze 0 žádná mezera potřeba, takže 10:00 se nabízí). Odeslání na 10:00 projde.
- **Důkaz:** po kroku 2 právě 1 řádek A: `status = 'pending'`, `location = 'studio'`, den D, začátek 09:00 a konec 10:00 v pražském čase; seznam v kroku 4 se přesně rovná očekávanému seznamu; po kroku 6 právě 1 řádek B: `status = 'pending'`, `location = 'studio'`, den D, začátek 10:00, konec 11:00, a řádek A beze změny; obě rezervace dne D jsou nezrušené (počet řádků z tohoto testu = 2)

## TC-04-02: Čas přesně mezi dvěma rezervacemi u nás bez mezer se nabídne a projde

- **AK:** US-04/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza u nás 0; v den D dvě cizí rezervace u nás ve stavu `pending`: 09:00–10:00 a 11:00–12:00; žádná blokace. Mezi nimi zbývá právě 60 minut, tedy délka služby, bez jakékoli rezervy.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Klient vybere 10:00, vyplní jméno a telefon a odešle formulář.
  4. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Nabídne se právě 10:00, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00. Čas 10:00 se nabízí, protože 10:00–11:00 přiléhá k oběma sousedům a při pauze 0 žádná mezera není potřeba (AK1). Časy 09:00, 09:30, 10:30, 11:00 a 11:30 se překrývají s některým sousedem. Odeslání na 10:00 projde a vznikne řetěz tří rezervací bez mezer.
- **Důkaz:** seznam voleb ve skupině „Čas“ se přesně rovná očekávanému seznamu; po kroku 4 právě 1 řádek klienta: `status = 'pending'`, `location = 'studio'`, den D, začátek 10:00, konec 11:00; v databázi jsou nezrušené rezervace dne D z tohoto testu právě tři (09:00, 10:00, 11:00)

## TC-04-03: Mezera 29 minut u klienta neprojde, po úpravě o jednu minutu (30 minut) projde

- **AK:** US-04/AK2
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 30 (`travel_pause_minutes = 30`); klient vybírá „U vás doma (přijedeme za vámi)“. Všechno v jednom dni D. Cizí rezervace u klienta (`client_home`, platná adresa, `pending`) od 09:00 do 10:01. Začátek nové rezervace 10:30 leží v mřížce; mezera je 29 minut. Test pak sousední rezervaci smaže a zapíše znovu s koncem 10:00 (mezera 30 minut); nic jiného se nemění.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Test do skupiny časů doplní přepínač s hodnotou 10:30 a vybere ho, klient vyplní jméno, telefon a adresu a odešle formulář.
  4. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  5. Test smaže sousední rezervaci (`removeByCustomerName`) a zapíše novou u klienta od 09:00 do 10:00 (jiné jméno, zaregistrované k úklidu).
  6. Klient znovu načte nabídku pro „U vás doma (přijedeme za vámi)“, službu A a den D (nové načtení, bez staré hlášky) a test přečte seznam nabízených časů.
  7. Klient vybere 10:30, vyplní jméno, telefon a adresu a odešle formulář.
  8. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Se sousedem do 10:01 je mezera k 10:30 jen 29 minut, pauza na přesun je 30, takže se 10:30 nenabídne (nabídne se právě 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00; časy do 10:00 se překrývají se sousedem), odeslání na 10:30 neprojde a nic se neuloží (AK2). Po úpravě souseda o jednu minutu je mezera 30 minut, takže se nabídne právě 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 a odeslání téhož začátku 10:30 projde.
- **Důkaz:** seznam v kroku 2 se rovná očekávanému seznamu a neobsahuje 10:30; po kroku 3 odpověď serverové akce se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem (text `SLOT_TAKEN`, výzva a telefon majitelky), žádné potvrzení; po kroku 4 v tabulce `bookings` žádný řádek s jménem klienta; seznam v kroku 6 se rovná očekávanému seznamu a obsahuje 10:30; po kroku 8 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'client_home'`, den D, začátek 10:30, konec 11:30 v pražském čase; v databázi je právě jedna cizí rezervace dne D (nová, 09:00–10:00)

## TC-04-04: Mezera 29 minut před následující rezervací neprojde, po úpravě o minutu (30 minut) projde (nový u klienta, sousední u nás)

- **AK:** US-04/AK2
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 30; klient vybírá „U vás doma (přijedeme za vámi)“ a sousední rezervace je u nás (jedna masáž u klienta stačí, AK2). Všechno v jednom dni D. Cizí rezervace u nás (`studio`, `pending`) od 11:59 do 12:59. Nová rezervace 10:30–11:30 leží před sousedem; mezera je 29 minut. Test pak souseda smaže a zapíše znovu od 12:00 do 13:00 (mezera 30 minut). Smysl: pauza platí před následující rezervací stejně jako po předchozí a AK2 v ní dělá tutéž jednu minutu rozdílu.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Test do skupiny časů doplní přepínač s hodnotou 10:30 a vybere ho, klient vyplní jméno, telefon a adresu a odešle formulář.
  4. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  5. Test smaže sousední rezervaci (`removeByCustomerName`) a zapíše novou u nás od 12:00 do 13:00 (jiné jméno, zaregistrované k úklidu).
  6. Klient znovu načte nabídku pro „U vás doma (přijedeme za vámi)“, službu A a den D (nové načtení) a test přečte seznam nabízených časů.
  7. Klient vybere 10:30, vyplní jméno, telefon a adresu a odešle formulář.
  8. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Se sousedem od 11:59: nabídne se právě 09:00, 09:30, 10:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (10:30 až 13:00 se překrývá se sousedem nebo od něj nemá 30 minut); 10:30 se nenabídne a odeslání na něj neprojde (AK2). Po úpravě (soused od 12:00): nabídne se právě 09:00, 09:30, 10:00, 10:30, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 a odeslání na 10:30 projde.
- **Důkaz:** seznam v kroku 2 se rovná očekávanému seznamu a neobsahuje 10:30; po kroku 3 odpověď se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem a žádné potvrzení; po kroku 4 žádný řádek s jménem klienta; seznam v kroku 6 se rovná očekávanému seznamu a obsahuje 10:30; po kroku 8 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'client_home'`, den D, začátek 10:30, konec 11:30 v pražském čase

## TC-04-05: U nás se po masáži u klienta nabídne až čas s pauzou na přesun, po masáži u nás bez pauzy

- **AK:** US-04/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** služba A; pauza na přesun 30, pauza u nás 0; klient vybírá „U nás“. V den D cizí rezervace u klienta (`client_home`, platná adresa, `pending`) od 09:00 do 10:00. V den D2 cizí rezervace u nás (`studio`, `pending`) od 09:00 do 10:00 jako protějšek, který ukáže, že pauzu způsobuje místo sousedovy rezervace.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Klient zvolí „U nás“, službu A a den D2 a klikne na „Zobrazit volné časy“.
  4. Test přečte seznam nabízených časů.
- **Očekávaný výsledek:** Den D: 10:00 se nenabídne (chybí pauza na přesun po masáži u klienta), 10:30 se nabídne; seznam je právě 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (09:00, 09:30 a 10:00 chybí) (AK3). Den D2: obě masáže jsou u nás, pauza u nás je 0, takže se nabídne i 10:00; seznam je právě 10:00, 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00.
- **Důkaz:** seznam v kroku 2 se přesně rovná očekávanému seznamu a neobsahuje 10:00; seznam v kroku 4 se přesně rovná očekávanému seznamu a obsahuje 10:00; v databázi má cizí rezervace dne D `location = 'client_home'` a rezervace dne D2 `location = 'studio'` (rozdíl dnů je jen v místě)

## TC-04-06: Odeslání u nás v 10:00 po masáži u klienta neprojde, v 10:30 projde

- **AK:** US-04/AK3
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 30, pauza u nás 0; klient vybírá „U nás“; v den D zatím žádná rezervace ani blokace; jedinečné jméno a telefon klienta pro každé odeslání.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D, klikne na „Zobrazit volné časy“ a vybere 10:00 (je v nabídce, je volný).
  2. Test zapíše do databáze cizí rezervaci u klienta (`client_home`, platná adresa, `pending`) v den D od 09:00 do 10:00.
  3. Klient vyplní jméno a telefon a klikne na „Odeslat rezervaci“.
  4. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  5. Klient znovu načte nabídku (nové načtení) a test ověří, že 10:00 v nabídce není a 10:30 ano.
  6. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  7. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  8. Klient znovu načte nabídku, vybere 10:30, vyplní jméno a telefon a odešle formulář.
  9. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání v krocích 3 a 6 neprojde (chybí pauza na přesun po masáži u klienta, AK3) a nic se neuloží. Odeslání v kroku 8 projde a uloží se na 10:30.
- **Důkaz:** po krocích 3 a 6 vždy odpověď na toto odeslání se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem (v kroku 6 po novém načtení stránky), žádné potvrzení a v tabulce `bookings` žádný řádek s jménem klienta z toho odeslání; po kroku 9 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'studio'`, den D, začátek 10:30, konec 11:30 v pražském čase; v databázi je dál jediná cizí rezervace dne D (09:00–10:00, `client_home`)

## TC-04-07: U klienta se po masáži u nás nabídne až čas s pauzou na přesun a pauza se řídí nastavením

- **AK:** US-04/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** služba A; v den D cizí rezervace u nás (`studio`) ve stavu `confirmed` od 09:00 do 10:00; klient vybírá „U vás doma (přijedeme za vámi)“; pauza u nás 0. Pauza na přesun je v prvním čtení 30, pak 0, pak 60 (nastaví test v databázi, `useRules`; rozsah pauzy je 0 až 60, R-02). Smysl: výsledek musí záviset na nastavené hodnotě, ne na pevné.
- **Kroky:**
  1. Test nastaví pauzu na přesun na 30.
  2. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D a klikne na „Zobrazit volné časy“.
  3. Test přečte seznam nabízených časů.
  4. Test nastaví pauzu na přesun na 0, klient znovu načte nabídku (nové načtení stránky, ne původní stránku) a test přečte seznam.
  5. Test nastaví pauzu na přesun na 60, klient znovu načte nabídku (nové načtení) a test přečte seznam.
- **Očekávaný výsledek:** Při pauze 30: 10:00 se nenabídne, 10:30 ano; seznam je právě 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (AK4). Při pauze 0: obě masáže jsou u nás i u klienta, ale mezera 0 stačí, takže se nabídne i 10:00 (seznam 10:00 až 16:00, 13 časů). Při pauze 60: 10:30 se nenabídne (mezera 30 minut nestačí), první čas je 11:00 (seznam 11:00 až 16:00, 11 časů).
- **Důkaz:** seznam v kroku 3 se rovná očekávanému seznamu a neobsahuje 10:00; seznam v kroku 4 se rovná 10:00, 10:30, … 16:00 (13 časů); seznam v kroku 5 se rovná 11:00, 11:30, … 16:00 (11 časů); každý seznam je z nového načtení stránky po změně pravidla; stav cizí rezervace v databázi je `confirmed`

## TC-04-08: Odeslání u klienta v 10:00 po masáži u nás neprojde, v 10:30 projde

- **AK:** US-04/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 30, pauza u nás 0; klient vybírá „U vás doma (přijedeme za vámi)“ a vyplňuje platnou adresu; v den D zatím žádná rezervace ani blokace; jedinečné jméno a telefon klienta pro každé odeslání.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D, klikne na „Zobrazit volné časy“ a vybere 10:00 (je v nabídce, je volný).
  2. Test zapíše do databáze cizí rezervaci u nás (`studio`, `confirmed`) v den D od 09:00 do 10:00.
  3. Klient vyplní jméno, telefon a adresu a klikne na „Odeslat rezervaci“.
  4. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  5. Klient znovu načte nabídku (nové načtení) a test ověří, že 10:00 v nabídce není a 10:30 ano.
  6. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno, telefon a adresu a odešle formulář.
  7. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  8. Klient znovu načte nabídku, vybere 10:30, vyplní jméno, telefon a adresu a odešle formulář.
  9. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání v krocích 3 a 6 neprojde (chybí pauza na přesun po masáži u nás, když je nová u klienta, AK4) a nic se neuloží. Odeslání v kroku 8 projde a uloží se na 10:30.
- **Důkaz:** po krocích 3 a 6 vždy odpověď na toto odeslání se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem (v kroku 6 po novém načtení stránky), žádné potvrzení a žádný řádek s jménem klienta z toho odeslání; po kroku 9 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'client_home'`, den D, začátek 10:30, konec 11:30 v pražském čase; v databázi je dál jediná cizí rezervace dne D (09:00–10:00, `studio`, `confirmed`)

## TC-04-09: Masáž u klienta na začátku i na konci pracovní doby projde bez pauzy před první a po poslední

- **AK:** US-04/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A (60 minut); pauza na přesun 30; klient vybírá „U vás doma (přijedeme za vámi)“ a vyplňuje platnou adresu; v den D žádná rezervace ani blokace (rozvrh 9:00–17:00). První masáž dne začíná přesně při otevření, poslední končí přesně při zavření.
- **Kroky:**
  1. Klient A otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D, klikne na „Zobrazit volné časy“ a test přečte seznam nabízených časů.
  2. Klient A vybere 09:00, vyplní jméno, telefon a adresu a odešle formulář.
  3. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta A.
  4. Klient B otevře nabídku pro „U vás doma (přijedeme za vámi)“, službu A a den D a test přečte seznam nabízených časů.
  5. Klient B vybere 16:00, vyplní jméno, telefon a adresu a odešle formulář.
  6. Test počká na výsledek odeslání a načte z databáze rezervace podle jmen klientů A a B.
- **Očekávaný výsledek:** Na prázdném dni se nabízí všech 15 časů od 09:00 do 16:00, tedy i první a poslední (před první a po poslední masáži dne se mezera nevyžaduje, AK5). Odeslání na 09:00 projde. Po ní se klientovi B nabídne právě 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (rezervace A blokuje čas do 10:00 a pauzu 30 minut za ní). Odeslání na 16:00 projde: poslední masáž dne končí přesně v 17:00.
- **Důkaz:** seznam v kroku 1 se přesně rovná 15 časům 09:00 až 16:00; po kroku 3 právě 1 řádek A: `status = 'pending'`, `location = 'client_home'`, den D, začátek 09:00, konec 10:00; seznam v kroku 4 se rovná očekávanému seznamu; po kroku 6 právě 1 řádek B: `status = 'pending'`, `location = 'client_home'`, den D, začátek 16:00, konec 17:00, a řádek A beze změny

## TC-04-10: Při pauze u nás 15 minut se po masáži u nás 9:00–10:00 nenabídne 10:00, nabídne se 10:30

- **AK:** US-04/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** služba A; pauza u nás 15 (`home_pause_minutes = 15`), interval 30, pauza na přesun 30; klient vybírá „U nás“; v den D cizí rezervace u nás ve stavu `pending` od 09:00 do 10:00.
- **Kroky:**
  1. Test nastaví pauzu u nás na 15.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  3. Test přečte seznam nabízených časů.
- **Očekávaný výsledek:** 10:00 se nenabídne (mezera 0 minut je kratší než pauza 15), další nabízený je 10:30; seznam je právě 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (AK6). Protože mřížka je po 30 minutách, 10:15 neexistuje.
- **Důkaz:** seznam voleb ve skupině „Čas“ se přesně rovná očekávanému seznamu a neobsahuje 10:00; v tabulce `booking_rules` je `home_pause_minutes = 15` (příčinou je nastavená pauza)

## TC-04-11: Odeslání u nás v 10:00 při pauze u nás 15 minut neprojde, v 10:30 projde

- **AK:** US-04/AK6
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-10, jen v den D zatím žádná rezervace; jedinečné jméno a telefon klienta pro každé odeslání.
- **Kroky:**
  1. Test nastaví pauzu u nás na 15.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D, klikne na „Zobrazit volné časy“ a vybere 10:00 (je v nabídce, je volný).
  3. Test zapíše do databáze cizí rezervaci u nás (`studio`, `pending`) v den D od 09:00 do 10:00.
  4. Klient vyplní jméno a telefon a klikne na „Odeslat rezervaci“.
  5. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  6. Klient znovu načte nabídku (nové načtení) a test ověří, že 10:00 v nabídce není a 10:30 ano.
  7. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  8. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  9. Klient znovu načte nabídku, vybere 10:30, vyplní jméno a telefon a odešle formulář.
  10. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání v krocích 4 a 7 neprojde a nic se neuloží (AK6). Odeslání v kroku 9 projde a uloží se na 10:30.
- **Důkaz:** po krocích 4 a 7 vždy odpověď na toto odeslání se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem (v kroku 7 po novém načtení stránky), žádné potvrzení a v tabulce `bookings` žádný řádek s jménem klienta z toho odeslání; po kroku 10 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'studio'`, den D, začátek 10:30, konec 11:30 v pražském čase; v databázi je dál jediná cizí rezervace dne D (09:00–10:00)

## TC-04-12: Pauza u nás 15 minut: mezera 15 minut projde, 14 minut ne (a nepoužije se pauza na přesun)

- **AK:** US-04/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza u nás 15, pauza na přesun 30 (výchozí); klient vybírá „U nás“. V den D cizí rezervace u nás ve stavu `pending` od 09:00 do 09:45 (neleží na mřížce, mezera k 10:00 je právě 15 minut). V den D2 cizí rezervace u nás ve stavu `pending` od 09:00 do 09:46 (mezera k 10:00 je 14 minut). Smysl: pauza u nás je 15, ne 30 a ne celý interval; mřížka s hrubším krokem jinak tuto hranici neukáže.
- **Kroky:**
  1. Test nastaví pauzu u nás na 15.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  3. Test přečte seznam nabízených časů.
  4. Klient vybere 10:00, vyplní jméno a telefon a odešle formulář.
  5. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  6. Klient zvolí „U nás“, službu A a den D2 a klikne na „Zobrazit volné časy“ (nové načtení), test přečte seznam nabízených časů.
  7. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  8. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  9. Klient znovu načte nabídku, vybere 10:30, vyplní jméno a telefon a odešle formulář.
  10. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Den D: mezera 15 minut se rovná pauze u nás, takže se nabídne 10:00 (seznam právě 10:00, 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00) a odeslání na 10:00 projde. Den D2: mezera 14 minut je kratší než pauza, takže se 10:00 nenabídne (seznam právě 10:30 až 16:00, 12 časů), odeslání na 10:00 neprojde a odeslání na 10:30 projde (AK6).
- **Důkaz:** seznam v kroku 3 se rovná očekávanému seznamu a obsahuje 10:00; po kroku 5 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'studio'`, den D, začátek 10:00, konec 11:00; seznam v kroku 6 se rovná očekávanému seznamu a neobsahuje 10:00; po kroku 8 odpověď na toto odeslání se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem, žádné potvrzení a žádný řádek s jménem klienta z kroku 7; po kroku 10 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'studio'`, den D2, začátek 10:30, konec 11:30 v pražském čase

## TC-04-13: Masáž u klienta končící ve 12:00 se před blokací od 12:00 nabídne bez pauzy

- **AK:** US-04/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** služba A; pauza na přesun 30; klient vybírá „U vás doma (přijedeme za vámi)“. V den D blokace od 12:00 do 13:00 zapsaná přímo do tabulky `blocks`, žádná rezervace. V den D2 jako protějšek cizí rezervace u klienta (`client_home`, platná adresa, `pending`) od 12:00 do 13:00, žádná blokace.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Klient zvolí „U vás doma (přijedeme za vámi)“, službu A a den D2 a klikne na „Zobrazit volné časy“.
  4. Test přečte seznam nabízených časů.
- **Očekávaný výsledek:** Den D: nabídne se právě 09:00, 09:30, 10:00, 10:30, 11:00, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00. Čas 11:00 (masáž u klienta končí přesně ve 12:00) se nabízí bez pauzy před blokací (AK7); stejně 13:00 hned za blokací; 11:30, 12:00 a 12:30 chybí, protože zasahují do blokace. Den D2: u rezervace u klienta místo blokace se 11:00 nenabídne a nejpozdější nabízený začátek před ní je 10:30 (končí v 11:30, mezera 30 minut); seznam začíná v 09:00 a je právě 09:00, 09:30, 10:00, 10:30, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (za rezervací se kvůli pauze nabídne až 13:30, ne 13:00).
- **Důkaz:** seznam v kroku 2 se přesně rovná očekávanému seznamu a obsahuje 11:00 i 13:00; seznam v kroku 4 se přesně rovná očekávanému seznamu a neobsahuje 11:00 ani 13:00; v tabulce `blocks` je jediná blokace dne D (12:00–13:00)

## TC-04-14: Odeslání u klienta končící ve 12:00 před blokací projde, před rezervací u klienta ne

- **AK:** US-04/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-13; jedinečné jméno a telefon klienta pro každé odeslání; klient vyplňuje platnou adresu.
- **Kroky:**
  1. Klient A otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D, klikne na „Zobrazit volné časy“, vybere 11:00, vyplní jméno, telefon a adresu a odešle formulář.
  2. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta A.
  3. Klient B otevře nabídku pro „U vás doma (přijedeme za vámi)“, službu A a den D, vybere 13:00 (začátek hned za blokací), vyplní jméno, telefon a adresu a odešle formulář.
  4. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta B.
  5. Klient C otevře nabídku pro „U vás doma (přijedeme za vámi)“, službu A a den D2 a klikne na „Zobrazit volné časy“.
  6. Test do skupiny časů doplní přepínač s hodnotou 11:00 a vybere ho, klient C vyplní jméno, telefon a adresu a odešle formulář.
  7. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta C.
- **Očekávaný výsledek:** Den D: odeslání na 11:00 (masáž u klienta končí ve 12:00, blokace začíná ve 12:00) projde bez pauzy před blokací (AK7), odeslání na 13:00 projde bez pauzy za blokací. Den D2: stejný čas 11:00 před rezervací u klienta od 12:00 neprojde (chybí pauza na přesun) a nic se neuloží; tím je příčinou rozdílu blokace, ne čas ani místo.
- **Důkaz:** po kroku 2 právě 1 řádek A: `status = 'pending'`, `location = 'client_home'`, den D, začátek 11:00, konec 12:00 v pražském čase; po kroku 4 právě 1 řádek B: `status = 'pending'`, `location = 'client_home'`, den D, začátek 13:00, konec 14:00; po kroku 6 odpověď na toto odeslání se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem, žádné potvrzení a v tabulce `bookings` žádný řádek s jménem klienta C

## TC-04-15: Přes půlnoc se pauza nevyžaduje: masáž u klienta končí ve 24:00, další u klienta začíná v 0:00 dalšího dne

- **AK:** US-04/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A (60 minut); pauza na přesun 30; interval 30. Test nastaví hodiny serveru na dnešek 12:00 pražského času (`serverClock`, `pragueInstant`), aby den D (pozítří) nezávisel na půlnoci; den D je pozítří (jakýkoli den v týdnu), den D+1 následující. Test oba dny nastaví jako otevřené 00:00–24:00 (`setWeekday`, rozvrh 9:00–17:00 s tím neprojde) a ověří, že ani jeden není den přechodu na letní nebo zimní čas (poslední neděle v březnu a v říjnu); jinak `BLOKOVÁNO`. Ověří také, že 23:00 a 00:00 jsou v mřížce (od otevření v 0:00 po 30 minutách). Cizí rezervace u klienta (`client_home`, platná adresa, `pending`) ve dni D od 23:00 do 24:00; jiná rezervace ani blokace v obou dnech není. Smysl: pauza se vyžaduje jen mezi masážemi téhož dne, před první masáží dne se nevyžaduje, ani když předchozí den skončil ve stejný okamžik (`availability.ts:120-121`, `sameDay`, štítek `kód`; R-02/AK4, AK5 v US-04). Klient vybírá „U vás doma (přijedeme za vámi)“.
- **Kroky:**
  1. Test nastaví hodiny serveru a rozvrh obou dnů a zapíše cizí rezervaci.
  2. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D+1 a klikne na „Zobrazit volné časy“.
  3. Test přečte seznam nabízených časů.
  4. Klient vybere 00:00, vyplní jméno, telefon a adresu a odešle formulář.
  5. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Ve dni D+1 se nabídne všech 47 začátků po 30 minutách od 00:00 do 23:00 (služba musí skončit do 24:00), tedy i 00:00 a 00:30: sousední masáž u klienta skončila ve 24:00 dne D, ale jiný den se pauza nepočítá. Odeslání na 00:00 projde.
- **Důkaz:** seznam v kroku 3 se přesně rovná 47 časům 00:00 až 23:00 po 30 minutách a obsahuje 00:00 a 00:30; po kroku 5 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'client_home'`, den D+1, začátek 00:00, konec 01:00 v pražském čase; cizí rezervace dne D je beze změny (konec jako okamžik se rovná začátku nové rezervace, porovnáno přes `instantsOf`)

## TC-04-16: Přes půlnoc se pauza nevyžaduje: masáž u klienta začíná v 0:00, předchozí den u klienta končí ve 24:00

- **AK:** US-04/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-15 (hodiny serveru na dnešek 12:00, den D a D+1 otevřené 00:00–24:00, žádný není den přechodu času, pauza na přesun 30, služba A). Cizí rezervace u klienta (`client_home`, platná adresa, `pending`) ve dni D+1 od 00:00 do 01:00; jiná rezervace ani blokace v obou dnech není. Nová masáž u klienta začíná 23:00 dne D a končí ve 24:00. Je to druhý směr téhož pravidla (nová rezervace je před sousedem z jiného dne).
- **Kroky:**
  1. Test nastaví hodiny serveru a rozvrh obou dnů a zapíše cizí rezervaci.
  2. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D a klikne na „Zobrazit volné časy“.
  3. Test přečte seznam nabízených časů.
  4. Klient vybere 23:00, vyplní jméno, telefon a adresu a odešle formulář.
  5. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Ve dni D se nabídne všech 47 začátků od 00:00 do 23:00 po 30 minutách, tedy i 23:00 (23:00 je v mřížce a končí ve 24:00, těsně před sousedem dalšího dne, který začíná v 0:00): jiný den se pauza nepočítá. Odeslání na 23:00 projde.
- **Důkaz:** seznam v kroku 3 se přesně rovná 47 časům 00:00 až 23:00 a obsahuje 23:00; po kroku 5 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'client_home'`, den D, začátek 23:00, konec 24:00 (v pražském čase 00:00 dalšího dne, porovnáno přes `instantsOf`); cizí rezervace dne D+1 je beze změny

## TC-04-17: Pauza u nás 15 minut platí i před následující rezervací u nás: mezera 14 minut ne, 15 minut ano

- **AK:** US-04/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza u nás 15, pauza na přesun 30; klient vybírá „U nás“. Nová masáž 10:00–11:00 leží před sousedem. V den D cizí rezervace u nás ve stavu `pending` od 11:14 do 12:14 (mezera 14 minut). V den D2 cizí rezervace u nás ve stavu `pending` od 11:15 do 12:15 (mezera 15 minut).
- **Kroky:**
  1. Test nastaví pauzu u nás na 15.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  3. Test přečte seznam nabízených časů.
  4. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  5. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  6. Klient zvolí „U nás“, službu A a den D2 a klikne na „Zobrazit volné časy“ (nové načtení), test přečte seznam nabízených časů.
  7. Klient vybere 10:00, vyplní jméno a telefon a odešle formulář.
  8. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Den D: mezera 14 minut je kratší než pauza 15, takže se 10:00 nenabídne (seznam právě 09:00, 09:30, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00) a odeslání na 10:00 neprojde (AK6). Den D2: mezera 15 minut stačí, takže se nabídne i 10:00 (seznam právě 09:00, 09:30, 10:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00) a odeslání na 10:00 projde.
- **Důkaz:** seznam v kroku 3 se rovná očekávanému seznamu a neobsahuje 10:00; po kroku 4 odpověď na toto odeslání se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem, žádné potvrzení; po kroku 5 žádný řádek s jménem klienta; seznam v kroku 6 se rovná očekávanému seznamu a obsahuje 10:00; po kroku 8 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'studio'`, den D2, začátek 10:00, konec 11:00 v pražském čase

## TC-04-18: Smíšená dvojice s pauzou na přesun 30 a pauzou u nás 15: mezera 30 minut projde, 29 ne (pauzy se nesčítají a nebere se menší)

- **AK:** US-04/AK4
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 30, pauza u nás 15; klient vybírá „U vás doma (přijedeme za vámi)“. Směr: sousední rezervace u nás (`studio`, `pending`) předchází, nová je u klienta. V den D soused 09:00–10:00 (mezera k 10:30 je 30 minut: součet pauz 45 by ji odmítl). V den D2 soused 09:00–10:01 (mezera k 10:30 je 29 minut: menší pauza 15 by ji propustila).
- **Kroky:**
  1. Test nastaví pauzu na přesun na 30 a pauzu u nás na 15.
  2. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D a klikne na „Zobrazit volné časy“.
  3. Test přečte seznam nabízených časů.
  4. Klient vybere 10:30, vyplní jméno, telefon a adresu a odešle formulář.
  5. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  6. Klient zvolí „U vás doma (přijedeme za vámi)“, službu A a den D2 a klikne na „Zobrazit volné časy“ (nové načtení), test přečte seznam nabízených časů.
  7. Test do skupiny časů doplní přepínač s hodnotou 10:30 a vybere ho, klient vyplní jméno, telefon a adresu a odešle formulář.
  8. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Den D: u dvojice jedna u nás a jedna u klienta platí pauza na přesun 30 (R-02), ne součet ani menší hodnota: nabídne se právě 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 a odeslání na 10:30 projde. Den D2: mezera 29 minut nestačí, takže se 10:30 nenabídne (seznam právě 11:00 až 16:00, 11 časů) a odeslání na něj neprojde.
- **Důkaz:** seznam v kroku 3 se rovná očekávanému seznamu a obsahuje 10:30; po kroku 5 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'client_home'`, den D, začátek 10:30, konec 11:30; seznam v kroku 6 se rovná očekávanému seznamu a neobsahuje 10:30; po kroku 8 odpověď na toto odeslání se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem, žádné potvrzení a žádný řádek s jménem klienta z kroku 7

## TC-04-19: Smíšená dvojice s pauzou na přesun 0 a pauzou u nás 15: bez mezery projde, dvojice obou u nás ne (nebere se větší z pauz)

- **AK:** US-04/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 0, pauza u nás 15; v den D klient vybírá „U nás“ a sousední rezervace je u klienta (`client_home`, platná adresa, `pending`) od 09:00 do 10:00 (směr: soused u klienta předchází, nová je u nás; opačný směr než TC-04-18). V den D2 klient vybírá „U nás“ a soused je u nás (`studio`, `pending`) od 09:00 do 10:00 jako protějšek, který ukáže, že pauza u nás 15 platí.
- **Kroky:**
  1. Test nastaví pauzu na přesun na 0 a pauzu u nás na 15.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  3. Test přečte seznam nabízených časů.
  4. Klient vybere 10:00, vyplní jméno a telefon a odešle formulář.
  5. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  6. Klient zvolí „U nás“, službu A a den D2 a klikne na „Zobrazit volné časy“ (nové načtení), test přečte seznam nabízených časů.
  7. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  8. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Den D: jedna masáž je u klienta, takže platí pauza na přesun 0 a mezera 0 minut stačí: nabídne se právě 10:00, 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 a odeslání na 10:00 projde (větší z obou pauz, 15, by ho odmítla). Den D2: obě masáže jsou u nás, platí pauza u nás 15, takže se 10:00 nenabídne (seznam právě 10:30 až 16:00, 12 časů) a odeslání na 10:00 neprojde.
- **Důkaz:** seznam v kroku 3 se rovná očekávanému seznamu a obsahuje 10:00; po kroku 5 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'studio'`, den D, začátek 10:00, konec 11:00; seznam v kroku 6 se rovná očekávanému seznamu a neobsahuje 10:00; po kroku 8 odpověď na toto odeslání se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem, žádné potvrzení a žádný řádek s jménem klienta z kroku 7

## TC-04-20: Masáž u nás před následující masáží u klienta potřebuje pauzu na přesun

- **AK:** US-04/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 30, pauza u nás 0; klient vybírá „U nás“. V den D cizí rezervace u klienta (`client_home`, platná adresa, `pending`) od 12:00 do 13:00. V den D2 cizí rezervace u nás (`studio`, `pending`) od 12:00 do 13:00 jako protějšek, který ukáže, že pauzu způsobuje místo následující rezervace. Smysl: pauza na přesun platí i před následující masáží u klienta, ne jen po návratu od něj.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Test do skupiny časů doplní přepínač s hodnotou 11:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  4. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  5. Klient znovu načte nabídku pro „U nás“, službu A a den D (nové načtení), vybere 10:30, vyplní jméno a telefon a odešle formulář.
  6. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  7. Klient zvolí „U nás“, službu A a den D2 a klikne na „Zobrazit volné časy“.
  8. Test přečte seznam nabízených časů.
- **Očekávaný výsledek:** Den D: nabídne se právě 09:00, 09:30, 10:00, 10:30, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (11:00 až 13:00 se překrývá s masáží u klienta nebo před ní nenechá 30 minut). Podvržené 11:00 neprojde a nic se neuloží (AK3). Odeslání 10:30 projde. Den D2: obě masáže jsou u nás, pauza u nás je 0, takže se nabídne i 11:00; seznam je právě 09:00, 09:30, 10:00, 10:30, 11:00, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00.
- **Důkaz:** seznam v kroku 2 se přesně rovná očekávanému seznamu a neobsahuje 11:00; po kroku 3 odpověď se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem a žádné potvrzení; po kroku 4 žádný řádek s jménem klienta; po kroku 6 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'studio'`, den D, začátek 10:30, konec 11:30 v pražském čase; seznam v kroku 8 se přesně rovná očekávanému seznamu a obsahuje 11:00

## TC-04-40: Masáž u nás končící ve 12:00 před blokací od 12:00 projde i s nenulovou pauzou u nás

- **AK:** US-04/AK7
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 30, pauza u nás 15; klient vybírá „U nás“. V den D blokace od 12:00 do 13:00 zapsaná přímo do tabulky `blocks`, žádná rezervace. V den D2 jako protějšek cizí rezervace u nás (`studio`, `pending`) od 12:00 do 13:00, žádná blokace. Smysl: TC-04-13 a TC-04-14 zkoušejí blokaci jen s pauzou u nás 0 a s novou masáží u klienta, takže chyba „kolem blokace se počítá pauza u nás“ by jimi prošla. AK7 uvádí příklad u klienta, pravidlo specifikace platí pro každou masáž: „Mezi masáží a blokací se pauza nevyžaduje“ (R-02/AK7, zdroj US-04/AK7; kód: blokace se porovnává bez pauzy, `app_src/src/modules/bookings/domain/availability.ts:112-113`, štítek `kód`). Protějšek v D2 ukazuje, že pauza u nás 15 je opravdu zapnutá: u rezervace místo blokace platí.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Klient A vybere 11:00, vyplní jméno a telefon a odešle formulář; test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta A.
  4. Klient B otevře nabídku pro „U nás“, službu A a den D (nové načtení), vybere 13:00 (začátek hned za blokací), vyplní jméno a telefon a odešle formulář; test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta B.
  5. Klient C otevře nabídku pro „U nás“, službu A a den D2 a klikne na „Zobrazit volné časy“; test přečte seznam nabízených časů.
  6. Test do skupiny časů doplní přepínač s hodnotou 11:00 a vybere ho, klient C vyplní jméno a telefon a odešle formulář.
  7. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta C.
- **Očekávaný výsledek:** Den D: nabídne se právě 09:00, 09:30, 10:00, 10:30, 11:00, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00. Čas 11:00 (masáž končí přesně ve 12:00) i 13:00 (začíná přesně v 13:00) se nabízí, pauza u nás se kolem blokace nepočítá (AK7); 11:30, 12:00 a 12:30 chybí, protože zasahují do blokace. Odeslání na 11:00 i na 13:00 projde. Den D2: u rezervace u nás místo blokace platí pauza u nás 15, takže se 11:00 ani 13:00 nenabídne (mezera 0); seznam je právě 09:00, 09:30, 10:00, 10:30, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00. Podvržené 11:00 v D2 neprojde a nic se neuloží; příčinou rozdílu je blokace, ne čas ani místo.
- **Důkaz:** seznam v kroku 2 se přesně rovná očekávanému seznamu a obsahuje 11:00 i 13:00; po kroku 3 právě 1 řádek A: `status = 'pending'`, `location = 'studio'`, den D, začátek 11:00, konec 12:00 v pražském čase; po kroku 4 právě 1 řádek B: `status = 'pending'`, `location = 'studio'`, den D, začátek 13:00, konec 14:00; seznam v kroku 5 se přesně rovná očekávanému seznamu a neobsahuje 11:00 ani 13:00; po kroku 6 odpověď na toto odeslání se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem, žádné potvrzení a v tabulce `bookings` žádný řádek s jménem klienta C; v tabulce `blocks` je jediná blokace dne D (12:00–13:00)
