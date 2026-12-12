# Test casy: Mřížka začátků (interval, začátek pracovní doby, rezervace mimo mřížku, dny přechodu času)

Story: US-04

## Rozsah

- US-04/AK8
- US-04/AK9
- US-04/AK10
- US-04/AK11
- US-04/AK12

## Odloženo

- US-04/AK1: dávka 1 `docs/test-cases/US-04-mezery-mezi-masazemi.md` (TC-04-01 a TC-04-02), tato dávka je neopakuje
- US-04/AK2: dávka 1 `docs/test-cases/US-04-mezery-mezi-masazemi.md` (TC-04-03 a TC-04-04), tato dávka je neopakuje
- US-04/AK3: dávka 1 `docs/test-cases/US-04-mezery-mezi-masazemi.md` (TC-04-05 a TC-04-06), tato dávka je neopakuje
- US-04/AK4: dávka 1 `docs/test-cases/US-04-mezery-mezi-masazemi.md` (TC-04-07 a TC-04-08), tato dávka je neopakuje
- US-04/AK5: dávka 1 `docs/test-cases/US-04-mezery-mezi-masazemi.md` (TC-04-09), tato dávka je neopakuje
- US-04/AK6: dávka 1 `docs/test-cases/US-04-mezery-mezi-masazemi.md` (TC-04-10 až TC-04-12), tato dávka je neopakuje
- US-04/AK7: dávka 1 `docs/test-cases/US-04-mezery-mezi-masazemi.md` (TC-04-13 a TC-04-14), tato dávka je neopakuje

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže. Dávka navazuje na Společné zásady dávky `docs/test-cases/US-04-mezery-mezi-masazemi.md` (nastavení pravidel `useRules`, služba A, místo, seznam nabízených časů a jeho čtení, co dokazuje přijetí, podvržený čas, úklid a limity) a pro dny přechodu času na Společné zásady `docs/test-cases/US-03-lhuty-pro-rezervaci.md` (výpočet a ověření dne přechodu, řízení hodin serveru fixturou `serverClock`, `pragueInstant`). Tady jsou jen odchylky a doplňky. Tato dávka ověřuje jedinou věc: ve kterých časech smí masáž začít (mřížka) a co se v den přechodu času z mřížky nenabídne. Mezery mezi masážemi, překryv a lhůty tu nejsou předmětem.

