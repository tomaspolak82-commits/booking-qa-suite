# Test casy: Seznam klientů a karta klienta

Story: US-17

## Rozsah

- US-17/AK1
- US-17/AK2
- US-17/AK3
- US-17/AK4
- US-17/AK5
- US-17/AK6
- US-17/AK7
- US-17/AK8
- US-17/AK9
- US-17/AK10
- US-17/AK11
- US-17/AK26
- US-17/AK28

## Odloženo

Druhá dávka `docs/test-cases/US-17-poznamky-a-smazani-klienta.md` (TC-17-51 a dál) má poznámky, smazání klienta a audit:

- US-17/AK12: datum nové poznámky, v druhé dávce.
- US-17/AK13: délka poznámky, v druhé dávce.
- US-17/AK14: poznámka o jednom znaku, v druhé dávce.
- US-17/AK15: poznámka bez vazby na rezervaci, v druhé dávce.
- US-17/AK16: úprava, smazání a řazení poznámek, v druhé dávce.
- US-17/AK17: audit bez textu poznámky a bez kontaktů, v druhé dávce.
- US-17/AK18: smazání klienta s otázkou a s auditem, v druhé dávce.
- US-17/AK19: změna mezi otázkou a smazáním, v druhé dávce.
- US-17/AK20: klienta s rezervací nejde smazat, v druhé dávce.
- US-17/AK21: souběh smazání a přiřazení rezervace, v druhé dávce.
- US-17/AK22: souběh smazání a potvrzení rezervace, v druhé dávce.
- US-17/AK23: souběh smazání a ručního zápisu, v druhé dávce.
- US-17/AK24: souběh smazání a nové poznámky, v druhé dávce.
- US-17/AK25: selhání auditu při smazání klienta, v druhé dávce.
- US-17/AK27: „smazaný klient“ ve výpisu auditu, v druhé dávce.

Co story vyjmenovává jako „Mimo rozsah“ (přiřazení rezervace ke klientovi při potvrzení, filtr auditu, oprávnění, obsah auditu obecně), řeší jiné dávky.

## Otázky pro zadavatele

- **Q1:** Majitelka na kartě uloží adresu, která je jen z mezer. AK8 říká, že se taková adresa „neuloží“. Aplikace ji ale v kódu (`app_src/src/modules/clients/api.ts:95-99`, `contracts.ts:44`) nejdřív ořízne na prázdnou, a prázdná adresa znamená „adresu smazat“ (AK9). Klient, který měl adresu, ji tedy po odeslání samých mezer ztratí a majitelka uvidí „Uloženo.“. Klient bez adresy zůstane beze změny, také s „Uloženo.“. Test case TC-17-11 podle AK8 čeká, že původní adresa zůstane a ukáže se chyba, a na současné aplikaci spadne. Návrh: ponechat AK8 tak, jak je (adresa jen z mezer se odmítne, původní adresa zůstane), test odhalí chybu aplikace. Druhá možnost: AK8 upravit tak, že adresa jen z mezer je totéž co prázdná a smaže se, a TC-17-11 podle toho zkrátit na samotný případ `  abcd  `.
  - **Odpověď (Claude jako seniorní tester, 2026-12-12; Tomáš test casy neschvaluje):** AK8 zůstává, jak je. Schválená story to říká výslovně a pravidlo sady je, že odlišné chování aplikace je nález, ne nová hodnota do testu. Krok 3 TC-17-11 na současné aplikaci spadne; builder pak napíše report do `docs/bugs/` a o tom, jestli je to chyba, rozhodne Tomáš při jeho schválení.

## TC-17-01: Seznam klientů je podle českého abecedního pořadí a každý má odkaz na kartu

- **AK:** US-17/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Je připraveno šest klientů se stejným jedinečným začátkem jména a s koncovkami Dvořák, Chalupa, Cibulka, Ivanová, Čermák, Hájek (v tomto pořadí vložení). Každý má vlastní telefon.
- **Kroky:**
  1. Majitelka otevře správu a v nabídce klikne na „Klienti“.
  2. Majitelka klikne na jméno klienta Čermák.
