# Test casy: Integrita dat a souběžná odeslání

Story: TK-04

## Rozsah

- TK-04/AK1
- TK-04/AK2
- TK-04/AK3
- TK-04/AK4
- TK-04/AK5
- TK-04/AK6
- TK-04/AK7
- TK-04/AK8
- TK-04/AK9
- TK-04/AK10

## Odloženo

Žádné: všech deset kritérií TK-04 je v Rozsahu.

## Otázky pro zadavatele

Žádné.

## TC-04-61: Zápis, který se překrývá s čekající rezervací, databáze odmítne (pět podob překryvu)

- **AK:** TK-04/AK1
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Den D je první otevřený den od pozítří. Existuje aktivní služba „A“ (60 minut). Na den D mezi 8:00 a 12:00 není žádná jiná nezrušená rezervace. Rezervace se zapisují přímo do databáze, bez aplikace.
- **Kroky:**
  1. Test zapíše čekající rezervaci R0 na den D od 9:00 do 10:00.
  2. Test se pokusí zapsat čekající rezervaci 9:00 až 10:00 (stejný čas).
  3. Test se pokusí zapsat čekající rezervaci 9:30 až 10:30 (začíná uvnitř R0).
  4. Test se pokusí zapsat čekající rezervaci 9:15 až 9:45 (celá uvnitř R0).
  5. Test se pokusí zapsat čekající rezervaci 8:30 až 10:30 (R0 je celá uvnitř ní).
  6. Test se pokusí zapsat čekající rezervaci 8:30 až 9:30 (zasahuje do R0 na začátku).
  7. Test se pokusí zapsat potvrzenou rezervaci 9:30 až 10:30.
  8. Test načte z databáze rezervace testu na den D mezi 8:00 a 12:00.
- **Očekávaný výsledek:** Databáze každý ze šesti zápisů odmítne chybou. V tabulce zůstane jen původní R0.
- **Důkaz:** Databáze: v krocích 2 až 7 pokaždé chyba omezení překryvu (kód `23P01`, `bookings_no_overlap`). V kroku 8 je právě jedna rezervace testu, a to R0 se stejným `id`, stavem „čeká“ a časem 9:00 až 10:00. Žádné ze šesti jmen z pokusů v tabulce není.

## TC-04-62: Zápis, který se překrývá s potvrzenou rezervací, databáze odmítne i pro jiné místo a jinou službu

- **AK:** TK-04/AK1
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Den D je první otevřený den od pozítří. Existují aktivní služby „A“ (60 minut) a „B“ (90 minut). Na den D mezi 8:00 a 12:00 není žádná jiná nezrušená rezervace. Potvrzená rezervace R0 u klienta doma (služba „A“) je zapsaná na 9:00 až 10:00.
- **Kroky:**
  1. Test zapíše potvrzenou rezervaci R0 u klienta doma, služba „A“, 9:00 až 10:00.
  2. Test se pokusí zapsat čekající rezervaci u nás, služba „A“, 9:30 až 10:30 (jiné místo).
  3. Test se pokusí zapsat čekající rezervaci u nás, služba „B“, 9:00 až 10:30 (jiné místo, jiná služba, stejný začátek).
  4. Test se pokusí zapsat čekající rezervaci u klienta doma, služba „A“, 9:00 až 10:00 (stejné místo i čas).
  5. Test se pokusí zapsat potvrzenou rezervaci u nás, služba „A“, 9:30 až 10:30 (potvrzená přes potvrzenou).
  6. Test načte z databáze rezervace testu na den D mezi 8:00 a 12:00.
- **Očekávaný výsledek:** Překryv s potvrzenou rezervací databáze odmítne stejně jako s čekající, ať je místo nebo služba jakákoli. V tabulce zůstane jen R0.
- **Důkaz:** Databáze: v krocích 2 až 5 pokaždé chyba omezení překryvu (`23P01`, `bookings_no_overlap`). V kroku 6 je právě jedna rezervace testu, R0 se stejným `id` a stavem „potvrzená“. Žádné ze čtyř jmen z pokusů v tabulce není.

## TC-04-63: Rezervace začínající přesně v čase konce jiné se zapíše, začínající o minutu dřív se odmítne

- **AK:** TK-04/AK2
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** Den D je první otevřený den od pozítří. Existuje aktivní služba „A“. Na den D mezi 8:00 a 16:00 není žádná jiná nezrušená rezervace. Dvě čekající rezervace u nás jsou daleko od sebe: R0 od 9:00 do 10:00 a R1 od 13:00 do 14:00.
- **Kroky:**
  1. Test zapíše R0 (9:00 až 10:00) a R1 (13:00 až 14:00).
  2. Test zapíše rezervaci N0 od 10:00 do 11:00 (začíná přesně v čase konce R0).
  3. Test se pokusí zapsat rezervaci N1 od 13:59 do 14:59 (začíná o minutu před koncem R1).
  4. Test načte z databáze rezervace testu na den D mezi 8:00 a 16:00.
- **Očekávaný výsledek:** Zápis N0 projde. Zápis N1 databáze odmítne, protože se s R1 překrývá o 1 minutu.
- **Důkaz:** Databáze: krok 2 skončí bez chyby. Krok 3 skončí chybou omezení překryvu (`23P01`, `bookings_no_overlap`). V kroku 4 jsou rezervace testu právě tři: R0, R1 a N0 (10:00 až 11:00, stav „čeká“). Jméno N1 v tabulce není.

## TC-04-64: Rezervace končící přesně v čase začátku jiné se zapíše, končící o minutu později se odmítne

- **AK:** TK-04/AK2
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** Jako TC-04-63, ale z opačné strany: čekající rezervace u nás R0 od 10:00 do 11:00 a R1 od 14:00 do 15:00. AK2 jmenuje začátek nové rezervace v čase konce staré. Tenhle test case zkouší stejnou hranici pro konec nové rezervace v čase začátku staré (`kód`: omezení je souměrné, `0005_booking-location-and-overlap-guard.sql:6-7`).
- **Kroky:**
  1. Test zapíše R0 (10:00 až 11:00) a R1 (14:00 až 15:00).
  2. Test zapíše rezervaci N0 od 9:00 do 10:00 (končí přesně v čase začátku R0).
  3. Test se pokusí zapsat rezervaci N1 od 13:01 do 14:01 (končí o minutu po začátku R1).
  4. Test načte z databáze rezervace testu na den D mezi 8:00 a 16:00.
- **Očekávaný výsledek:** Zápis N0 projde. Zápis N1 databáze odmítne (překryv o 1 minutu).
- **Důkaz:** Databáze: krok 2 bez chyby. Krok 3 chyba omezení překryvu (`23P01`, `bookings_no_overlap`). V kroku 4 jsou rezervace testu právě tři: R0, R1 a N0 (9:00 až 10:00). Jméno N1 v tabulce není.

## TC-04-65: Na čas obsazený jen zrušenou rezervací jde zapsat novou; dokud byla rezervace čekající, zápis se odmítal

