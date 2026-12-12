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

## TC-12-41: Čas mimo mřížku: aplikace upozorní a uloží až po potvrzení

- **AK:** US-12/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A (60 minut). Den D je první otevřený den od pozítří, otevřený 9:00 až 17:00, mřížka po 30 minutách. Den D2 je další otevřený den po D, tentokrát otevřený od 9:15 do 17:15. Porušené je vždy jen pravidlo mřížky.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“ a vyplní službu A, „u nás“, den D, čas 09:15, jméno, telefon a poznámku `QA poznamka`.
  2. Majitelka klikne na „Zapsat rezervaci“. Aplikace nic neuloží, napíše, že čas je mimo mřížku, a nabídne „Přesto uložit“.
  3. Majitelka klikne na „Přesto uložit“.
  4. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den D2, „u nás“, čas 09:30, jiné jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace opět jen upozorní na mřížku. Majitelka formulář dál neodesílá.
  5. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den D2, „u nás“, čas 09:45, další jméno a telefon a klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Po kroku 2 se rezervace neuloží, aplikace vyjmenuje porušené pravidlo (mimo mřížku). Po kroku 3 se uloží od 9:15 do 10:15 jako potvrzená, s poznámkou. Mřížka se počítá od otevření dne: při otevření v 9:15 je 9:45 na mřížce (uloží se rovnou, bez upozornění) a 9:30 mimo ni (upozornění).
- **Důkaz:** Po kroku 2 a po kroku 4: upozornění, žádná rezervace s tímto jménem, žádná karta klienta, počet záznamů o vzniku rezervace se nezměnil. Po kroku 3: databáze má potvrzenou rezervaci od majitelky na den D 9:15 až 10:15 s poznámkou a jeden záznam o vzniku; pohled majitelky: detail. Po kroku 5: rezervace od 9:45 do 10:45 uložená bez upozornění.

## TC-12-42: Zápis na dnešek: aplikace upozorní a uloží až po potvrzení

- **AK:** US-12/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Server ukazuje dnes 12:00. Dnešní den je otevřený 9:00 až 17:00. Služba A, „u nás“, čas dnes 14:00 (na mřížce, v pracovní době, bez sousedních rezervací). Porušené je jen pravidlo „dnešek“.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“ a vyplní službu A, „u nás“, dnešní den, čas 14:00, jméno a telefon.
  2. Majitelka klikne na „Zapsat rezervaci“. Aplikace nic neuloží a upozorní, že termín je dnes.
  3. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Po kroku 2 se rezervace neuloží, aplikace upozorní na pravidlo (dnešek). Po kroku 3 se uloží dnes od 14:00 do 15:00.
- **Důkaz:** Po kroku 2: upozornění se slovem „dnes“, žádná rezervace ani karta klienta. Po kroku 3: databáze má potvrzenou rezervaci od majitelky na dnešek 14:00 až 15:00 a jeden záznam o vzniku.

## TC-12-43: Zítra po uzávěrce: v 18:00 upozornění, před uzávěrkou bez upozornění

- **AK:** US-12/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Uzávěrka je výchozí 18:00. Zítřek je otevřený 9:00 až 17:00. Služba A, „u nás“. Část A: server ukazuje dnes 18:00, zápis na zítra 10:00. Část B: server ukazuje dnes 17:59, zápis na zítra 14:00 (jiný čas, aby se části nepřekrývaly). Porušené je jen pravidlo uzávěrky.
- **Kroky:**
  1. Test nastaví čas serveru na dnes 18:00.
  2. Majitelka otevře „Zapsat rezervaci“, vyplní zítra 10:00, jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace nic neuloží a upozorní na uzávěrku.
  3. Majitelka klikne na „Přesto uložit“.
  4. Majitelka znovu otevře „Zapsat rezervaci“ a vyplní zítra 14:00, jiné jméno a telefon.
  5. Test nastaví čas serveru na dnes 17:59 a majitelka hned klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Zápis na zítra po uzávěrce (v 18:00 na 10:00) se neuloží hned: aplikace upozorní a uloží až po potvrzení. Tentýž zápis o minutu před uzávěrkou (17:59) se uloží rovnou, bez upozornění.
- **Důkaz:** Po kroku 2: upozornění, nic uloženo. Po kroku 3: potvrzená rezervace zítra 10:00 až 11:00 a jeden záznam o vzniku. Po kroku 5: rezervace zítra 14:00 až 15:00 uložená bez upozornění (stránka neukáže upozornění ani „Přesto uložit“).

## TC-12-44: Nejzazší termín: den „dnes + 91“ s upozorněním, den „dnes + 90“ bez upozornění

- **AK:** US-12/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Nejzazší termín je výchozích 90 dní. Server ukazuje dnes 12:00. Dny „dnes + 91“ a „dnes + 90“ jsou otevřené 9:00 až 17:00. Služba A, „u nás“, čas 10:00. Porušené je jen pravidlo nejzazšího termínu.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní den „dnes + 91“, čas 10:00, jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace nic neuloží a upozorní na nejzazší termín.
  2. Majitelka klikne na „Přesto uložit“.
  3. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den „dnes + 90“, čas 10:00, jiné jméno a telefon a klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Zápis na den „dnes + 91“ se neuloží hned: aplikace upozorní a uloží až po potvrzení. Zápis na den „dnes + 90“ se uloží rovnou, bez upozornění.
- **Důkaz:** Po kroku 1: upozornění, nic uloženo. Po kroku 2: potvrzená rezervace v den „dnes + 91“ od 10:00 a jeden záznam o vzniku. Po kroku 3: rezervace v den „dnes + 90“ od 10:00 uložená bez upozornění.

## TC-12-45: Zápis na zavřený den: aplikace upozorní a uloží až po potvrzení

- **AK:** US-12/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den S je první sobota od pozítří, test ho výslovně zavře. Služba A, „u nás“, čas 10:00. Porušené je jen pravidlo zavřeného dne.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“ a vyplní den S, čas 10:00, jméno a telefon.
  2. Majitelka klikne na „Zapsat rezervaci“. Aplikace nic neuloží a napíše „V tento den podle pracovní doby nepracujete“.
  3. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Po kroku 2 se rezervace neuloží, aplikace upozorní na zavřený den (a na nic jiného). Po kroku 3 se uloží na den S od 10:00 do 11:00.
- **Důkaz:** Po kroku 2: upozornění jen na zavřený den, nic uloženo. Po kroku 3: potvrzená rezervace na den S 10:00 až 11:00 a jeden záznam o vzniku.

## TC-12-46: Zčásti mimo pracovní dobu: 16:30 s upozorněním, 16:00 bez upozornění, 8:30 s upozorněním

- **AK:** US-12/AK12
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Pracovní doba dne D i D2 je 9:00 až 17:00, mřížka 30 minut. Služba A (60 minut), „u nás“. Porušené je jen pravidlo pracovní doby.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní den D, čas 16:30, jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace nic neuloží a upozorní na pracovní dobu.
  2. Majitelka klikne na „Přesto uložit“.
  3. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den D2, čas 16:00, jiné jméno a telefon a klikne na „Zapsat rezervaci“.
  4. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den D2, čas 08:30, další jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace upozorní na pracovní dobu. Majitelka formulář dál neodesílá.
- **Očekávaný výsledek:** Rezervace od 16:30 do 17:30 (zčásti mimo pracovní dobu) se neuloží hned: aplikace upozorní a uloží až po potvrzení. Rezervace končící přesně v 17:00 se uloží rovnou. Začátek před otevřením upozorní stejně.
- **Důkaz:** Po kroku 1: upozornění, nic uloženo. Po kroku 2: potvrzená rezervace na den D 16:30 až 17:30 a jeden záznam o vzniku. Po kroku 3: rezervace na den D2 16:00 až 17:00 uložená bez upozornění. Po kroku 4: upozornění, žádná rezervace s tímto jménem.

## TC-12-47: Kratší pauza mezi masážemi: upozornění na 11:15, bez upozornění na 11:30