- **Hodiny serveru.** Na rozdíl od dávky 1 si tu každý test nastaví hodiny serveru (`serverClock.set`), aby jeho výsledek nezávisel na půlnoci. Test case AK8 až AK10: dnešek 12:00 pražského času, kde „dnešek“ je pražský den v okamžiku začátku testu (hodiny pak běží dál od 12:00, test trvá sekundy). Test case AK11 a AK12: 12:00 pražského času 10 dní před dnem přechodu (viz níže). Stránka s nabídkou se načítá až po nastavení hodin (čte `new Date()` serveru, `app_src/src/app/booking-section.tsx:29`). Čas prohlížeče se nemění. Hodiny se po testu vrátí (fixtura), i při pádu.
- **Dny D a D2 (AK8 až AK10).** Den D je první den od pozítří (počítáno z dne hodin serveru), který je podle výchozího rozvrhu otevřený 9:00–17:00 (pondělí až pátek, `app_src/migrations/0004_settings.sql`, štítek `kód`), den D2 následující otevřený den (`firstOpenDayFromDayAfterTomorrow`, `openDayAfter`). D2 má vždy jiný den v týdnu než D, takže se jejich rozvrhy zapisují nezávisle. Test u dne, který nemá měnit, rozvrh ověří (`testSettings.requireOpeningHours`); při rozdílu je výsledek `BLOKOVÁNO`. Kde test case říká, že den D má jinou pracovní dobu (AK9), zapíše ji test do řádku jeho dne v týdnu (`setWeekday`), ten se po testu vrátí.
- **Den přechodu a kontrolní den (AK11, AK12).** Y je nejbližší budoucí den přechodu: u jara poslední neděle v březnu, u podzimu poslední neděle v říjnu (pravidlo Evropské unie; v Praze se na jaře přeskakuje ze 2:00 na 3:00, na podzim se ze 3:00 vrací na 2:00). „Budoucí“ je den po dnešku podle skutečných hodin (dnešek se nebere). Test den vypočte a ověří: Y je neděle v správném měsíci (březen u jara, říjen u podzimu) a pražský posun od UTC v pondělí po něm (12:00) minus posun v sobotu před ním (12:00) je u jara právě +60 minut a u podzimu právě −60 minut (jen rozdíl „o hodinu“ by nerozlišil jaro od podzimu: podzimní test casy mají jinak stejná očekávání jako jarní). Když prostředí nemá časová data zóny `Europe/Prague`, je výsledek `BLOKOVÁNO` (pravidlo se nepodařilo spočítat, ne chyba aplikace); když data jsou a výpočet dá jiný den nebo jiný posun, je to chyba pomocníka a test spadne. Kontrolní den K je neděle o 7 dní dřív (Y − 7): týž den v týdnu, týž rozvrh, bez přechodu času (posun v sobotu před ním je stejný jako v pondělí po něm; jinak `BLOKOVÁNO`). Hodiny serveru se nastaví na Y − 10 dní 12:00 pražského času (`pragueInstant`), takže Y i K jsou v nabídce dnů (od zítřka, nejzazší termín 90 dní). Y a K jsou neděle; výchozí rozvrh je v neděli zavřeno, proto test řádek neděle zapíše podle test casu (`setWeekday`) a po testu vrátí. Úplné datum se nikde nepíše natvrdo.
- **Pravidla.** Každý test nastaví `testSettings.useRules(...)` jako v dávce 1: interval 30 minut, uzávěrka 18, nejzazší termín 90 dní, pauza na přesun 30, pauza u nás 0. Rozvrh a interval jsou ve všech test casech této dávky stejné; mění se jen rozvrh dne, který test case uvádí.
- **Služba.** Služba A je aktivní, jedinečně pojmenovaná, 60 minut (jako v dávce 1). Služba S45 je aktivní, jedinečně pojmenovaná, 45 minut (rozsah délky služby 15 až 240 po 5, `app_src/migrations/0006_phase4-checks.sql:9`, štítek `kód`). Služba S90 je aktivní, jedinečně pojmenovaná, 90 minut (jen TC-04-39). Místo je ve všech test casech „U nás“ (`studio`, bez adresy), takže pauza u nás 0 platí a mřížku neovlivní žádná pauza na přesun.
- **Mřížka.** Povolený začátek je takový, jehož vzdálenost od začátku pracovní doby dne je násobek intervalu (`app_src/src/modules/bookings/domain/availability.ts:98`, `(start - opens) % interval`) a který leží v pracovní době. Spec R-03: výchozí interval 30 minut od začátku pracovní doby; R-03/AK2 od začátku dne. Seznam nabízených časů vzniká procházením mřížky od otevření po minutách intervalu po půlnoc (`availability.ts:154`). Očekávané seznamy píše test z pravidla (mřížka od otevření, služba musí skončit do zavření, bez překryvu), ne z aplikace.
- **Co dokazuje odmítnutí času mimo mřížku.** Tři věci dohromady: celý text prvku s rolí `alert` (text chyby podle kódu + věta „Pokud si nevíte rady, zavolejte nám“ + „: “ + telefon majitelky, `app_src/src/app/booking-form.tsx:62-64`; telefon si test nastaví fixturou `testContact` na `OWNER_CONTACT_PHONE`); žádné potvrzení; v tabulce `bookings` žádný řádek s jedinečným jménem klienta daného odeslání. AK říká jen „neprojde“; kód chyby je z kódu (štítek `kód`): čas mimo mřížku vrací `NOT_ON_GRID` (`availability.ts:98`; text klienta `app_src/src/texts/cs.ts:445`), čas, který v Praze neexistuje nebo se opakuje, `TIME_NOT_OFFERED` (`availability.ts:102`; text `cs.ts:439`), čas, kdy by služba skončila po zavření, `OUTSIDE_HOURS` (`availability.ts:108`; text `cs.ts:444`). Jiné pravidlo, než které test case uvádí, odmítnutí způsobit nesmí: den je otevřený, čas leží v pracovní době (u `OUTSIDE_HOURS` mimo ni jen koncem služby), telefon je platný, ALTCHA řeší skutečný widget; rezervace na dni jsou jen ty, které test case v Předpokladech uvádí (TC-04-27 jednu cizí 10:00–10:45 a jen tak, aby se s odmítaným časem nepřekrývala). Každé odmítnutí má v témže test casu kontrolní větev (stejný postup, jen čas na mřížce, nebo den, kde je tentýž čas na mřížce), která projde a uloží se: příčinou odmítnutí je tedy právě to jedno pravidlo, které test case zkouší (mřížka, neexistující nebo opakovaný čas, konec po zavření). U 02:00 a 02:30 (TC-04-33, 34) a 23:30 (TC-04-36) leží čas na mřížce, proto tam rozhoduje první kód z kódu, ne mřížka.
- **Podvržený čas a nová stránka po odmítnutí.** Čas, který aplikace nenabízí, test do formuláře doplní jako přepínač ve skupině „Čas“ (`BookingOffer.addTimeOption`) a vybere ho; mění se jen stránka v prohlížeči testu, ne aplikace. Formát času prověřuje `contracts.ts:18` (`HH:MM`), podvržené časy jsou platného tvaru. Po každém odmítnutí si klient načte nabídku znovu tlačítkem „Zobrazit volné časy“ (`BookingOffer.showOffer`): server spotřebuje řešení ALTCHA už při odmítnutí, takže další odeslání z téže stránky by skončilo jinou chybou než mřížkou (`docs/decisions.md`, 2026-12-11, druhý názor na koncept dávky 2 US-02).
- **Odpověď serverové akce každého odeslání.** Každé odeslání se dokládá vlastní odpovědí serveru. Test před kliknutím na „Odeslat rezervaci“ začne čekat na odpověď serverové akce právě tohoto odeslání (`BookingPage.submitAndWaitForReply`, `watchSubmissions`); teprve potom vyhodnotí `alert` a databázi. U odpovědi každého odeslání (kladného i záporného; dávka nepošle kopii požadavku, jde o běžné odeslání formuláře) test ověří HTTP 200; jiný stav je pád testu (může jít o chybu aplikace), ne `BLOKOVÁNO`. U dvou odmítnutí po sobě druhé „nedokazuje“ starý `alert`: před každým dalším odesláním se načte nová stránka („Zobrazit volné časy“) a `alert` se čte až po odpovědi nového odeslání; test navíc ověří, že před odesláním žádný `alert` na stránce není. Před každým odesláním test ověří také skryté pole `date` (den, který test case zkouší) a zvolený čas (hodnotu vybraného přepínače), aby dva požadavky na tentýž čas nebo jiný den nesplnily důkazy dvou různých časů; po doplnění přepínače (`addTimeOption`) počká na stav stránky, ne na čas.
- **Co dokazuje přijetí.** Jako v dávce 1, a navíc u každého odeslání, které má projít: odpověď HTTP 200, potvrzení se jménem klienta tohoto odeslání (`booking-form.tsx:29-45`) a žádný `alert`. Řádek v databázi bez potvrzení je pád testu: akce po uložení ještě formátuje čas a při výjimce vrátí `UNEXPECTED` (`app_src/src/app/actions.ts:58-65`). Důkaz uložení: řádek v `bookings` s jedinečným jménem, stavem `pending`, místem `studio`, dnem, začátkem a koncem v pražském čase (`TestBookings.findByCustomerName`); skutečná délka z okamžiků začátku a konce (`TestBookings.instantsOf`), ne z hlášky „Děkujeme“.
- **Co chybí v `support/`, `pages/` a `data/`.** (1) `support/dates.ts`: pomocník pro nejbližší budoucí poslední neděli v březnu a v říjnu s ověřením z oddílu „Den přechodu“ (neděle, měsíc, posun +60 minut na jaře a −60 na podzim, kontrolní neděle bez posunu); US-03 ho potřebuje také, jen se nesmí napsat dvakrát. (2) `data/booking-data.ts`: do `ERROR_TEXT` chybějí texty `NOT_ON_GRID` (`cs.ts:445`) a `TIME_NOT_OFFERED` (`cs.ts:439`); `errorAlertText` je pak bere stejně jako ostatní. (3) `data/offer-times.ts`: seznamy z pravidla pro AK9 (14 časů od 9:15), AK10 a AK12 (45 a 47 časů, 3 časy v TC-04-37). (4) `pages/booking-offer.ts` nebo `booking-page.ts`: čtení hodnoty skrytého pole `date` formuláře (`booking-form.tsx:74`); výběr „Den“ už čte `BookingOffer.selectedDay`. Vše ostatní je k dispozici: `testSettings.setWeekday`, `requireOpeningHours` a `useRules`, `testBookings.insertOccupying` a `instantsOf`, `serverClock.set`, `pragueInstant`, `BookingOffer.showOffer`, `offeredTimes`, `addTimeOption`, `dayValues`, `testContact`, `testServices.create`. `setWeekday` zapíše i `24:00` a `00:00`: PostgreSQL u typu `time` dovoluje rozsah 00:00:00 až 24:00:00 (dokumentace PostgreSQL přes Context7, Date/Time Types) a tabulka `weekly_schedule` vyžaduje jen otevření před zavřením a násobky 5 minut (`migrations/0006_phase4-checks.sql:14-15`); aplikace čte zavírací čas jako `24:00` (`app_src/src/modules/settings/api.ts:35`).
- **Úklid a limity.** Jako v dávce 1: každé odeslání má jedinečné jméno (zaregistrované k úklidu před odesláním) a telefon, klient posílá vlastní adresu v `x-forwarded-for`. Rezervace uložené při posunutých hodinách mají termíny v budoucnosti vůči hodinám serveru (v posledních 9 dnech před Y leží Y − 10 před skutečným dneškem a K může být vůči skutečnému času v minulosti); úklid podle jména na čase nezávisí a uklízí je jako každou jinou. ALTCHA čte čas serveru (`Date.now()` v Node, který nahrazuje preload, `docs/decisions.md`, 2026-12-10) a widget v prohlížeči žádné datum nekontroluje (`altcha-widget.tsx`); spike z 2026-12-10 ale ověřil jen posun hodin dopředu, posun do minulosti (běh 1 až 9 dní před Y) ověří až první běh.