- **Očekávaný výsledek:** V kroku 1 je v seznamu všech šest klientů a každý má vedle jména svůj telefon ve tvaru „777 123 456“. Pořadí je podle české abecedy: Cibulka, Čermák, Dvořák, Hájek, Chalupa, Ivanová (Č je za C, Ch je za H). Každé jméno je odkaz. V kroku 2 se otevře karta klienta Čermák se jeho jménem a telefonem nahoře.
- **Důkaz:** Pohled majitelky: pořadí a telefony v seznamu, karta po kliknutí.

## TC-17-02: Seznam ukáže všech 60 klientů najednou, bez hledání a bez stránkování

- **AK:** US-17/AK1
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Je připraveno 60 klientů se stejným jedinečným začátkem jména a s očíslovanou koncovkou.
- **Kroky:**
  1. Majitelka otevře seznam klientů.
- **Očekávaný výsledek:** Na jedné stránce je všech 60 připravených klientů. Na stránce není pole pro hledání ani odkaz na další nebo předchozí stranu.
- **Důkaz:** Pohled majitelky: počet připravených klientů v seznamu je 60; chybí pole pro hledání i odkazy na strany.

## TC-17-03: V kartotéce nejde klienta založit samostatně

- **AK:** US-17/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven jeden klient.
- **Kroky:**
  1. Majitelka otevře seznam klientů.
  2. Majitelka otevře kartu připraveného klienta.
- **Očekávaný výsledek:** Na seznamu ani na kartě není tlačítko, odkaz ani formulář, kterým by šel založit nový klient. Seznam v úvodním textu říká, že klient vznikne potvrzením nebo zápisem rezervace, nebo volbou nového klienta v detailu potvrzené rezervace.
- **Důkaz:** Pohled majitelky: chybí ovládací prvek pro založení klienta, úvodní text je vidět. Databáze: počet klientů je po obou krocích stejný jako před nimi.

## TC-17-04: Majitelka upraví jméno a telefon a kontakty se uloží

- **AK:** US-17/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient s adresou a s telefonem 602 111 222.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka změní jméno na nové jedinečné jméno.
  3. Majitelka změní telefon na `777 123 456`.
  4. Majitelka klikne na „Uložit kontakty“.
- **Očekávaný výsledek:** Ukáže se „Uloženo.“. Nahoře na kartě je nové jméno a telefon 777 123 456. Po novém otevření karty a seznamu klientů je tam totéž.
- **Důkaz:** Databáze: klient má nové jméno a telefon „777 123 456“, adresa zůstala původní. Pohled majitelky: karta i seznam ukazují nové hodnoty.

## TC-17-05: Telefon o 8 číslicích a prázdné jméno se neuloží

- **AK:** US-17/AK3
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient s telefonem 602 111 222.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka změní telefon na 8 číslic (`777 123 45`) a klikne na „Uložit kontakty“.
  3. Majitelka vrátí telefon na původní a jméno úplně smaže. Test vypne kontrolu prohlížeče u formuláře a majitelka klikne na „Uložit kontakty“.
  4. Majitelka napíše do jména jen mezery a klikne na „Uložit kontakty“.
- **Očekávaný výsledek:** Po každém kroku se nic neuloží. V krocích 2, 3 a 4 se ukáže chybová hláška aplikace; v kroku 3 je to hláška, že některá hodnota chybí nebo je mimo povolený rozsah. Klient má pořád původní jméno a telefon.
- **Důkaz:** Databáze: po každém kroku je jméno i telefon beze změny. Pohled majitelky: chybová hláška aplikace v krocích 2, 3 a 4 (v kroku 2 hláška o telefonu, v krocích 3 a 4 `INVALID_INPUT`).

## TC-17-06: Pět chybných zápisů telefonu se neuloží

