# Test casy: Výběr služby a místa masáže

Story: US-01

## Rozsah

- US-01/AK1
- US-01/AK2
- US-01/AK3
- US-01/AK4
- US-01/AK5
- US-01/AK6
- US-01/AK8
- US-01/AK9
- US-01/AK10
- US-01/AK11
- US-01/AK12
- US-01/AK13

## Odloženo

- US-01/AK7: pokryté v dávce `docs/test-cases/US-04-mezery-mezi-masazemi.md`, TC-04-07 (u klienta po masáži u nás 9:00–10:00 a pauze na přesun 30 se nabídne nejdřív 10:30; stejný případ, jen pod číslem US-04/AK4). Kdyby měl mít test i štítek US-01/AK7, doplní ho builder.

## Otázky pro zadavatele

Žádné.

## TC-01-01: Úvodní stránka ukáže u aktivní služby název, popis, délku a cenu

- **AK:** US-01/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Existuje aktivní služba s vlastním názvem, popisem, délkou 45 minut a cenou 650 Kč.
- **Kroky:**
  1. Klient otevře úvodní stránku.
- **Očekávaný výsledek:** Ve výpisu služeb je právě jedna karta s názvem té služby. Karta ukazuje její popis, délku 45 minut a cenu 650 Kč.
- **Důkaz:** Pohled klienta: karta služby s názvem, popisem, „45 min“ a „650 Kč“.

## TC-01-02: Rezervace se uloží s délkou a cenou služby, i když formulář pošle jiné hodnoty

- **AK:** US-01/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje aktivní služba s délkou 60 minut a cenou 900 Kč. Den D je první otevřený den od pozítří a je prázdný.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den D a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas 09:00 a vyplní jméno a telefon.
  3. Test do formuláře přidá dvě skrytá pole: délku 15 minut a cenu 1 Kč.
  4. Klient odešle formulář.
  5. Majitelka otevře detail té rezervace.
- **Očekávaný výsledek:** Rezervace se uloží. Má délku 60 minut a cenu 900 Kč, tedy hodnoty služby, ne hodnoty z formuláře. Rezervace končí v 10:00. Detail majitelky ukazuje 60 minut a 900 Kč.
- **Důkaz:** Databáze: u rezervace je uložená délka služby 60, cena 900, konec 10:00. Pohled majitelky: detail rezervace s 60 minutami a 900 Kč.

## TC-01-03: Služba se mezi otevřením stránky a odesláním změní, rezervace se uloží s novou délkou a cenou

- **AK:** US-01/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje aktivní služba s délkou 60 minut a cenou 800 Kč. Den D je první otevřený den od pozítří a je prázdný.
- **Kroky:**
  1. Klient otevře úvodní stránku a vidí u služby 60 minut a 800 Kč.
  2. Klient vybere „U nás“, službu a den D a klikne na „Zobrazit volné časy“.
  3. Klient vybere čas 09:00 a vyplní jméno a telefon.
  4. Test změní službu na 90 minut a 1000 Kč (stejný název).
  5. Klient odešle formulář.
  6. Majitelka otevře detail té rezervace.
- **Očekávaný výsledek:** Rezervace se uloží s délkou 90 minut a cenou 1000 Kč, tedy s hodnotami služby v době odeslání, ne s těmi, které klient viděl na stránce. Rezervace končí v 10:30. Detail majitelky ukazuje 90 minut a 1 000 Kč.
- **Důkaz:** Databáze: uložená délka 90, cena 1000, konec 10:30. Pohled majitelky: detail rezervace s 90 minutami a „1000 Kč“ (aplikace píše cenu bez mezery v tisících).

## TC-01-04: Vypnutá služba se klientovi nenabízí, ostatní ano

- **AK:** US-01/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Existují dvě aktivní služby, A a B, každá s vlastním názvem.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Test službu B vypne.
  3. Klient znovu otevře úvodní stránku.
- **Očekávaný výsledek:** V kroku 1 klient vidí obě služby, ve výpisu i ve výběru služby. V kroku 3 vidí jen službu A. Služba B není ve výpisu ani ve výběru.
- **Důkaz:** Pohled klienta: v kroku 3 karta služby A je, karta služby B není a ve výběru služby je jen A.