- **AK:** TK-04/AK3
- **Typ:** pozitivní
- **Vrstva:** databáze
- **Předpoklady:** Den D je první otevřený den od pozítří. Existuje aktivní služba „A“. Na den D mezi 8:00 a 12:00 není žádná jiná nezrušená rezervace. Čekající rezervace R0 u nás je zapsaná na 9:00 až 10:00. Zrušení R0 dělá test přímo v tabulce; je to příprava, ne zkoušené chování.
- **Kroky:**
  1. Test zapíše čekající rezervaci R0 (9:00 až 10:00).
  2. Test se pokusí zapsat rezervaci N0 na stejný čas 9:00 až 10:00 (kontrola příčiny).
  3. Test zruší R0.
  4. Test zapíše potvrzenou rezervaci N1 na stejný čas 9:00 až 10:00 (jiné jméno a telefon než N0).
  5. Test načte z databáze rezervace testu na den D mezi 8:00 a 12:00.
- **Očekávaný výsledek:** Dokud je R0 čekající, zápis na její čas databáze odmítne. Po zrušení R0 zápis na stejný čas projde, protože čas obsazuje jen zrušená rezervace.
- **Důkaz:** Databáze: krok 2 chyba omezení překryvu (`23P01`, `bookings_no_overlap`). Krok 4 bez chyby. V kroku 5 jsou rezervace testu právě dvě: R0 se stavem „zrušená“ (stejné `id`) a N1 se stavem „potvrzená“, obě 9:00 až 10:00. Jméno N0 v tabulce není.

## TC-04-66: Čas obsazený jen zrušenými rezervacemi je pro zápis volný a nová rezervace ho obsadí

- **AK:** TK-04/AK3
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** Den D je první otevřený den od pozítří. Existuje aktivní služba „A“. Na den D mezi 8:00 a 12:00 není žádná jiná nezrušená rezervace. Dvě zrušené rezervace na týž čas a částečný překryv s nimi jsou hraniční případy (`kód`: omezení zrušené rezervace vynechává úplně, `0005_booking-location-and-overlap-guard.sql:7`).
- **Kroky:**
  1. Test zapíše rovnou zrušenou rezervaci Z0 u nás od 9:00 do 10:00.
  2. Test zapíše rovnou zrušenou rezervaci Z1 u nás od 9:00 do 10:00 (týž čas jako Z0).
  3. Test zapíše čekající rezervaci N0 od 9:30 do 10:30 (překrývá obě zrušené jen částečně).
  4. Test se pokusí zapsat rezervaci N1 od 10:00 do 10:30 (uvnitř N0).
  5. Test načte z databáze rezervace testu na den D mezi 8:00 a 12:00.
- **Očekávaný výsledek:** Zápis druhé zrušené rezervace na týž čas i zápis nové rezervace přes zrušené projdou. Nová rezervace pak čas obsazuje a další překrývající se zápis databáze odmítne.
- **Důkaz:** Databáze: kroky 2 a 3 bez chyby. Krok 4 chyba omezení překryvu (`23P01`, `bookings_no_overlap`). V kroku 5 jsou rezervace testu právě tři: Z0 a Z1 („zrušená“) a N0 („čeká“, 9:30 až 10:30). Jméno N1 v tabulce není.

## TC-04-67: Dva klienti odešlou současně rezervaci na stejný čas, uloží se jedna a druhá se odmítne

- **AK:** TK-04/AK4
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Den D je první otevřený den od pozítří, pracovní doba 9:00 až 17:00, výchozí pravidla. Existuje aktivní služba „A“ (60 minut). Na den D není žádná nezrušená rezervace ani blokace. Dva klienti K1 a K2 mají každý vlastní jméno, telefon a řešení ochrany proti robotům; oba chtějí „U nás“ na 10:00. Souběh se připraví podle oddílu Pro automatizaci.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu „A“, den D, klikne na „Zobrazit volné časy“, vybere 10:00, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test toto odeslání zachytí a zruší, nic se neuloží.
  2. Test pošle kopii zachyceného požadavku na jiný čas (15:00) a ověří, že se uloží; pak tuto rezervaci smaže.
  3. Test z kopie vyrobí dva požadavky, K1 a K2, oba na 10:00.
  4. Test zdrží zápisy rezervací, odešle oba požadavky naráz a počká, až na serveru čekají aspoň dva.
  5. Test čekání uvolní a přečte obě odpovědi.
  6. Test se podívá do databáze na rezervace s jmény K1 a K2.
- **Očekávaný výsledek:** Uloží se právě jedna ze dvou rezervací a druhé odeslání se odmítne. Která uspěje, test nepředpokládá.
- **Důkaz:** Odpovědi: právě jedna „uloženo“ s hodnotami svého požadavku a právě jedna „chyba“ s kódem obsazeného času. Databáze: právě jeden řádek z obou jmen, jméno a telefon podle uložené odpovědi, začátek 10:00, stav „čeká“. Na 10:00 dne D je právě jedna nezrušená rezervace. Právě jeden záznam auditu o vytvoření této rezervace (L-1/AK1). Druhé jméno v tabulce není.

## TC-04-68: Souběh na stejný začátek, každý požadavek s jiným místem a jinou službou, uloží jednu rezervaci

- **AK:** TK-04/AK4
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-04-67, ale existují služby „A“ (60 minut) a „B“ (90 minut). K1 je u klienta doma (adresa 5 až 200 znaků), služba „A“, 10:00 až 11:00. K2 je u nás, služba „B“, 10:00 až 11:30. Kontrola překryvu nesmí záviset na místě ani na službě.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu „A“, den D, klikne na „Zobrazit volné časy“, vybere 10:00, vyplní jméno, telefon a adresu a klikne na „Odeslat rezervaci“. Test toto odeslání zachytí a zruší.
  2. Test pošle kopii na 15:00 (služba „A“, u klienta doma), ověří, že se uloží, a rezervaci smaže.
  3. Test pošle kopii se službou „B“ u nás na 13:00, ověří, že se uloží (služba „B“ jde rezervovat), a rezervaci smaže.
  4. Test vyrobí dva požadavky: K1 (služba „A“, u klienta doma, 10:00) a K2 (služba „B“, u nás, 10:00).
  5. Test zdrží zápisy rezervací, odešle oba požadavky naráz a počká, až na serveru čekají aspoň dva.
  6. Test čekání uvolní a přečte obě odpovědi.
  7. Test se podívá do databáze na rezervace s jmény K1 a K2.
- **Očekávaný výsledek:** Uloží se právě jedna rezervace a druhá se odmítne, ať je u klienta nebo u nás a ať je to která služba.
- **Důkaz:** Odpovědi: právě jedna „uloženo“ (shrnutí včetně názvu služby odpovídá jejímu požadavku) a právě jedna „chyba“ s kódem obsazeného času. Databáze: právě jeden řádek z obou jmen. U uložené rezervace sedí místo, název služby a adresa podle jejího požadavku (u „u nás“ bez adresy), začátek 10:00. Na 10:00 dne D je právě jedna nezrušená rezervace.

## TC-04-69: Dvacet požadavků naráz na stejný čas uloží právě jednu rezervaci

