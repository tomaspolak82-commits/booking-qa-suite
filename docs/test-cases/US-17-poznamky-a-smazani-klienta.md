# Test casy: Poznámky, smazání klienta a audit kartotéky

Story: US-17

## Rozsah

- US-17/AK12
- US-17/AK13
- US-17/AK14
- US-17/AK15
- US-17/AK16
- US-17/AK17
- US-17/AK18
- US-17/AK19
- US-17/AK20
- US-17/AK21
- US-17/AK22
- US-17/AK23
- US-17/AK24
- US-17/AK25
- US-17/AK27

## Odloženo

První dávka `docs/test-cases/US-17-karta-klienta.md` (TC-17-01 až 16) má seznam klientů a kontakty na kartě:

- US-17/AK1: seznam klientů abecedně, v první dávce.
- US-17/AK2: klienta nejde založit samostatně, v první dávce.
- US-17/AK3: úprava jména a telefonu, v první dávce.
- US-17/AK4: chybné telefony, v první dávce.
- US-17/AK5: délka jména, v první dávce.
- US-17/AK6: adresa o 5 a 200 znacích, v první dávce.
- US-17/AK7: adresa o 4 a 201 znacích, v první dávce.
- US-17/AK8: adresa s mezerami, v první dávce.
- US-17/AK9: smazání adresy, v první dávce.
- US-17/AK10: zastaralý formulář karty, v první dávce.
- US-17/AK11: historie rezervací na kartě, v první dávce.
- US-17/AK26: označení „bez rezervací“, v první dávce.
- US-17/AK28: telefon v jiném zápisu, v první dávce.

Co story vyjmenovává jako „Mimo rozsah“ (přiřazení rezervace ke klientovi při potvrzení, filtr auditu podle klienta, oprávnění, obsah auditu obecně), řeší jiné dávky.

## Otázky pro zadavatele

Žádné.

## TC-17-51: Nová poznámka má datum masáže předvyplněné dnešním dnem

- **AK:** US-17/AK12
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient. Hodiny serveru jsou nastavené na dnešní poledne v Praze.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka se podívá na formulář „Nová poznámka“.
- **Očekávaný výsledek:** V poli „Datum masáže“ je dnešní den.
- **Důkaz:** Pohled majitelky: hodnota pole data.

## TC-17-52: Těsně po půlnoci v Praze je v datu už nový den

- **AK:** US-17/AK12
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient. Hodiny serveru jsou nastavené na půl hodiny po půlnoci pražského času v některém dni mimo období letního času (v Praze už je nový den, podle světového času ještě předchozí).
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka se podívá na formulář „Nová poznámka“.
- **Očekávaný výsledek:** V poli „Datum masáže“ je ten den, který je právě v Praze, ne předchozí den.
- **Důkaz:** Pohled majitelky: hodnota pole data.

## TC-17-53: Poznámka o 2 000 znacích a o jednom znaku se uloží

- **AK:** US-17/AK13, US-17/AK14
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient bez poznámek.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka napíše poznámku o přesně 2 000 znacích a klikne na „Přidat poznámku“.
  3. Majitelka napíše poznámku o jednom znaku a klikne na „Přidat poznámku“.
- **Očekávaný výsledek:** Po kroku 2 je na kartě poznámka o 2 000 znacích. Po kroku 3 jsou na kartě dvě poznámky, druhá o jednom znaku. U obou je dnešní datum masáže.
- **Důkaz:** Databáze: dvě poznámky klienta, první o 2 000 znacích přesně podle zadání, druhá o 1 znaku. Pohled majitelky: obě poznámky na kartě.

## TC-17-54: Poznámka o 2 001 znacích, jen z mezer a prázdná se neuloží

- **AK:** US-17/AK13
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient bez poznámek.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka napíše poznámku o 2 001 znacích a klikne na „Přidat poznámku“.
  3. Majitelka napíše do poznámky jen mezery a klikne na „Přidat poznámku“.
  4. Majitelka nechá poznámku úplně prázdnou. Test vypne kontrolu prohlížeče u formuláře a majitelka klikne na „Přidat poznámku“.
- **Očekávaný výsledek:** Po každém kroku se nic neuloží. V krocích 2, 3 a 4 se ukáže hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ Klient pořád nemá žádnou poznámku.
- **Důkaz:** Databáze: klient nemá žádnou poznámku po každém kroku. Pohled majitelky: tato hláška aplikace v krocích 2, 3 a 4.

## TC-17-55: Poznámka se uloží ke klientovi, ne k rezervaci

- **AK:** US-17/AK15
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient, který má jednu potvrzenou rezervaci. Rezervace nemá vlastní poznámku.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka napíše poznámku s jedinečným textem a klikne na „Přidat poznámku“.
  3. Majitelka otevře detail rezervace klienta.
- **Očekávaný výsledek:** Po kroku 2 je poznámka na kartě v části „Poznámky“. Historie rezervací na kartě se nezměnila. Text poznámky z karty se v detailu rezervace nikde nevyskytuje a rezervace zůstala stejná.
- **Důkaz:** Databáze: poznámka patří klientovi a v tabulce poznámek není žádný sloupec, který by ji spojil s rezervací. Řádek rezervace je beze změny (stav, verze).

## TC-17-56: Majitelka poznámku upraví a změna se projeví na kartě

- **AK:** US-17/AK16
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient s jednou poznámkou s datem před týdnem.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka u poznámky změní text na nový.
  3. Majitelka u poznámky změní datum masáže na včerejší den.
  4. Majitelka klikne na „Uložit poznámku“.
  5. Majitelka znovu otevře kartu klienta.
- **Očekávaný výsledek:** Po kroku 4 se ukáže „Uloženo.“. V kroku 5 je na kartě poznámka s novým textem a včerejším datem. Stará hodnota tam není.
- **Důkaz:** Databáze: poznámka má nový text a nové datum, je pořád jedna.

## TC-17-57: Majitelka poznámku smaže a zmizí z karty

- **AK:** US-17/AK16
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient se dvěma poznámkami.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka u první poznámky klikne na „Smazat poznámku“.
  3. Majitelka znovu otevře kartu klienta.