## TC-01-05: Formulář otevřený před vypnutím služby se po vypnutí neodešle a rezervace zůstanou

- **AK:** US-01/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Existuje aktivní služba S. Den D je první otevřený den od pozítří. U služby S je na den D čekající rezervace R na 09:00, jiná rezervace ani blokace tam není.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu S a den D a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas 11:00 a vyplní jméno a telefon.
  3. Test službu S vypne.
  4. Klient odešle formulář.
- **Očekávaný výsledek:** Odeslání neprojde. Klient dostane hlášku „Tuto službu už nenabízíme.“ Nová rezervace se neuloží. Rezervace R zůstane beze změny.
- **Důkaz:** Databáze: žádný řádek rezervace s jménem klienta z tohoto odeslání. Rezervace R má stejný stav, službu a čas jako před krokem 3. Služba S je dál vypnutá. Pohled klienta: hláška o chybě, potvrzení se neukáže.

## TC-01-06: Nabídka místa má právě dvě volby

- **AK:** US-01/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Existuje aktivní služba.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Klient vybere „U nás“ a klikne na „Zobrazit volné časy“.
- **Očekávaný výsledek:** V kroku 1 je v otázce „Kde masáž proběhne“ právě dvojice voleb: „U nás“ a „U vás doma (přijedeme za vámi)“. V kroku 2 jsou tytéž dvě volby a je zvolené „U nás“.
- **Důkaz:** Pohled klienta: dvě volby s těmito názvy a žádná další, v obou krocích.

## TC-01-07: Dokud klient nevybere místo, nezobrazí se žádné časy

- **AK:** US-01/AK6
- **Typ:** negativní
- **Vrstva:** E2E
- **Předpoklady:** Existuje aktivní služba. Den D je první otevřený den od pozítří a je prázdný.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Klient otevře úvodní stránku s odkazem na službu a den D, ale bez místa.
  3. Klient otevře úvodní stránku s odkazem na službu, den D a místem, které neexistuje.
  4. Klient vybere „U nás“ a klikne na „Zobrazit volné časy“.
- **Očekávaný výsledek:** V krocích 1 až 3 není zvolené žádné místo. Stránka vyzve klienta, aby místo vybral. Žádné časy ani formulář rezervace nejsou vidět. V kroku 4 se časy ukážou.
- **Důkaz:** Pohled klienta: věta s výzvou, žádný čas, žádný formulář v krocích 1 až 3. V kroku 4 jsou časy.

## TC-01-08: Odeslání bez místa nebo s neexistujícím místem neprojde

- **AK:** US-01/AK8
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Existuje aktivní služba. Den D je první otevřený den od pozítří a je prázdný.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den D a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas 09:00 a vyplní jméno a telefon.
  3. Test ve formuláři vymaže zvolené místo.
  4. Klient odešle formulář.
  5. Klient znovu načte nabídku, vybere čas 09:00 a vyplní jméno a telefon.
  6. Test ve formuláři přepíše místo na slovo, které místem není.
  7. Klient odešle formulář.
  8. Klient znovu načte nabídku, vybere čas 09:00 a vyplní jméno a telefon.
  9. Klient odešle formulář bez zásahu.
- **Očekávaný výsledek:** Odeslání v krocích 4 a 7 neprojde. Klient dostane hlášku „Vyberte prosím, kde masáž proběhne: u nás, nebo u vás.“ a nic se neuloží. Odeslání v kroku 9 projde. Důvodem odmítnutí tedy bylo jen místo.
- **Důkaz:** Databáze: po krocích 4 a 7 žádný řádek rezervace s jménem klienta z toho odeslání. Po kroku 9 právě jeden řádek s místem „u nás“ a stavem „čeká na potvrzení“. Pohled klienta: hláška v krocích 4 a 7.

## TC-01-09: Rezervace s místem „U vás doma“ se uloží s místem „u klienta“

- **AK:** US-01/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje aktivní služba. Den D je první otevřený den od pozítří a je prázdný.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U vás doma (přijedeme za vámi)“, službu a den D a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas 09:00 a vyplní jméno, telefon a platnou adresu.
  3. Klient odešle formulář.
  4. Majitelka otevře přehled rezervací na den D.