## TC-04-21: Při intervalu 30 minut od 9:00 se nabízí 9:00 a 9:30 a nenabízí se časy mezi nimi

- **AK:** US-04/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny serveru dnešek 12:00; služba A; interval 30; den D otevřený 9:00–17:00, žádné rezervace ani blokace.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Klient vybere 09:30, vyplní jméno a telefon a odešle formulář.
  4. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Nabízí se právě 09:00, 09:30, 10:00, 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (15 časů; poslední začátek 60minutové služby je 16:00). Nenabízí se žádný čas, který není celá nebo půl hodina, tedy ani 09:15 a 09:45 (AK8). Odeslání na 09:30 projde.
- **Důkaz:** seznam voleb ve skupině „Čas“ se přesně rovná očekávanému seznamu (obsahuje 09:00 a 09:30, neobsahuje 09:15); řádek klienta: `status = 'pending'`, `location = 'studio'`, den D, začátek 09:30, konec 10:30 v pražském čase

## TC-04-22: Odeslání na 09:15 při intervalu 30 minut od 9:00 neprojde

- **AK:** US-04/AK8
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-21; jedinečné jméno a telefon klienta pro každé odeslání; telefon majitelky nastavený testem (`testContact`). Čas 09:15 leží v pracovní době, den je volný a nic jiného ho neodmítne; kontrolní větev je krok 6 (stejný den, na mřížce).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test do skupiny časů doplní přepínač s hodnotou 09:15 a vybere ho.
  3. Klient vyplní jméno a telefon a klikne na „Odeslat rezervaci“.
  4. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  5. Klient klikne na „Zobrazit volné časy“ znovu (nová stránka) a test ověří, že 09:15 v nabídce není.
  6. Klient vybere 09:30, vyplní jiné jedinečné jméno a telefon a odešle formulář.
  7. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání na 09:15 neprojde (AK8) a nic se neuloží; klient dostane hlášku, že tento čas nelze vybrat a má zvolit čas z nabídky. Odeslání na 09:30 projde.
- **Důkaz:** po kroku 4 (po odpovědi serveru, HTTP 200) prvek s rolí `alert` s celým textem `NOT_ON_GRID` + věta o telefonu + telefon majitelky, žádné potvrzení, v tabulce `bookings` žádný řádek s jménem klienta z kroku 3; po kroku 7 řádek druhého klienta se stavem `pending`, začátkem 09:30 v pražském čase

## TC-04-23: Časy o minutu vedle mřížky (09:29 a 09:31) neprojdou, 09:30 projde

- **AK:** US-04/AK8
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-22. Hranice je jedna minuta na obě strany od mřížkového času 09:30.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D, klikne na „Zobrazit volné časy“, test doplní přepínač 09:29 a vybere ho.
  2. Klient vyplní jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  3. Klient klikne na „Zobrazit volné časy“ znovu, test doplní přepínač 09:31 a vybere ho.
  4. Klient vyplní jiné jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  5. Klient klikne na „Zobrazit volné časy“ znovu, vybere 09:30, vyplní jiné jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání na 09:29 i na 09:31 neprojde (nejsou na mřížce intervalu 30 minut od 9:00, AK8) a nic se neuloží; odeslání na 09:30 projde.
