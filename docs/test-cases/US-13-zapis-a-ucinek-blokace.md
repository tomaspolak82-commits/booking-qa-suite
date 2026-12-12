# Test casy: Blokování hodin a dnů, zápis a účinek blokace

Story: US-13

## Rozsah

- US-13/AK1
- US-13/AK2
- US-13/AK3
- US-13/AK4
- US-13/AK5
- US-13/AK6
- US-13/AK7
- US-13/AK8
- US-13/AK14

## Odloženo

- US-13/AK9: dávka `docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md` (TC-13-21, TC-13-22, TC-13-30 a TC-13-31; story má 14 AK a jedna dávka by měla přes 20 test casů, proto jsou dvě podle tématu)
- US-13/AK10: dávka `docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md` (TC-13-23, TC-13-24, TC-13-28, TC-13-29 a TC-13-34)
- US-13/AK11: dávka `docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md` (TC-13-25 a TC-13-33)
- US-13/AK12: dávka `docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md` (TC-13-26 a TC-13-33)
- US-13/AK13: dávka `docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md` (TC-13-27)

## Otázky pro zadavatele

Žádné.

## TC-13-01: Blokace 13:00–15:00 se uloží a klientům se čas v ní nenabídne

- **AK:** US-13/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D (první otevřený den od pozítří) nemá žádnou blokaci ani rezervaci. Služba A trvá 60 minut. Otevírací doba je 9:00–17:00, takže klient bez blokace vidí 15 časů (9:00, 9:30, … , 16:00).
- **Kroky:**
  1. Klient otevře nabídku dne D pro službu A (U nás) a podívá se na časy.
  2. Majitelka otevře správu blokací, zadá den D, od 13:00, do 15:00 a klikne na „Zablokovat“.
  3. Klient znovu načte nabídku dne D.
- **Očekávaný výsledek:** V kroku 1 klient vidí všech 15 časů. Po kroku 2 se ukáže „Uloženo.“ a v seznamu blokací je jedna blokace dne D 13:00–15:00. V kroku 3 klient vidí jen 9:00, 9:30, 10:00, 10:30, 11:00, 11:30, 12:00, 15:00, 15:30 a 16:00. Časy 12:30, 13:00, 13:30, 14:00 a 14:30 chybí, protože by masáž zasáhla do blokace. Čas 12:00 (končí přesně v 13:00) a 15:00 (začíná přesně v 15:00) se nabízejí, pauza kolem blokace se nevyžaduje.
- **Důkaz:** Databáze: jeden nový řádek blokace, začátek 13:00 a konec 15:00 pražského času dne D. Pohled majitelky: řádek v seznamu blokací. Pohled klienta: seznam časů se přesně rovná očekávanému.

## TC-13-02: Odeslání rezervace na zablokovaný čas neprojde, rezervace těsně před a za blokací ano

- **AK:** US-13/AK1
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako TC-13-01. Každé odeslání klienta má vlastní jméno a telefon. Klient má nabídku dne D otevřenou už před zápisem blokace.
- **Kroky:**
  1. Klient otevře nabídku dne D pro službu A (U nás) a vybere čas 13:30 (je v nabídce a je volný).
  2. Majitelka zablokuje den D od 13:00 do 15:00.
  3. Klient vyplní jméno a telefon a odešle rezervaci na 13:30.
  4. Klient znovu načte nabídku a odešle rezervaci na 14:00, který v nabídce už není (čas se do formuláře doplní ručně).
  5. Klient znovu načte nabídku a odešle rezervaci na 12:30 (masáž by končila v 13:30, tedy zasáhla do začátku blokace; čas doplněný ručně).
  6. Klient znovu načte nabídku a odešle rezervaci na 14:30 (masáž by začínala uvnitř blokace a končila v 15:30; čas doplněný ručně).
  7. Klient znovu načte nabídku, vybere 12:00 (končí přesně v 13:00) a odešle rezervaci.
  8. Klient znovu načte nabídku, vybere 15:00 (začíná přesně v 15:00) a odešle rezervaci.
- **Očekávaný výsledek:** Odeslání v krocích 3 až 6 neprojde: formulář ukáže hlášku „Tento čas si mezitím rezervoval někdo jiný. Vyberte prosím jiný čas.“ a nic se neuloží (AK1: odeslání na zablokovaný čas neprojde, ani s nabídkou otevřenou před blokací, ani s časem podvrženým, ani když masáž do blokace zasahuje jen částí). Odeslání v krocích 7 a 8 projde a rezervace čekají na potvrzení na 12:00 a na 15:00.
- **Důkaz:** Databáze: po krocích 3 až 6 žádná rezervace s jmény těchto odeslání, po krocích 7 a 8 rezervace ve stavu `pending` začínající 12:00 a 15:00 pražského času; v blokacích pořád jediná 13:00–15:00. Pohled klienta: po krocích 3 až 6 hláška o obsazeném čase.

## TC-13-03: Blokace s minutami mimo celé a půl hodiny se uloží přesně a vyřadí jen časy, do kterých zasahuje

- **AK:** US-13/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako TC-13-01. Úsek 12:55–13:05 přechází přes hranici mřížky 13:00, ale jeho minuty (55 a 05) leží mimo celé a půl hodiny.
- **Kroky:**
  1. Klient otevře nabídku dne D pro službu A (U nás) a podívá se na časy.
  2. Majitelka zablokuje den D od 12:55 do 13:05.
  3. Klient znovu načte nabídku dne D.
- **Očekávaný výsledek:** V kroku 1 klient vidí všech 15 časů. Po kroku 2 se ukáže „Uloženo.“ a blokace se uloží přesně s časy 12:55 a 13:05, bez zaokrouhlení na půlhodinu. V kroku 3 klient vidí jen 9:00, 9:30, 10:00, 10:30, 11:00, 11:30, 13:30, 14:00, 14:30, 15:00, 15:30 a 16:00. Časy 12:00, 12:30 a 13:00 chybí, protože masáž by zasáhla do blokace (12:00 končí v 13:00, tedy po začátku blokace 12:55). Časy 11:30 a 13:30 se nabízejí.
- **Důkaz:** Databáze: začátek 12:55 a konec 13:05 pražského času (ne 12:30, 13:00 ani 13:30). Pohled klienta: seznam časů před i po blokaci se přesně rovná očekávanému.

## TC-13-04: Čas mimo 5minutový krok se z formuláře neuloží, ani když prohlížeč kontrolu nehlídá

- **AK:** US-13/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D nemá žádnou blokaci.
- **Kroky:**
  1. Majitelka otevře správu blokací a zadá den D, od 13:03, do 15:00.
  2. Test vypne kontrolu formuláře v prohlížeči.
  3. Majitelka klikne na „Zablokovat“.
  4. Majitelka opraví „Od“ na 13:05 a klikne na „Zablokovat“ znovu.