- **AK:** US-17/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient s telefonem 602 111 222.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka napíše telefon o 10 číslicích (`777 123 4567`) a klikne na „Uložit kontakty“.
  3. Majitelka napíše telefon s předvolbou `00420` (`00420 777 123 456`) a klikne na „Uložit kontakty“.
  4. Majitelka napíše telefon s předvolbou `+421` (`+421 777 123 456`) a klikne na „Uložit kontakty“.
  5. Majitelka napíše telefon, který začíná nulou (`077 123 456`), a klikne na „Uložit kontakty“.
  6. Majitelka napíše telefon s písmeny (`777 12a 456`) a klikne na „Uložit kontakty“.
- **Očekávaný výsledek:** Po každém kroku se ukáže hláška „Telefon napište jako 9 číslic, například 777 123 456, případně s +420 na začátku.“ a nic se neuloží. Klient má pořád telefon 602 111 222.
- **Důkaz:** Databáze: po každém kroku je telefon „602 111 222“. Pohled majitelky: chybová hláška.

## TC-17-07: Jméno o 100 znacích se uloží

- **AK:** US-17/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient s krátkým jménem.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka změní jméno na text o přesně 100 znacích.
  3. Majitelka klikne na „Uložit kontakty“.
- **Očekávaný výsledek:** Ukáže se „Uloženo.“. Na kartě je celé jméno o 100 znacích.
- **Důkaz:** Databáze: jméno klienta má 100 znaků a je přesně takové, jaké majitelka zadala.

## TC-17-08: Jméno o 101 znacích se neuloží

- **AK:** US-17/AK5
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient s krátkým jménem.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka změní jméno na text o 101 znacích.
  3. Majitelka klikne na „Uložit kontakty“.
- **Očekávaný výsledek:** Ukáže se hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ a nic se neuloží. Klient má pořád původní jméno.
- **Důkaz:** Databáze: jméno klienta je beze změny. Pohled majitelky: hláška o chybě.

## TC-17-09: Adresa o 5 a o 200 znacích se uloží

- **AK:** US-17/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient bez adresy.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka napíše adresu o přesně 5 znacích a klikne na „Uložit kontakty“.
  3. Majitelka změní adresu na text o přesně 200 znacích a klikne na „Uložit kontakty“.
- **Očekávaný výsledek:** Po obou krocích se ukáže „Uloženo.“. Po kroku 2 má klient adresu o 5 znacích, po kroku 3 adresu o 200 znacích.
- **Důkaz:** Databáze: po kroku 2 má adresa 5 znaků, po kroku 3 má 200 znaků, vždy přesně podle zadání.

## TC-17-10: Adresa o 4 a o 201 znacích se neuloží

- **AK:** US-17/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient s adresou „Stará 12, Praha“.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka změní adresu na text o 4 znacích a klikne na „Uložit kontakty“.
  3. Majitelka změní adresu na text o 201 znacích a klikne na „Uložit kontakty“.
- **Očekávaný výsledek:** Po každém kroku se ukáže hláška „Adresa má 5 až 200 znaků. Když ji nechcete, nechte pole prázdné.“ a nic se neuloží. Klient má pořád adresu „Stará 12, Praha“.
- **Důkaz:** Databáze: po každém kroku je adresa „Stará 12, Praha“. Pohled majitelky: hláška o chybě.

## TC-17-11: Adresa s mezerami na okrajích a adresa jen z mezer se neuloží

- **AK:** US-17/AK8
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient s adresou „Stará 12, Praha“.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka napíše do adresy `  abcd  ` (dvě mezery, čtyři písmena, dvě mezery) a klikne na „Uložit kontakty“.
  3. Majitelka napíše do adresy samé mezery a klikne na „Uložit kontakty“.
- **Očekávaný výsledek:** Po každém kroku se ukáže hláška „Adresa má 5 až 200 znaků. Když ji nechcete, nechte pole prázdné.“ a nic se neuloží. Klient má pořád adresu „Stará 12, Praha“.
- **Důkaz:** Databáze: po každém kroku je adresa „Stará 12, Praha“. Pohled majitelky: hláška o chybě.

## TC-17-12: Majitelka vymaže adresu a adresa se odstraní