- **Důkaz:** po krocích 2 a 4 prvek s rolí `alert` s celým textem `NOT_ON_GRID` + věta o telefonu + telefon majitelky, žádné potvrzení a žádný řádek s jménem klienta z toho odeslání; po kroku 5 řádek klienta se stavem `pending`, začátek 09:30

## TC-04-24: Při začátku pracovní doby v 9:15 se nabízí 9:15, 9:45 a další; jiný den začíná od 9:00

- **AK:** US-04/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** hodiny serveru dnešek 12:00; služba A; interval 30. Den D má pracovní dobu 9:15–17:00 (test zapíše řádek jeho dne v týdnu, po testu se vrátí). Den D2 má výchozí 9:00–17:00 (test ověří). Žádné rezervace ani blokace. Smysl: interval se počítá od začátku pracovní doby téhož dne, ne od pevné hodiny; D2 je kontrolní den s jiným začátkem.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Klient zvolí „U nás“, službu A a den D2 a klikne na „Zobrazit volné časy“.
  4. Test přečte seznam nabízených časů.
- **Očekávaný výsledek:** Den D: nabízí se právě 09:15, 09:45, 10:15, 10:45, 11:15, 11:45, 12:15, 12:45, 13:15, 13:45, 14:15, 14:45, 15:15, 15:45 (14 časů; 16:15 už by skončilo po zavření v 17:00) a nenabízí se 09:00, 09:30 ani žádná celá nebo půl hodina (AK9). Den D2: nabízí se právě 09:00, 09:30, … 16:00 (15 časů).
- **Důkaz:** seznam v kroku 2 se přesně rovná očekávanému seznamu dne D; seznam v kroku 4 se přesně rovná 15 časům od 09:00 do 16:00 (rozvrh obou dnů test před krokem 1 ověřil při přípravě, `requireOpeningHours`, jinak `BLOKOVÁNO`)

## TC-04-25: Při začátku v 9:15 neprojde 09:30 a projde 09:15; na dni od 9:00 je to naopak

- **AK:** US-04/AK9
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-24; jedinečné jméno a telefon klienta pro každé odeslání; telefon majitelky nastavený testem.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D, klikne na „Zobrazit volné časy“, test doplní přepínač 09:30 a vybere ho.
  2. Klient vyplní jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  3. Klient klikne na „Zobrazit volné časy“ znovu, vybere 09:15, vyplní jiné jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  4. Klient zvolí „U nás“, službu A a den D2, klikne na „Zobrazit volné časy“, test doplní přepínač 09:15 a vybere ho.
  5. Klient vyplní jiné jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  6. Klient klikne na „Zobrazit volné časy“ znovu, vybere 09:00, vyplní jiné jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Den D (začátek 9:15): 09:30 neprojde a nic se neuloží, 09:15 projde (AK9). Den D2 (začátek 9:00): 09:15 neprojde a nic se neuloží, 09:00 projde. Tentýž čas tedy projde na dni, kde leží na mřížce od otevření, a neprojde na dni, kde neleží.
- **Důkaz:** po krocích 2 a 5 prvek s rolí `alert` s celým textem `NOT_ON_GRID` + věta o telefonu + telefon majitelky, žádné potvrzení a žádný řádek s jménem klienta z toho odeslání; po kroku 3 řádek klienta: `pending`, den D, začátek 09:15, konec 10:15 v pražském čase; po kroku 6 řádek klienta: `pending`, den D2, začátek 09:00, konec 10:00

## TC-04-26: Po rezervaci 10:00–10:45 se nabídne 11:00, ne 10:45

- **AK:** US-04/AK10
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny serveru dnešek 12:00; služba S45 (45 minut); pauza u nás 0 (nastaví test výslovně); den D otevřený 9:00–17:00, žádné rezervace ani blokace. První rezervaci vytváří klient přes formulář, aby konec 10:45 vznikl z délky služby, ne z přípravy dat.
- **Kroky:**
  1. Klient A otevře úvodní stránku, zvolí „U nás“, službu S45 a den D, klikne na „Zobrazit volné časy“ a test přečte seznam nabízených časů.
  2. Klient A vybere 10:00, vyplní jméno a telefon a odešle formulář.
  3. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta A.
  4. Klient B otevře úvodní stránku, zvolí „U nás“, službu S45 a den D a klikne na „Zobrazit volné časy“.
  5. Test přečte seznam nabízených časů.
  6. Klient B vybere 11:00, vyplní jméno a telefon a odešle formulář.
  7. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jmen klientů A a B.
- **Očekávaný výsledek:** Rezervace A se uloží na 10:00–10:45 (konec leží mimo mřížku). Mřížka se kvůli tomu neposune: klientovi B se nabídne právě 09:00, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (12 časů), nenabídne se 10:45 (AK10) ani 11:15. Čas 09:00 se nabízí, protože 45minutová masáž skončí v 9:45, před začátkem rezervace A. Odeslání na 11:00 projde.
- **Důkaz:** seznam v kroku 1 se rovná 15 časům od 09:00 do 16:00 (S45 končí nejpozději 16:45); po kroku 3 řádek A: `pending`, `location = 'studio'`, začátek 10:00, konec 10:45 v pražském čase; seznam v kroku 5 se přesně rovná očekávanému seznamu a neobsahuje 10:45; po kroku 7 řádek B: `pending`, začátek 11:00, konec 11:45, a řádek A beze změny

## TC-04-27: Odeslání na 10:45 po rezervaci 10:00–10:45 neprojde, 11:00 projde

- **AK:** US-04/AK10
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny serveru dnešek 12:00; služba S45; pauza u nás 0; den D otevřený 9:00–17:00. Cizí rezervace u nás (`studio`, `pending`) v den D od 10:00 do 10:45 zapsaná do databáze (`insertOccupying`). Čas 10:45 se s ní nepřekrývá (konec a začátek se jen dotýkají, mezera 0 je při pauze 0 v pořádku, dávka 1), takže jediný důvod odmítnutí je mřížka; kontrolní větev je krok 5.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu S45 a den D a klikne na „Zobrazit volné časy“.
  2. Test do skupiny časů doplní přepínač s hodnotou 10:45 a vybere ho.
  3. Klient vyplní jméno a telefon a klikne na „Odeslat rezervaci“.
  4. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  5. Klient klikne na „Zobrazit volné časy“ znovu, vybere 11:00, vyplní jiné jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání na 10:45 neprojde (mřížka zůstává od 9:00, AK10) a nic se neuloží. Odeslání na 11:00 projde.