- **Očekávaný výsledek:** Rezervace se uloží s místem „u klienta“. V přehledu majitelky je u ní napsáno „u klienta“.
- **Důkaz:** Databáze: řádek rezervace s jménem klienta má místo „u klienta“. Pohled majitelky: řádek rezervace s textem „u klienta“.

## TC-01-10: Rezervace s místem „U nás“ se uloží s místem „u nás“

- **AK:** US-01/AK10
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje aktivní služba. Den D je první otevřený den od pozítří a je prázdný.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den D a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas 09:00 a vyplní jméno a telefon.
  3. Klient odešle formulář.
  4. Majitelka otevře přehled rezervací na den D.
- **Očekávaný výsledek:** Rezervace se uloží s místem „u nás“. V přehledu majitelky je u ní napsáno „u nás“.
- **Důkaz:** Databáze: řádek rezervace s jménem klienta má místo „u nás“. Pohled majitelky: řádek rezervace s textem „u nás“.

## TC-01-11: Čas nabídnutý pro „U nás“ neprojde, když ho klient odešle s místem „U vás doma“

- **AK:** US-01/AK11
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Existuje aktivní služba o délce 60 minut. Pauza na přesun je 30 minut, pauza u nás 0. Den D je první otevřený den od pozítří. U služby je na den D potvrzená rezervace u nás od 09:00 do 10:00.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den D a klikne na „Zobrazit volné časy“.
  2. Klient si přečte nabízené časy a vybere 10:00.
  3. Klient vyplní jméno a telefon.
  4. Test ve formuláři přepíše místo na „U vás doma“ a doplní platnou adresu.
  5. Klient odešle formulář.
  6. Klient znovu načte nabídku pro „U nás“, vybere 10:00 a vyplní jméno a telefon.
  7. Klient odešle formulář bez zásahu.
- **Očekávaný výsledek:** V kroku 2 se 10:00 pro „U nás“ nabízí. Odeslání v kroku 5 neprojde: po masáži u nás 9:00–10:00 by u klienta chybělo 30 minut na přesun. Klient dostane hlášku „Tento čas si mezitím rezervoval někdo jiný. Vyberte prosím jiný čas.“ a nic se neuloží. Odeslání v kroku 7 projde a uloží se na 10:00 u nás. Důvodem odmítnutí tedy bylo jen místo.
- **Důkaz:** Databáze: po kroku 5 žádný řádek rezervace s jménem klienta z toho odeslání. Po kroku 7 právě jeden řádek: den D, začátek 10:00, místo „u nás“, stav „čeká na potvrzení“. Pohled klienta: hláška v kroku 5, potvrzení v kroku 7.

## TC-01-12: Neznámá nebo vypnutá služba v adrese nahradí první nabízená služba

- **AK:** US-01/AK12
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** Existují dvě aktivní služby A a B a jedna vypnutá služba C, každá s vlastním názvem. Služba A se ve výpisu řadí před B.
- **Kroky:**
  1. Klient otevře úvodní stránku s místem „U nás“ a bez služby v adrese.
  2. Klient otevře úvodní stránku s místem „U nás“ a se službou, která neexistuje (platné, ale neznámé označení).
  3. Klient otevře úvodní stránku s místem „U nás“ a se službou, která není označením (obyčejné slovo).
  4. Klient otevře úvodní stránku s místem „U nás“ a s vypnutou službou C.
  5. Klient otevře úvodní stránku s místem „U nás“ a se službou B.
- **Očekávaný výsledek:** V krocích 1 až 4 je ve výběru služby zvolená první nabízená služba, tedy A. V kroku 5 je zvolená B, protože ta se nabízí.
- **Důkaz:** Pohled klienta: zvolená služba ve výběru je v krocích 1 až 4 stejná jako první karta ve výpisu (A) a v kroku 5 je B.

## TC-01-13: Den v adrese, který se nenabízí, nahradí první nabízený den