- **Očekávaný výsledek:** V kroku 1 prohlížeč pole „Od“ označí jako neplatné (čas není na kroku 5 minut). V kroku 3 aplikace blokaci odmítne a ukáže hlášku „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“; nic se neuloží (AK2). V kroku 4 se tatáž blokace s časem 13:05 uloží, takže příčinou odmítnutí byl jen čas 13:03.
- **Důkaz:** Databáze: po kroku 3 žádná nová blokace a stejný počet auditních záznamů „Blokace přidána“; po kroku 4 jeden řádek 13:05–15:00 a počet vyšší o jedna. Pohled majitelky: hláška po kroku 3, „Uloženo.“ po kroku 4.

## TC-13-05: Server odmítne každý čas mimo 5minutový krok i prázdný čas a nic nezapíše

- **AK:** US-13/AK2
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Dny D a D2 (další otevřený den po D) nemají žádnou blokaci.
- **Kroky:**
  1. Majitelka zablokuje den D2 od 13:05 do 15:00 (příprava); blokace se hned odstraní.
  2. Test pošle stejný požadavek formuláře ještě pětkrát se dnem D a s těmito časy: (a) od 13:03 do 15:00, (b) od 13:00 do 15:03, (c) od 13:07 do 15:00, (d) prázdné „od“ a do 15:00, (e) od 13:00 a prázdné „do“.
  3. Test pošle stejný požadavek se dnem D od 13:05 do 15:00 (kontrolní).
- **Očekávaný výsledek:** Požadavky (a) až (e) aplikace odmítne jako neplatné a nic se neuloží (AK2: čas, který není na 5minutovém kroku, a prázdný čas se neuloží). Kontrolní požadavek projde a uloží blokaci 13:05–15:00, takže odmítnutí mělo příčinu jen v čase.
- **Důkaz:** Databáze: po (a) až (e) žádná nová blokace a počet auditních záznamů „Blokace přidána“ beze změny; po kontrolním požadavku jeden řádek 13:05–15:00 a počet vyšší o jedna.

## TC-13-06: Blokace celého dne zruší nabídku celého dne a nepřeteče do jiných dnů

- **AK:** US-13/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Dny D a D2 (další otevřený den po D) nemají žádnou blokaci ani rezervaci. Služba A trvá 60 minut.
- **Kroky:**
  1. Klient otevře nabídku dne D pro službu A (U nás) a podívá se na časy.
  2. Majitelka zadá den D, zaškrtne „Celý den“ (časy nevyplňuje) a klikne na „Zablokovat“.
  3. Klient znovu načte nabídku dne D.
  4. Klient načte nabídku dne D2.
- **Očekávaný výsledek:** V kroku 1 klient vidí všech 15 časů. Po kroku 2 se ukáže „Uloženo.“ a v seznamu blokací je blokace dne D s textem „celý den“ (ne „00:00–00:00“). V kroku 3 klient nevidí žádný čas a stránka říká „V tento den není volný termín.“. V kroku 4 klient vidí všech 15 časů: blokace nezasáhla další otevřený den.
- **Důkaz:** Databáze: jeden nový řádek blokace od půlnoci dne D do půlnoci dne po D (24 hodin). Pohled majitelky: řádek „celý den“. Pohled klienta: den D bez časů s větou o volném termínu, den D2 s 15 časy.

## TC-13-07: Blokace celého dne v den jarní změny času (23 hodin) pokryje celý den a nepřeteče do dalšího

- **AK:** US-13/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den Y je nejbližší budoucí poslední neděle v březnu (v noci se hodiny posunou ze 2:00 na 3:00, den má 23 hodin). Neděle Y a pondělí Y+1 jsou otevřené celý den (00:00–24:00); služba A trvá 60 minut. V obou dnech není žádná blokace ani rezervace.
- **Kroky:**
  1. Klient otevře nabídku dne Y pro službu A (U nás) a podívá se na časy.
  2. Majitelka zablokuje celý den Y.
  3. Klient znovu načte nabídku dne Y.
  4. Klient načte nabídku dne Y+1.
- **Očekávaný výsledek:** V kroku 1 klient vidí právě 45 časů: 00:00, 00:30, 01:00, 01:30 a 03:00 až 23:00 po půlhodinách; 02:00 a 02:30 chybí, protože se v ten den přeskakují. Po kroku 2 se ukáže „Uloženo.“ a v seznamu je blokace „celý den“. V kroku 3 klient nevidí žádný čas a stránka říká „V tento den není volný termín.“ (AK3: blokace pokryje celý pražský den, i když má 23 hodin). V kroku 4 klient vidí právě 47 časů, 00:00 až 23:00 po půlhodinách, včetně 00:00 a 00:30: blokace nezasáhla do pondělí.
- **Důkaz:** Databáze: jeden nový řádek, rozdíl konce a začátku je přesně 23 hodin a konec je půlnoc začátku dne Y+1. Pohled klienta: nabídka dne Y před blokací se rovná 45 očekávaným časům, po blokaci je prázdná s větou o volném termínu, nabídka dne Y+1 se rovná 47 očekávaným časům.

## TC-13-08: Blokace celého dne v den podzimní změny času (25 hodin) pokryje i poslední hodinu dne

- **AK:** US-13/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den Y je nejbližší budoucí poslední neděle v říjnu (v noci se hodiny vrátí ze 3:00 na 2:00, den má 25 hodin). Neděle Y je otevřená celý den (00:00–24:00); služba A trvá 60 minut. V den Y není žádná blokace ani rezervace.
- **Kroky:**
  1. Klient otevře nabídku dne Y pro službu A (U nás) a podívá se na časy.
  2. Majitelka zablokuje celý den Y.
  3. Klient znovu načte nabídku dne Y.
- **Očekávaný výsledek:** V kroku 1 klient vidí právě 45 časů: 00:00, 00:30, 01:00, 01:30 a 03:00 až 23:00 po půlhodinách; 02:00 a 02:30 chybí, protože se v ten den opakují. Po kroku 2 se ukáže „Uloženo.“ a v seznamu je blokace „celý den“. V kroku 3 klient nevidí žádný čas, ani 23:00 v poslední hodině dne, a stránka říká „V tento den není volný termín.“ (AK3: blokace pokryje celý pražský den, i když má 25 hodin).
- **Důkaz:** Databáze: jeden nový řádek, rozdíl konce a začátku je přesně 25 hodin a konec je půlnoc začátku dne po Y. Pohled klienta: nabídka před blokací se rovná 45 očekávaným časům, po blokaci je prázdná s větou o volném termínu.

## TC-13-09: Po odstranění blokace se čas znovu nabízí a projde odeslání