- **Očekávaný výsledek:** Po kroku 2 smazaná poznámka z karty zmizí. V kroku 3 tam zůstane pryč a druhá poznámka je na kartě beze změny.
- **Důkaz:** Databáze: smazaná poznámka v tabulce není, druhá je tam se stejným textem.

## TC-17-58: Poznámky jsou na kartě od nejnovější a po změně data se pořadí změní

- **AK:** US-17/AK16
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient se třemi poznámkami s daty před 100 dny, před 5 dny a před 30 dny (vložené v tomto pořadí).
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka u poznámky z doby před 100 dny změní datum masáže na před 2 dny a klikne na „Uložit poznámku“.
  3. Majitelka znovu otevře kartu klienta.
- **Očekávaný výsledek:** V kroku 1 jsou poznámky v pořadí před 5 dny, před 30 dny, před 100 dny. V kroku 3 jsou v pořadí před 2 dny (původně nejstarší), před 5 dny, před 30 dny.
- **Důkaz:** Pohled majitelky: pořadí poznámek podle textu a data. Databáze: nová data poznámek.

## TC-17-59: Auditní záznamy o kartě a poznámkách neobsahují text poznámky ani kontakty

- **AK:** US-17/AK17
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient s jedinečným jménem, telefonem a adresou. Jedinečné texty poznámek jsou vymyšlené v testu.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka přidá poznámku s jedinečným textem.
  3. Majitelka změní text poznámky na jiný jedinečný text a klikne na „Uložit poznámku“.
  4. Majitelka poznámku smaže.
  5. Majitelka změní na kartě jméno, telefon a adresu na nové jedinečné hodnoty a klikne na „Uložit kontakty“.
- **Očekávaný výsledek:** Všechny čtyři akce se podaří. V auditu klienta jsou záznamy o přidání, změně a smazání poznámky a o úpravě karty. Žádný z nich neobsahuje ani jeden z textů poznámky, ani staré nebo nové jméno, telefon či adresu.
- **Důkaz:** Databáze: v auditu klienta jsou čtyři nové záznamy a v celém jejich obsahu (před i po) se nenajde žádný z jedinečných textů ani kontaktů.

## TC-17-60: Smazání klienta bez rezervace: otázka s počtem poznámek, po potvrzení zmizí karta i poznámky

- **AK:** US-17/AK18
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient bez jakékoli rezervace a se dvěma poznámkami.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka klikne na „Smazat klienta“.
  3. Majitelka klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** Po kroku 2 se ukáže otázka, která říká, že smazání nejde vrátit a že zmizí i poznámky, a uvádí počet 2. Klient a poznámky jsou ještě v databázi. Po kroku 3 stránka přejde na seznam klientů a klient v něm už není.
- **Důkaz:** Databáze: po kroku 2 klient i obě poznámky existují. Po kroku 3 nejsou ani klient, ani poznámky. V auditu je právě jeden nový záznam `client.deleted` pro tohoto klienta s počtem poznámek 2 a bez jména, telefonu, adresy a textu poznámek.

## TC-17-61: Když se karta změní mezi otázkou a potvrzením, nic se nesmaže a otázka se ukáže znovu

- **AK:** US-17/AK19
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient bez rezervace a s jednou poznámkou.
- **Kroky:**
  1. Majitelka otevře kartu klienta v prvním okně a klikne na „Smazat klienta“. Ukáže se otázka.
  2. Majitelka otevře tutéž kartu ve druhém okně, změní jméno klienta a klikne na „Uložit kontakty“.
  3. Majitelka se vrátí do prvního okna a klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** V kroku 3 se nic nesmaže. V prvním okně se znovu ukáže otázka s počtem poznámek 1 a tlačítko „Smazat natrvalo“, tentokrát s jiným otiskem než po kroku 1 (stará otázka tam byla už předtím, nová se pozná podle odpovědi serveru). Klient existuje s novým jménem a poznámka je na místě.
- **Důkaz:** Databáze: klient s novým jménem a jeho poznámka existují, v auditu není žádný záznam o smazání klienta pro tohoto klienta. Odpověď serveru na krok 3: otázka s novým otiskem. Pohled majitelky: otázka je v prvním okně znovu.

## TC-17-62: Když se poznámka změní mezi otázkou a potvrzením, nic se nesmaže a otázka se ukáže znovu

- **AK:** US-17/AK19
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient bez rezervace a s jednou poznámkou.
- **Kroky:**
  1. Majitelka otevře kartu klienta v prvním okně a klikne na „Smazat klienta“. Ukáže se otázka.
  2. Majitelka otevře tutéž kartu ve druhém okně, změní text poznámky a klikne na „Uložit poznámku“.
  3. Majitelka se vrátí do prvního okna a klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** V kroku 3 se nic nesmaže. V prvním okně se znovu ukáže otázka a tlačítko „Smazat natrvalo“, tentokrát s jiným otiskem než po kroku 1. Klient existuje a poznámka má nový text.
- **Důkaz:** Databáze: klient a poznámka s novým textem existují, v auditu není žádný záznam o smazání klienta pro tohoto klienta. Odpověď serveru na krok 3: otázka s novým otiskem.

## TC-17-63: Klienta s potvrzenou rezervací nejde smazat

- **AK:** US-17/AK20
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient s jednou potvrzenou rezervací a bez poznámek. Test má zachycené odeslání formuláře „Smazat klienta“ z karty jiného, pomocného klienta bez rezervace (v prohlížeči se nedokončilo) a umí ho poslat serveru znovu.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Test se pod účtem aplikace v databázi pokusí klienta smazat.
  3. Test pošle serveru zachycené odeslání smazání s číslem klienta, bez potvrzení.
  4. Test pošle odeslání znovu, s potvrzením z odpovědi na krok 3.
- **Očekávaný výsledek:** V kroku 1 na kartě není tlačítko „Smazat klienta“. V kroku 2 databáze smazání odmítne chybou, že na klienta odkazuje rezervace. V kroku 3 server nic nesmaže a vrátí otázku s počtem poznámek 0 a otiskem. V kroku 4 server smazání odmítne hláškou „Klient má přiřazenou rezervaci, proto ho smazat nejde. Smazat jde jen klienta bez rezervací.“ Klient i rezervace zůstanou.
- **Důkaz:** Databáze: pokus v kroku 2 databáze odmítla, protože na klienta odkazuje rezervace; po krocích 2 až 4 klient i rezervace existují beze změny a v auditu není žádný záznam `client.deleted` pro tohoto klienta. Odpověď serveru: otázka v kroku 3, odmítnutí s hláškou o přiřazené rezervaci v kroku 4. Pohled majitelky: karta bez tlačítka pro smazání.

