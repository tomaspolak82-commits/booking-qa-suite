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

- **Dny a rozvrh.** Den D je první otevřený den od pozítří, den D2 následující otevřený den (jako v US-02). Test před během ověří, že oba dny jsou otevřené 9:00–17:00 (`testSettings.requireOpeningHours`); při rozdílu je výsledek `BLOKOVÁNO`. Hodiny serveru se neřídí, stačí skutečný čas. Test casy, které potřebují dvě stavy téhož pravidla (mezera 29 a 30 minut), je dávají na dny D a D2 se stejným rozvrhem a stejnou službou, protože druhý stav v jednom dni by vyžadoval změnu už zapsaných dat. Rozdíl mezi dny není pravidlem pod testem: oba dny jsou otevřené 9:00–17:00, pravidla jsou stejná.
- **Pravidla.** Každý test nastaví `testSettings.useRules(...)`: interval 30 minut, uzávěrka 18, nejzazší termín 90 dní, pauza na přesun a pauza u nás podle test casu. Kde test case pauzy neuvádí, je pauza na přesun 30 a pauza u nás 0 (výchozí podle `app_src/migrations/0004_settings.sql`, štítek `kód`). Hodnoty se po testu vrátí i při pádu. Pauzu nastavuje test přímo v databázi jako předpoklad; samotná změna nastavení patří do US-15.
- **Služba.** Služba klienta je aktivní, jedinečně pojmenovaná, 60 minut (služba A z US-02). Sousední rezervace má začátek a konec podle test casu, nezávisle na délce služby (aplikace čte jen začátek a konec).
- **Místo.** „U nás“ je `studio`, „U vás doma (přijedeme za vámi)“ je `client_home` (`data/booking-data.ts`, `CLIENT_HOME_PLACE`). Kdo rezervuje u klienta, vyplní platnou adresu (`VALID_ADDRESS`); cizí rezervace u klienta má v databázi platnou adresu. Test case vždy říká, kde je sousední rezervace a kde nová. Pauza se počítá podle místa odeslané rezervace (`app_src/src/modules/bookings/api.ts:189`, `dayInput`; štítek `kód`), takže nabídka i odeslání musí mít týž výsledek jen tehdy, když klient pošle totéž místo, pro které nabídku vidí. Odeslání s jiným místem než nabídka patří US-01/AK11.
- **Mezera.** Mezera je čas mezi koncem jedné masáže a začátkem druhé. Aplikace ji hlídá s ostrým porovnáním (`app_src/src/modules/bookings/domain/availability.ts:69-70`, `overlaps`; štítek `kód`): mezera přesně rovná pauze projde, o minutu kratší ne. Konkrétní minuty 29 a 30 předepisuje AK2, ostatní minuty v test casech jsou z téhož pravidla. Pauza platí před sousední rezervací i za ní (`availability.ts:69-70`; obě nerovnosti).
- **Seznam nabízených časů.** Test porovnává celý seznam s očekávaným seznamem napsaným z pravidel: mřížka po 30 minutách od 9:00, 60minutová služba musí skončit do 17:00 (nejdřív 09:00, nejpozději 16:00, celkem 15 časů bez překážek, `data/offer-times.ts`, `ALL_STARTS_60`), bez překryvu a s mezerou podle místa. Mřížka zůstává stejná, dokud se nezmění interval (AK8 a dál patří druhé dávce). Seznam je po načtení stránky s nabídkou; test čeká na vykreslený formulář, ne na čas.
- **Co dokazuje odmítnutí.** Dvě věci dohromady: prvek s rolí `alert` s hláškou obsazeného času (`SLOT_TAKEN`; i odmítnutí pro krátkou mezeru vrací tento kód, `availability.ts:124, 133`; text z `data/`, štítek `kód`: specifikace znění nepředepisuje) a databáze bez řádku s jedinečným jménem klienta. Každé odmítnutí má v témže test casu protějšek, který projde a uloží se (volný čas téhož dne, nebo týž čas na dni s mezerou o minutu delší): ostatní údaje jsou tedy platné a příčinou odmítnutí je jen mezera.
- **Co dokazuje přijetí.** Řádek v tabulce `bookings` s jedinečným jménem klienta, stavem `pending`, požadovaným místem a začátkem a koncem ve zvoleném čase (pražský čas), ne hláška „Děkujeme, rezervaci jsme přijali“.
- **Dvě cesty odmítnutí.** Tam, kde AK říká „neprojde“ u času, který se jinak nabízí, má test case dvě odeslání: se zastaralou nabídkou (klient vybral čas, teprve potom test zapsal sousední rezervaci) a s podvrženým časem, který se v nabídce nevyskytuje (jako v US-02). Kontrolu dělá jeden kód pro nabídku i odeslání (`availability.ts:5-6`, `checkStart`). Kde je čas pro mezeru jen o minutu od hranice a v nabídce není, stačí podvržený čas.
- **Co chybí v `support/` a `pages/`.** Nic, co by test casy nemohly vzít z existujícího: sousední rezervace s libovolným koncem, místem a stavem `TestBookings.insertOccupying`, blokace `TestBlocks.insert`, pravidla `testSettings.useRules`, rozvrh `requireOpeningHours`, nabídka `BookingOffer.showOffer` a `offeredTimes`, podvržený čas `addTimeOption`, adresa `fillAddress`. Změnu pauzy uprostřed testu (TC-04-07) dělá opakované volání `useRules`. Očekávané seznamy časů se píšou v testech nebo v `data/`.
- **Úklid a limity.** Každé odeslání má jedinečné jméno (zaregistrované k úklidu před odesláním) a jedinečný telefon, klient posílá vlastní adresu v `x-forwarded-for`, takže ho nezastaví limit 10 rezervací za hodinu ani 2 budoucích na telefon.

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
- **Důkaz:** po kroku 2 řádek A: `status = 'pending'`, `location = 'studio'`, začátek 09:00 a konec 10:00 v pražském čase; seznam v kroku 4 se přesně rovná očekávanému seznamu; po kroku 6 řádek B: `status = 'pending'`, začátek 10:00, konec 11:00, a řádek A beze změny; obě rezervace dne D jsou nezrušené (počet řádků z tohoto testu = 2)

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
- **Důkaz:** seznam voleb ve skupině „Čas“ se přesně rovná očekávanému seznamu; po kroku 4 řádek klienta: `status = 'pending'`, začátek 10:00, konec 11:00; v databázi jsou nezrušené rezervace dne D z tohoto testu právě tři (09:00, 10:00, 11:00)