- **AK:** US-13/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako TC-13-01. Klient má jedinečné jméno a telefon.
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00.
  2. Klient otevře nabídku dne D pro službu A (U nás) a podívá se na časy.
  3. Majitelka v seznamu blokací klikne u blokace na „Odstranit“.
  4. Klient znovu načte nabídku dne D, vybere 13:00, vyplní jméno a telefon a odešle rezervaci.
- **Očekávaný výsledek:** V kroku 2 chybí časy 12:30 až 14:30. Po kroku 3 blokace ze seznamu zmizí. V kroku 4 klient vidí všech 15 časů (AK4: čas se znovu nabízí) a odeslání na 13:00 projde; rezervace čeká na potvrzení.
- **Důkaz:** Databáze: po kroku 3 žádná blokace dne D; po kroku 4 rezervace ve stavu `pending` začínající 13:00 pražského času. Pohled majitelky: blokace není v seznamu. Pohled klienta: nabídka po odstranění se rovná 15 očekávaným časům.

## TC-13-10: Druhé odstranění téže blokace skončí chybou, nic dalšího se neodstraní a audit se nezdvojí

- **AK:** US-13/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako TC-13-01. Majitelka zapíše přes formulář dvě blokace dne D: X od 13:00 do 15:00 a Y od 9:00 do 10:00.
- **Kroky:**
  1. Majitelka otevře správu blokací ve dvou oknech (A a B) téže session; v obou je vidět blokace X i Y.
  2. V okně A majitelka klikne u blokace X na „Odstranit“.
  3. V okně B (starý seznam, blokace X je v něm pořád) majitelka klikne u blokace X na „Odstranit“.
- **Očekávaný výsledek:** Krok 2 blokaci X odstraní. Krok 3 skončí chybou (blokace už neexistuje) a nic se nezmění. Po kroku 3 už okno B blokaci X nezobrazuje a blokace Y v něm zůstane. V databázi zůstane blokace Y 9:00–10:00; chybné odstranění nezasáhlo cizí blokaci.
- **Důkaz:** Databáze: blokace X neexistuje, blokace Y existuje beze změny. Audit: pro X právě jeden záznam „Blokace přidána“ a právě jeden „Blokace odstraněna“, pro Y jeden „Blokace přidána“ a žádný „Blokace odstraněna“.

## TC-13-11: Překrývající se blokace: po odstranění první zůstane čas druhé blokován, po odstranění obou ne

- **AK:** US-13/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako TC-13-01. Blokace B1 je 13:00–15:00 a B2 14:00–16:00 (obě dne D, obě zapíše majitelka přes formulář).
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00 (B1) a pak od 14:00 do 16:00 (B2).
  2. Klient otevře nabídku dne D pro službu A (U nás) a podívá se na časy.
  3. Majitelka odstraní B1.
  4. Klient znovu načte nabídku dne D.
  5. Majitelka odstraní B2.
  6. Klient znovu načte nabídku dne D.
- **Očekávaný výsledek:** V kroku 2 klient vidí jen 9:00, 9:30, 10:00, 10:30, 11:00, 11:30, 12:00 a 16:00. V kroku 4 zůstala jen B2 14:00–16:00: klient vidí 9:00, 9:30, 10:00, 10:30, 11:00, 11:30, 12:00, 12:30, 13:00 a 16:00; časy 13:30 až 15:30 chybí (AK5: čas druhé blokace zůstane nenabízený). V kroku 6 klient vidí všech 15 časů.
- **Důkaz:** Databáze: po kroku 3 jediná blokace 14:00–16:00, po kroku 5 žádná. Pohled klienta: seznamy časů po krocích 2, 4 a 6 se přesně rovnají očekávaným.

## TC-13-12: Překrývající se blokace: po odstranění druhé zůstane čas první blokován

- **AK:** US-13/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako TC-13-11 (B1 13:00–15:00, B2 14:00–16:00), jen se odstraňují v opačném pořadí.
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00 (B1) a pak od 14:00 do 16:00 (B2).
  2. Majitelka odstraní B2.
  3. Klient otevře nabídku dne D pro službu A (U nás) a podívá se na časy.
  4. Majitelka odstraní B1.
  5. Klient znovu načte nabídku dne D.
- **Očekávaný výsledek:** V kroku 3 zůstala jen B1 13:00–15:00: klient vidí 9:00, 9:30, 10:00, 10:30, 11:00, 11:30, 12:00, 15:00, 15:30 a 16:00; časy 12:30 až 14:30 chybí a časy 15:00 a 15:30, které dřív kryla B2, se nabízejí. V kroku 5 klient vidí všech 15 časů.
- **Důkaz:** Databáze: po kroku 2 jediná blokace 13:00–15:00, po kroku 4 žádná. Pohled klienta: seznamy časů po krocích 3 a 5 se přesně rovnají očekávaným.

## TC-13-13: Vytvoření i odstranění blokace se zapíše do auditního logu

- **AK:** US-13/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako TC-13-01.
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00.
  2. Majitelka otevře auditní log, zvolí typ „Blokace přidána“, klikne na „Zobrazit“ a podívá se na první řádek.
  3. Majitelka blokaci odstraní.
  4. Majitelka v auditním logu zvolí typ „Blokace odstraněna“, klikne na „Zobrazit“ a podívá se na první řádek.
- **Očekávaný výsledek:** Po kroku 1 je v auditu právě jeden záznam o přidání této blokace, kdo: majitelka, s začátkem 13:00 a koncem 15:00 dne D, a žádný záznam o odstranění. První řádek v kroku 2 je „Blokace přidána“, majitelka, se začátkem dne D 13:00 a koncem 15:00. Po kroku 3 přibude právě jeden záznam o odstranění téže blokace, majitelka, s původním začátkem a koncem. První řádek v kroku 4 je „Blokace odstraněna“, majitelka, se stejným začátkem a koncem (AK6: obě akce se zapíšou).
- **Důkaz:** Databáze: záznamy auditu podle ID blokace (akce, kdo, hodnoty před a po), počet záznamů „Blokace přidána“ i „Blokace odstraněna“ se zvýšil přesně o jedna. Pohled majitelky: první řádky výpisu auditu.

## TC-13-14: Blokace s koncem před začátkem nebo se stejným koncem se neuloží, o 5 minut delší ano

- **AK:** US-13/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D nemá žádnou blokaci. Oba časy jsou na 5minutovém kroku, takže je prohlížeč pustí.
- **Kroky:**
  1. Majitelka zadá den D, od 15:00, do 13:00 a klikne na „Zablokovat“.
  2. Majitelka změní „Od“ na 13:00 a „Do“ na 13:00 a klikne na „Zablokovat“ znovu.
  3. Majitelka změní „Do“ na 13:05 a klikne na „Zablokovat“ znovu.