- **Důkaz:** po kroku 4 (po odpovědi serveru, HTTP 200) prvek s rolí `alert` s celým textem `NOT_ON_GRID` + věta o telefonu + telefon majitelky, žádné potvrzení, v tabulce `bookings` žádný řádek s jménem klienta z kroku 3; po kroku 5 řádek druhého klienta: `pending`, začátek 11:00, konec 11:45; cizí rezervace dne D (10:00–10:45) beze změny

## TC-04-28: Rezervace končící na mřížce a mimo ni: po 10:30 se nabídne 10:30, po 10:45 až 11:00

- **AK:** US-04/AK10
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** hodiny serveru dnešek 12:00; služba A (60 minut); pauza u nás 0; dny D a D2 otevřené 9:00–17:00. V den D cizí rezervace u nás (`studio`, `pending`) od 10:00 do 10:45. V den D2 cizí rezervace u nás (`studio`, `pending`) od 10:00 do 10:30. Rozdíl dnů je jen 15 minut konce rezervace.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Klient zvolí „U nás“, službu A a den D2 a klikne na „Zobrazit volné časy“.
  4. Test přečte seznam nabízených časů.
- **Očekávaný výsledek:** Den D: nabídne se právě 09:00, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (12 časů; 10:30 se překrývá, 10:45 není na mřížce, AK10). Den D2: nabídne se právě 09:00, 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (13 časů): konec rezervace na mřížce dovolí čas hned za ní.
- **Důkaz:** seznam v kroku 2 se přesně rovná očekávanému seznamu dne D a neobsahuje 10:30 ani 10:45; seznam v kroku 4 se přesně rovná očekávanému seznamu dne D2 a obsahuje 10:30

## TC-04-29: V den přechodu na letní čas se nabízí stejná mřížka jako v jiné neděli a rezervace se uloží

- **AK:** US-04/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Y je nejbližší budoucí poslední neděle v březnu, K = Y − 7 dní (Společné zásady, „Den přechodu a kontrolní den“; při neúspěšném ověření `BLOKOVÁNO`). Hodiny serveru Y − 10 dní 12:00. Neděle otevřená 9:00–17:00 (test zapíše, po testu vrátí). Služba A; žádné rezervace ani blokace. Kontrolní den K je stejný rozvrh bez přechodu času.
- **Kroky:**
  1. Test vypočte Y a K, ověří je a nastaví hodiny serveru a rozvrh neděle.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den K a klikne na „Zobrazit volné časy“.
  3. Test ověří, že načtená nabídka je pro den K (vybraný den ve výběru „Den“ i hodnota skrytého pole `date` formuláře se rovnají K), a přečte seznam nabízených časů.
  4. Klient zvolí „U nás“, službu A a den Y a klikne na „Zobrazit volné časy“.
  5. Test ověří, že načtená nabídka je pro den Y (výběr „Den“ i skryté pole `date` se rovnají Y), a přečte seznam nabízených časů.
  6. Klient vybere 16:00, vyplní jméno a telefon a odešle formulář.
  7. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Na dni K i na dni Y se nabízí tentýž seznam v pražském čase: právě 09:00, 09:30, … 16:00 (15 časů) (AK11); přeskočená hodina v noci mřížku v 9:00 až 17:00 neposune. Odeslání na 16:00 v den Y projde a uloží se v pražském čase 16:00–17:00.
- **Důkaz:** v krocích 3 a 5 je vybraný den i skryté pole `date` den K, resp. Y (aplikace neplatný den potichu nahradí prvním nabízeným, `api.ts:144`); seznamy v krocích 3 a 5 se přesně rovnají sobě i 15 časům od 09:00 do 16:00; po kroku 7 řádek klienta: `pending`, `location = 'studio'`, den Y, začátek 16:00, konec 17:00 v pražském čase a skutečná délka z okamžiků právě 60 minut

## TC-04-30: V den přechodu na zimní čas se nabízí stejná mřížka jako v jiné neděli a rezervace se uloží

- **AK:** US-04/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-29, jen Y je nejbližší budoucí poslední neděle v říjnu (den má 25 hodin, ve 3:00 se hodiny vracejí na 2:00; posun v pondělí po Y je o 60 minut menší než v sobotu před ním) a K = Y − 7 dní.
- **Kroky:**
  1. Test vypočte Y a K, ověří je a nastaví hodiny serveru a rozvrh neděle.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den K a klikne na „Zobrazit volné časy“.
  3. Test ověří, že načtená nabídka je pro den K (vybraný den ve výběru „Den“ i hodnota skrytého pole `date` formuláře se rovnají K), a přečte seznam nabízených časů.
  4. Klient zvolí „U nás“, službu A a den Y a klikne na „Zobrazit volné časy“.
  5. Test ověří, že načtená nabídka je pro den Y (výběr „Den“ i skryté pole `date` se rovnají Y), a přečte seznam nabízených časů.
  6. Klient vybere 16:00, vyplní jméno a telefon a odešle formulář.
  7. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Na dni K i na dni Y se nabízí tentýž seznam v pražském čase: právě 09:00, 09:30, … 16:00 (15 časů) (AK11). Odeslání na 16:00 v den Y projde a uloží se v pražském čase 16:00–17:00.
- **Důkaz:** v krocích 3 a 5 je vybraný den i skryté pole `date` den K, resp. Y (aplikace neplatný den potichu nahradí prvním nabízeným, `api.ts:144`); seznamy v krocích 3 a 5 se přesně rovnají sobě i 15 časům od 09:00 do 16:00; po kroku 7 řádek klienta: `pending`, `location = 'studio'`, den Y, začátek 16:00, konec 17:00 v pražském čase a skutečná délka z okamžiků právě 60 minut