- **AK:** US-12/AK13
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Pauza na přesun je 30 minut, mřížka 15 minut (aby 11:15 ležel na mřížce a upozornění se týkalo jen pauzy). Služba A (60 minut). Den D: potvrzená rezervace P u klienta 10:00 až 11:00. Den D2: potvrzená rezervace P2 u klienta 10:00 až 11:00. Den D3 (další otevřený den po D2): potvrzená rezervace P3 u nás 10:00 až 11:00. Všechny rezervace u klienta mají adresu.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní den D, „u klienta“, adresu, čas 11:15, jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace nic neuloží a upozorní na pauzu.
  2. Majitelka klikne na „Přesto uložit“.
  3. Majitelka znovu otevře „Zapsat rezervaci“ a vyplní den D2, „u klienta“, adresu, čas 11:30, jiné jméno a telefon. Klikne na „Zapsat rezervaci“.
  4. Majitelka znovu otevře „Zapsat rezervaci“ a vyplní den D2, „u nás“, čas 12:45, další jméno a telefon. Klikne na „Zapsat rezervaci“. Aplikace upozorní na pauzu, protože pauza platí i pro masáž u nás vedle masáže u klienta. Formulář dál neodesílá.
  5. Test nastaví pauzu u nás na 15 minut. Majitelka znovu otevře „Zapsat rezervaci“ a vyplní den D3, „u nás“, čas 11:00, další jméno a telefon. Klikne na „Zapsat rezervaci“. Aplikace upozorní na pauzu. Formulář dál neodesílá.
  6. Majitelka znovu otevře „Zapsat rezervaci“ a vyplní den D3, „u nás“, čas 11:15, další jméno a telefon. Klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Rezervace u klienta od 11:15 po masáži do 11:00 (mezera 15 minut při pauze 30 minut) se neuloží hned: aplikace upozorní na pauzu a uloží až po potvrzení. Mezera přesně 30 minut upozornění nevyvolá. U nás platí nastavená pauza 15 minut: mezera 0 upozorní, mezera 15 minut ne.
- **Důkaz:** Po kroku 1: upozornění jen na pauzu, nic uloženo. Po kroku 2: potvrzená rezervace na den D 11:15 až 12:15 u klienta a jeden záznam o vzniku. Po kroku 3: rezervace 11:30 až 12:30 uložená bez upozornění. Po krocích 4 a 5: upozornění jen na pauzu, žádná rezervace s těmito jmény. Po kroku 6: rezervace u nás 11:15 až 12:15 uložená bez upozornění.

## TC-12-48: Víc porušených pravidel najednou: upozornění je vyjmenuje všechna, každé jednou

- **AK:** US-12/AK7
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Server ukazuje dnes 12:00, dnešní den je otevřený 9:00 až 17:00, mřížka 30 minut, pauza na přesun 30. Dnes je potvrzená rezervace P u klienta 15:30 až 16:30. Nová rezervace: služba A (60 minut), „u klienta“ s adresou, dnes 16:45 (do 17:45). Porušená jsou čtyři pravidla: dnešek, mřížka, pracovní doba a pauza. S rezervací P se nepřekrývá.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní dnešek, „u klienta“, adresu, čas 16:45, jméno a telefon a klikne na „Zapsat rezervaci“.
  2. Majitelka přečte upozornění.
  3. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Aplikace vyjmenuje všechna čtyři porušená pravidla a každé jen jednou. Jedno potvrzení uloží rezervaci.
- **Důkaz:** Po kroku 1: upozornění se čtyřmi položkami (dnešek, mřížka, pracovní doba, pauza), nic uloženo. Po kroku 3: potvrzená rezervace dnes 16:45 až 17:45 a jeden záznam o vzniku.

## TC-12-49: Zápis, který se překrývá s čekající rezervací, se neuloží ani po upozornění na jiné pravidlo

- **AK:** US-12/AK24
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D. Rezervace P je čekající „u nás“ 10:00 až 11:00. Část A: nová rezervace „u nás“ od 10:30 (překryv 30 minut, jinak bez porušení). Část B: nová rezervace „u nás“ od 10:15 (překryv a zároveň mimo mřížku).
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní den D, čas 10:30, jméno a telefon a klikne na „Zapsat rezervaci“.
  2. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den D, čas 10:15, jiné jméno a telefon a klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Aplikace v obou případech odmítne zápis hned a „Přesto uložit“ nenabídne, ani u zápisu, který porušuje i mřížku. Čas je obsazený.
- **Důkaz:** Pohled majitelky po obou krocích: hláška „V tomto čase už je jiná rezervace nebo blokace. Překrývat se nesmí ani po potvrzení.“, žádné upozornění, žádné tlačítko „Přesto uložit“. Databáze: žádná rezervace s oběma jmény, žádná karta klienta, počet záznamů o vzniku se nezměnil, rezervace P beze změny (čekající, 10:00 až 11:00).

## TC-12-50: Překryv s potvrzenou rezervací a s blokací se neuloží (různé podoby překryvu)

- **AK:** US-12/AK24
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, „u nás“. Potvrzená rezervace C 10:00 až 11:30. Na D je blokace 14:00 až 15:00 a blokace 16:15 až 16:45. Na D2 je blokace na celý den. Zkoušené začátky nových rezervací: u C 10:00 (stejný začátek), 10:30 (uvnitř), 09:30 (konec zasahuje do C), 11:00 (začátek uvnitř C); u blokace 14:00, 14:30, 13:30 (konec zasahuje do blokace); 16:00 (blokace leží celá uvnitř nové rezervace 16:00 až 17:00); na D2 v 10:00 (celodenní blokace).
- **Kroky:**
  1. Majitelka vyplní platný zápis na den D (čas 12:30) a klikne na „Zapsat rezervaci“. Požadavek se uloží a tento zápis slouží jako vzor pro kopie.
  2. Test pošle kopii vzoru s časem 10:00.
  3. Test pošle kopie s časy 10:30, 09:30 a 11:00.
  4. Test pošle kopie na blokaci: 14:00, 14:30, 13:30 a 16:00 na den D.
  5. Test pošle kopii na den D2 v 10:00.
- **Očekávaný výsledek:** Překryv s potvrzenou rezervací a s blokací se neuloží. Žádná z devíti kopií nevrátí upozornění k potvrzení a nic neuloží. Platí i pro blokaci, která leží celá uvnitř nové rezervace.
- **Důkaz:** Odpověď na každou kopii: odmítnutí kvůli obsazenému času. Databáze: po každé kopii žádná rezervace s jejím jménem, rezervace C beze změny, počet záznamů o vzniku stejný jako po kroku 1. Vzorový zápis v kroku 1 se uložil.

## TC-12-51: Úprava, která by se překrývala s jinou rezervací nebo blokací, se neuloží

- **AK:** US-12/AK24
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D. R je čekající rezervace „u nás“ 10:00 až 11:00. P je potvrzená „u nás“ 13:00 až 14:00. Blokace 15:00 až 16:00. Část A: přes formulář (R na 13:30). Část B a C: kopie požadavku úpravy (R na 15:00 a R na 13:15, tedy překryv a zároveň mimo mřížku).
- **Kroky:**
  1. Majitelka otevře detail R, změní čas na 13:30 a klikne na „Uložit změny“.
  2. Test pošle kopii požadavku z kroku 1 s časem 15:00.
  3. Test pošle kopii s časem 13:15.
- **Očekávaný výsledek:** Úprava, která se překrývá s jinou rezervací nebo blokací, se neuloží ani po potvrzení upozornění. Rezervace zůstane na původním místě a čase. Aplikace „Přesto uložit“ nenabídne.
- **Důkaz:** Pohled majitelky po kroku 1: hláška „V tomto čase už je jiná rezervace nebo blokace. Překrývat se nesmí ani po potvrzení.“, bez „Přesto uložit“. Odpovědi na kopie: odmítnutí kvůli obsazenému času. Databáze po každém kroku: R je 10:00 až 11:00, verze 1, žádný nový záznam auditu; P a blokace beze změny.

## TC-12-52: Hraniční případy překryvu: navazující čas, zrušená rezervace a blokace bez překryvu se uloží

- **AK:** US-12/AK24
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A (60 minut), den D, pauza u nás 0. P je čekající „u nás“ 10:00 až 11:00. K je zrušená „u nás“ 13:00 až 14:00. Blokace je 15:00 až 16:00. Nové rezervace „u nás“: A od 11:00 (začíná, když P končí), B od 13:00 (čas zrušené rezervace), C od 14:00 (končí přesně v 15:00, kdy začíná blokace). Všechny časy leží na mřížce a v pracovní době.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní den D, čas 11:00, jméno a telefon a klikne na „Zapsat rezervaci“.
  2. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den D, čas 13:00, jiné jméno a telefon a klikne na „Zapsat rezervaci“.
  3. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den D, čas 14:00, další jméno a telefon a klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Rezervace, která s jinou jen sousedí, rezervace na čas zrušené rezervace a rezervace končící u začátku blokace se uloží rovnou, bez upozornění a bez chyby překryvu. Do překryvu se počítá jen čekající nebo potvrzená rezervace a blokace.