- **Očekávaný výsledek:** Kroky 1 a 2 skončí hláškou „Blokace musí končit později, než začíná.“ a nic se neuloží (AK7). Krok 3 blokaci 13:00–13:05 uloží (konec o 5 minut později, nejmenší krok), takže příčinou odmítnutí byl jen konec.
- **Důkaz:** Databáze: po krocích 1 a 2 žádná nová blokace a počet auditních záznamů „Blokace přidána“ beze změny; po kroku 3 jeden řádek 13:00–13:05 a počet vyšší o jedna.

## TC-13-15: Blokace, která se překrývá s jinou blokací, se uloží

- **AK:** US-13/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako TC-13-01.
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00.
  2. Majitelka zablokuje den D od 14:00 do 16:00 (překryv 14:00–15:00).
- **Očekávaný výsledek:** Obě odeslání ukážou „Uloženo.“, bez upozornění a bez chyby. V databázi jsou dvě blokace, 13:00–15:00 a 14:00–16:00, a v seznamu majitelky dva řádky (AK8).
- **Důkaz:** Databáze: dva nové řádky blokací dne D s uvedenými časy. Pohled majitelky: dva řádky v seznamu.

## TC-13-16: Shodná, vnořená a navazující blokace se uloží také

- **AK:** US-13/AK8
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako TC-13-01.
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00.
  2. Majitelka zablokuje den D od 13:00 do 15:00 podruhé (shodný rozsah).
  3. Majitelka zablokuje den D od 13:30 do 14:30 (celá uvnitř první).
  4. Majitelka zablokuje den D od 15:00 do 16:00 (začíná přesně tam, kde první končí).
- **Očekávaný výsledek:** Všechna čtyři odeslání ukážou „Uloženo.“. V databázi jsou čtyři blokace: dvakrát 13:00–15:00, 13:30–14:30 a 15:00–16:00 (AK8).
- **Důkaz:** Databáze: čtyři nové řádky blokací dne D s uvedenými časy.

## TC-13-17: Blokace dne a úseku v minulosti se uloží

- **AK:** US-13/AK14
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Hodiny serveru jsou na dnešek 12:00. Předevčírem, včera a dnes v hodinách 10:00–11:00 není žádná blokace ani rezervace. Aplikace datum blokace nekontroluje (`kód`); uloženou minulou blokaci majitelka v seznamu nenajde (nález v `docs/decisions.md`), proto se čte jen databáze.
- **Kroky:**
  1. Majitelka zablokuje celý včerejší den.
  2. Majitelka zablokuje dnešek od 10:00 do 11:00 (před hodinami serveru 12:00).
  3. Majitelka zablokuje předevčírem od 10:00 do 11:00 (úsek s minulým datem).
- **Očekávaný výsledek:** Všechna tři odeslání ukážou „Uloženo.“ (AK14: blokace dne i úseku v minulosti se uloží). V databázi je včerejší blokace od půlnoci do půlnoci, dnešní 10:00–11:00 a předvčerejší 10:00–11:00.
- **Důkaz:** Databáze: tři nové řádky blokací s uvedenými časy (půlnoc až půlnoc u včerejška podle výpočtu PostgreSQL); u každé jeden záznam „Blokace přidána“ v auditu.

## TC-13-18: Blokace přes půlnoc v témže dni se neuloží

- **AK:** US-13/AK7
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Dny D a D2 (další otevřený den po D) nemají žádnou blokaci. Kód (štítek `kód`, spec o půlnoci mlčí, AK7 říká jen „konec před začátkem“): „do“ 00:00 se bere jako půlnoc na začátku téhož dne, tedy před začátkem 23:55; hodnotu „24:00“ aplikace jako čas nepřijme.
- **Kroky:**
  1. Majitelka zablokuje den D2 od 13:05 do 15:00 (příprava); blokace se hned odstraní.
  2. Majitelka zadá den D, od 23:55, do 00:00 (prohlížeč obě hodnoty pustí) a klikne na „Zablokovat“.
  3. Test pošle stejný požadavek formuláře mimo prohlížeč se dnem D, od 23:55 a do 24:00.
  4. Test pošle stejný požadavek se dnem D, od 23:50 a do 24:00.
  5. Test pošle stejný požadavek se dnem D, od 23:50 a do 23:55 (kontrolní).
- **Očekávaný výsledek:** Krok 2 skončí hláškou „Blokace musí končit později, než začíná.“ a nic se neuloží (AK7). Kroky 3 a 4 aplikace odmítne jako neplatný vstup a nic se neuloží; obě odmítnutí nesou stejnou hodnotu „24:00“ a liší se jen začátkem, takže příčinou je hodnota 24:00. Kontrolní krok 5 projde a uloží blokaci 23:50–23:55.
- **Důkaz:** Databáze: po krocích 2 až 4 žádná nová blokace a počet auditních záznamů „Blokace přidána“ beze změny; po kroku 5 jediný nový řádek 23:50–23:55 pražského času dne D a počet vyšší o jedna.

## TC-13-19: Časová blokace přes jarní změnu času se uloží se skutečnou délkou, neexistující čas se odmítne

- **AK:** US-13/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den Y je nejbližší budoucí poslední neděle v březnu (od 2:00 do 3:00 se čas přeskakuje). V den Y není žádná blokace. Odmítnutí neexistujícího času je z kódu (štítek `kód`): spec o blokaci s takovým časem mlčí, AK1 jen říká „úsek dne“ a AK3 pokrytí celého dne. Tento test case ověřuje, že časy zadané majitelkou se počítají v pražském čase.
- **Kroky:**
  1. Majitelka zablokuje den Y od 1:30 do 3:30.
  2. Majitelka zablokuje den Y od 2:05 do 3:30.
  3. Majitelka zablokuje den Y od 1:30 do 2:05.
  4. Majitelka zablokuje den Y od 3:00 do 2:05 (obrácené pořadí).
  5. Majitelka zablokuje den Y od 2:03 do 3:30.
- **Očekávaný výsledek:** Krok 1 se uloží a blokace trvá skutečných 60 minut (mezi 1:30 a 3:30 se jedna hodina přeskočí). Kroky 2, 3 a 4 se neuloží a ukážou hlášku „Tento čas v den změny času v Praze neexistuje nebo nastane dvakrát. Vyberte prosím jiný.“; v kroku 4 je to tato hláška, ne hláška o konci před začátkem. Krok 5 se neuloží a ukáže hlášku o hodnotě mimo povolený rozsah (čas 2:03 není na 5minutovém kroku).
- **Důkaz:** Databáze: po kroku 1 jeden řádek, rozdíl konce a začátku je podle výpočtu PostgreSQL přesně 1 hodina; po krocích 2 až 5 žádný další řádek a počet auditních záznamů „Blokace přidána“ vyšší jen o jedna.

## TC-13-20: Časová blokace přes podzimní změnu času se uloží se skutečnou délkou, opakovaný čas se odmítne