## TC-17-64: Klienta jen se zrušenou rezervací taky nejde smazat

- **AK:** US-17/AK20
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient bez poznámek, který má jedinou rezervaci, a ta je zrušená. Test má zachycené odeslání formuláře „Smazat klienta“ z karty jiného, pomocného klienta bez rezervace (v prohlížeči se nedokončilo) a umí ho poslat serveru znovu.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Test se pod účtem aplikace v databázi pokusí klienta smazat.
  3. Test pošle serveru zachycené odeslání smazání s číslem klienta, bez potvrzení.
  4. Test pošle odeslání znovu, s potvrzením z odpovědi na krok 3.
- **Očekávaný výsledek:** V kroku 1 na kartě není tlačítko „Smazat klienta“. V kroku 2 databáze smazání odmítne chybou, že na klienta odkazuje rezervace. V kroku 3 server nic nesmaže a vrátí otázku s počtem poznámek 0 a otiskem. V kroku 4 server smazání odmítne hláškou „Klient má přiřazenou rezervaci, proto ho smazat nejde. Smazat jde jen klienta bez rezervací.“ Klient i zrušená rezervace zůstanou.
- **Důkaz:** Databáze: pokus v kroku 2 databáze odmítla, protože na klienta odkazuje rezervace; po krocích 2 až 4 klient i zrušená rezervace existují beze změny a v auditu není žádný záznam `client.deleted` pro tohoto klienta. Odpověď serveru: otázka v kroku 3, odmítnutí s hláškou o přiřazené rezervaci v kroku 4. Pohled majitelky: karta bez tlačítka pro smazání.

## TC-17-65: Smazání klienta a přiřazení rezervace současně: vyhraje jedno, druhé dá srozumitelnou hlášku

- **AK:** US-17/AK21
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Jsou připraveni dva klienti bez rezervace (K1 a K2), každý s jednou poznámkou. Jsou připraveny dvě potvrzené rezervace bez klienta (R1 a R2). Test umí zdržet obě operace na řádku klienta, aby je spustil ve zvoleném pořadí. Které z obou operací vyhraje, AK nepředepisuje a test to předem neurčuje.
- **Kroky:**
  1. Majitelka otevře kartu klienta K1 a klikne na „Smazat klienta“. Ukáže se otázka.
  2. Test zdrží operace na řádku klienta K1.
  3. Majitelka klikne na „Smazat natrvalo“.
  4. Majitelka v detailu rezervace R1 vybere klienta K1 a uloží.
  5. Test operace pustí.
  6. Majitelka otevře kartu klienta K2 a klikne na „Smazat klienta“. Ukáže se otázka.
  7. Test zdrží operace na řádku klienta K2.
  8. Majitelka v detailu rezervace R2 vybere klienta K2 a uloží.
  9. Majitelka klikne na „Smazat natrvalo“.
  10. Test operace pustí.
- **Očekávaný výsledek:** Po kroku 5 a po kroku 10 skončí souběh jedním z dvou přípustných konců, jiný konec není. Buď klient neexistuje a rezervace zůstala bez klienta, přičemž přiřazení ukázalo hlášku „Vyberte prosím klienta z nabídky.“ Nebo klient existuje se svou poznámkou a rezervace je k němu přiřazená, přičemž smazání ukázalo hlášku „Klient má přiřazenou rezervaci, proto ho smazat nejde. Smazat jde jen klienta bez rezervací.“ Žádná hláška neříká „Něco se pokazilo“.
- **Důkaz:** Databáze po obou částech: buď K a jeho poznámka tam nejsou a R nemá klienta, nebo K a jeho poznámka tam jsou a R patří K; žádná jiná kombinace. Pohled majitelky: hláška odpovídá tomu, který konec nastal.

## TC-17-66: Smazání klienta a potvrzení rezervace současně: vyhraje jedno, druhé dá srozumitelnou hlášku

- **AK:** US-17/AK22
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Jsou připraveni dva klienti bez rezervace (K1 a K2), každý s jednou poznámkou. Jsou připraveny dvě čekající rezervace (R1 a R2). Test umí zdržet obě operace na řádku klienta. Které z obou operací vyhraje, AK nepředepisuje a test to předem neurčuje.
- **Kroky:**
  1. Majitelka otevře kartu klienta K1 a klikne na „Smazat klienta“. Ukáže se otázka.
  2. Test zdrží operace na řádku klienta K1.
  3. Majitelka klikne na „Smazat natrvalo“.
  4. Majitelka v detailu čekající rezervace R1 zvolí potvrzení s klientem K1.
  5. Test operace pustí.
  6. Majitelka otevře kartu klienta K2 a klikne na „Smazat klienta“. Ukáže se otázka.
  7. Test zdrží operace na řádku klienta K2.
  8. Majitelka v detailu čekající rezervace R2 zvolí potvrzení s klientem K2.
  9. Majitelka klikne na „Smazat natrvalo“.
  10. Test operace pustí.
- **Očekávaný výsledek:** Po kroku 5 a po kroku 10 skončí souběh jedním z dvou přípustných konců, jiný konec není. Buď klient neexistuje a rezervace je pořád čekající, přičemž potvrzení ukázalo hlášku „Vyberte prosím klienta z nabídky.“ Nebo klient existuje se svou poznámkou a rezervace je potvrzená a patří klientovi, přičemž smazání ukázalo hlášku „Klient má přiřazenou rezervaci, proto ho smazat nejde. Smazat jde jen klienta bez rezervací.“ Žádná hláška neříká „Něco se pokazilo“.
- **Důkaz:** Databáze po obou částech: buď K tam není a R je `pending` bez klienta, nebo K a jeho poznámka tam jsou a R je `confirmed` a patří K; žádná jiná kombinace. Pohled majitelky: hláška odpovídá tomu, který konec nastal.