- **Důkaz:** Po každém kroku se majitelka dostane na detail nové rezervace bez upozornění a bez chyby. Databáze: tři nové potvrzené rezervace 11:00 až 12:00, 13:00 až 14:00 a 14:00 až 15:00; K zůstala zrušená a beze změny.

## TC-12-53: Mezi upozorněním a potvrzením přibude překrývající se rezervace nebo blokace: neuloží se nic

- **AK:** US-12/AK24, US-12/AK25
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, „u nás“. Zápis na 9:15 (porušená je jen mřížka). Část A (den D): mezi upozorněním a potvrzením test zapíše čekající rezervaci X na den D 9:00 až 10:00 (překryje 9:15 až 10:15). Část B (den D2): mezi upozorněním a potvrzením test vloží blokaci na D2 9:30 až 10:30.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní den D, čas 09:15, jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace upozorní na mřížku.
  2. Test zapíše rezervaci X.
  3. Majitelka klikne na „Přesto uložit“.
  4. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den D2, čas 09:15, jiné jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace upozorní na mřížku.
  5. Test vloží blokaci na D2 9:30 až 10:30.
  6. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Když mezi upozorněním a potvrzením přibude rezervace, která zapisovaný čas překryje, neuloží se nic: ani rezervace z formuláře, ani karta klienta. Totéž platí pro blokaci: překryv se neuloží ani po skutečném potvrzení.
- **Důkaz:** Po krocích 3 a 6: hláška „V tomto čase už je jiná rezervace nebo blokace. Překrývat se nesmí ani po potvrzení.“ Databáze po kroku 3: žádná rezervace s jménem části A, žádná karta klienta, počet záznamů o vzniku se nezměnil, X beze změny. Databáze po kroku 6: žádná rezervace s jménem části B, žádná karta klienta, počet záznamů o vzniku se nezměnil, blokace beze změny.

## TC-12-54: Při úpravě přibude mezi upozorněním a potvrzením překrývající se rezervace nebo blokace: nic se nezmění

- **AK:** US-12/AK25
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A. Část A (den D): R je čekající „u nás“ 10:00 až 11:00. Úprava přesouvá R na 9:15 (porušená je jen mřížka). Mezi upozorněním a potvrzením test zapíše čekající rezervaci X na den D 9:00 až 10:00 (překryje 9:15 až 10:15; X s R sousedí v 10:00, což při pauze u nás 0 nevadí). Část B (den D2): R2 je čekající „u nás“ 10:00 až 11:00 a úprava ji přesouvá na 9:15. Mezi upozorněním a potvrzením test vloží blokaci D2 9:00 až 9:45.
- **Kroky:**
  1. Majitelka otevře detail R, změní čas na 09:15 a klikne na „Uložit změny“. Aplikace upozorní na mřížku.
  2. Test zapíše rezervaci X.
  3. Majitelka klikne na „Přesto uložit“.
  4. Majitelka otevře detail R2, změní čas na 09:15 a klikne na „Uložit změny“. Aplikace upozorní na mřížku.
  5. Test vloží blokaci D2 9:00 až 9:45.
  6. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Když mezi upozorněním a potvrzením přibude rezervace nebo blokace, která upravovaný čas překryje, neuloží se nic: R i R2 zůstanou na původním čase.
- **Důkaz:** Po krocích 3 a 6: na detailu hláška „V tomto čase už je jiná rezervace nebo blokace. Překrývat se nesmí ani po potvrzení.“ Databáze: R je 10:00 až 11:00, R2 je 10:00 až 11:00, obě verze 1, žádný záznam auditu úpravy, X a blokace beze změny.

## TC-12-55: Změní-li se mezi upozorněním a potvrzením odeslané hodnoty, aplikace upozornění ukáže znovu

- **AK:** US-12/AK26
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A (60 minut) a služba B (90 minut, 1 200 Kč), den D, „u klienta“ s adresou (u „u nás“ by se adresa zahodila a její změna by nic neměnila), čas 9:15, poznámka `QA poznamka puvodni`. Porušená je jen mřížka, žádné sousední rezervace. Majitelka mezi kroky mění vždy jednu hodnotu, seznam porušení zůstane stejný.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní den D, „u klienta“, adresu, čas 09:15, jméno, telefon a poznámku a klikne na „Zapsat rezervaci“. Aplikace upozorní na mřížku.
  2. Majitelka změní poznámku na `QA poznamka nova` a klikne na „Přesto uložit“.
  3. Majitelka změní jméno na jiné a klikne na „Přesto uložit“.
  4. Majitelka změní telefon na jiný a klikne na „Přesto uložit“.
  5. Majitelka změní adresu a klikne na „Přesto uložit“.
  6. Majitelka změní službu na B a klikne na „Přesto uložit“.
  7. Majitelka změní čas na 09:45 a klikne na „Přesto uložit“.
  8. Majitelka klikne na „Přesto uložit“ bez další změny.
- **Očekávaný výsledek:** Po každé změně jedné odeslané hodnoty (poznámka, jméno, telefon, adresa, služba, čas) aplikace upozornění ukáže znovu a nic neuloží. Uloží až odeslání beze změny od posledního upozornění, a to s posledními hodnotami: novým jménem, telefonem, adresou, poznámkou, službou B a časem 9:45 až 11:15.
- **Důkaz:** Po každém z kroků 2 až 7: upozornění jen na mřížku, žádná rezervace s žádným z použitých jmen ani telefonů, žádná karta klienta, počet záznamů o vzniku se nezměnil. Po kroku 8: databáze má potvrzenou rezervaci s posledním jménem, telefonem, adresou, poznámkou `QA poznamka nova`, službou B (90 minut, 1 200 Kč) a časem 9:45 až 11:15.

## TC-12-56: Změní-li se mezi upozorněním a potvrzením seznam porušení nebo služba, aplikace upozornění ukáže znovu

- **AK:** US-12/AK26
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, pauza na přesun 30 minut, mřížka 30 minut, místo „u klienta“ s adresou. Část A (den D): zápis od 11:15 (porušená je mřížka). Mezi upozorněním a potvrzením test zapíše potvrzenou rezervaci P u klienta 10:00 až 11:00, takže přibude pauza. Část B (den D2): zápis od 11:15 bez sousedů. Mezi upozorněním a potvrzením test přejmenuje službu A (stejná délka a cena). Část C: porušení po upozornění zmizí. Tento případ AK26 sám nesplňuje: rozhodnutí v `docs/decisions.md` (oddíl Noční běh, Tomáš může změnit) je, že bez porušení se rezervace uloží bez dalšího upozornění. Části A a B s TC-12-55 a TC-12-60 ověřují AK26 změnou na jiný neprázdný seznam.
- **Kroky:**
  1. Část A: majitelka otevře „Zapsat rezervaci“, vyplní den D, „u klienta“, adresu, čas 11:15, jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace upozorní na mřížku.
  2. Test zapíše rezervaci P.
  3. Majitelka klikne na „Přesto uložit“. Aplikace nic neuloží a upozorní znovu na mřížku i na pauzu.
  4. Majitelka klikne na „Přesto uložit“ ještě jednou.
  5. Část B: majitelka znovu otevře „Zapsat rezervaci“, vyplní den D2, „u klienta“, adresu, čas 11:15, jiné jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace upozorní na mřížku.
  6. Test přejmenuje službu A.
  7. Majitelka klikne na „Přesto uložit“. Aplikace nic neuloží a ukáže upozornění znovu.
  8. Majitelka klikne na „Přesto uložit“ ještě jednou. Potom test vrátí službě původní název.
  9. Část C1: test nastaví mřížku 15 minut a zapíše potvrzenou rezervaci Q u klienta na den D3 10:00 až 11:00. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den D3, „u klienta“, adresu, čas 11:15, jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace upozorní jen na pauzu.
  10. Test zruší rezervaci Q a majitelka klikne na „Přesto uložit“.
  11. Část C2: test zapíše potvrzenou rezervaci Q2 u klienta na den D3 14:00 až 15:00. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den D3, „u klienta“, adresu, čas 15:15, jiné jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace upozorní jen na pauzu.
  12. Majitelka změní čas na 16:00 (bez porušení) a klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Když se mezi upozorněním a potvrzením změní seznam porušení, aplikace upozornění ukáže znovu s novým seznamem a nic neuloží. Stejně se zachová, když se změní služba, ze které by se rezervace uložila. Uloží až potvrzení s posledním upozorněním. Část C: když po upozornění žádné porušení nezbude, uloží se rezervace při potvrzení rovnou, bez dalšího upozornění, a v C2 s novým časem.