- **AK:** US-01/AK12
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** Existuje aktivní služba. Nejzazší termín rezervace je 90 dní. Dny se nabízejí od zítřka do dne dnes + 90.
- **Kroky:**
  1. Klient otevře úvodní stránku s místem „U nás“ a bez dne v adrese.
  2. Klient otevře úvodní stránku s místem „U nás“ a s dnešním dnem.
  3. Klient otevře úvodní stránku s místem „U nás“ a se včerejším dnem.
  4. Klient otevře úvodní stránku s místem „U nás“ a s dnem dnes + 91.
  5. Klient otevře úvodní stránku s místem „U nás“ a s textem, který není dnem.
  6. Klient otevře úvodní stránku s místem „U nás“ a s dnem dnes + 90.
- **Očekávaný výsledek:** V krocích 1 až 5 je ve výběru dne zvolený zítřek, tedy první nabízený den. V kroku 6 je zvolený den dnes + 90, protože ten se nabízí jako poslední.
- **Důkaz:** Pohled klienta: zvolený den ve výběru dne. V krocích 1 až 5 je to zítřek (první den v seznamu), v kroku 6 den dnes + 90 (poslední den v seznamu).

## TC-01-14: Když není aktivní žádná služba, stránka to oznámí a nenabídne výběr ani formulář

- **AK:** US-01/AK13
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** Žádná služba není aktivní. Test vypne všechny aktivní služby a po testu je znovu zapne.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Klient otevře úvodní stránku s odkazem na místo „U nás“, dřív aktivní službu a den dnes + 5.
  3. Test jednu službu znovu zapne.
  4. Klient znovu otevře úvodní stránku.
- **Očekávaný výsledek:** V krocích 1 a 2 stránka napíše, že momentálně žádnou službu nenabízíme. Není vidět žádná služba, výběr místa, dne ani času a žádný formulář rezervace. V kroku 4 se výběr místa, dne a služby vrátí a ukáže se zapnutá služba.
- **Důkaz:** Pohled klienta: věta o nenabízené službě v krocích 1 a 2 a nic z výběru nebo formuláře. V kroku 4 výběr a karta zapnuté služby.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Místa v kódu.** Úvodní stránka je `app_src/src/app/booking-section.tsx`, formulář rezervace `booking-form.tsx`, akce odeslání `actions.ts:31-67`, logika `app_src/src/modules/bookings/api.ts` (`bookingOptions` :129-148, `createBooking` :155-213, `checkFields` :250-270), pravidla času `modules/bookings/domain/availability.ts`, vstupy `modules/bookings/contracts.ts:4-24`, služby `modules/services/api.ts:21-29`, `db/repository.ts:27-37`.
- **Data a čas.** Den D je `firstOpenDayFromDayAfterTomorrow`, před zápisem `requireEmptyDays` (výchozí rozvrh 9:00–17:00). Pravidla nastavit `testSettings.useRules(...)` (interval 30, pauza na přesun 30, pauza u nás 0, uzávěrka 18, nejzazší termín 90 dní); po testu se vrátí. Hodiny serveru se neřídí. Služby vytvořit `testServices.create` s `uniqueName`. Rezervace R zapsat `testBookings.insertOccupying`. Každé odeslání má jedinečné jméno (zaregistrované přes `track` před odesláním), jedinečný telefon a vlastní `x-forwarded-for`. Telefon ve tvaru `NNN NNN NNN`. Ověřuje se jen to, co si test připravil.
- **Lokátory a page objecty.** Existují `BookingPage` (`chooseOffer`, `fillClient`, `fillAddress`, `submitAndWaitForReply`, `errorAlert`, `confirmation`), `BookingOffer` (`showOffer`, `openWithoutPlace`, `openStudioOffer`, `offeredTimes`, `daySelect`, `dayValues`, `selectedDay`, `choosePlaceSentence`) a `HomePage.serviceCard`. Chybí a builder je přidá do `pages/`: čtení výběru „Služba“ (zvolená volba), přepsání skrytých polí formuláře (viz TC-01-02, TC-01-08, TC-01-11), počet a názvy voleb místa, nepřítomnost voleb a formuláře při žádné službě, pohled majitelky (přehled a detail rezervace; vzor v `docs/test-cases/US-09-prehled-rezervaci.md`).
- **Majitelka.** Přihlášení jako v `docs/test-cases/US-08-prihlaseni-majitelky.md`. Detail rezervace je `/sprava/rezervace/<id>` (`data-testid="booking-detail"`, `detail-section.tsx:40-60`): popisky Délka a Cena, např. `60 min`, `900 Kč`; místo ukazuje „u nás“ / „u klienta“ (`cs.ts:80`). `id` rezervace se bere z databáze podle jedinečného jména klienta.
- **Texty.** Znění z `data/` (zdroj `app_src/src/texts/cs.ts`, štítek `kód`: specifikace znění nepředepisuje). Chyby jsou prvek s rolí `alert` ve formuláři: obsazený čas `SLOT_TAKEN` (`cs.ts:440`), neznámé místo `INVALID_LOCATION` (`cs.ts:431`), vypnutá služba `SERVICE_NOT_FOUND` (`cs.ts:446`). Alert je „<text> Pokud si nevíte rady, zavolejte nám: <telefon>“ (`errorAlertText` v `data/booking-data.ts`). V `data/` chybí `INVALID_LOCATION` a `SERVICE_NOT_FOUND`; doplnit. Věta „Momentálně nenabízíme žádnou službu.“ je `texts.booking.noServices` (`cs.ts:41`), výzva k výběru místa `CHOOSE_PLACE_TEXT`.
- **Uložení dokazuje databáze.** Tabulka `bookings`: `location` (`studio`, `client_home`), `status`, `service_duration_minutes`, `service_price_czk`, `starts_at`, `ends_at`, `service_id`. Úklid: rezervace se mažou dřív než služby (cizí klíč).
- **Čekání.** Po kliknutí čekat na odpověď serverové akce a na výsledek na stránce (`submitAndWaitForReply`), ne na čas. Po každém odmítnutí před dalším odesláním stránku znovu načíst (starý alert by jinak „dokázal“ nové odeslání).
- **Stránka je vždy vykreslená za běhu.** Používá `searchParams`, takže se nečeká na obnovu mezipaměti (ověřeno v dokumentaci Next.js přes Context7: `searchParams` přepne stránku na vykreslení při požadavku; opakovaný parametr dá pole, kód bere první hodnotu, `booking-section.tsx:12`).