- **AK:** US-13/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den Y je nejbližší budoucí poslední neděle v říjnu (od 2:00 do 3:00 se čas opakuje). V den Y není žádná blokace. Odmítnutí opakovaného času je z kódu (štítek `kód`), jako v TC-13-19.
- **Kroky:**
  1. Majitelka zablokuje den Y od 1:30 do 3:30.
  2. Majitelka zablokuje den Y od 2:05 do 3:30.
  3. Majitelka zablokuje den Y od 1:30 do 2:05.
  4. Majitelka zablokuje den Y od 3:00 do 2:05 (obrácené pořadí).
  5. Majitelka zablokuje den Y od 2:03 do 3:30.
- **Očekávaný výsledek:** Krok 1 se uloží a blokace trvá skutečných 180 minut (mezi 1:30 a 3:30 se jedna hodina opakuje). Kroky 2, 3 a 4 se neuloží a ukážou hlášku „Tento čas v den změny času v Praze neexistuje nebo nastane dvakrát. Vyberte prosím jiný.“. Krok 5 se neuloží a ukáže hlášku o hodnotě mimo povolený rozsah.
- **Důkaz:** Databáze: po kroku 1 jeden řádek, rozdíl konce a začátku je podle výpočtu PostgreSQL přesně 3 hodiny; po krocích 2 až 5 žádný další řádek a počet auditních záznamů „Blokace přidána“ vyšší jen o jedna.

## TC-13-32: Hranice blokace platí i u masáže u klienta doma s pauzou na přesun

- **AK:** US-13/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako TC-13-01. Pauza na přesun je nastavená na 30 minut. Klient má jedinečné jméno, telefon a platnou adresu. Spec R-02/AK7: kolem blokace se pauza nevyžaduje.
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00.
  2. Klient otevře nabídku dne D pro službu A, místo „U vás doma (přijedeme za vámi)“, a podívá se na časy.
  3. Klient vybere 12:00 (končí přesně v 13:00), vyplní jméno, telefon a adresu a odešle rezervaci.
  4. Klient znovu načte nabídku („U vás doma (přijedeme za vámi)“), vybere 15:00 (začíná přesně v 15:00), vyplní jméno, telefon a adresu a odešle rezervaci.