- **AK:** US-17/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient s adresou „Stará 12, Praha“.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka vymaže celé pole adresy.
  3. Majitelka klikne na „Uložit kontakty“.
  4. Majitelka znovu otevře kartu klienta.
- **Očekávaný výsledek:** Po kroku 3 se ukáže „Uloženo.“. V kroku 4 je pole adresy prázdné. Jméno a telefon zůstaly stejné.
- **Důkaz:** Databáze: klient nemá žádnou adresu (prázdná hodnota), jméno a telefon jsou beze změny.

## TC-17-13: Úprava ze zastaralého formuláře se neuloží

- **AK:** US-17/AK10
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient s telefonem 602 111 222.
- **Kroky:**
  1. Majitelka otevře kartu klienta v prvním okně prohlížeče.
  2. Majitelka otevře tutéž kartu ve druhém okně, změní telefon na `777 123 456` a klikne na „Uložit kontakty“.
  3. Majitelka se vrátí do prvního okna (které ukazuje starou kartu), změní jméno na nové jedinečné jméno a klikne na „Uložit kontakty“.
- **Očekávaný výsledek:** V kroku 2 se ukáže „Uloženo.“. V kroku 3 se ukáže hláška, že se karta mezitím změnila a nic se neuložilo. Klient má telefon 777 123 456 a původní jméno.
- **Důkaz:** Databáze: telefon „777 123 456“ ze druhého okna, jméno původní. Pohled majitelky: hláška v prvním okně.

## TC-17-14: Historie na kartě ukáže rezervace ve všech stavech, nejnovější první, s odkazem na detail

- **AK:** US-17/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient a jeho tři rezervace: potvrzená na den před týdnem, zrušená na den za pět dní a čekající na den za deset dní. Jiný klient má vlastní rezervaci.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka klikne na odkaz na detail u prostřední rezervace (zrušené).
- **Očekávaný výsledek:** V kroku 1 jsou v historii přesně tři rezervace tohoto klienta. Pořadí je čekající (za deset dní), zrušená (za pět dní), potvrzená (před týdnem). U každé je vidět termín, služba a stav a odkaz na detail. Rezervace jiného klienta tam není. V kroku 2 se otevře detail zrušené rezervace.
- **Důkaz:** Pohled majitelky: pořadí, stavy a odkazy v historii, detail po kliknutí. Databáze: tři rezervace patří klientovi, čtvrtá jinému.

## TC-17-15: V seznamu jsou „bez rezervací“ označeni jen klienti, kteří nemají žádnou rezervaci

- **AK:** US-17/AK26
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Jsou připraveni tři klienti: A bez rezervace, B jen s jednou zrušenou rezervací, C s jednou potvrzenou rezervací.
- **Kroky:**
  1. Majitelka otevře seznam klientů.
- **Očekávaný výsledek:** U klienta A je napsáno „bez rezervací“. U klientů B a C není.
- **Důkaz:** Pohled majitelky: štítek jen u řádku klienta A. Databáze: klient A nemá žádnou rezervaci, B má zrušenou a C potvrzenou.

## TC-17-16: Telefon v jiném zápisu se uloží a na kartě je ve tvaru 777 123 456

- **AK:** US-17/AK28
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Jsou připraveni tři klienti, každý s telefonem 602 111 222.
- **Kroky:**
  1. Majitelka otevře kartu prvního klienta, napíše telefon `+420777123456` a klikne na „Uložit kontakty“.
  2. Majitelka otevře kartu druhého klienta, napíše telefon `777123456` a klikne na „Uložit kontakty“.
  3. Majitelka otevře kartu třetího klienta, napíše telefon `+420 777 123 456` a klikne na „Uložit kontakty“.