## TC-17-67: Smazání klienta a ruční zápis rezervace současně: vyhraje jedno, druhé dá srozumitelnou hlášku

- **AK:** US-17/AK23
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Jsou připraveni dva klienti bez rezervace (K1 a K2), každý s jednou poznámkou. Je připravena aktivní služba, která trvá 60 minut, a otevřený den od pozítří. Každý zápis je v místě „U nás“, má jedinečné jméno zákazníka a platný telefon. Test umí zdržet obě operace na řádku klienta. Které z obou operací vyhraje, AK nepředepisuje a test to předem neurčuje.
- **Kroky:**
  1. Majitelka otevře kartu klienta K1 a klikne na „Smazat klienta“. Ukáže se otázka.
  2. Test zdrží operace na řádku klienta K1.
  3. Majitelka klikne na „Smazat natrvalo“.
  4. Majitelka v ručním zápisu rezervace vyplní rezervaci na 10:00 s klientem K1 a odešle ji.
  5. Test operace pustí.
  6. Majitelka otevře kartu klienta K2 a klikne na „Smazat klienta“. Ukáže se otázka.
  7. Test zdrží operace na řádku klienta K2.
  8. Majitelka v ručním zápisu vyplní rezervaci na 12:00 s klientem K2 a odešle ji.
  9. Majitelka klikne na „Smazat natrvalo“.
  10. Test operace pustí.
- **Očekávaný výsledek:** Po kroku 5 a po kroku 10 skončí souběh jedním z dvou přípustných konců, jiný konec není. Buď klient neexistuje a rezervace se neuložila, přičemž zápis ukázal hlášku „Vyberte prosím klienta z nabídky.“ Nebo klient existuje se svou poznámkou a rezervace je uložená a patří klientovi, přičemž smazání ukázalo hlášku „Klient má přiřazenou rezervaci, proto ho smazat nejde. Smazat jde jen klienta bez rezervací.“ Žádná hláška neříká „Něco se pokazilo“.
- **Důkaz:** Databáze po obou částech: buď K tam není a rezervace s jeho jménem v zápisu (10:00, resp. 12:00) neexistuje, nebo K a jeho poznámka tam jsou a rezervace patří K; žádná jiná kombinace. Pohled majitelky: hláška odpovídá tomu, který konec nastal.

## TC-17-68: Smazání klienta a nová poznámka současně: vyhraje jedno, druhé dá srozumitelnou hlášku

- **AK:** US-17/AK24
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Jsou připraveni dva klienti bez rezervace (K1 a K2), každý s jednou poznámkou. Test umí zdržet obě operace na řádku klienta. Které z obou operací vyhraje, AK nepředepisuje a test to předem neurčuje.
- **Kroky:**
  1. Majitelka otevře kartu klienta K1 ve dvou oknech. V prvním klikne na „Smazat klienta“. Ukáže se otázka.
  2. Test zdrží operace na řádku klienta K1.
  3. Majitelka v prvním okně klikne na „Smazat natrvalo“.
  4. Majitelka ve druhém okně napíše novou poznámku a klikne na „Přidat poznámku“.
  5. Test operace pustí.
  6. Majitelka otevře kartu klienta K2 ve dvou oknech. V prvním klikne na „Smazat klienta“. Ukáže se otázka.
  7. Test zdrží operace na řádku klienta K2.
  8. Majitelka ve druhém okně napíše novou poznámku a klikne na „Přidat poznámku“.
  9. Majitelka v prvním okně klikne na „Smazat natrvalo“.
  10. Test operace pustí.
- **Očekávaný výsledek:** Po kroku 5 a po kroku 10 skončí souběh jedním z dvou přípustných konců, jiný konec není. Buď klient ani jeho poznámky neexistují a nová poznámka se neuložila, přičemž přidání poznámky ukázalo srozumitelnou hlášku, ne technickou chybu. Nebo klient existuje se svou původní i novou poznámkou, smazání se nestalo a otázka se ukázala znovu s počtem poznámek 2. Žádná hláška neříká „Něco se pokazilo“.
- **Důkaz:** Databáze po obou částech: buď K a jeho poznámky tam nejsou, žádná poznámka bez klienta a v auditu je `client.deleted` pro K; nebo K a obě jeho poznámky tam jsou a `client.deleted` pro K v auditu není; žádná jiná kombinace.

## TC-17-69: Když selže zápis auditu, klient i poznámky zůstanou

- **AK:** US-17/AK25
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient bez rezervace se dvěma poznámkami. Test připraví, aby zápis auditu o smazání tohoto klienta selhal.
- **Kroky:**
  1. Majitelka otevře kartu klienta a klikne na „Smazat klienta“. Ukáže se otázka.
  2. Majitelka klikne na „Smazat natrvalo“.
  3. Test zruší přípravu selhání auditu.
  4. Majitelka klikne na „Smazat klienta“. Ukáže se otázka.
  5. Majitelka klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** Po kroku 2 se ukáže hláška „Něco se pokazilo. Zkuste to prosím znovu.“ a klient i obě poznámky zůstanou na kartě. Po kroku 5 se klient i poznámky smažou a stránka přejde na seznam klientů.
- **Důkaz:** Databáze: po kroku 2 klient a obě poznámky existují a není žádný záznam `client.deleted` pro tohoto klienta. Po kroku 5 tam nejsou a je jeden záznam `client.deleted`.

## TC-17-70: Ve výpisu auditu je u záznamů smazaného klienta napsáno „smazaný klient“

- **AK:** US-17/AK27
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient bez rezervace s jedinečným jménem.
- **Kroky:**
  1. Majitelka na kartě klienta změní telefon a klikne na „Uložit kontakty“.
  2. Majitelka přidá poznámku.
  3. Majitelka otevře výpis auditu klienta.
  4. Majitelka na kartě klienta klikne na „Smazat klienta“ a na „Smazat natrvalo“.
  5. Majitelka znovu otevře výpis auditu téhož klienta.
- **Očekávaný výsledek:** V kroku 3 jsou u záznamů o úpravě karty a o poznámce uvedeno jméno klienta jako odkaz. V kroku 5 jsou u záznamů o úpravě karty, o poznámce i o smazání klienta místo jména napsáno „smazaný klient“ a jméno už tam není.
- **Důkaz:** Pohled majitelky: řádky výpisu auditu před a po smazání. Databáze: záznamy auditu klienta existují i po smazání.