## TC-04-31: V den přechodu na letní čas se při pracovní době 0:00–24:00 nenabídne 2:00 a 2:30

- **AK:** US-04/AK12
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Y a K jako v TC-04-29 (jaro). Hodiny serveru Y − 10 dní 12:00. Neděle má pracovní dobu 0:00–24:00 (test zapíše `00:00` a `24:00`, po testu vrátí). Služba A; interval 30; žádné rezervace ani blokace. Kontrolní den K má tutéž pracovní dobu bez přechodu času.
- **Kroky:**
  1. Test vypočte Y a K, ověří je a nastaví hodiny serveru a rozvrh neděle.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den K a klikne na „Zobrazit volné časy“.
  3. Test ověří, že načtená nabídka je pro den K (výběr „Den“ i skryté pole `date` se rovnají K), a přečte seznam nabízených časů.
  4. Klient zvolí „U nás“, službu A a den Y a klikne na „Zobrazit volné časy“.
  5. Test ověří, že načtená nabídka je pro den Y (výběr „Den“ i skryté pole `date` se rovnají Y), a přečte seznam nabízených časů.
- **Očekávaný výsledek:** Den K: nabízí se všech 47 časů mřížky od 00:00 do 23:00 po 30 minutách (23:30 ne, 60minutová služba by skončila po půlnoci, spec R-04) včetně 02:00 a 02:30. Den Y: nabízí se právě 00:00, 00:30, 01:00, 01:30 a pak 03:00, 03:30, … 23:00 po 30 minutách (45 časů); nenabídne se 02:00 ani 02:30, protože v Praze v tento den neexistují (AK12). Čas 01:30 a 03:00 se nabízí, AK vyjmenovává jen 02:00 a 02:30.
- **Důkaz:** v krocích 3 a 5 je vybraný den i skryté pole `date` den K, resp. Y (jiná neděle se stejným rozvrhem by dala stejných 47 časů); seznam v kroku 3 se přesně rovná 47 časům a obsahuje 02:00 i 02:30; seznam v kroku 5 se přesně rovná 45 časům, obsahuje 01:30 a 03:00 a neobsahuje 02:00 ani 02:30; rozdíl obou seznamů jsou právě tyto dva časy

## TC-04-32: V den přechodu na zimní čas se při pracovní době 0:00–24:00 nenabídne opakovaný čas 2:00 a 2:30

- **AK:** US-04/AK12
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** jako TC-04-31, jen Y je nejbližší budoucí poslední neděle v říjnu (25 hodin; časy 2:00 a 2:30 nastanou dvakrát; posun v pondělí po Y je o 60 minut menší než v sobotu před ním) a K = Y − 7 dní.
- **Kroky:**
  1. Test vypočte Y a K, ověří je a nastaví hodiny serveru a rozvrh neděle.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den K a klikne na „Zobrazit volné časy“.
  3. Test ověří, že načtená nabídka je pro den K (výběr „Den“ i skryté pole `date` se rovnají K), a přečte seznam nabízených časů.
  4. Klient zvolí „U nás“, službu A a den Y a klikne na „Zobrazit volné časy“.
  5. Test ověří, že načtená nabídka je pro den Y (výběr „Den“ i skryté pole `date` se rovnají Y), a přečte seznam nabízených časů.
- **Očekávaný výsledek:** Den K: nabízí se všech 47 časů od 00:00 do 23:00 po 30 minutách včetně 02:00 a 02:30. Den Y: nabízí se právě 00:00, 00:30, 01:00, 01:30 a pak 03:00, 03:30, … 23:00 po 30 minutách (45 časů); nenabídne se 02:00 ani 02:30, protože se v ten den opakují (AK12). Čas 01:30 a 03:00 se nabízí.
- **Důkaz:** v krocích 3 a 5 je vybraný den i skryté pole `date` den K, resp. Y (jiná neděle se stejným rozvrhem by dala stejných 47 časů); seznam v kroku 3 se přesně rovná 47 časům a obsahuje 02:00 i 02:30; seznam v kroku 5 se přesně rovná 45 časům, obsahuje 01:30 a 03:00 a neobsahuje 02:00 ani 02:30

## TC-04-33: Odeslání na neexistující 2:00 a 2:30 v den přechodu na letní čas neprojde, 3:00 projde

- **AK:** US-04/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-31 (jaro, pracovní doba neděle 0:00–24:00, hodiny serveru Y − 10 dní 12:00); jedinečné jméno a telefon klienta pro každé odeslání; telefon majitelky nastavený testem. Kontrolní větve: čas 02:00 na dni K, který projde (stejný čas, jiný den bez přechodu), a čas 03:00 na dni Y.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den Y, klikne na „Zobrazit volné časy“, test doplní přepínač 02:00 a vybere ho.
  2. Klient vyplní jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  3. Klient klikne na „Zobrazit volné časy“ znovu, test doplní přepínač 02:30 a vybere ho.
  4. Klient vyplní jiné jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  5. Klient klikne na „Zobrazit volné časy“ znovu, vybere 03:00, vyplní jiné jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  6. Klient zvolí „U nás“, službu A a den K, klikne na „Zobrazit volné časy“, vybere 02:00, vyplní jiné jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** V den Y odeslání na 02:00 i na 02:30 neprojde (čas v Praze neexistuje, AK12, spec R-16/AK4) a nic se neuloží; odeslání na 03:00 projde. V den K projde odeslání na 02:00: odmítnutí v den Y způsobila změna času, ne čas sám.
- **Důkaz:** po krocích 2 a 4 prvek s rolí `alert` s celým textem `TIME_NOT_OFFERED` + věta o telefonu + telefon majitelky, žádné potvrzení a žádný řádek s jménem klienta z toho odeslání; po kroku 5 řádek klienta: `pending`, den Y, začátek 03:00, konec 04:00 v pražském čase; po kroku 6 řádek klienta: `pending`, den K, začátek 02:00, konec 03:00