## TC-04-03: Mezera 29 minut u klienta neprojde, mezera 30 minut projde

- **AK:** US-04/AK2
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 30 (`travel_pause_minutes = 30`); klient vybírá „U vás doma (přijedeme za vámi)“. V den D cizí rezervace u klienta ve stavu `pending` od 09:00 do 10:01. V den D2 cizí rezervace u klienta ve stavu `pending` od 09:00 do 10:00. Začátek nové rezervace 10:30 leží v mřížce a v obou dnech je stejný; liší se jen konec sousední rezervace o jednu minutu (mezera 29 minut ve dni D, 30 ve dni D2).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Test do skupiny časů doplní přepínač s hodnotou 10:30 a vybere ho, klient vyplní jméno, telefon a adresu a odešle formulář.
  4. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  5. Klient vybere 11:00 (volný, od sousedů vzdálený 59 minut), vyplní jméno, telefon a adresu a odešle formulář.
  6. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  7. Klient otevře nabídku pro „U vás doma (přijedeme za vámi)“, službu A a den D2 a test přečte seznam nabízených časů.
  8. Klient vybere 10:30, vyplní jméno, telefon a adresu a odešle formulář.
  9. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Den D: mezera mezi koncem 10:01 a začátkem 10:30 je 29 minut, pauza na přesun je 30, takže 10:30 se nenabídne (nabídne se právě 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00; časy do 10:00 se překrývají se sousedem) a odeslání na 10:30 neprojde a nic se neuloží (AK2). Odeslání na 11:00 projde. Den D2: mezera 30 minut stačí, nabídne se právě 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 a odeslání na 10:30 projde.
- **Důkaz:** seznam v kroku 2 se rovná očekávanému seznamu a neobsahuje 10:30; po kroku 3 prvek s rolí `alert` s textem `SLOT_TAKEN`, žádné potvrzení a v tabulce `bookings` žádný řádek s jménem klienta z kroku 3; po kroku 5 řádek s jménem klienta, `status = 'pending'`, `location = 'client_home'`, začátek 11:00 v pražském čase; seznam v kroku 7 se rovná očekávanému seznamu a obsahuje 10:30; po kroku 8 řádek s jménem klienta, `status = 'pending'`, `location = 'client_home'`, začátek 10:30 v pražském čase

## TC-04-04: Mezera 29 minut před následující rezervací neprojde, 30 minut projde (nový u klienta, sousední u nás)