## TC-17-71: Smazání klienta bez rezervace a bez poznámek: otázka s počtem 0, po potvrzení zmizí karta

- **AK:** US-17/AK18
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je připraven klient bez jakékoli rezervace a bez poznámek.
- **Kroky:**
  1. Majitelka otevře kartu klienta.
  2. Majitelka klikne na „Smazat klienta“.
  3. Majitelka klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** Po kroku 2 se ukáže otázka, která říká, že smazání nejde vrátit, a uvádí počet poznámek 0. Klient je ještě v databázi. Po kroku 3 stránka přejde na seznam klientů a klient v něm už není.
- **Důkaz:** Databáze: po kroku 2 klient existuje. Po kroku 3 klient neexistuje. V auditu je právě jeden nový záznam `client.deleted` pro tohoto klienta s počtem poznámek 0 a bez jména, telefonu a adresy.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Místa v kódu.** Karta `/sprava/klienti/<id>` (`app_src/src/app/sprava/klienti/[id]/card-section.tsx`, formuláře `[id]/card-forms.tsx`). Akce `addNoteAction`, `updateNoteAction`, `deleteNoteAction`, `deleteClientAction` (`app_src/src/app/sprava/admin-actions.ts:334-378`), logika `app_src/src/modules/clients/api.ts:117-213`, zámky a mazání `modules/clients/db/repository.ts:44-47, 75-78, 87-133, 138-149`, tabulky `modules/clients/db/schema.ts` (`clients`, `client_notes`). Audit: `modules/audit/db/schema.ts:32-70`, výpis `app/sprava/audit/audit-section.tsx`, `audit-text.ts`.
- **Lokátory.** Formulář nové poznámky: oblast „Nová poznámka“ (`aria-labelledby`), pole podle popisků „Datum masáže“ (`type=date`, id `new-note-date`) a „Poznámka (nejvýš 2 000 znaků)“ (`textarea`, `required`, `maxLength=2000`), tlačítko „Přidat poznámku“. Každá poznámka je oblast `data-testid="client-note"` s `aria-label` „Poznámka: <datum>“; uvnitř jsou dva formuláře (oblasti „Uložit poznámku“ a „Smazat poznámku“) a pole se stejnými popisky „Datum masáže“ a „Poznámka …“, proto vždy zúžit na oblast poznámky. Po změně data se mění i název oblasti. Mazání klienta: oblast „Smazat klienta“, tlačítka „Smazat klienta“ a „Smazat natrvalo“ (to se ukáže až po otázce, `card-forms.tsx:125`), otázka je `role=alert` s textem `texts.admin.clients.deleteWarning(n)` (`cs.ts:221`). Řádek výpisu auditu je `data-testid="audit-row"`, filtr klienta `data-testid="audit-client"`.
- **Texty.** „Uloženo.“ role `status`; chyby role `alert` z `adminErrors` (`cs.ts:377-414`): `INVALID_INPUT` (poznámka, `cs.ts:378`), `CLIENT_NOT_FOUND` (`cs.ts:394`), `CLIENT_HAS_BOOKINGS` (`cs.ts:396`), `NOTE_NOT_FOUND`, `UNEXPECTED` (`cs.ts:387`, „Něco se pokazilo“). Znění brát z `data/` (zdroj `cs.ts`, štítek `kód`: specifikace znění nepředepisuje, kromě „smazaný klient“ z M-6/AK9, `cs.ts:330`). Otázka při smazání (AK18) je podle spec M-6/AK8 „s počtem poznámek“; přesné znění `deleteWarning` je jen z kódu.
- **Data.** Klienty, poznámky a rezervace s `client_id` zapisuje nový pomocník v `support/` (stávající `support/clients.ts` je jen o jménu a telefonu klienta rezervace). Poznámky: `client_notes` (`client_id`, `note_date`, `text`, `version`, `created_at`). Text poznámky bez mezer na krajích (omezení `client_notes_text`). Rezervace přes `insertOccupying` s doplněným `client_id`; stavy a `cancelled_by` jako u US-14 (`docs/test-cases/US-14-sprava-sluzeb.md`, TC-14-14). Den D pro ruční zápis: `firstOpenDayFromDayAfterTomorrow`, před zápisem `requireEmptyDays`.
- **Úklid.** Rezervace, potom poznámky, potom klienti (cizí klíče, `migrations/0017`). Klienti i poznámky vytvořené přes formulář se v úklidu hledají podle `client_id` a podle jedinečného jména, registrovat před odesláním. Záznamy `audit_log` se nemažou (`support/audit.ts`): všechno porovnávat vůči stavu před akcí a podle `entity_id` klienta.
- **Přihlášení.** Majitelka se přihlašuje jako v `docs/test-cases/US-08-prihlaseni-majitelky.md` (fixtura `ownerPassword`).
- **Čekání.** Po kliknutí čekat na `status` nebo `alert`, ne na čas. Hláška z minulého odeslání ve stránce zůstává (`form-message.tsx:6-7`; formulář nové poznámky se po uložení jen vyprázdní), proto test před každým kliknutím zachytí odpověď serverové akce a hlášku i databázi čte až po ní (vzor `submitAndWaitForReply` v `pages/booking-page.ts`, `docs/decisions.md`, 2026-12-12). Platí pro všechny test casy s víc odesláními za sebou (TC-17-53, 54, 61, 62, 69). Po úspěšném uložení se formulář vykreslí znovu (`key={note.version}` v `card-forms.tsx:82`), po smazání klienta přesměrování na `/sprava/klienti` (`admin-actions.ts:376`; serverová akce s `redirect()` vrací při volání z prohlížeče cíl v hlavičce `x-action-redirect`, `docs/decisions.md`, 2026-12-12). Čekat na adresu `/sprava/klienti`.
- **Pasti polí.** Poznámka má `required` a `maxLength=2000` (`card-forms.tsx:63`). U 2 001 znaků odebrat `maxlength` z prvku před vyplněním a ověřit `toHaveValue`; u prázdné poznámky vypnout kontrolu prohlížeče (`noValidate`). Poznámky o 2 000 a 2 001 znacích psát jedním řádkem: prohlížeč při odeslání mění zalomení na dva znaky a výsledná délka by se lišila. Zvolit jen běžná písmena (server počítá délku znaků jinak než databáze: Zod bere jednotky UTF-16, databáze `char_length` znaky, takže znak mimo základní rovinu, např. emoji, se počítá dvakrát).