## TC-04-34: Odeslání na opakované 2:00 a 2:30 v den přechodu na zimní čas neprojde, 3:00 projde

- **AK:** US-04/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-33, jen podzim: Y je nejbližší budoucí poslední neděle v říjnu (25 hodin; posun v pondělí po Y je o 60 minut menší než v sobotu před ním) a K = Y − 7 dní. Kontrolní větve: 02:00 na dni K a 03:00 na dni Y.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den Y, klikne na „Zobrazit volné časy“, test doplní přepínač 02:00 a vybere ho.
  2. Klient vyplní jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  3. Klient klikne na „Zobrazit volné časy“ znovu, test doplní přepínač 02:30 a vybere ho.
  4. Klient vyplní jiné jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  5. Klient klikne na „Zobrazit volné časy“ znovu, vybere 03:00, vyplní jiné jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  6. Klient zvolí „U nás“, službu A a den K, klikne na „Zobrazit volné časy“, vybere 02:00, vyplní jiné jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** V den Y odeslání na 02:00 i na 02:30 neprojde (čas se v Praze opakuje, nešlo by určit který, AK12, spec R-16/AK4) a nic se neuloží; odeslání na 03:00 projde. V den K projde odeslání na 02:00.
- **Důkaz:** po krocích 2 a 4 prvek s rolí `alert` s celým textem `TIME_NOT_OFFERED` + věta o telefonu + telefon majitelky, žádné potvrzení a žádný řádek s jménem klienta z toho odeslání; po kroku 5 řádek klienta: `pending`, den Y, začátek 03:00, konec 04:00 v pražském čase; po kroku 6 řádek klienta: `pending`, den K, začátek 02:00, konec 03:00

## TC-04-35: V den přechodu na letní čas se čas těsně před skokem (01:30) nabídne a konec se počítá ve skutečných minutách

- **AK:** US-04/AK12
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-31 (jaro, neděle 0:00–24:00, hodiny serveru Y − 10 dní 12:00); služba A (60 minut). Smysl: 01:30 existuje, ale 60 minut po něm leží za přeskočenou hodinou; AK vyjmenovává jen 02:00 a 02:30 jako nenabízené, takže 01:30 se nabízí. Konec se počítá ve skutečných minutách (`app_src/src/modules/bookings/domain/availability.ts:103-105`, štítek `kód`: spec o konci takové masáže mlčí a kód je jasný).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den Y a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Klient vybere 01:30, vyplní jméno a telefon a odešle formulář.
  4. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervaci podle jména klienta a okamžiky začátku a konce.
- **Očekávaný výsledek:** Čas 01:30 je v nabídce a odeslání projde. Rezervace začíná v 01:30 pražského času a trvá 60 skutečných minut, takže v pražském čase končí v 03:30 (hodina 02:00–03:00 se přeskočila).
- **Důkaz:** seznam v kroku 2 obsahuje 01:30; po kroku 4 řádek klienta: `pending`, den Y, začátek 01:30, konec 03:30 v pražském čase a rozdíl okamžiků konce a začátku právě 3 600 000 ms

## TC-04-36: Při pracovní době do 24:00 v den přechodu na zimní čas se nabídne 23:00 (končí o půlnoci) a 23:30 ne

- **AK:** US-04/AK12
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-32 (podzim, neděle 0:00–24:00, hodiny serveru Y − 10 dní 12:00, den má 25 hodin); služba A; telefon majitelky nastavený testem. Zavírací čas 24:00 znamená půlnoc na začátku následujícího pražského dne (`availability.ts:107`, štítek `kód`; spec R-04: celá služba v pracovní době). Kontrolní větev: 23:00 projde. Záporné odeslání je první, na prázdném dni: po uložené rezervaci 23:00–00:00 by 23:30 odmítly dva důvody (konec po zavření i překryv) a kód by vrátil `OUTSIDE_HOURS` jen proto, že ho zapíše dřív než `SLOT_TAKEN` (`availability.ts:108` a `:117`).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den Y, klikne na „Zobrazit volné časy“ a test přečte seznam nabízených časů.
  2. Test doplní přepínač 23:30 a vybere ho.
  3. Klient vyplní jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  4. Klient klikne na „Zobrazit volné časy“ znovu (nová stránka, bez starého `alert`), vybere 23:00, vyplní jiné jméno a telefon a odešle formulář.
  5. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervaci podle jména klienta a okamžiky začátku a konce.
- **Očekávaný výsledek:** Čas 23:00 se nabízí a odeslání projde: masáž končí přesně o půlnoci, tedy ve chvíli zavření (R-04). Čas 23:30 se nenabízí a odeslání na něj neprojde, protože by služba skončila až v 0:30 následujícího dne, po zavření (R-04).
- **Důkaz:** seznam v kroku 1 obsahuje 23:00 a neobsahuje 23:30; po kroku 3 prvek s rolí `alert` s celým textem `OUTSIDE_HOURS` + věta o telefonu + telefon majitelky, žádné potvrzení a žádný řádek s jménem klienta z kroku 3 (den Y je v té chvíli bez rezervací); po kroku 5 řádek klienta: `pending`, den Y, začátek 23:00, konec 00:00 v pražském čase a rozdíl okamžiků právě 3 600 000 ms

## TC-04-37: Při pracovní době 0:00–3:00 v den přechodu na letní čas se nabídne 01:00 (končí ve 3:00), 01:30 ne