- **Důkaz:** Po kroku 3: upozornění na mřížku a pauzu, žádná rezervace s jménem části A. Po kroku 4: potvrzená rezervace na den D 11:15 až 12:15 u klienta. Po kroku 7: upozornění jen na mřížku, žádná rezervace s jménem části B. Po kroku 8: rezervace na den D2 s novým názvem služby ve snímku. Po kroku 10: rezervace na den D3 11:15 až 12:15 uložená rovnou a jeden záznam o vzniku. Po kroku 12: rezervace 16:00 až 17:00 (ne 15:15) uložená rovnou.

## TC-12-57: Čas, který při přechodu na letní čas neexistuje, se neuloží ani po potvrzení

- **AK:** US-12/AK27
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Den M je nejbližší poslední neděle v březnu po dnešku; v noci na ni se čas posune z 2:00 na 3:00, takže časy 2:00 až 2:55 v Praze neexistují. Server ukazuje 12:00 dva dny před dnem M. Den M je výslovně otevřený 0:00 až 24:00, aby neexistence času byla jediná překážka. Den D je první otevřený den po M. Služba A (60 minut), „u nás“. R je čekající „u nás“ na den D 10:00 až 11:00.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní den M, čas 02:30, jméno a telefon a klikne na „Zapsat rezervaci“.
  2. Test pošle kopii tohoto požadavku s časem 02:00 a pak s časem 02:55.
  3. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den M, čas 03:05, jiné jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace upozorní na mřížku.
  4. Test zachytí potvrzení „Přesto uložit“ a pošle ho s časem změněným na 02:30.
  5. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den M, čas 01:00, jiné jméno a telefon a klikne na „Zapsat rezervaci“.
  6. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den M, čas 03:00, další jméno a telefon a klikne na „Zapsat rezervaci“.
  7. Majitelka otevře detail R, změní den na M a čas na 04:05 a klikne na „Uložit změny“. Aplikace upozorní na mřížku.
  8. Test zachytí potvrzení „Přesto uložit“ a pošle ho s časem změněným na 02:30.
- **Očekávaný výsledek:** Čas, který v Praze neexistuje (2:30 v den přechodu na letní čas), se neuloží ani po potvrzení upozornění: aplikace odmítne hned a „Přesto uložit“ nenabídne. Totéž platí pro celou mezeru (2:00 až 2:55). Časy těsně před mezerou (1:00) a po ní (3:00) se uloží rovnou, takže odmítnutí způsobila jen neexistence času.
- **Důkaz:** Po krocích 1, 2, 4 a 8: hláška „Tento čas v den změny času v Praze neexistuje nebo nastane dvakrát. Vyberte prosím jiný.“; žádná rezervace ani karta klienta, R nezměněna. Po kroku 3 a 7: upozornění jen na mřížku, nic uloženo. Po krocích 5 a 6: nové potvrzené rezervace s začátky 1:00 a 3:00 pražského času; v UTC `00:00Z` a `01:00Z`. Po kroku 8: R má začátek 10:00 a konec 11:00 dne D, verze 1, bez záznamu auditu.

## TC-12-58: Čas, který se při přechodu na zimní čas opakuje, se neuloží ani po potvrzení (zápis i úprava)

- **AK:** US-12/AK27
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Den O je nejbližší poslední neděle v říjnu po dnešku; v noci na ni se čas vrací ze 3:00 na 2:00, takže časy 2:00 až 2:55 nastanou dvakrát. Příprava jako v TC-12-57 (server ukazuje 12:00 dva dny před dnem O, den D je první otevřený den po O, den O otevřený 0:00 až 24:00). Služba A (60 minut), „u nás“. R je čekající „u nás“ na den D 10:00 až 11:00.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní den O, čas 02:30, jméno a telefon a klikne na „Zapsat rezervaci“.
  2. Test pošle kopii tohoto požadavku s časem 02:00 a pak s časem 02:55.
  3. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den O, čas 03:05, jiné jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace upozorní na mřížku.
  4. Test zachytí potvrzení „Přesto uložit“ a pošle ho s časem změněným na 02:30.
  5. Majitelka otevře detail R, změní den na O a čas na 02:30 a klikne na „Uložit změny“.
  6. Majitelka znovu otevře detail R, změní den na O a čas na 04:05 a klikne na „Uložit změny“. Aplikace upozorní na mřížku.
  7. Test zachytí potvrzení „Přesto uložit“ a pošle ho s časem změněným na 02:30.
  8. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den O, čas 03:00, další jméno a telefon a klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Čas, který se v Praze opakuje (2:30 v den přechodu na zimní čas), se neuloží ani po potvrzení upozornění, ani při zápisu, ani při úpravě. Rezervace R zůstane na původním místě. Čas 3:00 po opakované hodině se uloží rovnou.
- **Důkaz:** Po krocích 1, 2, 4, 5 a 7: hláška „Tento čas v den změny času v Praze neexistuje nebo nastane dvakrát. Vyberte prosím jiný.“; žádná rezervace ani karta klienta, R nezměněna (začátek 10:00 a konec 11:00 dne D, verze 1, bez záznamu auditu). Po krocích 3 a 6: upozornění jen na mřížku, nic uloženo. Po kroku 8: nová potvrzená rezervace začínající ve 3:00 pražského času (v UTC `02:00Z`, po návratu na zimní čas).

## TC-12-59: Zápis na termín v minulosti: aplikace upozorní a po potvrzení ho uloží

- **AK:** US-12/AK35
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Server ukazuje dnes 12:00. Služba A, „u nás“. Včerejšek a den před 30 dny jsou otevřené 9:00 až 17:00, aby bylo porušené jen pravidlo minulosti. Chování z kódu (štítek `kód`): upozornění na minulost se ohlásí stejně jako dnešek a uzávěrka.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní včerejšek, čas 10:00, jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace nic neuloží a upozorní.
  2. Majitelka klikne na „Přesto uložit“.
  3. Majitelka znovu otevře „Zapsat rezervaci“, vyplní den před 30 dny, čas 10:00, jiné jméno a telefon a klikne na „Zapsat rezervaci“. Aplikace upozorní. Majitelka formulář dál neodesílá.
- **Očekávaný výsledek:** Zápis na termín v minulosti aplikace upozorní a po potvrzení rezervaci v minulosti uloží. Uložená rezervace je včera 10:00 až 11:00, potvrzená, zapsaná majitelkou.
- **Důkaz:** Po kroku 1 a 3: upozornění, nic uloženo. Po kroku 2: databáze má potvrzenou rezervaci od majitelky na včerejšek 10:00 až 11:00 a jeden záznam o vzniku.

## TC-12-60: Změní-li se při úpravě mezi upozorněním a potvrzením odeslané hodnoty nebo seznam porušení, aplikace upozornění ukáže znovu

- **AK:** US-12/AK26
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D. R je čekající „u klienta“ s adresou na den D 10:00 až 11:00 s poznámkou `QA poznamka puvodni`. Úprava přesouvá R na 9:15 (porušená je jen mřížka). R je „u klienta“, aby změna adresy měnila upozornění. Q je potvrzená rezervace „u klienta“ na den D 8:00 až 9:00 (přijde až v kroku 7; s původním časem R se nepřekrývá a po přesunu na 9:15 zkracuje pauzu na 15 minut).
- **Kroky:**
  1. Majitelka otevře detail R, změní čas na 09:15 a klikne na „Uložit změny“. Aplikace upozorní na mřížku.
  2. Majitelka změní poznámku na `QA poznamka nova` a klikne na „Přesto uložit“.
  3. Majitelka změní jméno a klikne na „Přesto uložit“.
  4. Majitelka změní telefon a klikne na „Přesto uložit“.
  5. Majitelka změní adresu a klikne na „Přesto uložit“.
  6. Test zapíše rezervaci Q. Majitelka nic nemění a klikne na „Přesto uložit“. Aplikace upozorní znovu: nově i na pauzu (mřížka zůstává).
  7. Majitelka změní čas na 16:45 a klikne na „Přesto uložit“. Aplikace upozorní znovu na mřížku a pracovní dobu (konec 17:45); pauza ze seznamu zmizí.
  8. Majitelka klikne na „Přesto uložit“ bez další změny.