### TC-17-51

- Hodiny serveru: `serverClock.set` na dnešní den 12:00 pražského času (po testu se vrací fixturou). Stránku vykresluje server s `new Date()` (`card-section.tsx:27`, `pragueDayOf`), ne prohlížeč. Očekávané datum spočítat v testu nezávisle v pásmu Europe/Prague (`Intl.DateTimeFormat`), ne z kódu stránky.

### TC-17-52

- Hodiny serveru: zimní den, 23:30 UTC předchozího dne (v Praze 00:30). Pásmo serveru je kvůli tomuto případu nastavené na UTC (`playwright.config.ts`, `TZ`, `docs/decisions.md`, 2026-12-12), takže chyba „datum podle místního času serveru místo Prahy“ by se tu ukázala. Zimní den vybrat relativně (např. první leden po dnešku); datum očekávané spočítat v testu přes `Intl` v Europe/Prague.

### TC-17-53

- Poznámka o 2 000 znacích: jedinečná předpona a písmena doplněná na přesně 2 000, bez mezer na krajích, jedním řádkem. Pozor na `fill` do `textarea` s `maxLength` (2 000 projde). Po kroku 2 počkat na `status`; formulář nové poznámky se po uložení vyprázdní (React), pole znovu najít. Důkaz v databázi: `char_length(text) = 2000` a rovnost s řetězcem z testu.

### TC-17-54

- 2 001 znaků: odebrat `maxlength`, server odmítne `NoteInput` (`contracts.ts:51`), `INVALID_INPUT` (`api.ts:125`). Jen mezery: projdou `required`, server po ořezání vidí prázdný text (`.trim().min(1)`), stejná chyba. Prázdné pole by zastavil prohlížeč (`required`), proto test v kroku 4 vypne kontrolu prohlížeče (`noValidate` na formuláři) a očekává hlášku aplikace `INVALID_INPUT` v prvku s rolí `alert` (vzor TC-16-05). Kroky 2, 3 a 4 dají třikrát stejnou hlášku, proto se počká na odpověď serveru na každé odeslání zvlášť, ne na hlášku ve stránce (viz Čekání). Po každém kroku v databázi `count(*)` poznámek klienta rovno 0. Důvod, proč nesmí odmítnout až databáze (`client_notes_text`): v tom případě by hláška byla `UNEXPECTED`; test čeká `INVALID_INPUT`.

### TC-17-55

- Klient s potvrzenou rezervací (pomocník s `client_id`). Důkaz bez vazby: `information_schema.columns` pro `client_notes` neobsahuje sloupec `booking_id` ani jiný odkaz na rezervaci a poznámka má `client_id` klienta. Řádek rezervace před a po porovnat (`status`, `version`). Detail rezervace `/sprava/rezervace/<id>`.

### TC-17-56

- Datum upravit polem `type=date` (`fill` s `YYYY-MM-DD`). Řazení a pořadí zde nezkoumat. Po `status` karta ukazuje novou poznámku pod novým názvem oblasti („Poznámka: <nové datum>“), proto oblast po uložení hledat znovu podle nového textu.

### TC-17-57

- Smazání nemá potvrzovací krok (`card-forms.tsx:98-105`). Dvě poznámky mají různé jedinečné texty; po smazání čekat na zmizení oblasti `client-note` s textem první poznámky (`toHaveCount(0)`). Server maže jen ve verzi, kterou formulář ukázal (`api.ts:182-183`), test ji nemění.

### TC-17-58

- Pořadí je podle `note_date` sestupně (`repository.ts:93`); tři poznámky s různými daty, takže pořadí při shodě dne (podle `created_at`) není zkoumáno. Pořadí číst z textů oblastí `client-note`, ne z pozice. Datum před 100 dny a před 2 dny počítat relativně k dnešku v Praze, vkládat jako `YYYY-MM-DD`.

### TC-17-59

- Důkaz: `select action, before, after from audit_log where entity_id = <id klienta> and id > <poslední id před krokem 1>`; očekávané akce `note.created`, `note.updated`, `note.deleted`, `client.updated` (`api.ts:110, 131, 157, 184`), každá právě jednou. Zkontrolovat, že řetězec `before::text || after::text` neobsahuje žádný z jedinečných textů poznámek, staré ani nové jméno, telefon (ani v podobě bez mezer) a adresu. Bez kontroly existence čtyř záznamů by prázdný výsledek prošel, proto je počet záznamů součástí ověření. Databáze navíc omezuje klíče záznamů (`audit/db/schema.ts:32, 70`); test dokládá hodnoty, ne klíče.
- Změna karty: nové jméno, telefon i adresa se musí od původních lišit, aby `client.updated` vznikl (`api.ts:107-108`: beze změny se nic nezapíše).

### TC-17-60

- Klient bez rezervace (bez řádku v `bookings` s jeho `client_id`), dvě poznámky. Otázka: první odeslání `deleteClient` bez `confirm` nic nemaže a vrátí `needs_confirmation` s `noteCount` (`api.ts:207-208`); důkaz v databázi po kroku 2. Po potvrzení audit: právě jeden řádek `action = 'client.deleted'`, `entity_id` klienta, `before = {"noteCount": "2"}`, `after is null`; v celém řádku nesmí být jméno, telefon, adresa ani text poznámky. Po úspěchu přesměrování na `/sprava/klienti`, klient v seznamu chybí.
- Smazání klienta jde přes `savepoint` (`repository.ts:138-149`): poznámky a karta se mažou společně.

### TC-17-61

- Dvě stránky v jednom kontextu majitelky. Otisk potvrzení (`fingerprint`) obsahuje verzi karty (`api.ts:207`); změna jména zvýší `version`, potvrzení se starým otiskem vrátí znovu `needs_confirmation` (`api.ts:208`). Po kroku 3 je v prvním okně znovu otázka (`role=alert` s `deleteWarning`) a tlačítko „Smazat natrvalo“ s novým otiskem. Databáze: klient s novým jménem, poznámka, žádný `client.deleted`.