- **Očekávaný výsledek:** V kroku 2 klient vidí 9:00, 9:30, 10:00, 10:30, 11:00, 11:30, 12:00, 15:00, 15:30 a 16:00; pauza na přesun se k blokaci nepřičítá, takže se nabízí 12:00 i 15:00. Odeslání v krocích 3 a 4 projdou a rezervace čekají na potvrzení na 12:00 a 15:00.
- **Důkaz:** Databáze: dvě rezervace ve stavu `pending` začínající 12:00 a 15:00 pražského času, místo „u klienta doma“. Pohled klienta: seznam časů se přesně rovná očekávanému.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Navazující dávky.** Dávka navazuje na `docs/test-cases/US-08-prihlaseni-majitelky.md` (jak se pozná viditelná správa a přihlašovací formulář), `docs/test-cases/TK-02-opravneni-spravy.md` (vlastní session majitelky, kopie požadavků správy) a `docs/test-cases/US-02-nabidka-a-obsazenost.md` (jak se čte nabídka klienta a co dokazuje odmítnutí odeslání). Tady se ověřuje, co dělá majitelka: zápis a odstranění blokace, rozsah, audit. Že blokace obsazuje čas při tvorbě rezervace, ověřuje US-02 (blokace zapsaná přímo do databáze); tady je blokace zapsaná majitelkou a klientova strana se čte jen proto, aby bylo vidět účinek zápisu.
- **Majitelka.** Přihlášení ověřuje US-08. Tady si test vyrobí vlastní platnou session (řádek v `sessions`, cookie vložená do kontextu přes `context.addCookies`) podle oddílu „Session a cookie“ v TK-02, takže nezávisí na heslu ani na tom, zda Chromium uloží cookie `Secure` z `http://127.0.0.1`. Po vložení cookie test ověří, že `context.cookies()` cookie obsahuje a že řádek `sessions` je platný podle databázového `now()`. Když cookie v kontextu chybí (prohlížeč ji neuložil), je výsledek `BLOKOVÁNO`. Když cookie je, session je platná a správa přesto ukáže přihlašovací formulář, je to pád testu (aplikace platnou session nepřijala), ne `BLOKOVÁNO`. Klient je druhý kontext prohlížeče bez cookie, s vlastní adresou v `x-forwarded-for`.
- **Hodiny serveru.** Každý test nastaví fixturou `serverClock` hodiny na dnešek 12:00 pražského času (dnešek = pražský den v okamžiku začátku testu), aby výsledek nezávisel na půlnoci; výjimky jsou TC-13-07 a TC-13-08. Hodiny se nastaví před otevřením stránky klienta i majitelky (obě čtou `new Date()` serveru) a po testu se vrátí.
- **Den D a nastavení.** Den D je první den od pozítří (z dne hodin serveru), který je podle výchozího rozvrhu otevřený 9:00–17:00 (pondělí až pátek, `app_src/migrations/0004_settings.sql`, štítek `kód`); D2 je další otevřený den po D. Test rozvrh dne ověří (`testSettings.requireOpeningHours`), při rozdílu je výsledek `BLOKOVÁNO`. Pravidla zapíše `testSettings.useRules` s výchozími hodnotami (interval 30 minut, pauza na přesun 30, pauza u nás 0, uzávěrka 18, nejzazší termín 90 dní). Služba A je aktivní, jedinečně pojmenovaná, 60 minut; klient vybírá místo „U nás“, kde není řečeno jinak. Nabídka dne D bez blokace má právě 15 časů: 09:00, 09:30, … , 16:00 (mřížka po 30 minutách od otevření, služba musí skončit do 17:00).
- **Výchozí stav a úklid.** Před testem nesmí v tabulce `blocks` žádný řádek zasahovat do dnů testu (D, D2 a v TC-13-17 předevčírem, včera a dnes), jinak je výsledek `BLOKOVÁNO` (test cizí řádky nemaže). Totéž platí pro rezervace: každé uložení blokace čte všechny nezrušené rezervace v jejím rozsahu (`app_src/src/modules/bookings/api.ts:505`, `db/repository.ts:39`), takže před testem nesmí v `bookings` v těchto dnech být žádná nezrušená rezervace, kterou si test nepřipravil; jinak je výsledek `BLOKOVÁNO` (cizí rezervace by místo uložení vrátila dotaz na potvrzení). Před každou akcí majitelky test zaznamená ID všech řádků `blocks` a po ní dohledá nová ID v celé tabulce, ne jen v očekávaném dni (jediný worker a databáze `booking_qa_test` patří jen této sadě, takže nový řádek je vždy jeho; chybně uložená blokace v jiném dni se tak neztratí). Po testu smaže řádky podle zaznamenaných nových ID, i když test spadl. Rezervace klienta se uklízejí podle jedinečného jména jako v US-02.
- **Formulář blokace.** Stránka `/sprava/blokace` má pole „Den“, zaškrtávátko „Celý den“, pole „Od (po 5 minutách)“ a „Do (po 5 minutách)“ (`type="time"`, `step=300`, `app_src/src/app/sprava/blokace/blocks-forms.tsx:36,40`), tlačítko „Zablokovat“ a seznam „Naplánované blokace“, v něm řádek `data-testid="block-row"` s tlačítkem „Odstranit“ (přístupný název „Odstranit: <popisek blokace>“, `blocks-forms.tsx:62`). Po uložení stojí ve formuláři prvek s rolí `status` s textem „Uloženo.“ (`app_src/src/texts/cs.ts:245`, štítek `kód`: spec znění nepředepisuje).
- **Každé kliknutí, které odesílá formulář, dokládá vlastní odpověď serveru (rozhodnutí 2026-12-12, `docs/decisions.md`, „Pravidlo pro všechny formuláře správy“).** Formuláře používají `useActionState` (`blocks-forms.tsx:14`), takže hláška `status` nebo `alert` z minulého odeslání zůstává ve stránce, dokud nedojde nová odpověď. Test proto před každým kliknutím (na „Zablokovat“, „Odstranit“ i „Odeslat rezervaci“ klienta) zaregistruje čekání na odpověď serverové akce právě tohoto odeslání (POST s hlavičkou `next-action`, u majitelky na `/sprava/blokace`; vzor `submitAndWaitForReply` v `pages/booking-page.ts`), spáruje ji s požadavkem tohoto kliknutí, ověří HTTP 200 a hlášku na stránce i databázi čte až po ní. Hláška z předchozího odeslání ani stav databáze kliknutí samy nedokládají. Podle těla je výsledek: u klienta `"status":"saved"` nebo `"status":"error"` s kódem (`savedMarkers`, `refusedMarkers` v `support/replay.ts`), u majitelky `"status":"saved"`, `"status":"error"` s `"code":"…"` nebo `"status":"confirm"`. Stav `saved` nenese žádná další pole; `confirm` nese `fingerprint`, `affected` a `values`, `error` nese `code` a `values`. Tvar těla se ověří na prvním odeslání testu; když tělo nenese žádný ze stavů `saved`, `confirm` ani `error` (tvar nejde rozpoznat), je výsledek `BLOKOVÁNO`. Tělo se stavem `idle` nebo stavem `error` s jiným kódem, než test case očekává (např. `UNEXPECTED` z `admin-actions.ts:79-83`, `INVALID_INPUT` u platného zadání, `NOT_LOGGED_IN`), je pád testu, ne `BLOKOVÁNO`. Odpověď, která není HTTP 200, je pád testu. Hledané značky jsou jen z ASCII (tělo čtené z prohlížeče má zkomolenou diakritiku, `docs/decisions.md`, „Odpověď serverové akce čtená z prohlížeče“). Když se hláška i kód dvou po sobě jdoucích odeslání shodují, v DOM se nic nezmění; test proto čeká jen na odpověď serveru, ne na změnu stránky.
- **Co dokazuje uložení nebo neuložení blokace.** Řádek v tabulce `blocks` (`starts_at`, `ends_at`), čtený jako pražský čas (`TestBlocks.onDay`), a řádek v seznamu majitelky. Hláška „Uloženo.“ sama nestačí. Očekávané okamžiky pro kontrolu délky si test nechá spočítat PostgreSQL (`… at time zone 'Europe/Prague'`), ne aplikací.
- **Co dokazuje, že se čas klientům nenabídne.** Klient otevře úvodní stránku, zvolí místo a službu A a den a klikne na „Zobrazit volné časy“; test porovná celý seznam voleb ve skupině „Čas“ s očekávaným seznamem, který píše test z pravidel (mřížka, služba do 17:00, překryv po konec blokace bez pauzy, `app_src/src/modules/bookings/domain/availability.ts:69-70,113`), ne z aplikace. Kontrolní nabídka před zápisem blokace dokazuje, že chybějící časy zmizely kvůli blokaci.
- **Co dokazuje odmítnutí odeslání klientem.** Jako v US-02: prvek s rolí `alert` s celým textem hlášky `SLOT_TAKEN` (`errorAlertText` z `data/`, `app_src/src/texts/cs.ts:440`, štítek `kód`: spec znění nepředepisuje; věcná nepřesnost hlášky u blokace je v `docs/decisions.md`, „Nálezy z kódu“), žádné potvrzení a v `bookings` žádný řádek s jedinečným jménem odeslání. Každé odeslání klienta po novém načtení nabídky má nový `formToken` (`booking-section.tsx:95`, `randomUUID()`) a čerstvé řešení ALTCHA ze skutečného widgetu; server spotřebuje řešení už při odmítnutí, proto si klient po každém odmítnutí načte nabídku znovu („Zobrazit volné časy“), a odeslání se stejným tokenem, které by server vrátilo jako už uložené (`api.ts:175-176`), se tak nepoužije. Každé odmítnutí má protějšek, který projde.
- **Audit.** Tabulka `audit_log` se po testech neuklízí, proto se čte podle `entity_id` blokace (ID řádku v `blocks`, jedinečné) a globální počty akcí `block.created` a `block.removed` se porovnávají jako rozdíl před a po (běží jediný worker). Kde test case říká „nulový přírůstek“, počítadlo dokazatelně funguje: v témž testu je přípravný nebo kontrolní zápis, po kterém je počet vyšší o jedna.
- **Co sada zatím nemá (jen pojmenování pro buildera).** Fixtura `testOwner` (session podle TK-02); page object blokací (formulář, seznam, tlačítko „Odstranit“ podle popisku, `status` a `alert`); v `TestBlocks` zaznamenání ID všech blokací před akcí, dohledání přírůstku (nových ID) v celé tabulce, úklid podle těchto ID a kontrola „žádná blokace ve dnech testu“; v `TestAudit` čtení řádků podle `entity_id` a počtu akcí `block.created` a `block.removed`; čtení odpovědi serverové akce odeslání formuláře majitelky a zachycení tohoto požadavku pro kopie (`CapturedSubmission` už umí vyměnit pole `date`, `from`, `to`); výpočet nejbližší budoucí poslední neděle v březnu a v říjnu (`support/dates.ts`, plánovaný pro US-03 a US-04, nesmí vzniknout dvakrát); druhý kontext prohlížeče pro klienta a druhá stránka majitelky v téže session.

### TC-13-01

- Odpověď serveru kroku 2: `saved`. Seznam voleb ve skupině „Čas“ před i po zápisu se porovná celý.

### TC-13-02