- **Očekávaný výsledek:** Po každém kroku se ukáže „Uloženo.“ a nahoře na kartě je telefon ve tvaru 777 123 456. V seznamu klientů je u všech tří stejný zápis.
- **Důkaz:** Databáze: u všech tří klientů je telefon „777 123 456“. Pohled majitelky: karta a seznam.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Místa v kódu.** Seznam `/sprava/klienti` (`app_src/src/app/sprava/klienti/clients-section.tsx`), karta `/sprava/klienti/<id>` (`[id]/card-section.tsx`, formuláře `[id]/card-forms.tsx`). Akce `updateClientAction` (`app_src/src/app/sprava/admin-actions.ts:320`), logika `app_src/src/modules/clients/api.ts:86-113`, pravidla hodnot `modules/clients/contracts.ts:35-46`, databázová omezení `modules/clients/db/schema.ts:21-27` (`clients_name_text`, `clients_phone_format`, `clients_address_text`). Historie `clientBookings` (`modules/bookings/api.ts:918`, řazení `listByClient` v `modules/bookings/db/repository.ts:276`), štítek `clientsWithBookings` (`api.ts:931`).
- **Lokátory.** Seznam je `data-testid="client-list"`, řádek je `li`, jméno je odkaz. Karta: `data-testid="client-heading"` (jméno a telefon nahoře), `data-testid="client-history"` (historie, položky `li`, odkaz „Detail“ má přístupný název „Detail: <termín>“). Formulář kontaktů je oblast „Kontakty“ s poli podle popisků „Jméno“, „Telefon“, „Adresa“ (id `client-name`, `client-phone`, `client-address`) a tlačítkem „Uložit kontakty“. Nabídka správy a odkaz „Klienti“ přes `AdminNav`; page object `AdminNav` je případně nový (builder určí).
- **Texty.** „Uloženo.“ má role `status` (`texts.services.saved`, `cs.ts:245`); chyby role `alert`: `INVALID_INPUT` (`cs.ts:378`, jméno), `INVALID_PHONE` (`cs.ts:399`), `INVALID_CLIENT_ADDRESS` (`cs.ts:410`), `CLIENT_STALE` (`cs.ts:411`). Znění brát z `data/` (zdroj `cs.ts`, štítek `kód`: specifikace znění nepředepisuje). „bez rezervací“ je `texts.admin.clients.withoutBookings` (`cs.ts:217`, spec M-6/AK9 text předepisuje). Úvodní věta seznamu `texts.admin.clients.intro` (`cs.ts:202`).
- **Data.** Karty klientů v databázi zakládá nový pomocník v `support/` (např. `testClients.create`; stávající `support/clients.ts` je jen o jménu a telefonu klienta rezervace, ne o kartě). Tabulka `clients` (`name`, `phone`, `address`, `version`), jediné cesty, jak klient vznikne v aplikaci, patří US-16; zde je klient příprava, ne zkoušené chování. Jména přes `uniqueName`; telefon ve tvaru `NNN NNN NNN` (omezení `clients_phone_format`), počáteční číslice 1 až 9. Rezervace s klientem: `bookings.client_id`; stávající `insertOccupying` sloupec `client_id` nezapisuje, builder ho doplní nebo přidá pomocníka (stavy `pending`, `confirmed`, `cancelled`; u zrušené `cancelled_by = 'owner'`). Služba pro rezervace `testServices.create`.
- **Úklid.** Nejdřív rezervace, potom poznámky, nakonec klienti (cizí klíče `bookings_client_id_clients_id_fk` a `client_notes_client_id_clients_id_fk`, `migrations/0017`). Klienty vytvořené testem registrovat pro úklid před prvním zápisem. Záznamy `audit_log` se nemažou (viz `support/audit.ts`).
- **Přihlášení.** Majitelka se přihlašuje jako v `docs/test-cases/US-08-prihlaseni-majitelky.md` (fixtura `ownerPassword`, úklid relace).
- **Čekání.** Před každým kliknutím test zachytí odpověď serverové akce (vzor `submitAndWaitForReply` v `pages/booking-page.ts`) a hlášku i databázi čte až po ní. Hláška z minulého kroku ve stránce zůstává (`useActionState`), proto na ni nečekat. Po úspěšném uložení se formulář vykreslí znovu (`key={client.version}` v `card-forms.tsx:23`), proto pole číst a přepisovat až po došlé odpovědi serveru a vždy znovu najít. Po chybě formulář ukáže odeslané hodnoty (`state.values`), kromě `CLIENT_STALE`, kdy ukáže aktuální kartu; před dalším krokem pole znovu přepsat (`fill`), ne spoléhat na zbytek z minulého kroku.
- **Každé odeslání dokládá databáze** (tabulka `clients`: `name`, `phone`, `address`, `version`), ne jen hláška.
- **Pasti polí.** Jméno má `required` a `maxLength=100`, adresa `maxLength=200`, telefon `required` a bez dalšího omezení (`card-forms.tsx:29-37`). Aby test dokázal i kontrolu serveru, u textů o 101 a 201 znacích odebrat `maxlength` z prvku před vyplněním a ověřit v poli plnou délku (`toHaveValue`), a u prázdného jména vypnout kontrolu prohlížeče (`noValidate` na formuláři). Zvolit jen běžná písmena: server počítá délku znaků jinak než databáze (Zod bere jednotky UTF-16, databáze `char_length` znaky), takže znak mimo základní rovinu, např. emoji, se počítá dvakrát.