### TC-01-01

- Hodnoty: 45 minut, 650 Kč, popis jedinečný. Hledat podle `HomePage.serviceCard(název)`, karta musí být právě jedna. Totéž dělá smoke test `tests/smoke/home-shows-active-service.spec.ts` (kryje AK1 bez test casu); builder ho přiřadí k TC-01-01 (štítek `@TC-01-01`), nebo z něj udělá TC-01-01 a smoke ponechá jen jako štítek `@smoke`.
- Karta je `data-testid="service"`, řádek `<délka> min · <cena> Kč` (`booking-section.tsx:46-48`).

### TC-01-02

- Skrytá pole se přidávají jen do stránky v prohlížeči testu, jako `addHiddenAddress` v `pages/booking-page.ts`. Názvy polí: `durationMinutes` a `priceCzk` (akce je nečte: `actions.ts:41-53` posílá serveru jen vyjmenovaná pole a `CreateBookingInput` neznámá pole zahodí). Test tedy hlavně hlídá, aby se tak zůstalo; ověřit i druhou variantu pole s názvy `serviceDurationMinutes` a `servicePriceCzk`.
- Konec 10:00 = začátek 09:00 + 60 minut služby.

### TC-01-03

- Změnu služby zapsat `testServices.edit(id, { name: stejný, durationMinutes: 90, priceCzk: 1000 })` po vybrání času a vyplnění formuláře, před kliknutím. Stránka v prohlížeči se po změně nesmí znovu načíst.
- Čas 09:00 platí pro 60 i 90 minut (konec 10:30 do 17:00). Konec 10:30 plyne z délky služby v databázi (AK: délka z evidence); porovnat s uloženým `ends_at`.
- Skutečný zdroj hodnot (databáze služeb, ne formulář) ukáže rozdíl 60/800 → 90/1000 mezi stránkou a uloženou rezervací.

### TC-01-04