- Kroky 3 až 6 mají každé vlastní POST a odpověď: HTTP 200 a `"status":"error"` s kódem `SLOT_TAKEN`; kroky 7 a 8 `"status":"saved"`. Čekání na odpověď se zaregistruje před kliknutím na „Odeslat rezervaci“ a spáruje s požadavkem tohoto kliknutí (viz Společné); poslední kontrola se čte z požadavku téže dvojice.
- Podvržené časy 14:00, 12:30 a 14:30: do skupiny „Čas“ se doplní přepínač s danou hodnotou (jako v US-02) a vybere se. Test z požadavku tohoto kliknutí přečte pole s časem a ověří, že skutečně nese podvrženou hodnotu (jinak je to pád testu, příprava nezabrala); odpověď je tatáž dvojice požadavku a odpovědi, ne nově registrované čekání po kliknutí (rychlá odpověď by se mohla zmeškat).
- Po každém odeslání test načte z `bookings` rezervace podle jména klienta toho odeslání. Pořadí kroků 4 až 6 před kroky 7 a 8 je záměrné: po uložení rezervace 12:00 by byl čas 12:30 obsazený i bez blokace.

### TC-13-03

- Zaokrouhlení blokace na půlhodinu směrem dovnitř (13:00–13:00 nebo 13:00–13:30) by dalo jiný seznam časů; zaokrouhlení ven na 12:30–13:30 by dalo stejné tři vyřazené časy, to chytí jen řádek v `blocks` (začátek 12:55, konec 13:05). Kontrolní nabídka před zápisem dokládá, že tři časy zmizely kvůli blokaci.

### TC-13-04

- Krok 1: test přečte `validity.stepMismatch` pole „Od“ a platnost formuláře. Krok 2: `form.noValidate = true` (mění se jen stránka v prohlížeči testu, ne aplikace). Odpověď kroku 3: HTTP 200, `error`, `INVALID_INPUT`; text `alert` je „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ (`app_src/src/texts/cs.ts:378`, štítek `kód`). Krok 4: odpověď `saved`. Počet `block.created` v `audit_log` se zapíše před testem.

### TC-13-05

- Kód: server kontroluje čas regulárním výrazem na minuty `00` až `55` po pěti (`app_src/src/modules/bookings/contracts.ts:96-100`) a odmítne ho kódem `INVALID_INPUT` (`api.ts:497-498`). Zadání je z výpisu z kódu, spec jen říká, že blokace se neuloží.
- Krok 1: test zachytí požadavek tohoto odeslání (adresa, `next-action`, `content-type`, `origin`, `cookie`, tělo), ověří odpověď `saved`, smaže vzniklou blokaci dne D2 a teprve potom zapíše počet `block.created` (základ pro nulový přírůstek se měří až po přípravném úspěšném zápisu, který počítadlo dokazatelně zvýšil o jedna; počet před přípravou se zapíše také, aby bylo vidět, že přípravný zápis zvýšil o jedna).
- Krok 2: kopie požadavku mimo prohlížeč se stejnými hlavičkami a adresou, vždy se dnem D; každá odpověď HTTP 200 se stavem `error` a kódem `INVALID_INPUT`. Krok 3 (kontrolní): `saved`, po něm počet `block.created` vyšší o jedna oproti stavu po kroku 2. Nová ID blokací se hledají v celé tabulce.

### TC-13-06

- Den D2 nemusí být den hned po D (po pátku je to pondělí), přetečení do dne D+1 proto dokládá řádek v `blocks`: `starts_at` a `ends_at` rovné půlnocím dne D a D+1 v pražském čase podle výpočtu PostgreSQL (rozdíl 24 hodin). Věta „V tento den není volný termín.“ je v `app_src/src/texts/cs.ts:25` (spec R-12/AK2).

### TC-13-07

- Y je nejbližší budoucí poslední neděle v březnu; test den vypočte a ověří jako v `docs/test-cases/US-04-mrizka-zacatku.md` („Den přechodu a kontrolní den“): Y je neděle a pražský posun od UTC v sobotu před ním (12:00) se liší o hodinu od posunu v pondělí po něm (12:00); jinak `BLOKOVÁNO`, ne chyba aplikace. Hodiny serveru jsou na Y minus 10 dní 12:00 pražského času (`pragueInstant`), takže Y i Y+1 (pondělí) jsou v nabídce dnů. Test zapíše neděli Y a pondělí Y+1 jako otevřené od 00:00 do 24:00 (`testSettings.setWeekday`, po testu se vrátí). Úplné datum se nikde nepíše natvrdo.
- Seznam 45 časů spočítá test z pravidel (`app_src/src/modules/bookings/domain/availability.ts:61-66,94-108,154`, R-16/AK4).
- Důkaz v `blocks`: `ends_at - starts_at` je přesně 23 hodin a `ends_at` je pražská půlnoc začátku dne Y+1 podle výpočtu PostgreSQL.

### TC-13-08

- Y je nejbližší budoucí poslední neděle v říjnu; ověření dne, hodiny serveru (Y minus 10 dní 12:00) i otevření neděle Y jako v TC-13-07. Seznam 45 časů z pravidel (`availability.ts:61-66,94-108,154`). Čas 23:00 je jediný, který by zůstal nabídnutý při chybné 24hodinové blokaci (22:30 by do ní zasahoval také). Důkaz v `blocks`: rozdíl 25 hodin, `ends_at` je pražská půlnoc začátku dne po Y.

### TC-13-09

- Odpověď odstranění a odpověď odeslání rezervace jsou každá vlastní dvojice POST a odpověď (`saved`). Rezervace se uloží ve stavu `pending` (štítek `kód`: stav po klientském odeslání spec nepředepisuje).

### TC-13-10

- Kód: odstranění neexistující blokace vrací `BLOCK_NOT_FOUND` a nezapíše audit (`app_src/src/modules/settings/api.ts:79-81`), text hlášky `app_src/src/texts/cs.ts:406` (štítek `kód`; spec o tomto případu mlčí). Hlášku „Blokace už neexistuje.“ test jako výsledek nevyžaduje: `removeBlockAction` po každé odpovědi, i chybové, obnoví stránky správy (`admin-actions.ts:253-258`, `revalidatePath`, Next.js vrací nový strom v téže odpovědi), seznam se bez X vykreslí znovu a `<li key=X>` s formulářem a hláškou (`blocks-section.tsx:33`, `blocks-forms.tsx:60`) se podle kódu odmontuje dřív, než by hláška byla vidět (neověřeno za běhu; builder to může ověřit a vést jako nález nízké závažnosti, ne jako pád testu).
- Odpovědi: krok 2 `saved`, krok 3 HTTP 200, `error`, `BLOCK_NOT_FOUND`. Test počká, až řádek blokace X zmizí ze seznamu na stránce B.
- Stránka může ukazovat i cizí budoucí blokace mimo dny testu (seznam ukazuje všechny, které ještě neskončily, `api.ts:535-541`, `blocks-section.tsx:25-35`). Test proto posuzuje řádky blokací X a Y podle jejich popisku (den a čas) a ID, ne podle počtu řádků na stránce: řádek X chybí, řádek Y je, počet řádků je o jeden nižší než před krokem 2. Test nespoléhá na to, že na stránce není nic jiného.
- Audit: řádky `audit_log` obou blokací podle `entity_id`.