- **AK:** TK-04/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-04-67, ale dvacet požadavků K1 až K20, každý s vlastním jménem, telefonem a řešením, všechny „U nás“, služba „A“, 10:00. V tabulce není žádný řádek se začátkem 10:00 dne D, v žádném stavu.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu „A“, den D, klikne na „Zobrazit volné časy“, vybere 10:00, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test toto odeslání zachytí a zruší.
  2. Test pošle kopii na 15:00, ověří, že se uloží, a rezervaci smaže.
  3. Test z kopie vyrobí dvacet požadavků na 10:00.
  4. Test zdrží zápisy rezervací a odešle všech dvacet požadavků naráz.
  5. Test ověří, že všech dvacet požadavků je odeslaných a žádný ještě nedostal odpověď.
  6. Test počká, až na serveru čekají aspoň dvě transakce.
  7. Test čekání uvolní a přečte všech dvacet odpovědí.
  8. Test se podívá do databáze na rezervace se všemi dvaceti jmény a na rezervace se začátkem 10:00 dne D.
- **Očekávaný výsledek:** Uloží se právě jedna rezervace a v tabulce je pro tento čas právě jeden řádek. Devatenáct odeslání se odmítne.
- **Důkaz:** Odpovědi: dvacet odpovědí, právě jedna „uloženo“ a devatenáct „chyba“ s kódem obsazeného času. Databáze: právě jeden řádek z dvaceti jmen a je to týž řádek, který je jediný se začátkem 10:00 dne D (stejné `id`, jméno a telefon podle uložené odpovědi). Právě jeden záznam auditu o vytvoření této rezervace. Krok 5: všech dvacet požadavků je odeslaných před uvolněním čekání.

## TC-04-70: Souběh rezervace u klienta 9:00 až 10:00 a u nás 10:00 až 11:00 při pauze na přesun 30 minut, první přijde u klienta

- **AK:** TK-04/AK6
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-04-67, ale pravidla jsou pauza na přesun 30 minut a pauza u nás 0. K1 je u klienta doma (adresa 5 až 200 znaků), 9:00 až 10:00. K2 je u nás, 10:00 až 11:00. Mezera je 0 minut, pauza na přesun 30, takže se vylučují (R-02, R-01/AK8). Databáze tu nepomůže, protože navazující rezervace se nepřekrývají; ochrana je jen v aplikaci. Pořadí řídí test: K1 doběhne k zápisu jako první, K2 až po ní (TC-04-79 má pořadí opačné).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu „A“, den D, klikne na „Zobrazit volné časy“, vybere 9:00, vyplní jméno, telefon a adresu a klikne na „Odeslat rezervaci“. Test toto odeslání zachytí a zruší.
  2. Test pošle kopii na 15:00, ověří, že se uloží, a rezervaci smaže.
  3. Test vyrobí požadavky K1 (u klienta doma, 9:00) a K2 (u nás, 10:00).
  4. Test zablokuje zápis do tabulky rezervací a odešle K1.
  5. Test počká, až K1 prošla všemi kontrolami a čeká na zápis.
  6. Test odešle K2 a počká, až K2 čeká na K1.
  7. Test blokování zápisu uvolní a přečte obě odpovědi.
  8. Test se podívá do databáze na rezervace s jmény K1 a K2.
- **Očekávaný výsledek:** Uloží se právě jedna z rezervací, druhá se odmítne, protože by porušila mezeru mezi masážemi (AK6). Protože K1 byla první, uloží se K1 a odmítne se K2.
- **Důkaz:** Odpovědi: K1 „uloženo“, K2 „chyba“ s kódem obsazeného času. Databáze: právě jeden řádek z obou jmen, a to K1 (u klienta doma, 9:00 až 10:00); jméno K2 v tabulce není.

## TC-04-71: Souběh se mezerou přesně 30 minut (u klienta 9:00 až 10:00, u nás 10:30 až 11:30) uloží obě rezervace

- **AK:** TK-04/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-04-70, ale K2 je u nás od 10:30 do 11:30. Mezera 30 minut se rovná pauze na přesun, takže rezervace spolu nejsou v rozporu (R-02/AK2). Souběh to nesmí změnit. Je to kontrola příčiny k TC-04-70: tam se odmítalo kvůli mezeře, ne kvůli souběhu.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu „A“, den D, klikne na „Zobrazit volné časy“, vybere 9:00, vyplní jméno, telefon a adresu a klikne na „Odeslat rezervaci“. Test toto odeslání zachytí a zruší.
  2. Test pošle kopii na 15:00, ověří, že se uloží, a rezervaci smaže.
  3. Test vyrobí požadavky K1 (u klienta doma, 9:00) a K2 (u nás, 10:30).
  4. Test zdrží zápisy rezervací, odešle oba požadavky naráz a počká, až na serveru čekají aspoň dva.
  5. Test čekání uvolní a přečte obě odpovědi.
  6. Test se podívá do databáze na rezervace s jmény K1 a K2.
- **Očekávaný výsledek:** Obě rezervace se uloží.
- **Důkaz:** Odpovědi: obě „uloženo“ s hodnotami svého požadavku. Databáze: dva řádky, K1 (u klienta doma, 9:00 až 10:00) a K2 (u nás, 10:30 až 11:30), oba „čeká“.

## TC-04-72: Souběh u nás 9:00 až 10:00 a u nás 10:00 až 11:00 při pauze u nás 0 uloží obě rezervace

- **AK:** TK-04/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-04-67, ale pravidla jsou pauza u nás 0 a pauza na přesun 30. Oba požadavky jsou „U nás“: K1 na 9:00, K2 na 10:00. Je to kontrolní případ k AK6: mezera 0 je dovolená (R-02/AK1) a souběh ji nezakáže.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu „A“, den D, klikne na „Zobrazit volné časy“, vybere 9:00, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test toto odeslání zachytí a zruší.
  2. Test pošle kopii na 15:00, ověří, že se uloží, a rezervaci smaže.
  3. Test vyrobí požadavky K1 (9:00) a K2 (10:00).
  4. Test zdrží zápisy rezervací, odešle oba požadavky naráz a počká, až na serveru čekají aspoň dva.
  5. Test čekání uvolní a přečte obě odpovědi.
  6. Test se podívá do databáze na rezervace s jmény K1 a K2.
- **Očekávaný výsledek:** Uloží se obě rezervace.
- **Důkaz:** Odpovědi: obě „uloženo“ s hodnotami svého požadavku, žádná chyba. Databáze: dva řádky, K1 (u nás, 9:00 až 10:00) a K2 (u nás, 10:00 až 11:00), oba „čeká“.

## TC-04-73: Službu s rezervacemi nejde pod účtem aplikace smazat