- Vypnutí zapsat `testServices.deactivate(B)` jako předpoklad; samotné vypnutí majitelkou je US-14 (`docs/test-cases/US-14-sprava-sluzeb.md`, TC-14-11 ověřuje totéž z pohledu majitelky). Tento test case ověřuje výpis i výběr služby u klienta s více službami.
- Hledat podle jedinečných názvů, ne podle počtu karet (v databázi je i výchozí služba „Klasická masáž zad“, migrace 0001, a test ji nesmí měnit). Výběr služby je `combobox` „Služba“; volbu hledat podle názvu.

### TC-01-05

- Rezervace R: `insertOccupying` (pending, u nás, 09:00–10:00, jedinečné jméno a telefon). Klient vybírá 11:00, aby šlo o jiný čas než R.
- Vypnutí `testServices.deactivate(S)` mezi vyplněním a kliknutím; stránku neobnovovat. Pořadí kontrol serveru: vstup, ALTCHA, potom služba (`api.ts:160-184`), takže se zpráva `SERVICE_NOT_FOUND` ukáže až po ověření ALTCHA; počkat na `alert`.
- Odpověď serveru nese kód `SERVICE_NOT_FOUND` jen v těle odpovědi serverové akce; pro důkaz stačí text alertu `SERVICE_NOT_FOUND` z `data/`.
- „Beze změny“: porovnat řádek R (`id`, `status`, `service_id`, `starts_at`, `ends_at`) před vypnutím a po odeslání.

### TC-01-06

- Volby jsou přepínače `radio` ve skupině `fieldset` s legendou „Kde masáž proběhne“ (`booking-section.tsx:57-63`). Hledat skupinu podle role `radiogroup`/`group` a názvu; v kroku 2 počítat jen přepínače této skupiny (časy jsou taky přepínače ve skupině „Čas“, proto zúžit na skupinu). Pořadí voleb specifikace nepředepisuje, neověřovat.

### TC-01-07

- Krok 1: bez parametrů. Krok 2: `/?sluzba=<id>&den=<D>` (`BookingOffer.openWithoutPlace`). Krok 3: `/?misto=neexistuje&sluzba=<id>&den=<D>` (kód bere neznámé místo jako žádné, `booking-section.tsx:14, 27-28`).
- „Žádné časy“ znamená: žádná skupina „Čas“, žádný přepínač s časem, žádný formulář „Objednat masáž“ (`form` s tímto názvem), tlačítko „Odeslat rezervaci“ není. Nadpis oddílu „Objednat masáž“ a GET formulář s výběrem místa, služby a dne zůstávají.
- Ani jedna volba místa není zvolená (spec F-2/AK1: místo se nepředvybírá, `defaultChecked` jen při platném `misto`).

### TC-01-08

- Krok 3 a 6: pole `location` je skryté pole formuláře s názvem `location` (`booking-form.tsx:73`). Přepsat jeho hodnotu na prázdný text (krok 3) a na `doma` (krok 6). Pole z formuláře neodstraňovat (React ho spravuje a odstranění může rozbít následné vykreslení).
- Server vrátí kód `INVALID_LOCATION` pro obě hodnoty (`contracts.ts:4`, `api.ts:255`). Text z `data/`.
- Kontrola příčiny v kroku 9: stejný čas, stejné údaje, nezměněné místo, uloží se. Každé odeslání je s jiným jménem a telefonem.

### TC-01-09

- Adresa `VALID_ADDRESS`. Místo „U vás doma (přijedeme za vámi)“ je v `data/booking-data.ts` `CLIENT_HOME_PLACE`. V databázi `location = 'client_home'`. V přehledu majitelky hledat řádek rezervace podle jedinečného jména klienta a v něm text „u klienta“ (vzor v US-09).

### TC-01-10

- V databázi `location = 'studio'`, `customer_address` je prázdná. V přehledu text „u nás“. Že aplikace u místa „U nás“ adresu nezobrazí a neuloží, ověřují TC-05-02 a TC-05-03 (`docs/test-cases/US-05-rezervace-u-nas.md`); tady se to neopakuje. Uložení místa „u nás“ ověřuje v databázi i TC-05-01; TC-01-10 přidává pohled majitelky a štítek AK.