### TC-17-01

- Šest jmen: společná jedinečná předpona plus Dvořák, Chalupa, Cibulka, Ivanová, Čermák, Hájek. Seznam řadí `collate "cs-x-icu"` a při shodě podle ID (`clients/db/repository.ts:15-20`). Řádky hledat podle předpony, pořadí číst z textů řádků; ostatní klienty v databázi ignorovat. Telefon je v řádku za jménem (`clients-section.tsx:30`).

### TC-17-02

- 60 klientů se vkládá jedním příkazem. Kód stránkování nemá (`clientList` vrací všechny řádky); test ověřuje počet řádků s předponou, nepřítomnost pole `searchbox` a odkazů „Starší záznamy“ a „Novější záznamy“ (stejný tvar jako u auditu, `texts.audit.older`).

### TC-17-03

- Nepřítomnost se dokládá kontrolou, že na stránce není žádné tlačítko ani pole, které by ve formuláři zakládalo klienta (seznam žádný formulář nemá, `clients-section.tsx`). Porovnat počet všech řádků v `clients` před otevřením a po otevření obou stránek (testy běží po jednom, jiný zápis do `clients` v té době neprobíhá).

### TC-17-04

- Klient má adresu, aby se ověřilo, že úprava jména a telefonu adresu nezmění. Změna jména a telefonu zvýší `version` o 1.

### TC-17-05

- 8 číslic: `777 123 45` projde polem a server ho odmítne (`contracts.ts:35`), hláška `INVALID_PHONE`. Prázdné jméno by zastavil prohlížeč (`required`), proto test v kroku 3 vypne kontrolu prohlížeče (`noValidate` na formuláři) a očekává hlášku aplikace `INVALID_INPUT` (`api.ts:97`) v prvku s rolí `alert`; vzor TC-16-05. Jméno z mezer projde prohlížečem a server ho po ořezání odmítne jako prázdné (`contracts.ts:42`).

### TC-17-06

- Všech pět hodnot odmítne regulární výraz v `contracts.ts:35` (`^(\+420 ?)?[1-9][0-9]{2} ?[0-9]{3} ?[0-9]{3}$`) s kódem `INVALID_PHONE`; kód nerozlišuje důvod. Hodnoty píše test přesně jako v krocích. Mezi kroky pole přepsat (`fill`).

### TC-17-07

- Jméno o 100 znacích: jedinečná předpona z `uniqueName` doplněná písmeny na přesně 100, bez mezer na krajích (server ořezává, databáze krajní mezery zakazuje, `schema.ts:21`). Pole má `maxLength=100`, ověřit `toHaveValue` s plným textem.

### TC-17-08

- 101 znaků: odebrat `maxlength` (viz Pasti polí), jinak `fill` text zkrátí a test by prokázal něco jiného. Odmítnutí musí přijít od aplikace (`INVALID_INPUT`, `contracts.ts:42`), ne až z databáze (`clients_name_text`): hláška v `alert` je důkaz, že neodmítla databáze (u té by byla `UNEXPECTED`).