- **AK:** TK-04/AK8
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Den D je první otevřený den od pozítří. Existuje aktivní služba „A“. Na den D mezi 8:00 a 14:00 není žádná jiná nezrušená rezervace. Služba „A“ má dvě rezervace zapsané přímo: čekající R0 (9:00 až 10:00, u nás) a potvrzenou R1 (13:00 až 14:00, u nás). Účet aplikace test nahradí přepnutím role (viz Pro automatizaci).
- **Kroky:**
  1. Test zapíše R0 a R1 ke službě „A“.
  2. Test se přepne na účet aplikace a ověří, že pod ním opravdu je.
  3. Test se pokusí smazat službu „A“.
  4. Test vrátí změny zpět.
  5. Test se podívá do databáze na službu „A“ a na obě rezervace.
- **Očekávaný výsledek:** Databáze smazání odmítne chybou. Služba i obě rezervace zůstanou.
- **Důkaz:** Databáze: krok 2 aktuální uživatel je účet aplikace. Krok 3 chyba cizího klíče (`23503`, `bookings_service_id_services_id_fk`), ne chyba oprávnění (`42501`). V kroku 5 je služba „A“ se stejným názvem a obě rezervace se stejným `id` a stavem (R0 „čeká“, R1 „potvrzená“).

## TC-04-74: Službu jen se zrušenou rezervací nejde pod účtem aplikace smazat

- **AK:** TK-04/AK8
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Jako TC-04-73, ale služba „A“ má jedinou rezervaci R0 a ta je zrušená. AK8 to chce výslovně („i jen zrušenou“, R-15).
- **Kroky:**
  1. Test zapíše rovnou zrušenou rezervaci R0 ke službě „A“.
  2. Test se přepne na účet aplikace a ověří, že pod ním opravdu je.
  3. Test se pokusí smazat službu „A“.
  4. Test vrátí změny zpět.
  5. Test se podívá do databáze na službu „A“ a na R0.
- **Očekávaný výsledek:** Databáze smazání odmítne chybou, i když je jediná rezervace služby zrušená. Služba i R0 zůstanou.
- **Důkaz:** Databáze: krok 2 aktuální uživatel je účet aplikace. Krok 3 chyba cizího klíče (`23503`, `bookings_service_id_services_id_fk`). V kroku 5 je služba „A“ a R0 se stejným `id` a stavem „zrušená“.

## TC-04-75: Službu bez rezervací jde pod účtem aplikace smazat (kontrola, že smazání brání rezervace, ne práva)

- **AK:** TK-04/AK8
- **Typ:** pozitivní
- **Vrstva:** databáze
- **Předpoklady:** Existuje aktivní služba „C“ bez rezervací. Je to kontrola k TC-04-73 a TC-04-74: bez ní by nešlo poznat, že odmítnutí tam dělá rezervace, a ne chybějící právo účtu aplikace (R-15/AK2: službu bez rezervací smazat jde).
- **Kroky:**
  1. Test se přepne na účet aplikace a ověří, že pod ním opravdu je.
  2. Test smaže službu „C“.
  3. Test změnu potvrdí.
  4. Test se podívá do databáze na službu „C“.
- **Očekávaný výsledek:** Smazání projde a služba z tabulky zmizí.
- **Důkaz:** Databáze: krok 1 aktuální uživatel je účet aplikace. Krok 2 bez chyby, smazán právě jeden řádek. V kroku 4 služba „C“ v tabulce není.

## TC-04-76: Blokace s koncem před začátkem databáze odmítne

- **AK:** TK-04/AK9
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Den D je první otevřený den od pozítří. Blokace se zapisují přímo do tabulky blokací. Časy mají neobvyklé minuty, aby se nepletly s cizími blokacemi.
- **Kroky:**
  1. Test se pokusí zapsat blokaci se začátkem D 14:20 a koncem D 14:10 (konec o 10 minut dřív).
  2. Test se pokusí zapsat blokaci se začátkem D 14:20 a koncem D 8:00 (konec o hodiny dřív).
  3. Test se pokusí zapsat blokaci se začátkem D 14:20 a koncem v den před D ve 14:21 (konec o den dřív, i když v hodinách je 14:21 později než 14:20).
  4. Test se podívá do tabulky blokací na blokace s časy z kroků 1 až 3.
- **Očekávaný výsledek:** Databáze všechny tři zápisy odmítne chybou a žádná z blokací v tabulce nevznikne.
- **Důkaz:** Databáze: v krocích 1 až 3 pokaždé chyba kontroly pořadí časů (`23514`, `blocks_ends_after_start`). V kroku 4 žádná blokace s těmito časy.

## TC-04-77: Blokace se stejným koncem jako začátkem nebo koncem o minutu dřív se odmítne, o minutu později projde

- **AK:** TK-04/AK9
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** Den D je první otevřený den od pozítří. Žádná blokace dne D nemá časy z kroků 2 až 5. Omezení je ostré (konec musí být po začátku), takže rovnost se odmítá. Kontrolní zápisy o minutu později dokazují, že odmítnutí způsobuje právě pořadí časů, ne něco jiného v zápisu.
- **Kroky:**
  1. Test ověří, že v tabulce blokací není žádná blokace s časy z kroků 2 až 5.
  2. Test se pokusí zapsat blokaci D 14:20 až D 14:20 (stejný konec jako začátek).
  3. Test se pokusí zapsat blokaci D 14:20 až D 14:19 (konec o minutu dřív).
  4. Test zapíše blokaci D 14:20 až D 14:21 (konec o minutu později).
  5. Test zapíše blokaci D 23:59 až následující den 0:00 (přes půlnoc, o minutu později).
  6. Test se podívá do tabulky blokací na blokace s časy z kroků 2 až 5.
- **Očekávaný výsledek:** Zápisy se stejným koncem a s koncem o minutu dřív databáze odmítne a blokace nevzniknou. Zápisy s koncem o minutu později projdou, i přes půlnoc.
- **Důkaz:** Databáze: kroky 2 a 3 chyba kontroly pořadí časů (`23514`, `blocks_ends_after_start`). Kroky 4 a 5 bez chyby. V kroku 6 jsou právě dvě blokace, 14:20 až 14:21 a 23:59 až 0:00, se `id` z kroků 4 a 5. Blokace 14:20 až 14:20 a 14:20 až 14:19 v tabulce nejsou.

## TC-04-78: Po potvrzeném uložení akce odeslání už nic z databáze nečte (kontrola kódu)