### TC-13-11

- Že se překrývající blokace uloží, ověřuje TC-13-15. Seznamy časů po krocích 2, 4 a 6 píše test z pravidel.

### TC-13-12

- Jiné pořadí odstranění by odhalilo, že aplikace při odstranění „uvolní“ čas podle začátku nebo konce místo podle toho, co kryje druhá blokace.

### TC-13-13

- Kód: audit se zapisuje se změnou a obsahuje začátek a konec jako ISO čas (`app_src/src/modules/settings/api.ts:68-74,82-88`), text akcí „Blokace přidána“ a „Blokace odstraněna“ je v `app_src/src/texts/cs.ts:318-319`. Test zapíše počty `block.created` a `block.removed` před testem.
- Krok 1: odpověď `saved`, ID řádku v `blocks`, řádky `audit_log` podle tohoto ID (právě jeden `block.created`, `actor = 'owner'`, `before` prázdné, `after` s časy porovnanými s výpočtem PostgreSQL). Auditní stránka je `/sprava/audit`, pole „Typ záznamu“, tlačítko „Zobrazit“, řádek `data-testid="audit-row"` (nejnovější nahoře). Krok 3: právě jeden `block.removed`, `before` shodné s původním rozsahem, `after` prázdné.
- Výpadek zápisu auditu u blokace tento test case nezkouší: AK6 mluví jen o tom, že se vytvoření a odstranění zapíše, selhání auditu u blokace nemá žádné AK (L-1/AK4 a TK-06/AK7 jmenují službu, rozvrh, pravidla a kontakt).

### TC-13-14

- Kód: `BLOCK_ENDS_BEFORE_START` (`app_src/src/modules/bookings/domain/prague-time.ts:70`), hláška „Blokace musí končit později, než začíná.“ (`app_src/src/texts/cs.ts:405`, štítek `kód`: spec znění nepředepisuje). Kroky 1 a 2 vrátí HTTP 200, `error`, `BLOCK_ENDS_BEFORE_START`; krok 3 `saved`. Hláška i kód jsou v krocích 1 a 2 stejné a `alert` v DOM zůstává, takže druhé odeslání dokládá jen odpověď serveru (viz Společné).

### TC-13-15

- Spec M-5/AK2: blokace se smějí překrývat navzájem. Obě odpovědi `saved`; test ověří, že se neukázal žádný `alert`.

### TC-13-16

- Kód: tabulka ani aplikace nehlídají překryv blokací, jen konec po začátku (`app_src/migrations/0004_settings.sql:5`, `app_src/src/modules/settings/api.ts:65`), takže ani úplné překrytí nesmí vadit.

### TC-13-17

- Kód: aplikace datum blokace nekontroluje (`app_src/src/modules/bookings/api.ts:497-518`) a seznam majitelky ukazuje jen blokace, které ještě neskončily (`api.ts:539`), takže uloženou minulou blokaci majitelka v seznamu nenajde (nález v `docs/decisions.md`, „Nálezy z kódu“); test to jako požadované chování nezapisuje, řádky nachází a maže v databázi. Předevčírem se zkouší samostatně úsek (ne jen celý den), aby zákaz minulého data jen u časovaných blokací neprošel. Odpovědi `saved` všech tří odeslání, audit podle ID nových blokací.
- Nulová blokace předevčírem, včera a dnes v 10:00–11:00 se ověří před testem (jinak `BLOKOVÁNO`); stejně nesmí být žádná nezrušená rezervace v těchto dnech.

### TC-13-18

- Kód (ověřeno čtením): „do“ 00:00 se v témže dni počítá jako půlnoc na začátku dne D, tedy před začátkem 23:55, a skončí `BLOCK_ENDS_BEFORE_START` (`app_src/src/modules/bookings/domain/prague-time.ts:63-70`, `app_src/src/modules/bookings/api.ts:499-500`); hodnota „24:00“ neprojde výrazem pro čas, který končí na 23:55 (`contracts.ts:96`), a skončí `INVALID_INPUT` už při kontrole vstupu (`api.ts:497-498`).
- Krok 1: test zachytí požadavek, ověří `saved`, smaže vzniklou blokaci a teprve potom zapíše počet `block.created` a ID všech blokací. Kroky 3 až 5 posílá test kopii téhož zachyceného požadavku; v krocích 3 a 4 zkontroluje, že odeslané tělo skutečně nese `24:00`. Odpovědi: krok 2 HTTP 200 `error` `BLOCK_ENDS_BEFORE_START`; kroky 3 a 4 HTTP 200 `error` `INVALID_INPUT`; krok 5 `saved`. Po krocích 2 až 4 počet `block.created` oproti kroku 1 beze změny, po kroku 5 vyšší o jedna.

### TC-13-19 a TC-13-20

- Kód: čas blokace musí v Praze existovat právě jednou (`app_src/src/modules/bookings/domain/prague-time.ts:52-59,63-70`); časy z přeskočené nebo opakované hodiny skončí `TIME_NOT_OFFERED` před kontrolou pořadí „od“ a „do“ (`prague-time.ts:67-69`), text `app_src/src/texts/cs.ts:402`, kód `INVALID_INPUT` u 2:03 vzniká už při kontrole vstupu (`api.ts:497-498`, `contracts.ts:96`). Odpovědi: krok 1 `saved`; kroky 2 až 4 HTTP 200 `error` `TIME_NOT_OFFERED`; krok 5 HTTP 200 `error` `INVALID_INPUT`.
- Den Y se vypočte a ověří jako v TC-13-07 (TC-13-19) a TC-13-08 (TC-13-20). Hodiny serveru se nenastavují (aplikace datum blokace nekontroluje, AK14); nejbližší budoucí neděle se bere z dnešního dne hodin serveru nastavených jako ve Společném. Nabídka klienta se tu nečte.
- Délka blokace v kroku 1: PostgreSQL spočítá `ends_at - starts_at` (1 hodina na jaře, 3 hodiny na podzim), ne aplikace. Úklid podle nových ID.

### TC-13-32

- Pauza na přesun 30 minut je výchozí hodnota pravidel (`testSettings.useRules`); test ji nastaví výslovně. Kód: kolem blokace se pauza nepočítá, jen kolem rezervací (`availability.ts:112-123`; spec R-02/AK7). Adresa musí mít 5 až 200 znaků (pole „Adresa“ je jen u místa „U vás doma (přijedeme za vámi)“, `booking-form.tsx:93-108`). Každé odeslání má vlastní POST a odpověď `saved`; rezervace čte test z `bookings` podle jmen (místo `client_home`, stav `pending`).