### TC-17-09

- Adresa o 5 a 200 znacích bez mezer na krajích, např. opakované písmeno s vloženými mezerami uvnitř, nikdy na kraji. Krok 3 přepisuje adresu z kroku 2, po kroku 2 počkat na `status` a pole znovu najít (formulář se vykreslil znovu).

### TC-17-10

- 4 znaky: `INVALID_CLIENT_ADDRESS` (`api.ts:100`). 201 znaků: odebrat `maxlength` (adresa má `maxLength=200`), odmítne `CardAddress` (`contracts.ts:46`). Obě hodnoty bez mezer na krajích, aby důvodem byla délka, ne mezery.

### TC-17-11

- `  abcd  ` se po ořezání změní na 4 znaky a odmítne ho `CardAddress` (`INVALID_CLIENT_ADDRESS`). Samé mezery: `address` se v `contracts.ts:44` ořízne na prázdnou hodnotu a `api.ts:99` ji převede na `null`, takže se **původní adresa smaže** a ukáže se „Uloženo.“ (viz Q1). Test podle AK8 čeká, že původní adresa zůstane; na současné aplikaci krok 3 spadne, a to na kontrole databáze po tomto kroku. Klient musí mít původní adresu, jinak by rozdíl nebylo vidět (u klienta bez adresy je výsledek „null“ před i po).
- Mezery psát jako skutečné mezery (`'   '`), `fill` je nezkracuje. `required` na adrese není, prohlížeč mezery pustí.

### TC-17-12

- Prázdné pole adresy se odešle jako prázdný text a server ho převede na `null` (`api.ts:99`). Databáze: `address is null`, ne prázdný řetězec (omezení `clients_address_text` prázdný řetězec stejně nepustí).

### TC-17-13

- Dvě stránky v jednom kontextu majitelky (stejná relace, druhé okno = druhá stránka). Verze karty je ve skrytém poli (`card-forms.tsx:26`); druhé uložení zvedne `version` a první stránka pošle starou. Server vrátí `CLIENT_STALE` (`api.ts:106`), `alert` s textem `adminErrors.CLIENT_STALE`. Důkaz v databázi: jméno původní, telefon ze druhého okna, `version` o 1 vyšší.
- Po `CLIENT_STALE` první stránka ukáže aktuální kartu (kód, `card-forms.tsx:20`); AK to nepředepisuje, test to neověřuje.

### TC-17-14

- Tři rezervace přes pomocníka s `client_id` a stavy `confirmed`, `cancelled`, `pending` (u čekající nemůže aplikace sama klienta přiřadit, ale AK chce „všechny stavy“, takže se vkládá přímo). Čtvrtá rezervace patří druhému klientovi se stejnou službou. Termíny relativně k dnešku (-7, +5, +10 dnů), čas v otevírací době. Pořadí `desc(starts_at)` (`repository.ts:281`). Odkaz se hledá v řádku historie podle role odkazu; po kliknutí ověřit adresu `/sprava/rezervace/<id>` a stav „zrušená“ v detailu. Řádky historie rozlišit podle stavu a termínu, ne podle pozice.

### TC-17-15

- Klient B má jedinou rezervaci ve stavu `cancelled` (doplnit `cancelled_by = 'owner'`, omezení `bookings_cancelled_by_with_status`). Štítek se hledá v řádku podle jména klienta; „bez rezervací“ má jen řádek A. Ověřit i opak: u B a C text v řádku není.

### TC-17-16

- Tři klienti, tři zápisy. Server bere devět číslic po odstranění všeho kromě číslic a přidá mezery (`modules/clients/domain/phone.ts:5-8`). Hodnota na kartě je v `client-heading` ve tvaru „Jméno · 777 123 456“ i v poli telefonu po novém otevření karty. Štítek `kód`: `modules/clients/api.ts:101`. Specifikace tvar „777 123 456“ předepisuje (M-6/AK4, R-08).