- **AK:** TK-04/AK10
- **Typ:** negativní
- **Vrstva:** kód
- **Předpoklady:** Automatizovat to nejde: test by musel způsobit chybu čtení přesně po potvrzení transakce uvnitř jednoho požadavku, a sada nesmí měnit nastavení serveru. Ze stavu databáze po požadavku se „po uložení nebylo žádné čtení“ poznat nedá. Že se uložená rezervace nahlásí jako uložená (TC-05-01 a další), dokazuje jen to, že dnes nic nespadlo. Proto se vlastnost ověřuje čtením kódu a vede se zvlášť (`docs/strategy.md`, oddíl 5: vlastnost, kterou běh neukáže).
- **Kroky:**
  1. Reviewer v `app_src/src/modules/bookings/api.ts:165-212` ověří, že všechno čtení a zápis databáze při odeslání běží uvnitř jedné transakce a že odpověď `summary(saved)` (řádek 211) se skládá jen z řádku, který vrátil zápis `insertPending` (`repository.ts:125-131`).
  2. Reviewer v `app_src/src/db/transaction.ts:14-16` a `repository.ts:6-8` ověří, že za transakcí v `createBooking` už žádný příkaz nenásleduje.
  3. Reviewer v `app_src/src/app/actions.ts:41-62` ověří, že po návratu z `createBooking` akce jen čte `result.data` a volá `formatDateTime`, což je čistá funkce bez databáze (`app_src/src/app/format.ts:14-16`), a že telefon pro potvrzení přišel se stránkou (`booking-section.tsx:32`, `booking-form.tsx:17,47`).
  4. Reviewer v `actions.ts:31-67` ověří, že `createBookingAction` nevolá `revalidatePath`, `redirect`, `cookies().set` ani `refresh`, takže se stránka po akci znovu nevykreslí a nečte tedy znovu databázi.
  5. Reviewer ověří, že zachycení výjimky na řádcích 63 až 66 by případné čtení po potvrzení proměnilo v chybu „UNEXPECTED“ (rizikové místo, které AK10 hlídá).
- **Očekávaný výsledek:** Po potvrzení uložení akce nečte nic z databáze a uloženou rezervaci neohlásí jako chybu.
- **Důkaz:** Odkazy na místa v kódu z kroků 1 až 5 s krátkým zdůvodněním u každého. Ověřeno jen čtením kódu, ne během. Zvlášť se zapíše, že krok 2 stojí na obvyklém chování transakce knihovny Drizzle (potvrzení po návratu z funkce), které se v kódu knihovny nečetlo, a že krok 4 stojí na dokumentaci Next.js (Server Actions).

## TC-04-79: Souběh u nás 10:00 až 11:00 a u klienta 9:00 až 10:00, první přijde u nás

- **AK:** TK-04/AK6
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-04-70 (stejné požadavky, pravidla a příprava), ale pořadí je opačné: K2 u nás 10:00 doběhne k zápisu první, K1 u klienta doma 9:00 až po ní. Mezera platí v obou směrech (R-02/AK3). Pořadí řídí test, takže se ověří obě strany kontroly mezery.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu „A“, den D, klikne na „Zobrazit volné časy“, vybere 9:00, vyplní jméno, telefon a adresu a klikne na „Odeslat rezervaci“. Test toto odeslání zachytí a zruší.
  2. Test pošle kopii na 15:00, ověří, že se uloží, a rezervaci smaže.
  3. Test vyrobí požadavky K1 (u klienta doma, 9:00) a K2 (u nás, 10:00).
  4. Test zablokuje zápis do tabulky rezervací a odešle K2.
  5. Test počká, až K2 prošla všemi kontrolami a čeká na zápis.
  6. Test odešle K1 a počká, až K1 čeká na K2.
  7. Test blokování zápisu uvolní a přečte obě odpovědi.
  8. Test se podívá do databáze na rezervace s jmény K1 a K2.
- **Očekávaný výsledek:** Uloží se právě jedna z rezervací, druhá se odmítne kvůli mezeře (AK6). Protože K2 byla první, uloží se K2 a odmítne se K1.
- **Důkaz:** Odpovědi: K2 „uloženo“, K1 „chyba“ s kódem obsazeného času. Databáze: právě jeden řádek z obou jmen, a to K2 (u nás, 10:00 až 11:00); jméno K1 v tabulce není.

## TC-04-80: Souběh s mezerou 25 minut (u klienta 9:00 až 10:05, u nás 10:30) uloží jen jednu rezervaci

- **AK:** TK-04/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-04-70, ale existuje aktivní služba „C“ s délkou 65 minut a K1 je u klienta doma se službou „C“ od 9:00 do 10:05. K2 je u nás, služba „A“, od 10:30. Obě začínají na mřížce 30 minut a mezera je 25 minut, tedy o 5 minut méně než pauza na přesun 30. Bez tohoto případu by chybná pauza 5 minut dala v TC-04-70 i TC-04-71 správný výsledek. Pořadí jako v TC-04-70: první přijde K1.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, službu „C“, den D, klikne na „Zobrazit volné časy“, vybere 9:00, vyplní jméno, telefon a adresu a klikne na „Odeslat rezervaci“. Test toto odeslání zachytí a zruší.
  2. Test pošle kopii na 15:00, ověří, že se uloží, a rezervaci smaže.
  3. Test vyrobí požadavky K1 (služba „C“, u klienta doma, 9:00) a K2 (služba „A“, u nás, 10:30).
  4. Test zablokuje zápis do tabulky rezervací a odešle K1.
  5. Test počká, až K1 prošla všemi kontrolami a čeká na zápis.
  6. Test odešle K2 a počká, až K2 čeká na K1.
  7. Test blokování zápisu uvolní a přečte obě odpovědi.
  8. Test se podívá do databáze na rezervace s jmény K1 a K2.