- **AK:** US-04/AK12
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-31 (jaro, hodiny serveru Y − 10 dní 12:00), ale neděle má pracovní dobu 00:00–03:00 (test zapíše, po testu vrátí); služba A (60 minut); den Y bez rezervací a blokací; telefon majitelky nastavený testem. Zavření ve 3:00 je 01:00 UTC (letní čas, UTC+2). Smysl: 60 minut po 01:00 SEČ (00:00 UTC) je 01:00 UTC, tedy 03:00 SELČ, přesně zavírací čas; 60 minut po 01:30 je 03:30 SELČ, po zavření. Aplikace, která by konec počítala v místním čase bez skoku (01:30 + 60 minut = 02:30 < 03:00), by 01:30 chybně přijala (`availability.ts:103-108`, štítek `kód`; spec R-04: celá služba v pracovní době, R-16: skok času). Záporné odeslání je první, na prázdném dni.
- **Kroky:**
  1. Test vypočte Y a K, ověří je a nastaví hodiny serveru a rozvrh neděle.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den Y, klikne na „Zobrazit volné časy“ a test přečte seznam nabízených časů.
  3. Test doplní přepínač 01:30 a vybere ho.
  4. Klient vyplní jméno a telefon a odešle formulář; test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervace podle jména klienta.
  5. Klient klikne na „Zobrazit volné časy“ znovu (nová stránka, bez starého `alert`), vybere 01:00, vyplní jiné jméno a telefon a odešle formulář.
  6. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervaci podle jména klienta a okamžiky začátku a konce.
- **Očekávaný výsledek:** Nabízí se právě 00:00, 00:30 a 01:00 (3 časy): 01:30 končí po zavření; 02:00 a 02:30 v Praze neexistují; 03:00 a pozdější časy končí po zavření (03:00 SELČ + 60 minut = 04:00 SELČ). Odeslání na 01:30 neprojde (`OUTSIDE_HOURS`) a nic se neuloží. Odeslání na 01:00 projde: začátek 01:00, konec 03:00 v pražském čase, skutečná délka 60 minut přes přeskočenou hodinu.
- **Důkaz:** seznam v kroku 2 se přesně rovná 00:00, 00:30, 01:00; po kroku 4 prvek s rolí `alert` s celým textem `OUTSIDE_HOURS` + věta o telefonu + telefon majitelky, žádné potvrzení a žádný řádek s jménem klienta z kroku 4; po kroku 6 řádek klienta: `pending`, den Y, začátek 01:00, konec 03:00 v pražském čase a rozdíl okamžiků konce a začátku právě 3 600 000 ms

## TC-04-38: V den přechodu na zimní čas se čas 01:30 nabídne, rezervace se uloží a trvá 60 skutečných minut

- **AK:** US-04/AK12
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-32 (podzim, neděle 0:00–24:00, hodiny serveru Y − 10 dní 12:00, den má 25 hodin); služba A (60 minut); den Y bez rezervací a blokací; telefon majitelky nastavený testem. Smysl: 01:30 existuje právě jednou (v letním čase), ale 60 minut po něm leží v hodině 02:00–03:00, která se opakuje. Konec se počítá ve skutečných minutách (`availability.ts:105`, štítek `kód`: spec o konci takové masáže mlčí a kód je jasný); konec počítaný z místního času (01:30 + 60 minut = 02:30 a převod na okamžik) by dal masáž o hodinu delší.
- **Kroky:**
  1. Test vypočte Y a K, ověří je a nastaví hodiny serveru a rozvrh neděle.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den Y a klikne na „Zobrazit volné časy“.
  3. Test ověří, že načtená nabídka je pro den Y (výběr „Den“ i skryté pole `date` se rovnají Y), a přečte seznam nabízených časů.
  4. Klient vybere 01:30, vyplní jméno a telefon a odešle formulář.
  5. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervaci podle jména klienta a okamžiky začátku a konce.
- **Očekávaný výsledek:** Čas 01:30 je v nabídce (AK12 vyjmenovává jen 02:00 a 02:30 jako nenabízené) a odeslání projde. Rezervace začíná v 01:30 pražského času a trvá 60 skutečných minut.
- **Důkaz:** seznam v kroku 3 obsahuje 01:30; po kroku 5 odpověď HTTP 200, potvrzení se jménem klienta, žádný `alert`; řádek klienta: `pending`, den Y, začátek 01:30 v pražském čase a rozdíl okamžiků konce a začátku právě 3 600 000 ms (konec 02:30 v pražském čase v letním čase, ne 120 minut)

## TC-04-39: V den přechodu na letní čas se 90minutová služba od 01:30 uloží s konce 04:00 a trvá 90 skutečných minut

- **AK:** US-04/AK12
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-04-31 (jaro, neděle 0:00–24:00, hodiny serveru Y − 10 dní 12:00); služba S90 (90 minut); den Y bez rezervací a blokací; telefon majitelky nastavený testem. Smysl: u 60minutové služby (TC-04-35) dá výpočet konce z místního času na jaře shodou okolností stejný okamžik jako skutečné minuty; u 90 minut se liší (01:30 + 90 minut místního času je 03:00 a převod na okamžik by dal jen 30 skutečných minut). Konec se počítá ve skutečných minutách (`availability.ts:105`, štítek `kód`).
- **Kroky:**
  1. Test vypočte Y a K, ověří je a nastaví hodiny serveru a rozvrh neděle.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu S90 a den Y a klikne na „Zobrazit volné časy“.
  3. Test ověří, že načtená nabídka je pro den Y (výběr „Den“ i skryté pole `date` se rovnají Y), a přečte seznam nabízených časů.
  4. Klient vybere 01:30, vyplní jméno a telefon a odešle formulář.
  5. Test počká na odpověď serverové akce tohoto odeslání (čekání začal před kliknutím) a načte z databáze rezervaci podle jména klienta a okamžiky začátku a konce.
- **Očekávaný výsledek:** Čas 01:30 je v nabídce a nenabízí se 02:00 ani 02:30 (AK12). Odeslání na 01:30 projde: rezervace začíná v 01:30 pražského času, trvá 90 skutečných minut a v pražském čase končí ve 04:00 (hodina 02:00–03:00 se přeskočila).
- **Důkaz:** seznam v kroku 3 obsahuje 01:30 a neobsahuje 02:00 ani 02:30; po kroku 5 odpověď HTTP 200, potvrzení se jménem klienta, žádný `alert`; řádek klienta: `pending`, den Y, začátek 01:30, konec 04:00 v pražském čase a rozdíl okamžiků konce a začátku právě 5 400 000 ms