- **Očekávaný výsledek:** Po každé změně jedné odeslané hodnoty i po změně samotného seznamu porušení (krok 6, kdy se mění jen seznam, ne žádné pole) aplikace upozornění ukáže znovu a nic neuloží. Uloží až odeslání bez další změny.
- **Důkaz:** Po každém z kroků 2 až 7: nové upozornění, R beze změny (začátek 10:00, verze 1, původní jméno, telefon, adresa a poznámka, žádný záznam auditu). Po kroku 8: R začíná 16:45 a končí 17:45, má poslední jméno, telefon, adresu a poznámku `QA poznamka nova`, verze 2, jeden záznam auditu úpravy; v něm není žádná osobní hodnota, jen výčet změněných polí.

## TC-12-61: Druhé odeslání původním tlačítkem po upozornění se nepovažuje za potvrzení

- **AK:** US-12/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, „u nás“, čas 9:15 (porušená je jen mřížka), jedinečné jméno a telefon.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“, vyplní formulář a klikne na „Zapsat rezervaci“. Aplikace upozorní na mřížku a nabídne „Přesto uložit“.
  2. Majitelka znovu klikne na původní tlačítko „Zapsat rezervaci“ (ne na „Přesto uložit“) a nic nemění.
  3. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Další odeslání bez výslovného potvrzení rezervaci neuloží: aplikace upozorní znovu. Uloží až „Přesto uložit“.
- **Důkaz:** Po kroku 2: upozornění na mřížku, žádná rezervace s tímto jménem, žádná karta klienta, počet záznamů o vzniku se nezměnil. Po kroku 3: potvrzená rezervace na den D 9:15 až 10:15 a jeden záznam o vzniku.

## TC-12-62: Úprava, která pošle neexistující čas a změní poznámku, se neuloží

- **AK:** US-12/AK27
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den M je nejbližší poslední neděle v březnu po dnešku, otevřená 0:00 až 24:00, server ukazuje 12:00 dva dny před M (jako v TC-12-57). Služba A. R je čekající „u nás“ na den M ve 3:30 (čas existuje, je na mřížce) s poznámkou `QA poznamka puvodni`.
- **Kroky:**
  1. Majitelka otevře detail R.
  2. Majitelka změní čas na 02:30 a poznámku na `QA poznamka nova` a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Čas 2:30 v Praze v ten den neexistuje, takže se úprava neuloží, ani poznámka (spec R-07/AK4 platí pro zápis i úpravu: „R-07 … při ručním zápisu a úpravě“, R-16 se porušit nesmí). Aplikace odmítne hned a „Přesto uložit“ nenabídne. R zůstane ve 3:30 s původní poznámkou.