- **Očekávaný výsledek:** Uloží se právě jedna rezervace (K1, protože byla první), K2 se odmítne, protože mezera 25 minut je menší než pauza 30 (R-02).
- **Důkaz:** Odpovědi: K1 „uloženo“, K2 „chyba“ s kódem obsazeného času. Databáze: právě jeden řádek z obou jmen, K1 (u klienta doma, 9:00 až 10:05); jméno K2 v tabulce není.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Číslování.** README předepisuje `TC-<číslo story>-<pořadí>`, kontrola (`scripts/lib/test-cases.mjs:9`) přijímá jen tvar `TC-nn-nn`. TK-04 má proto číslo 04 stejně jako US-04, jejíž dávky používají `TC-04-01` až `TC-04-14` a `TC-04-21` až `TC-04-36`. Aby tag `@TC-04-nn` neznamenal dvě věci, má tato dávka čísla od 61 (`TC-04-61` až `TC-04-80`; volná jsou `TC-04-81` až `TC-04-99`).
- **Databáze a role.** Test má jedinou roli, vlastníka `massage_app` (fixtura `db`, `support/fixtures.ts:59-67`). Role `massage_runtime`, pod kterou běží aplikace, jde jen do aplikace a test nesmí sahat na `process` (`scripts/lib/lint-tests.mjs:20`). Omezení z AK1 až AK3 a AK9 platí pro každou roli, proto tam stačí vlastník. AK8 mluví o účtu aplikace: test na spojení vlastníka otevře transakci a přepne ji příkazem `SET LOCAL ROLE massage_runtime` (vlastník je členem té role, `scripts/setup/pg-install.mjs:107`, a volba SET je u členství ve výchozím stavu zapnutá, dokumentace PostgreSQL přes Context7). Práva role nastavuje `app_src/scripts/db/runtime-grants.sql`; mazání ze `services` je jí dovolené (řádek 10), takže odmítnutí musí přijít z omezení tabulky. `BLOKOVÁNO: role massage_runtime není pro vlastníka dostupná` je jen odmítnutí přepnutí chybou `42501` (chybějící právo). Jakákoli jiná chyba přepnutí je pád testu, ne blokace; kód chyby pro neexistující roli jsem v dokumentaci nenašel, proto ho test nerozlišuje a bere ho jako pád. Transakce s přepnutou rolí je celá v `try` s `finally`, který ji zruší (`ROLLBACK`) a spojení ukončí, i když krok mezi tím spadne: jinak by otevřená transakce držela zámek řádku a úklid by na něm čekal.
- **Omezení, o která se test casy opírají (štítek `kód`, z migrací).** `bookings_no_overlap`: `EXCLUDE USING gist (tstzrange(starts_at, ends_at, '[)') WITH &&) WHERE status <> 'cancelled'` (`app_src/migrations/0005_booking-location-and-overlap-guard.sql:6-7`), chyba `23P01`; platí přes celou tabulku, bez ohledu na službu a místo, a konec rozsahu se nepočítá (`[)`), takže navazující časy se nepřekrývají. Stav `pending` i `confirmed` omezení bere stejně (bere vše kromě `cancelled`). `bookings_service_id_services_id_fk`: cizí klíč bez `ON DELETE`, tedy `NO ACTION` (`0001_service-seed-and-booking-service-key.sql:3`), chyba `23503`; stav rezervace nerozlišuje. `blocks_ends_after_start`: `CHECK (ends_at > starts_at)` (`0004_settings.sql:5`), chyba `23514`. Na překryv blokace s rezervací databáze omezení nemá (hlídá ho jen aplikace). AK žádá jen „odmítne chybou“. Kód chyby a název omezení test ověřuje navíc, aby zápis nespadl z jiného důvodu (špatné pole): ostatní pole zapisované řádky plní podle kontrol z `0010_phase5-location-address-phone.sql:13-17` a `0013_phase6-cancel-source-version.sql:7` (jméno 1 až 100 znaků bez mezer na krajích, telefon `NNN NNN NNN`, adresa 5 až 200 znaků jen u „u klienta doma“, zrušená rezervace má `cancelled_by`).
- **Sdílená tabulka.** Překryv hlídá databáze přes všechny rezervace, ne jen přes ty z testu. Test před prvním zápisem ověří, že v rozsahu, který použije, není žádná nezrušená rezervace; jinak `BLOKOVÁNO: v použitém čase je cizí rezervace`. Kontrola je schválně přísná: sada běží s `workers: 1` a každý test po sobě uklízí, takže cizí rezervace nebo blokace na dni D znamená poškozené prostředí a je lepší test nespustit než posuzovat výsledek, který cizí data mohla zkreslit (`availability.ts:113, 117-124`). Závěrečné čtení v test casech s přímým zápisem počítá jen řádky testu (podle zapsaných `id` a jmen z pokusů).
- **Den, služby, jména.** Den D je první otevřený den od pozítří (`firstOpenDayFromDayAfterTomorrow`; zítřek se po uzávěrce zavírá). Každý test si připraví vlastní aktivní službu „A“ (60 minut, jedinečný název) a tam, kde je to řečeno, „B“ (90 minut) a „C“ (65 minut). Každá zapisovaná nebo odesílaná rezervace má jedinečné jméno (jen ASCII, např. `QA Soubeh <jedinečný>`) a jedinečný telefon `NNN NNN NNN` s první číslicí 1 až 9 (`schema.ts:49`, `contracts.ts:8`); jména se zaregistrují k úklidu před zápisem. Časy se píší v pražském čase, od půlnoci dne D.
- **Zápis přímo do databáze (AK1 až AK3, AK8, AK9).** Rezervace i blokace zapisuje test přímo do tabulek pomocnými funkcemi `support/` (`insertOccupying`, `cancelByOwner`, `support/blocks.ts`), které umožní libovolný začátek, konec a stav. Každý zápis je samostatný příkaz mimo transakci (autocommit), takže odmítnutý zápis nezpůsobí chybu `25P02` u dalšího. Zápis, který databáze odmítne, vrátí chybu `pg` s polem `code` a `constraint`; test je porovná bez `catch` v kódu testu (lint `scripts/lib/lint-tests.mjs:13`): přes `expect(...).rejects`, nebo přes pomocnou funkci v `support/`, která výsledek vrátí jako hodnotu. Kdyby databáze zápis omylem přijala, test řádek smaže podle `id` z `returning` a test spadne. Zapsané blokace si test pamatuje podle `id`.
- **Čas serveru (AK4 až AK7).** Souběžná odeslání nepotřebují skutečný čas: test nastaví hodiny serveru fixturou `serverClock` na dnešek 12:00 v Praze před první akcí, která volá server (včetně výzvy ALTCHA), a nechá je do konce testu. Den D se počítá ze stejného „dneška“, takže test nezávisí na tom, kdy běh začal. Hodiny serveru působí i na ALTCHA (`docs/decisions.md`, Řízení času), proto se všechna řešení vyžádají až po nastavení hodin. Pracovní dobu dne D (9:00 až 17:00) a pravidla (mřížka 30 minut, pauza na přesun 30, pauza u nás 0, uzávěrka 18:00, 90 dní) si test zapíše sám (`setWeekday`, `useRules` v `support/settings.ts`) a po testu vrátí, i když spadne.

### Souběžné odeslání (AK4 až AK7)