### TC-01-11

- Cizí rezervace: `insertOccupying` (confirmed, `studio`, 09:00–10:00, služba stejná jako klientova nebo jiná, na délce nezáleží). Pravidla: pauza na přesun 30, pauza u nás 0.
- Přepsání místa: skryté pole `location` na `client_home` a doplnit skryté pole `address` s `VALID_ADDRESS` (`addHiddenAddress`); bez platné adresy by server odmítl adresu (`INVALID_ADDRESS`, `api.ts:261-264`) dřív než čas a test by neprokázal, co má.
- Server počítá pauzu podle odeslaného místa, ne podle nabídky (`api.ts:188-189`), proto `SLOT_TAKEN`. Navazuje na poznámku v `docs/test-cases/US-04-mezery-mezi-masazemi.md` (Společné zásady, bod Místo).
- Kontrola příčiny (kroky 6 a 7): týž čas a údaje s původním místem se uloží; nabídku před krokem 6 načíst znovu, aby tam nezůstal starý alert.

### TC-01-12

- Názvy z `uniqueName` s předponou, která je v řazení podle názvu před výchozí službou „Klasická masáž zad“ a před jinými: např. `0 QA a-prvni` (A), `0 QA b-druha` (B), `0 QA c-vypnuta` (C). Služby se řadí podle názvu (`repository.ts:28`); řazení závisí na třídění databáze, proto test před očekáváním přečte, která karta je první ve výpisu, a ověří, že je to A; když není, je výsledek `BLOKOVÁNO`, ne tichá úprava očekávání.
- Zvolená služba = hodnota prvku `select` „Služba“ (`booking-section.tsx:67`). Neznámé platné označení: nové `randomUUID()`. Krok 3: např. `neexistuje`. Služba C: `create({ active: false })`.
- Navíc ověřit, že skryté pole `serviceId` formuláře nese `id` první služby (formulář je jen když je zvolené místo, proto „U nás“ v adrese).

### TC-01-13

- Dny jsou relativní k dnešku v pásmu Europe/Prague (`dayFromToday`). Nabízené dny jsou zítřek až dnes + `max_days_ahead` (`availability.ts:47-50`, hodnotu nastavit `useRules({ maxDaysAhead: 90 })`). Seznam nabízených dnů je dokládá `BookingOffer.dayValues`; porovnat první a poslední hodnotu s `dayFromToday(1)` a `dayFromToday(90)`, ne s tím, co stránka ukáže.
- Seznam dnů obsahuje i zavřené dny a zítřek po uzávěrce (nejsou filtrované, spec F-3: „od zítřka do nejzazšího termínu“), takže „první nabízený den“ je vždy zítřek (`api.ts:143-144`, štítek `kód`).
- Hodnoty adresy: `den=<ISO den>`; text místo dne např. `zitra`.

### TC-01-14

- Test vypne všechny aktivní služby včetně výchozí z migrace 0001 (`update services set active = false where active`), předem si uloží jejich `id` a po testu je zapne zpět (i při pádu, fixtura s úklidem). Tohle je jediný test case, který smí sáhnout na výchozí službu, a to jen dočasně: bez toho AK13 nejde ověřit, protože databáze vždy obsahuje aktivní výchozí službu. Chybí v `support/`; builder přidá způsob (např. `testServices.deactivateAll()` a `restoreDeactivated()`), který si pamatuje seznam `id`. Protože testy běží jeden po druhém nad společnou databází, stav se nesmí přetéct do dalšího testu.
- Věta `texts.booking.noServices` (`booking-section.tsx:21`). Kód vrací jen tento odstavec místo celé části s výběrem služby a formulářem, proto ověřit nepřítomnost: žádná karta `service`, žádný přepínač místa, žádný `combobox` „Služba“ a „Den“, žádný formulář „Objednat masáž“, žádné časy.
- Krok 3: zapnout zpět jednu službu, kterou si test sám vytvořil před vypnutím všech (`create` před krokem 1), aby šlo vidět, že důvodem byl stav služeb. V databázi jsou v kroku 3 vypnuté ostatní služby včetně výchozí.