- **AK:** US-04/AK2
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 30; klient vybírá „U vás doma (přijedeme za vámi)“ a sousední rezervace je u nás (jedna masáž u klienta stačí, AK2). V den D cizí rezervace u nás ve stavu `pending` od 11:59 do 12:59. V den D2 cizí rezervace u nás ve stavu `pending` od 12:00 do 13:00. Nová rezervace 10:30–11:30 leží před sousedem; mezera je ve dni D 29 minut, ve dni D2 30 minut. Smysl: pauza platí před následující rezervací stejně jako po předchozí a AK2 v ní dělá tutéž jednu minutu rozdílu.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Test do skupiny časů doplní přepínač s hodnotou 10:30 a vybere ho, klient vyplní jméno, telefon a adresu a odešle formulář.
  4. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  5. Klient otevře nabídku pro „U vás doma (přijedeme za vámi)“, službu A a den D2 a test přečte seznam nabízených časů.
  6. Klient vybere 10:30, vyplní jméno, telefon a adresu a odešle formulář.
  7. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Den D: nabídne se právě 09:00, 09:30, 10:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (10:30 až 13:00 se překrývá se sousedem nebo od něj nemá 30 minut); 10:30 se nenabídne a odeslání na něj neprojde (AK2). Den D2: nabídne se právě 09:00, 09:30, 10:00, 10:30, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 a odeslání na 10:30 projde.
- **Důkaz:** seznam v kroku 2 se rovná očekávanému seznamu a neobsahuje 10:30; po kroku 3 prvek s rolí `alert` s textem `SLOT_TAKEN`, žádné potvrzení a žádný řádek s jménem klienta z kroku 3; seznam v kroku 5 se rovná očekávanému seznamu a obsahuje 10:30; po kroku 6 řádek s jménem klienta, `status = 'pending'`, `location = 'client_home'`, začátek 10:30, konec 11:30 v pražském čase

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
  4. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  5. Klient klikne na „Zobrazit volné časy“ znovu a test ověří, že 10:00 v nabídce není a 10:30 ano.
  6. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  7. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  8. Klient vybere 10:30, vyplní jméno a telefon a odešle formulář.
  9. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání v krocích 3 a 6 neprojde (chybí pauza na přesun po masáži u klienta, AK3) a nic se neuloží. Odeslání v kroku 8 projde a uloží se na 10:30.
- **Důkaz:** po krocích 3 a 6 prvek s rolí `alert` s textem `SLOT_TAKEN`, žádné potvrzení a v tabulce `bookings` žádný řádek s jménem klienta z toho odeslání; po kroku 9 řádek s jménem klienta, `status = 'pending'`, `location = 'studio'`, začátek 10:30 v pražském čase; v databázi je dál jediná cizí rezervace dne D (09:00–10:00, `client_home`)

## TC-04-07: U klienta se po masáži u nás nabídne až čas s pauzou na přesun a pauza se řídí nastavením

- **AK:** US-04/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** služba A; v den D cizí rezervace u nás (`studio`) ve stavu `confirmed` od 09:00 do 10:00; klient vybírá „U vás doma (přijedeme za vámi)“; pauza u nás 0. Pauza na přesun je ve prvním čtení 30, pak 0, pak 60 (nastaví test v databázi, `useRules`; rozsah pauzy je 0 až 60, R-02). Smysl: výsledek musí záviset na nastavené hodnotě, ne na pevné.
- **Kroky:**
  1. Test nastaví pauzu na přesun na 30.
  2. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D a klikne na „Zobrazit volné časy“.
  3. Test přečte seznam nabízených časů.
  4. Test nastaví pauzu na přesun na 0, klient klikne na „Zobrazit volné časy“ znovu a test přečte seznam.
  5. Test nastaví pauzu na přesun na 60, klient klikne na „Zobrazit volné časy“ znovu a test přečte seznam.
- **Očekávaný výsledek:** Při pauze 30: 10:00 se nenabídne, 10:30 ano; seznam je právě 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (AK4). Při pauze 0: obě masáže jsou u nás i u klienta, ale mezera 0 stačí, takže se nabídne i 10:00 (seznam 10:00 až 16:00, 13 časů). Při pauze 60: 10:30 se nenabídne (mezera 30 minut nestačí), první čas je 11:00 (seznam 11:00 až 16:00, 11 časů).
- **Důkaz:** seznam v kroku 3 se rovná očekávanému seznamu a neobsahuje 10:00; seznam v kroku 4 se rovná 10:00, 10:30, … 16:00 (13 časů); seznam v kroku 5 se rovná 11:00, 11:30, … 16:00 (11 časů); stav cizí rezervace v databázi je `confirmed`

## TC-04-08: Odeslání u klienta v 10:00 po masáži u nás neprojde, v 10:30 projde

- **AK:** US-04/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 30, pauza u nás 0; klient vybírá „U vás doma (přijedeme za vámi)“ a vyplňuje platnou adresu; v den D zatím žádná rezervace ani blokace; jedinečné jméno a telefon klienta pro každé odeslání.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu A a den D, klikne na „Zobrazit volné časy“ a vybere 10:00 (je v nabídce, je volný).
  2. Test zapíše do databáze cizí rezervaci u nás (`studio`, `confirmed`) v den D od 09:00 do 10:00.
  3. Klient vyplní jméno, telefon a adresu a klikne na „Odeslat rezervaci“.
  4. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  5. Klient klikne na „Zobrazit volné časy“ znovu a test ověří, že 10:00 v nabídce není a 10:30 ano.
  6. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno, telefon a adresu a odešle formulář.
  7. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  8. Klient vybere 10:30, vyplní jméno, telefon a adresu a odešle formulář.
  9. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání v krocích 3 a 6 neprojde (chybí pauza na přesun po masáži u nás, když je nová u klienta, AK4) a nic se neuloží. Odeslání v kroku 8 projde a uloží se na 10:30.