- **Zdroj požadavků.** Next.js posílá serverové akce z jednoho prohlížeče po jedné a server je neřadí (dokumentace Next.js, Server Actions, Context7), proto souběh vzniká jen z oddělených HTTP požadavků. Test nechá v prohlížeči proběhnout běžný postup až po klik na „Odeslat rezervaci“ (skutečný widget ALTCHA), požadavek serverové akce zachytí a odeslání v prohlížeči zruší (`page.route` s `abort`, jako v TC-05-37). Z něj vyrobí kopie (`support/replay.ts`, `withFields`): každá má vlastní `formToken` (nový UUID), jméno, telefon, řešení ALTCHA spočítané v Node (`support/altcha.ts`, `solvedAltcha`; všechna řešení se spočítají před odesláním) a podle test casu `time`, `serviceId`, `location`. Pole `address` má jen zachycené odeslání z formuláře „U vás doma“; u kopie „u nás“ ho server zahodí (`app_src/src/modules/bookings/api.ts:259-266`).
- **Chybějící pole je pád, ne blokace.** Formulář vždy posílá `formToken` (skryté pole, `booking-form.tsx:71`, vytváří ho server `booking-section.tsx:95`), `altcha`, `serviceId`, `location`, `date`, `time`, `name` a `phone`. Když je ve zachyceném těle chybí, formulář se pokazil a test spadne. `BLOKOVÁNO` smí být jen chyba přípravy (zachycený požadavek nemá tělo nebo hlavičku `next-action`, `content-type`, `origin`). `withFields` v `support/replay.ts:64` proto builder upraví: chybějící pole formuláře je pád, ne `BLOKOVÁNO`.
- **Vstupní kontrola dne D.** Před odesláním test ověří, že na dni D (celý den) není žádná nezrušená rezervace ani blokace; jinak `BLOKOVÁNO: v použitém dni je cizí rezervace nebo blokace` (důvod viz Sdílená tabulka). Kontrola je před prvním odesláním, včetně vzorového uložení.
- **Vzorové uložení.** Aby se tvar odpovědi ověřil dřív, než na něm test cokoli staví, pošle test po zachycení kopii na 15:00 dne D (stejná služba a místo jako zachycené odeslání, vlastní jméno, telefon, `formToken` a řešení) a ověří, že odpověď je HTTP 200 a nese stav „uloženo“ s hodnotami vlastního požadavku. Pak rezervaci smaže (`id` si před smazáním zapamatuje pro úklid auditu). Když vzorové uložení neprojde, test spadne. Po něm je každá odpověď HTTP 200, která nenese ani stav „uloženo“, ani „chyba“, pád testu. Pauza je nejvýš 60 minut a rezervace v 15:00 je od zkoušených časů dál, takže je neovlivní. U TC-04-68 se stejně ověří i kontrolní kopie služby „B“ u nás na 13:00.
- **Čtení odpovědi.** Odpověď serverové akce je text ve formátu Next.js. Test z ní vyjme návratovou hodnotu akce (JSON objekt se stavem) a stav, kód chyby i shrnutí čte z jednoho objektu, ne jako podřetězce po celé zprávě. Chybová odpověď totiž nese i odeslané hodnoty a podřetězec by mohl pocházet z jiné části zprávy (`app_src/src/app/actions.ts:16-23`). Shrnutí uložené odpovědi (`serviceName`, `name`, `phone`) se porovná s požadavkem, ke kterému odpověď patří; `when` se neporovnává. Stávající pomocníci `savedMarkers` a `refusedMarkers` jsou na podřetězcích; builder doplní čtení JSON do `support/replay.ts`. Odpověď, která není HTTP 200, nebo jejíž tvar nejde přečíst, je pád. Odpověď s jiným kódem chyby než obsazený čas (`BOT_CHECK_FAILED`, `BOT_CHECK_USED`, `IP_LIMIT`, `PHONE_LIMIT`, `FOREIGN_REQUEST`, `UNEXPECTED`) je také pád: odmítnutí nepřišlo z důvodu, který test zkouší. Kód obsazeného času `SLOT_TAKEN` je z kódu (`availability.ts:113-133`, text `cs.ts:440`; AK říká jen „odmítne se“).
- **Souběh bez pořadí (TC-04-67 až 69, 71, 72): zdržení přes zámek zápisů.** Aplikace bere před každým zápisem rezervace společný zámek `pg_advisory_xact_lock(4210001)` (`app_src/src/db/transaction.ts:25-28`, `lockBookingWrites`, `repository.ts:12-14`, volá se hned na začátku transakce odeslání, `api.ts:167`). Test si ten zámek vezme sám: na spojení vlastníka otevře transakci a zámek získá, pak všechny požadavky odešle najednou a zámek drží, dokud server nepotvrdí souběh (`docs/decisions.md`, Souběh v testech). Souběh test pozná podle stavu databáze, ne podle času: v `pg_locks` čeká `expect.poll` na aspoň dvě neudělené žádosti o `advisory` zámek s klíčem 4210001 (`granted = false`, `classid = 0`, `objid = 4210001`, `objsubid = 1`; dokumentace PostgreSQL, pg_locks). Žádný požadavek přitom nesmí být dřív zodpovězen. Pak test svou transakci zruší a zámek se uvolní. Pořadí, v jakém čekající dostanou zámek, PostgreSQL nezaručuje, proto test vítěze neočekává předem a posuzuje výsledek vůči oběma možnostem.
- **Když se požadavky na zámku nezařadí.** Je to pád testu se zprávou „aplikace nečeká na zámek zápisů“ (zpráva uvede číslo klíče, počet čekajících žádostí a počet odpovědí), ne `BLOKOVÁNO`: zámek drží test sám, takže příčinou je aplikace. Klíč 4210001 je sdílený (bere ho i změna rozvrhu a pravidel); kdyby se v aplikaci změnil, test spadne s touto zprávou a builder klíč opraví. Rozhodnutí v `docs/decisions.md` (Souběh v testech) se tím nemění.
- **Limit čekání.** Fronta na zámku se čeká nejvýš 5 s (jako `expect.timeout`, `playwright.config.ts:26`), s rezervou pod 10 s `connectionTimeoutMillis` poolu aplikace (`app_src/src/db/client.ts:25-26`). Aplikace má jen dvě spojení do databáze, takže na zámku čekají nejvýš dvě transakce; ostatní požadavky čekají na volné spojení. Souběh „v databázi“ je tedy doložený pro dvě transakce.
- **Souběh s pořadím (TC-04-70, 79, 80): zdržení přes zámek tabulky.** U těchto test casů záleží na tom, který požadavek dorazí k zápisu první (jinak by jeden směr kontroly mezery zůstal nezkoušený). Pořadí proto řídí test, bez opakování: test na spojení vlastníka otevře transakci a příkazem `LOCK TABLE bookings IN SHARE ROW EXCLUSIVE MODE` zablokuje zápisy do tabulky rezervací; čtení tím blokované nejsou, jen `INSERT` (dokumentace PostgreSQL, Explicit Locking, Context7: `ROW EXCLUSIVE` koliduje se `SHARE ROW EXCLUSIVE`, `SELECT` blokuje jen `ACCESS EXCLUSIVE`). Test odešle první požadavek a čeká (`expect.poll`), až je v `pg_locks` neudělený zámek `RowExclusiveLock` na `bookings` (první požadavek prošel zámkem zápisů i všemi kontrolami a čeká na `INSERT`; drží přitom zámek zápisů). Pak odešle druhý požadavek a čeká, až je v `pg_locks` neudělená žádost typu `advisory` (druhý požadavek čeká na zámek zápisů za prvním; klíč se tu nevyžaduje). Pak zámek tabulky uvolní (zruší transakci). První požadavek se uloží, druhý po získání zámku vidí jeho rezervaci a odmítne se kontrolou mezery. Když se druhý požadavek do fronty nezařadí, je to pád „aplikace nečeká na zámek zápisů“. Pořadí je tím dané, takže test u TC-04-70 a 80 vyžaduje, že vyhrál K1, a u TC-04-79, že vyhrál K2 (pořadí je z kódu, AK jen „právě jedna“).
- **Důkaz, že všech dvacet požadavků odešlo (TC-04-69).** `APIRequestContext` vrací až odpověď, proto dvacet kopií odešle pomocník nad `node:http` (hlavičky a tělo z `CapturedSubmission`, adresa `x-forwarded-for` testu), který u každého požadavku zaznamená, že byl celý zapsán do spojení (událost `finish`), a že odpověď ještě nedošla (událost `response`). Před uvolněním zámku test ověří: dvacet `finish`, nula `response`. Pak teprve zámek uvolní. „Odeslán“ tu znamená zapsán do spojení; že je server přijal, dokládají odpovědi po uvolnění.
- **Úklid při pádu.** Držení zámku, odeslání a čekání je v `try` s `finally`. `finally` (1) zruší transakci se zámkem (u řízeného pořadí i transakci se zámkem tabulky) a ukončí spojení, (2) počká na `Promise.allSettled` všech odeslaných požadavků, (3) počká (`expect.poll`), až v `pg_stat_activity` nemá žádné spojení role `massage_runtime` v této databázi stav `active` ani `idle in transaction`, a teprve (4) obnoví fixtury (hodiny serveru, pravidla, rozvrh, služby, rezervace). Jinak by požadavek, který ještě zapisuje, mohl po úklidu zapsat rezervaci ke službě, která už neexistuje, nebo za jiných hodin a pravidel, a rozbít další test.
- **Klient a adresa.** Každý test má vlastní adresu v `x-forwarded-for` (fixtura `extraHTTPHeaders`, `support/fixtures.ts:123-128`) a požadavky z Node posílají stejnou adresu jako zachycené odeslání (`support/replay.ts:29-40`). Limit 10 uložených rezervací za hodinu na adresu se u těchto test casů nedotkne (nejvíc uloží TC-04-68: vzorové uložení, kontrola služby „B“ a nejvýš dvě rezervace) a limit 2 budoucích rezervací na telefon také ne (každá rezervace má vlastní telefon).
- **Co dokazuje uložení a odmítnutí.** Databáze (tabulka `bookings` podle jedinečných jmen testu a podle začátku v čase testu), ne hláška klientovi. Rezervace, kterou odpověď označila za uloženou, je v databázi právě jednou s jménem a telefonem svého požadavku; rezervace, kterou odmítla, v databázi není. Počet rezervací „v čase“ se počítá funkcí `countOpenStartingAt` (nezrušené rezervace s daným začátkem). Záznam auditu `booking.created` s `entity_id` rezervace je z kódu (`api.ts:203-211`, akce `booking.created`), počet „jeden na uloženou rezervaci“ z L-1/AK1.
- **Úklid.** Všechny rezervace, blokace a služby zapsané testem se po testu uklidí fixturami (`testBookings`, `testBlocks`, `testServices`), i když test spadne. Pravidla a rozvrh vrací `testSettings`. Mimo `bookings` zůstává po souběhu: řádky `audit_log` (tabulka je jen pro přidávání), záznamy pro limit adresy v `booking_submissions` a spotřebované výzvy ALTCHA v `altcha_used_challenges` (i odmítnuté požadavky je spotřebují, `app_src/src/modules/protection/api.ts:69-77`). Test si zapamatuje `id` svých rezervací (i smazaných v průběhu), adresu testu a identifikátory výzev (`nonce`) a tyto řádky po sobě smaže jako vlastník (podle `entity_id`, adresy a identifikátorů, nikdy plošně). Databáze se navíc zakládá znovu při každém běhu (`docs/decisions.md`, Údržba soudců), takže zbytek po pádu přežije nejvýš do konce běhu.
- **Formuláře správy.** TK-04 žádný formulář správy nepoužívá (zápisy jdou přímo do databáze, odeslání jde z formuláře klienta). Pravidlo `useActionState` z `docs/decisions.md` (2026-12-12) se tu týká jen formuláře klienta: hlášku o výsledku test nečte, výsledek bere z odpovědi serverové akce (zachycené vzorem `submitAndWaitForReply`, `pages/booking-page.ts:230-237`) a z databáze.