- **Důkaz:** Pohled majitelky: hláška „Tento čas v den změny času v Praze neexistuje nebo nastane dvakrát. Vyberte prosím jiný.“ Databáze: R začíná ve 3:30 pražského času (v UTC `01:30Z`), konec 4:30, původní poznámka, verze 1, žádný záznam auditu úpravy.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Navazuje na** `docs/test-cases/US-08-prihlaseni-majitelky.md` (přihlášení), `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (odpověď serveru, zachycení a opakování požadavku, souběh, tvar auditu) a `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md` (překryv v databázi). Hranice pravidel pro klienta (mřížka, uzávěrka, nejzazší termín, pracovní doba, pauza) jsou v US-02, US-03 a US-04. Tady jde o to, že je majitelka smí porušit jen po upozornění a potvrzení a že překryv a neexistující čas nesmí nikdy.
- **Přihlášení.** Správné heslo z fixtury `ownerPassword`, fixtura `testOwner`, úklid relace (US-10, Společné, „Přihlášená majitelka“). Přihlášení se tu nezkouší.
- **Data.** Služba A (60 minut, 800 Kč, jedinečný název), tam, kde je řečeno, služba B (90 minut, 1 200 Kč). Den D je `firstOpenDayFromDayAfterTomorrow`, D2 je `openDayAfter(D)`, D3 `openDayAfter(D2)`. Výchozí pravidla (mřížka 30, pauza na přesun 30, pauza u nás 0, uzávěrka 18:00, nejzazší termín 90 dní) a rozvrh pondělí až pátek 9:00 až 17:00 si test zapíše (`useRules`, `setWeekday`, `requireOpeningHours` v `support/settings.ts`) a po testu vrátí i při pádu. Test case, který potřebuje jiný den nebo jinou hodnotu, to uvádí. Rezervace „u klienta“ má vždy adresu 5 až 200 znaků. Každá rezervace, která se má uložit, má jedinečné jméno (ASCII, např. `QA Pravidla <jedinečné>`) a jedinečný telefon `NNN NNN NNN`: karta klienta z prvního zápisu by u druhého zápisu se stejným jménem nebo telefonem vyvolala nabídku karet (`needs_client`, `api.ts:462-469`), a to patří US-16. Čas „dnes“ je pražský den, ze kterého test nastavuje hodiny serveru. Před zápisem `requireEmptyDays` pro použité dny, jinak `BLOKOVÁNO: v použitém čase je cizí rezervace`. Rezervace připravené „přímo“ jsou řádky v tabulce `bookings` (`insertOccupying`; příprava, ne zkoušené chování), blokace `testBlocks.insert`.
- **Čas.** Test před první akcí, která volá server, nastaví fixturou `serverClock` hodiny na dnešek 12:00 v Praze (kde test case neuvádí jinou hodinu) a den D počítá ze stejného „dneška“. Hodiny po nastavení běží dál. Hodiny serveru se po testu vrátí fixturou.
- **Formulář zápisu.** `/sprava/rezervace/nova` (odkaz „Zapsat rezervaci“ v navigaci; `manual-form.tsx`). Pole „Služba“ (test vybírá podle jedinečného názvu), „Místo“ („u nás“ a „u klienta“), „Den“, „Čas (po 5 minutách)“, „Jméno“, „Telefon“, „Adresa“, „Poznámka“, „Klient“ (výchozí „Nový klient“, test ho nemění). Tlačítka „Zapsat rezervaci“ (bez `name`, `manual-form.tsx:45-47`) a „Přesto uložit“ (`name="confirm"`, hodnota je otisk, `manual-form.tsx:49`). Každý samostatný zápis začíná novým načtením `/sprava/rezervace/nova`, aby formulář měl nový `formToken`; po přesměrování na detail formulář není. Texty z `data/` (zdroj `app_src/src/texts/cs.ts`, štítek `kód`: specifikace znění nepředepisuje).
- **Čekání na odpověď (rozhodnutí 2026-12-12, `useActionState`).** Formuláře zápisu i úpravy používají `useActionState` (`manual-form.tsx:20`, `detail-forms.tsx`), takže hláška, upozornění nebo chyba z minulého odeslání zůstávají ve stránce, dokud nedojde nová odpověď. Proto test před každým kliknutím na „Zapsat rezervaci“, „Přesto uložit“ a „Uložit změny“ zachytí odpověď právě tohoto odeslání (POST stránky s hlavičkou `next-action`; vzor `submitAndWaitForReply`, `pages/booking-page.ts:230-237`) a upozornění, hlášku i databázi čte až po ní. Platí pro každé odeslání v test casu, i přípravné a opakované. Upozornění z kroku před tím není výsledek.
- **Dvoukrokové odeslání zápisu (kroky Z1 až Z5; `api.ts:282-291, 416-485`, `manual-form.tsx:19-55`).** Když čas porušuje pravidlo, které smí majitelka porušit, první odeslání nic neuloží a vrátí upozornění; uloží až odeslání s otiskem (`fingerprint`) z upozornění.
  - **Z1.** Vyplnění a kliknutí na „Zapsat rezervaci“, test čeká na odpověď tohoto odeslání.
  - **Z2.** Odpověď přečtená jako strukturovaný výsledek právě tohoto POST: HTTP 200, `status` `confirm`, pole `violations` přesně s těmi porušeními, která test case uvádí (celý seznam, žádné další ze šesti kódů `BOOKING_CLOSED`, `TOO_FAR_AHEAD`, `DAY_CLOSED`, `OUTSIDE_HOURS`, `NOT_ON_GRID`, `PAUSE`, každý jednou; pořadí se neověřuje) a neprázdný `fingerprint`. Stránka ukáže prvek `violations` (`data-testid`, role `alert`) s texty pravidel, „Přesto uložit“, zůstane na `/sprava/rezervace/nova` a pole drží odeslané hodnoty.
  - **Z3.** Po upozornění není nic uloženo: žádný řádek `bookings` s jedinečným jménem, žádná karta klienta (vzniká až po upozornění, `api.ts:460-474`), počet `booking.created` je stejný jako těsně před tímto odesláním (čte se těsně před každým odesláním, které má jen upozornit, ne jen na začátku testu).
  - **Z4.** Kliknutí na „Přesto uložit“: posílá stejné hodnoty a otisk z odpovědi.
  - **Z5.** HTTP 200 a přesměrování na detail uložené rezervace. Cíl `/sprava/rezervace/<id>` čte test z hlavičky `x-action-redirect` (tvar `<cesta>;<typ>`, porovnává se část před středníkem, `action-handler.js:860-865`; Next.js předává cíl serverové akce v této hlavičce, `server-action-reducer.ts`, Context7) a v prohlížeči z adresy stránky, `id` rezervace porovná s databází. Transportní kód přesměrování (303 nebo 200) se nepředpokládá. Builder tvar ověří jednou na prvním platném zápisu (TC-12-41): odpověď původního POST v prohlížeči i kopie přes API bez sledování přesměrování.
- **Upozornění při úpravě (U1 až U3; `api.ts:301-406`, `detail-forms.tsx:67-94`).** Formulář „Upravit rezervaci“ je na detailu `/sprava/rezervace/<id>`, tlačítko „Uložit změny“, druhý krok „Přesto uložit“. **U1:** změna pole, kliknutí na „Uložit změny“, test čeká na odpověď tohoto odeslání. **U2:** HTTP 200, `status` `confirm`, celé pole `violations` podle test casu, neprázdný `fingerprint`; stránka zůstane na detailu a ukáže `violations` a „Přesto uložit“; rezervace je v databázi beze změny (začátek, konec, `version`, pole) a nevznikl žádný záznam auditu rezervace. **U3:** po „Přesto uložit“ HTTP 200 se `status` `saved` bez přesměrování, stránka zůstane na detailu a ukáže nové hodnoty. Pravidla se u úpravy kontrolují jen při změně času, délky (nová služba) nebo místa (`api.ts:341-368`); POST z „Uložit změny“ pole `confirm` nenese (`detail-forms.tsx:84-91`).
- **Čtení odpovědi.** Strukturovaný výsledek (`status`, `code`, `violations`, `fingerprint`, hlavička s cílem přesměrování; typ výsledku v `admin-actions.ts:36-56, 61-65, 83-87`), ne podřetězce v těle: kódy a otisk mohou být v těle i v odeslaných hodnotách (`values`). Zápisy `"status":"confirm"` nebo `"code":"SLOT_TAKEN"` v Důkazech jsou jen zkratka pro hodnotu pole `status` nebo `code`. Dekodér builder ověří na známých odpovědích (kladný zápis, upozornění, odmítnutí). Odpověď, kterou dekodér nepřečte, je **pád testu**, ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen chybějící prostředí nebo příprava (databáze, cookie, cizí rezervace v použitém čase).
- **Odpověď, která není očekávaná.** Odpověď, která není HTTP 200 (kromě zápisu s přesměrováním, viz Z5) nebo nese jiný stav nebo kód, než test case říká (např. `UNEXPECTED`, `FOREIGN_REQUEST`, `NOT_LOGGED_IN`), je pád testu.
- **Jedno porušení na jeden důvod.** Každý test case zapisuje rozvrh a pravidla tak, aby porušil jen pravidlo, které zkouší (jinak by upozornění vyjmenovalo víc pravidel, `availability.ts:81-126`). Na zavřený den se nekontroluje mřížka ani pracovní doba (`availability.ts:89-99`). Dnešek, minulost a zítřek po uzávěrce dávají týž kód `BOOKING_CLOSED` a týž text „Termín je dnes, v minulosti nebo zítra po uzávěrce…“ (`availability.ts:53-59`, `texts.violations`, štítek `kód`), takže je od sebe test rozliší situací a kontrolní větví, ne textem.
- **Tvrdá odmítnutí.** Překryv s nezrušenou rezervací nebo blokací (`SLOT_TAKEN`) a čas, který v Praze neexistuje nebo se opakuje (`TIME_NOT_OFFERED`), vrátí chybu hned při prvním odeslání, bez upozornění a bez „Přesto uložit“ (`availability.ts:140-147`, kód). Odpověď HTTP 200, `status` `error`, pole `code`; stránka ukáže prvek s rolí `alert` s textem chyby z `data/`.
- **Uložení (Du).** Řádek `bookings` podle jedinečného jména: `status = 'confirmed'`, `source = 'owner'`, `version = 1`, `client_id` vyplněné, snímek služby, začátek a konec v pražském čase podle test casu (počítá test, ne aplikace), místo, jméno, telefon `NNN NNN NNN`, adresa a poznámka podle vstupu. Právě jeden záznam `audit_log` s akcí `booking.created`, `actor = 'owner'`, `entity_id` = `id`, `before` null, `after` `{"status":"confirmed","source":"owner","serviceId":"<id služby>","startsAt":"<ISO UTC>","location":"<místo>","clientId":"<id karty>"}` (kód: `api.ts:481-482`; `clientId` patří US-16, osobní údaje klienta tam nejsou).
- **Zachycení a kopie požadavku (vrstva API).** Požadavek akce majitelky vznikne skutečným kliknutím. Tam, kde test case čte odpověď původního odeslání nebo reakci stránky (TC-12-51 část A, TC-12-57 a 58 krok 1, 3 a 6), se originál zachytí a propustí (`page.on('request')`), z něj se potom dělají kopie. Tam, kde se z kliknutí dělá jen kopie (potvrzení „Přesto uložit“ s jiným časem v TC-12-57, 58), se originál po zachycení v prohlížeči zruší (`page.route` s `abort`) a stránku test potom načte znovu, protože zrušené odeslání nechá formulář rozpracovaný. Kopie jde přes `context.request` (nese přihlášení) s původními hlavičkami kromě `content-length`, `host` a `connection` (`support/replay.ts:11, 34-36`, takže nese i `accept` a odpověď na přesměrování je stejná jako v prohlížeči), se změněnými poli v těle. Kopie, která se má uložit, dostane vlastní `formToken`, jméno a telefon; bez změny `formToken` by vrátila dřívější rezervaci (`api.ts:431-433`). Kopie s potvrzením se dělá z požadavku, který pole `confirm` už nese, tedy z kliknutí na „Přesto uložit“; POST z „Zapsat rezervaci“ a „Uložit změny“ pole nenese a pomocník `withFields` pole, které tělo nemá, odmítne (`support/replay.ts:64`).
- **Úklid.** Rezervace uklízí `testBookings`, blokace `testBlocks`, služby `testServices` (až po rezervacích), karty klientů vzniklé zápisem (`clients`, podle jedinečného telefonu) a jejich záznamy `client.created` test po rezervacích (rezervace na kartu odkazuje); záznamy `audit_log` vlastních rezervací (podle `entity_id`) smaže vlastník databáze. Úklid běží i při pádu a jen nad vlastními řádky (podle `id`, jmen a telefonů testu), nikdy plošně.
- **Pro buildera (pomocníci, které sada zatím nemá, jen pojmenování).** Page object zápisu a úpravy (pole, tlačítka, `violations`, `alert`); fixtura `testOwner`; zachycení akce majitelky, kopie, změna a vyjmutí pole a čtení hlaviček včetně `x-action-redirect` (rozšíření `support/replay.ts`: `Answer` hlavičky zatím nenese); čtení `source`, `version`, `client_id` a konce rezervace (`TestBookings`); čtení záznamů `audit_log` podle `entity_id` (`TestAudit` umí jen počítat `booking.created`); úklid karet klientů; pomocník na „poslední neděle v březnu a v říjnu“, první v budoucnosti (TC-12-57, 58, 62) a na „první sobotu od pozítří“; zrušení rezervace `cancelByOwner`, přejmenování služby `testServices.edit`; čtení hodin serveru (TC-12-43); `insertOccupying` a `testBlocks.insert` už sada má.

### TC-12-41

- Kód: `(9:15 − 9:00) % 30 ≠ 0` (`availability.ts:98`). Poznámka `QA poznamka`. Upozornění: `violations` přesně `["NOT_ON_GRID"]`, text pravidla mřížky. Část B: den D2 nastaví test jako otevřený 9:15 až 17:15 (`setWeekday`; otevření není násobek 30 minut od půlnoci); mřížka se počítá od otevření (`(začátek − otevření) % interval`). Čas 9:45 je na ní a uloží se rovnou, 9:30 na ní neleží (rozdíl 15 minut) a upozorní, i když leží na půlhodině od půlnoci. Krok 4 musí být před krokem 5, jinak by uložená rezervace 9:45 až 10:45 překrývala 9:30 až 10:30 a aplikace by vrátila `SLOT_TAKEN`. Z důkazu: poznámka `QA poznamka`, adresa `null`.

### TC-12-42

- Dnešní den týdne test otevře 9:00 až 17:00 (`setWeekday`; bez toho by byla v sobotu a v neděli porušená i zavřený den). Kód `BOOKING_CLOSED` (`availability.ts:55`).

### TC-12-43

- Kód `BOOKING_CLOSED`: porovnání `>= 18:00` (`availability.ts:56`). Zítřek test otevře 9:00 až 17:00 (`setWeekday`).
- Hodiny běží dál po nastavení, proto test nastaví hodiny těsně před kliknutím (poslední akce před ním) a po odpovědi hodiny serveru přečte zpět. Část A: první odeslání musí být vyřízeno ještě v minutě 18:00, jinak by pozdní vyhodnocení v 18:01 zakrylo chybu na přesné hranici (např. `>` místo `>=`). Část B: odpověď musí přijít ještě před 18:00, jinak by správně přijatý zápis mohl dostat upozornění. Když hodiny po odpovědi ukážou minutu mimo požadovanou, výsledek je `BLOKOVÁNO: pomalý běh, hranice minuty se minula, zopakovat` (příprava neplatí, není to chyba aplikace); odpověď v požadované minutě s jinou hodnotou než očekávanou je pád. Krok 3 (Přesto uložit v části A) časovou hranici nemá.

### TC-12-44

- Dny „dnes + 91“ a „dnes + 90“ vzniknou přes `dayFromToday`, jejich dny týdne test otevře 9:00 až 17:00 (`setWeekday`). Kód `TOO_FAR_AHEAD` (`availability.ts:57`: dnů dopředu > 90).

### TC-12-45

- Den S je první sobota od pozítří, test ho výslovně zavře (`setWeekday` s `closed: true`), aby výsledek nezávisel na výchozím rozvrhu. Kód `DAY_CLOSED`, žádné další; text „V tento den podle pracovní doby nepracujete“.

### TC-12-46

- Kód `OUTSIDE_HOURS`: konec 17:30 je po zavření (`availability.ts:106-108`), začátek před otevřením (`availability.ts:97`). 8:30 leží na mřížce, takže je porušená jen pracovní doba. Rozvrh test ověří přečtením zpět (`requireOpeningHours`).

### TC-12-47

- Mřížku 15 minut zapíše `useRules({ slotIntervalMinutes: 15 })` (při 30 minutách by upozornění vyjmenovalo i `NOT_ON_GRID`, `availability.ts:98`). Pauzu u nás 15 minut zapíše `useRules({ slotIntervalMinutes: 15, homePauseMinutes: 15 })` (kód: pauza u nás se bere z `homePauseMinutes`, `availability.ts:121`; bez přepnutí by se 11:00 uložilo rovnou). Pauza platí i pro masáž u nás vedle masáže u klienta (R-02/AK3, `availability.ts:119`). P, P2, P3 zapsat přímo; všechny „u klienta“ mají adresu. Upozornění jen `["PAUSE"]`.

### TC-12-48

- Dnešní den týdne test otevře 9:00 až 17:00 (`setWeekday`; v sobotu a v neděli by se přidal `DAY_CLOSED` a vypadly by mřížka a pracovní doba, `availability.ts:89-99`). Čtyři kódy: `BOOKING_CLOSED` (dnešek), `NOT_ON_GRID` (16:45 − 9:00 = 465 minut), `OUTSIDE_HOURS`, `PAUSE` (mezera 15 minut); každý právě jednou, žádný další. Pořadí AK nepředepisuje, test ho neověřuje. Na stránce čtyři položky `violations`.

### TC-12-49

- Kód: překryv je tvrdé odmítnutí a má přednost před upozorněními (`availability.ts:140-147`). Odpověď `error` s `SLOT_TAKEN`, alert s textem `SLOT_TAKEN`, žádné „Přesto uložit“, žádný `violations`.

### TC-12-50

- Kopie vzoru (platný zápis „u nás“ na D v 12:30, který se uloží; 12:30 je daleko od zkoušených časů) mají vlastní `formToken`, jméno a telefon a mění `date` a `time`. Celodenní blokace D2: `insertWholeDay`. Časy 10:30 a 13:30 mají ostatní pravidla splněna; 09:30, 11:00 a 16:00 jsou na mřížce, 16:00 s blokací 16:15 až 16:45 celou uvnitř nové rezervace (16:00 až 17:00): chybná kontrola jen obou konců nové masáže by prošla. Devět odpovědí HTTP 200 se `status` `error` a `code` `SLOT_TAKEN` (kód: `availability.ts:113, 117`; AK říká jen „neuloží se“); žádná nevrátí `confirm`.

### TC-12-51

- Část A se klikne v prohlížeči a její originál se propustí (test čte odpověď i hlášku na detailu), z něj se dělají kopie B (R na 15:00) a C (R na 13:15, překryv a zároveň mimo mřížku). Odpovědi `error` s `SLOT_TAKEN`, žádné `confirm`; detail po části A: alert `SLOT_TAKEN`, bez „Přesto uložit“. R je zapsaná přímo, test před úpravou přečte její řádek a záznamy `audit_log`.

### TC-12-52

- Zapsat přímo: P čekající 10:00 až 11:00, K zrušená 13:00 až 14:00 (`cancelled_by = 'owner'`), blokace 15:00 až 16:00. Odpovědi bez `confirm` a bez `error`, přesměrování na detail. K zůstala zrušená.

### TC-12-53

- Kód: překryv se kontroluje při každém odeslání znovu a má přednost před otiskem (`api.ts:439-457`). V obou částech se potvrzuje původním otiskem z upozornění; test zachytí POST a ověří, že jeho pole `confirm` je otisk z odpovědi. Blokace D2 9:30 až 10:30 se uklidí podle vlastního `id`. Odpověď `error` s `SLOT_TAKEN`, alert s textem `SLOT_TAKEN`. Důkaz část A se čte po kroku 3 (X, žádná rezervace, žádná karta), část B až po kroku 6 (blokace existuje od kroku 5).

### TC-12-54

- Kód: `api.ts:349-364`. R je zapsaná přímo, X nemění `version` rezervace R. Část B: R2 na D2 a blokace D2 9:00 až 9:45 (R2 původně 10:00 až 11:00 s blokací nesousedí v překryvu). Odpovědi `error` s `SLOT_TAKEN`, na detailu alert `SLOT_TAKEN`.

### TC-12-55

- Kód: otisk zahrnuje všechny odeslané hodnoty a službu, jak ji server čte teď (`api.ts:441-455`), proto každá změna vyvolá nové upozornění. Před každým druhým odesláním test zachytí POST a ověří, že jeho pole `confirm` je otisk z bezprostředně předchozí odpovědi (ne starší nebo prázdný). Otisky F1 až F7 jsou navzájem různé. `violations` zůstává přesně `["NOT_ON_GRID"]`. Služba B se vybere podle jejího jedinečného názvu (mění se `serviceId` v odeslaných hodnotách, rozdíl proti přejmenování v TC-12-56). Konec s B: 9:45 + 90 minut = 11:15. Adresa je u „u klienta“ součástí otisku (`api.ts:441-455`).

### TC-12-56

- Kód: otisk obsahuje název, délku a cenu služby, jak ji server čte teď (`api.ts:441-448`; AK říká „jiné odeslané hodnoty“, štítek `kód`). Část A: po kroku 3 `violations` přesně `["NOT_ON_GRID","PAUSE"]` (pořadí se neověřuje), otisk jiný než dříve, po kroku 4 přesměrování a řádek podle Du 11:15 až 12:15, `location = 'client_home'`. Část B: po kroku 7 `["NOT_ON_GRID"]`, otisk jiný než F2; po kroku 8 přesměrování a řádek podle Du s novým názvem služby ve snímku (rezervace vzniká ze služby, jak ji server čte při uložení); přejmenování a návrat názvu `testServices.edit`.
- Část C (štítek `kód`): když po novém posouzení seznam porušení nezbude, server otisk nekontroluje a uloží bez dalšího upozornění (`api.ts:285-289`; R-07/AK1 „bez porušení se uloží bez upozornění“; rozhodnutí v `docs/decisions.md`, oddíl Noční běh, Tomáš může změnit; kdyby zvolil doslovné AK26, test bude čekat nové upozornění). Mřížka 15 minut (`useRules({ slotIntervalMinutes: 15 })` před částí C). Q a Q2 zapsat přímo, Q zrušit `cancelByOwner`. Kroky 9 a 10: první odeslání vrátí `confirm` jen s `PAUSE`, teprve potvrzení po zrušení Q má přesměrování, bez `confirm`, řádek podle Du na D3 11:15 až 12:15 a právě jeden záznam `booking.created`. Kroky 11 a 12: totéž s časem 16:00 až 17:00 (ne 15:15), v zachyceném POST `confirm` = otisk z prvního upozornění.

### TC-12-57

- Den M test počítá (první poslední neděle v březnu po dnešku; v roce 2027 28. 3.), hodiny serveru nastaví na 12:00 pražského času dva dny před M. Den D je `openDayAfter(M)`, spočítaný z rozvrhu, v němž je neděle M ještě zavřená (v pátek dva dny před M by „první otevřený den od pozítří“ byl po otevření M sám den M a změna dne na M v kroku 7 by den neměnila). Den M test výslovně otevře 0:00 až 24:00 a před prvním odesláním přečte rozvrh zpět z databáze (`requireOpeningHours(M, '00:00', '24:00')`). Kód: `existsOnce` (`availability.ts:62-67, 102`).
- Odpověď kroku 1 je odmítnutí `TIME_NOT_OFFERED` (`api.ts:456`; AK říká jen „neuloží se“), alert s textem chyby, bez „Přesto uložit“, žádný řádek ani karta. Kopie 02:00 a 02:55 z požadavku kroku 1 (jeho `formToken` zůstal volný, každá kopie přesto dostane nový). Krok 3: `confirm` jen s `NOT_ON_GRID` a neprázdným otiskem. Krok 4: klik na „Přesto uložit“, test odeslání zachytí (pole `confirm` je otisk), v prohlížeči zruší a z POST vyrobí kopii s časem 02:30; stránku potom načte znovu. Kopie: HTTP 200, `status` `error`, `code` `TIME_NOT_OFFERED` (ne `confirm`, ne `saved`).
- Kroky 5 a 6 (platné časy kolem mezery; 1:00 + 60 minut je 3:00 letního času): přesměrování bez kroku `confirm`, řádky podle Du s začátky 1:00 (`00:00Z`) a 3:00 (`01:00Z`) v UTC; test počítá očekávané okamžiky nezávisle na aplikaci (např. v databázi `at time zone 'Europe/Prague'`).
- Krok 7: úprava R přes formulář na den M a 04:05 (ne 03:05: čas 3:00 až 4:00 by se překrýval s rezervací z kroku 6 a vrátil `SLOT_TAKEN`; 04:05 existuje, je mimo mřížku, s ničím se nepřekrývá). Krok 8: kopie z kliknutí na „Přesto uložit“ s časem 02:30: `TIME_NOT_OFFERED`, R beze změny. R je zapsaná přímo; čte se její řádek a záznamy `audit_log`.

### TC-12-58

- Den O je první poslední neděle v říjnu po dnešku (v roce 2027 31. 10.). Příprava jako TC-12-57 (hodiny 12:00 dva dny před O, D je `openDayAfter(O)`, den O otevřený 0:00 až 24:00, rozvrh přečtený zpět). Kód: `existsOnce` odmítne čas, který se po posunu o ±1 hodinu opakuje (`availability.ts:62-67`).
- Kroky 1, 2, 3 a 4 jako v TC-12-57 (original kroku 1 propustit, kopie z něj; v kroku 4 zachytit kliknutí na „Přesto uložit“ a zrušit). Krok 5: úprava R přes formulář na den O a 02:30 (hned `error`, `TIME_NOT_OFFERED`). Krok 6: R znovu na den O a 04:05, `confirm` jen s `NOT_ON_GRID`, kopie potvrzení s časem 02:30 je `TIME_NOT_OFFERED`, R beze změny. Krok 8 je poslední, aby její rezervace 3:00 až 4:00 nepřekrývala čas v jiné části; očekávaný okamžik 3:00 pražského času (`02:00Z`) spočítá test nezávisle na aplikaci.

### TC-12-59

- Kód `BOOKING_CLOSED` i pro minulost (`availability.ts:55`, `daysAhead <= 0`), text „Termín je dnes, v minulosti nebo zítra po uzávěrce…“ (`texts.violations`). AK35 termín v minulosti výslovně chce (upozornění a po potvrzení uložení); z kódu je jen kód a text upozornění. Dny části A a B test otevře 9:00 až 17:00 (`setWeekday`), aby bylo porušené jen pravidlo „minulost“.

### TC-12-60

- Kód: otisk úpravy zahrnuje všechna odeslaná pole a verzi (`api.ts:350-363`). Před každým druhým odesláním test zachytí POST a ověří, že jeho pole `confirm` je otisk z bezprostředně předchozí odpovědi. Krok 6 izoluje změnu seznamu: žádné pole se nemění, jen přibude Q (u klienta 8:00 až 9:00; mezera po přesunu R na 9:15 je 15 minut, proto `PAUSE`; Q se s původním R, 10:00 až 11:00, nepřekrývá, takže ho databáze přijme) a `violations` je přesně `["NOT_ON_GRID","PAUSE"]` s novým otiskem. Krok 7 přesouvá čas na 16:45 (jde o změnu času i seznamu): `["NOT_ON_GRID","OUTSIDE_HOURS"]`, pauza ze seznamu zmizí, nový otisk. Otisky F1 až F7 jsou navzájem různé. Po kroku 8 záznam `booking.updated` s `actor = 'owner'`, `before` `{"startsAt":"<původní začátek jako ISO UTC>"}` a `after` `{"startsAt":"<nový začátek>","changedPersonal":"customerName,customerPhone,customerAddress,note"}` (kód: `api.ts:380-403`, bez osobních hodnot). Odpověď `saved` (U3).

### TC-12-61

- Kód: tlačítko „Zapsat rezervaci“ pole `confirm` neposílá (`manual-form.tsx:45-47`), takže druhé odeslání vrátí znovu `confirm` se stejným seznamem `["NOT_ON_GRID"]`. Test zachytí POST kroku 2 a ověří, že v něm pole `confirm` není. Odpověď HTTP 200 se `status` `confirm`, stránka drží hodnoty a ukáže „Přesto uložit“. Krok 3: přesměrování a řádek podle Du.

### TC-12-62

- Kód: `moved` v `updateBooking` se počítá z `pragueToUtc(date, time)` (`api.ts:340-342`) a ten pro neexistující 2:30 dá okamžik `01:30Z`, tedy 3:30 letního času, shodný s R. Úprava času se pak nepovažuje za změnu a kontrola `TIME_NOT_OFFERED` se přeskočí (`prague-time.ts:46-50`, `api.ts:345`): změna poznámky se uloží a čas zůstane 3:30. **Pravděpodobně spadne** (Nález, viz hlášení); test se kvůli tomu nemění. Příprava jako TC-12-57 (den M, hodiny dva dny před M, den M otevřený 0:00 až 24:00, rozvrh přečtený zpět). R zapsat přímo na M 3:30 (`01:30Z`). Test změní obě pole (čas a poznámku), aby se uložila poznámka, kdyby kontrola chybí. Očekávání: `status` `error`, `code` `TIME_NOT_OFFERED`, bez „Přesto uložit“; databáze: poznámka původní, `version = 1`, žádný záznam `booking.updated`.