- **Důkaz:** po krocích 3 a 6 prvek s rolí `alert` s textem `SLOT_TAKEN`, žádné potvrzení a žádný řádek s jménem klienta z toho odeslání; po kroku 9 řádek s jménem klienta, `status = 'pending'`, `location = 'client_home'`, začátek 10:30 v pražském čase; v databázi je dál jediná cizí rezervace dne D (09:00–10:00, `studio`, `confirmed`)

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
- **Důkaz:** seznam v kroku 1 se přesně rovná 15 časům 09:00 až 16:00; po kroku 3 řádek A: `status = 'pending'`, `location = 'client_home'`, začátek 09:00, konec 10:00; seznam v kroku 4 se rovná očekávanému seznamu; po kroku 6 řádek B: `status = 'pending'`, `location = 'client_home'`, začátek 16:00, konec 17:00, a řádek A beze změny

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
  5. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  6. Klient klikne na „Zobrazit volné časy“ znovu a test ověří, že 10:00 v nabídce není a 10:30 ano.
  7. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  8. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  9. Klient vybere 10:30, vyplní jméno a telefon a odešle formulář.
  10. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání v krocích 4 a 7 neprojde a nic se neuloží (AK6). Odeslání v kroku 9 projde a uloží se na 10:30.
- **Důkaz:** po krocích 4 a 7 prvek s rolí `alert` s textem `SLOT_TAKEN`, žádné potvrzení a v tabulce `bookings` žádný řádek s jménem klienta z toho odeslání; po kroku 10 řádek s jménem klienta, `status = 'pending'`, začátek 10:30 v pražském čase; v databázi je dál jediná cizí rezervace dne D (09:00–10:00)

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
  5. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  6. Klient zvolí „U nás“, službu A a den D2 a klikne na „Zobrazit volné časy“, test přečte seznam nabízených časů.
  7. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  8. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  9. Klient vybere 10:30, vyplní jméno a telefon a odešle formulář.
  10. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Den D: mezera 15 minut se rovná pauze u nás, takže se nabídne 10:00 (seznam právě 10:00, 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00) a odeslání na 10:00 projde. Den D2: mezera 14 minut je kratší než pauza, takže se 10:00 nenabídne (seznam právě 10:30 až 16:00, 12 časů), odeslání na 10:00 neprojde a odeslání na 10:30 projde (AK6).
- **Důkaz:** seznam v kroku 3 se rovná očekávanému seznamu a obsahuje 10:00; po kroku 5 řádek s jménem klienta, `status = 'pending'`, začátek 10:00; seznam v kroku 6 se rovná očekávanému seznamu a neobsahuje 10:00; po kroku 7 prvek s rolí `alert` s textem `SLOT_TAKEN`, žádné potvrzení a žádný řádek s jménem klienta z kroku 7; po kroku 9 řádek s jménem klienta, `status = 'pending'`, začátek 10:30 v pražském čase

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
- **Očekávaný výsledek:** Den D: nabídne se právě 09:00, 09:30, 10:00, 10:30, 11:00, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00. Čas 11:00 (masáž u klienta končí přesně ve 12:00) se nabízí bez pauzy před blokací (AK7); stejně 13:00 hned za blokací; 11:30, 12:00 a 12:30 chybí, protože zasahují do blokace. Den D2: u rezervace u klienta místo blokace se 11:00 nenabídne a první čas před ní je 10:30; seznam je právě 09:00, 09:30, 10:00, 10:30, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00.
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
  7. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta C.
- **Očekávaný výsledek:** Den D: odeslání na 11:00 (masáž u klienta končí ve 12:00, blokace začíná ve 12:00) projde bez pauzy před blokací (AK7), odeslání na 13:00 projde bez pauzy za blokací. Den D2: stejný čas 11:00 před rezervací u klienta od 12:00 neprojde (chybí pauza na přesun) a nic se neuloží; tím je příčinou rozdílu blokace, ne čas ani místo.
- **Důkaz:** po kroku 2 řádek A: `status = 'pending'`, `location = 'client_home'`, začátek 11:00, konec 12:00 v pražském čase; po kroku 4 řádek B: `status = 'pending'`, začátek 13:00, konec 14:00; po kroku 6 prvek s rolí `alert` s textem `SLOT_TAKEN`, žádné potvrzení a v tabulce `bookings` žádný řádek s jménem klienta C