### TC-04-61 až TC-04-66

- Přímé zápisy podle oddílu Společné. Rezervaci zruší `cancelByOwner` (`cancelled_by = 'owner'`); rovnou zrušenou rezervaci zapíše `insertOccupying` se stavem `cancelled`. Zrušení v TC-04-65 je příprava, ne zkoušené chování. Vstupní kontrola času před prvním zápisem (viz Sdílená tabulka); v TC-04-66 se vstupní kontrola týká jen nezrušených rezervací.

### TC-04-67 až TC-04-69

- Souběh bez pořadí (zdržení přes zámek zápisů). Zachycené odeslání vzniká v TC-04-68 na formuláři „U vás doma (přijedeme za vámi)“, takže má pole `address`.
- TC-04-68: kopie K1 má službu „A“ a místo `studio`/u klienta doma, K2 službu „B“ a místo u nás; `serviceId` a `location` se mění přes `withFields`. Kontrola překryvu nesmí záviset na místě ani na službě (`availability.ts:113-133`).
- TC-04-69: dvacet řešení se spočítá před odesláním (`docs/decisions.md`, ALTCHA v testech, asi 0,6 s na dvacet). Vzorové uložení i kontrola, že v tabulce není řádek se začátkem 10:00 dne D v žádném stavu, jsou před odesláním. Souběh je doložený pro dvě transakce na zámku; ostatních osmnáct požadavků je odeslaných (viz důkaz odeslání) a čeká na spojení. Porovnání vítěze: `id` jediného řádku se začátkem 10:00 se musí rovnat `id` jediného řádku z dvaceti jmen.

### TC-04-70, TC-04-79, TC-04-80

- Souběh s pořadím (zdržení přes zámek tabulky). Pauzy: zapsat `travelPause = 30`, `homePause = 0`. Zachycené odeslání vzniká na formuláři „U vás doma (přijedeme za vámi)“ (pole `address`). V TC-04-80 se zachycuje se službou „C“ a K2 mění `serviceId` na „A“ a `location` na u nás.
- Mezera: TC-04-70 a 79 jsou 0 minut (konec 10:00, začátek 10:00); TC-04-80 je 25 minut (konec 10:05, začátek 10:30). Kontrola mezery je v `availability.ts:117-124`.
- Vítěz je dán pořadím příchodu k zápisu (první požadavek). Test to ověřuje jako součást výsledku; pokud by vyhrál druhý, je to pád (kontrola mezery se nepoužila směrem, který test zkouší).

### TC-04-71, TC-04-72

- Souběh bez pořadí (zdržení přes zámek zápisů). Obě rezervace se uloží; odpovědi i řádky se ověřují pro oba požadavky.

### TC-04-73 až TC-04-75

- Přepnutí role a omezení podle oddílu Společné. V TC-04-73 se stavy R0 a R1 čtou zpět podle `id` (R0 `pending`, R1 `confirmed`). V TC-04-74 se vstupní kontrola času nedělá (zrušená rezervace se s `bookings_no_overlap` nepotkává). V TC-04-75 test po smazání potvrdí transakci, takže služba po sobě nezůstane; úklid fixtury snese už smazaný řádek.

### TC-04-76, TC-04-77

- Blokace zapisuje `support/blocks.ts` (jen `starts_at` a `ends_at`). Časy se zapisují v pražském čase; D−1 14:21 je den před D. TC-04-77 krok 5 (D 23:59 až D+1 0:00) projde; blokaci si test pamatuje podle `id` a po testu ji smaže.
- Tabulka `blocks` nemá omezení jedinečnosti, proto vstupní kontrola v TC-04-77 hledá blokace s přesně těmito časy; jinak `BLOKOVÁNO: v použitém čase je cizí blokace`.

### TC-04-78

- Kontrola kódu, ne automatizovaný test (vrstva `kód`); builder k ní nepíše test. Reviewer zapíše výsledek zvlášť podle kroků 1 až 5.