### TC-17-62

- Stejně jako TC-17-61, ale změna je úprava poznámky (zvýší `version` poznámky, otisk obsahuje `[id, version]` všech poznámek, `api.ts:207`). Druhé okno uloží novou hodnotu poznámky tlačítkem „Uložit poznámku“ v oblasti této poznámky.

### TC-17-63

- Klient má potvrzenou rezervaci s `client_id` a žádnou poznámku. Tlačítko „Smazat klienta“ je v kartě jen když je historie prázdná (`card-section.tsx:81`). Pokus v databázi: samostatné spojení s rolí aplikace (`set role massage_runtime`; instalace dává vlastníkovi `massage_app` členství v roli `massage_runtime`, `scripts/setup/pg-install.mjs:107`, přepnutí funguje: ověřila ho údržba soudců 2026-12-12, commit 006c62d, a příprava databáze ho zkouší v každém běhu a při selhání běh zastaví s příčinou; pod rolí aplikace `current_user` = `massage_runtime` a `DELETE` na `audit_log` databáze odmítne kódem 42501. Přímé přihlášení pod rolí aplikace testy nemají a mít nebudou, `QA_APP_DATABASE_URL` dostává jen server aplikace; přepnutí dává stejnou kontrolu práv, `docs/decisions.md`, oddíl „Doplněk soudců běhu hned po bráně“). Přepnutí uvnitř transakce (`set local role massage_runtime`) se vrátí samo s jejím koncem. Aplikační role má právo `DELETE` na `clients` (`app_src/scripts/db/runtime-grants.sql:27`), takže odmítnutí je vždy kvůli cizímu klíči, kód chyby PostgreSQL `23503`. Klient je záměrně bez poznámek: poznámky mají vlastní cizí klíč na klienta (`client_notes_client_id_clients_id_fk`), který smazání zablokuje také, a test by nedokázal, že odmítla právě rezervace. Chybu proto porovnat podle názvu omezení `bookings_client_id_clients_id_fk`. Po testu vrátit `reset role` a spojení zahodit. Když `set role` v testovací databázi nejde, je to `BLOKOVÁNO` s příčinou, ne náhradní test pod vlastníkem (vlastník má právo `DELETE` i cizí klíč také, ale AK chce účet aplikace).
- Kroky 3 a 4 (serverová akce, platí i pro TC-17-64): akce `deleteClientAction` (`app_src/src/app/sprava/admin-actions.ts:366-378`) bere pole `clientId` a volitelné `confirm`. Kopii odeslání zachytí test z karty pomocného klienta bez rezervace a poznámek (s vlastním úklidem), kliknutím na „Smazat klienta“ se zrušením odeslání v prohlížeči (postup `support/replay.ts` jako v US-10 a US-16); v kopii změní `clientId` na testovaného klienta. Krok 3 (bez `confirm`): `deleteClient` zamkne kartu, přečte poznámky a vrátí `needs_confirmation` s `noteCount` 0 a otiskem, o rezervacích nerozhoduje, takže se otázka vrátí i pro klienta s rezervací (`modules/clients/api.ts:204-208`); akce vrátí stav `confirm` s `fingerprint` a nic se nesmaže. Krok 4 (`confirm` = otisk z kroku 3): `removeCard` narazí na cizí klíč `bookings_client_id_clients_id_fk` (kód 23503) a vrátí `has_bookings`, akce vrátí chybu `CLIENT_HAS_BOOKINGS` (`api.ts:209`, `repository.ts:138-149`; text `cs.ts:396`, štítek `kód`: spec zná jen „nejde smazat“). Audit se nezapíše, zápis je až po úspěšném smazání (`api.ts:210`).

### TC-17-64

- Rezervace se stavem `cancelled` (doplnit `cancelled_by = 'owner'`). Aplikace stav nerozlišuje, rozhoduje cizí klíč; stejný pokus jako v TC-17-63 pod rolí aplikace, stejné kroky 3 a 4 přes serverovou akci jako v TC-17-63.

### TC-17-65

- **Souběh vynutit zámkem řádku klienta.** Test si ve vlastním spojení (vlastník databáze) otevře transakci a zamkne řádek klienta `select … from clients where id = $1 for update` (zámky: `FOR UPDATE` odmítá každý jiný zámek řádku, i `FOR KEY SHARE`; PostgreSQL, tabulka „Conflicting Row-Level Locks“, ověřeno přes Context7). `deleteClient` čeká na `lockCard` (`FOR UPDATE`, `repository.ts:75-78`), přiřazení rezervace čeká na `exists` (`FOR KEY SHARE`, `repository.ts:44-47`, po advisory zámku zápisů `lockBookingWrites`, který je volný). Poslat oba požadavky v pořadí kroků a čekat, až oba čekají v `pg_locks` / `pg_stat_activity` (`wait_event_type = 'Lock'`, postup z `docs/decisions.md`, „Souběh v testech“); teprve pak transakci testu ukončit (`rollback`, i při pádu ve fixtuře). Pool aplikace má 2 spojení (`app_src/src/db/client.ts:25`): souběh je doložený pro dvě operace.
- Test se v kole A pokusí poslat smazání první a v kole B přiřazení první, ale pořadí, v jakém PostgreSQL čekajícím žádostem zámek přidělí, nezaručuje. **Vítěze proto test předem nepředepisuje (`docs/decisions.md`, ř. 37) a v obou kolech porovná konec s dvojicí přípustných konců, každý s úplným stavem v databázi** (stejně jako TC-16-08 a TC-16-20): konec 1 = smazání dřív (druhá operace dostane `CLIENT_NOT_FOUND` z `clientExists`, `bookings/api.ts:900-901`, text „Vyberte prosím klienta z nabídky.“), konec 2 = přiřazení dřív (smazání dostane `CLIENT_HAS_BOOKINGS` ze `removeCard`, `repository.ts:146`). Vždy platí: nikdy `UNEXPECTED`, žádná poznámka bez klienta, rezervace buď bez klienta a klient pryč, nebo s klientem a klient existuje. Hláška musí odpovídat konci, který nastal (podle stavu v databázi). Ve kole B nezávisí otisk smazání na přiřazení rezervace (verze karty ani poznámek se nemění, `api.ts:207`), proto smazání prochází až k cizímu klíči.
- Otázku smazání před zdržením získat tlačítkem „Smazat klienta“ (první odeslání bez `confirm`), pak odeslat „Smazat natrvalo“ ze stejné stránky.
- Přiřazení: detail potvrzené rezervace `/sprava/rezervace/<id>`, výběr klienta (`app_src/src/app/sprava/client-select.tsx`) a uložení; builder zjistí názvy lokátorů tam, kde je US-16 ještě nemá (chybějící lokátor je nález, ne důvod domýšlet).

### TC-17-66

- Čekající rezervace: potvrzení z detailu nebo z přehledu s výběrem klienta K (`confirmBooking`, `bookings/api.ts:625-668`, `clientExists` na řádku 653). Postup zámku a dvojice přípustných konců jako v TC-17-65. Konec 1: potvrzení dostane `CLIENT_NOT_FOUND` a rezervace zůstane `pending` (potvrzení se nezapíše: kontrola klienta je před `confirmPending`, `api.ts:652-657`). Konec 2: potvrzená rezervace patří klientovi a smazání ukáže `CLIENT_HAS_BOOKINGS`. Vítěz se předem nepředepisuje.

### TC-17-67

- Ruční zápis: `createManualBooking` (`bookings/api.ts:416-`), klient existující (hodnota je ID klienta, ne „new“, tedy bez kroku „návrhy shody“, `api.ts:462`). Formulář vyplnit hodnotami, které nevyvolají upozornění na pravidla (den D, 10:00 a 12:00, v pracovní době, služba z předpokladů), jinak by první odeslání vrátilo `needs_confirmation` místo zápisu. Rezervace se píše pod advisory zámkem a `clientExists` drží řádek (`FOR KEY SHARE`). Kontrola rezervace v databázi podle jedinečného jména zákazníka z formuláře. Dvojice přípustných konců jako v TC-17-65; v konci 1 se rezervace neuloží (`CLIENT_NOT_FOUND`, kontrola je před zápisem, `api.ts:460-469`). Vítěz se předem nepředepisuje.

### TC-17-68

- Přidání poznámky: `addNote` (`api.ts:117-134`) drží řádek klienta přes `exists` (`FOR KEY SHARE`). Konec 1 (smazání dřív): přidání vrátí `CLIENT_NOT_FOUND` (text „Vyberte prosím klienta z nabídky.“ je pro poznámku nepřesný, `cs.ts:394`; AK chce jen srozumitelnou hlášku, test ověří, že je to hláška v `alert` a není to `UNEXPECTED`). Konec 2 (poznámka dřív): `deleteClient` po zámku přečte nové poznámky, otisk se liší (`api.ts:207-208`), vrátí `needs_confirmation` s počtem poznámek 2 a nic nesmaže. Zde je „hláška“ druhé operace otázka s novým počtem. Dvě okna téhož klienta; poznámka z druhého okna má jedinečný text.
- Důkaz: v konci 1 žádný řádek `client_notes` s `client_id` klienta (cizí klíč `client_notes_client_id_clients_id_fk` by ho ani nepustil) a v auditu `client.deleted` pro něj; v konci 2 dvě poznámky klienta a v auditu žádný `client.deleted` pro něj. Vítěz se předem nepředepisuje.

### TC-17-69

- Selhání auditu: pravidlo v `qa.audit_fail_rules` s akcí `client.deleted` a `entity_id` klienta (tabulka a spouštěč: `scripts/lib/test-db.mjs:137-156`; `TestAuditFailure.arm` v `support/audit.ts` umí jen začátek jména zákazníka, builder ho rozšíří o `entity_id`, jak už počítá `docs/decisions.md` u US-10). Audit se zapisuje ve stejné transakci jako smazání (`api.ts:209-211`, `audit/api.ts:9-14`), chyba vrátí `UNEXPECTED` a transakce se vrátí zpět. Důkaz v databázi po kroku 2: klient a obě poznámky existují. **Kontrolní větev:** po zrušení pravidla (krok 3) projde stejné potvrzení (krok 4), jinak by test nepoznal, že za neúspěch mohlo právě pravidlo. Po chybě tlačítko „Smazat natrvalo“ zmizí (ukazuje se jen ve stavu otázky, `card-forms.tsx:125`), proto se v krocích 4 a 5 otázka získá znovu. Pravidlo odstranit vždy i při pádu (`disarm`, fixtura `auditFailure`).

### TC-17-70

- Výpis auditu klienta: `/sprava/audit?klient=<id>` (filtr podle klienta patří US-18, zde slouží jen k nalezení záznamů; kód `audit-section.tsx:65-69` vrací ID klienta a ID jeho rezervací). Po smazání vrací filtr jen ID klienta, takže záznamy zůstanou dohledatelné. Jméno klienta v řádku před smazáním je odkaz na kartu (`audit-section.tsx:51-55`), po smazání „(smazaný klient)“ (`audit-section.tsx:50`, `cs.ts:330`). Řádky najít podle `data-testid="audit-row"` a textu akce (`Karta klienta upravena`, `Poznámka přidána`, `Klient smazán`, `cs.ts:321-326`). Výpis je stránkovaný a sdílený s jinými testy: filtr klienta ho zúží jen na záznamy tohoto klienta, tři řádky. Telefon se mění proto, aby `client.updated` vznikl. „Jméno už tam není“ ověřit v textu celého řádku.

### TC-17-71

- Jako TC-17-60, jen klient nemá žádný řádek v `client_notes`. Otázka je `texts.admin.clients.deleteWarning(0)` (`cs.ts:221`, „Smazání nejde vrátit. S klientem zmizí i poznámky, počet: 0. V auditu zůstane jen záznam, že byl smazán.“; znění je jen z kódu, štítek `kód`, spec předepisuje jen „počet poznámek“). První odeslání bez `confirm` vrátí `needs_confirmation` s `noteCount` 0 (`api.ts:207-208`) a nic nemaže. Audit: jeden řádek `client.deleted`, `before = {"noteCount": "0"}`, `after is null`, bez jména, telefonu a adresy.
