# Test casy: Hromadné smazání zrušených rezervací ve dnech

Story: US-11

## Rozsah

- US-11/AK6
- US-11/AK7
- US-11/AK8
- US-11/AK9
- US-11/AK10
- US-11/AK11
- US-11/AK12
- US-11/AK13
- US-11/AK14
- US-11/AK15
- US-11/AK16
- US-11/AK17

## Odloženo

- US-11/AK1: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md`
- US-11/AK2: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md`
- US-11/AK3: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md`
- US-11/AK4: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md`
- US-11/AK5: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md`
- US-11/AK18: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md`

## Otázky pro zadavatele

Žádné.

## TC-11-21: Výběr jednoho dne ukáže počet a seznam zrušených rezervací, které v něm začínají, a zeptá se

- **AK:** US-11/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den X je volný blok dnů pro tento test. V něm jsou zrušené „Z1“ (09:00 až 10:00, u nás) a „Z2“ (11:00 až 12:00, u klienta doma, zrušila majitelka), zrušená „Zk“ (17:00 až 18:00, zrušil klient), čekající „P“ (13:00 až 14:00) a potvrzená „C“ (15:00 až 16:00). Zrušená „Zd“ je dne X-1 a zrušená „Zn“ dne X+1.
- **Kroky:**
  1. Majitelka otevře stránku pro zrušení dnů.
  2. Ve formuláři „Smazat zrušené rezervace natrvalo“ zadá „První den“ = X a „Poslední den“ nechá prázdné.
  3. Klikne na „Ukázat zrušené rezervace“.
  4. Přejde na jinou stránku správy a vrátí se.
- **Očekávaný výsledek:** Aplikace ukáže „Počet rezervací: 3“ a seznam zrušených rezervací dne se jménem a telefonem Z1, Z2 a Zk (nezáleží, kdo zrušil) a zeptá se (nabídne „Smazat natrvalo“). P a C v seznamu mazaných nejsou (jsou jen ve varování, TC-11-26), zrušené jiných dnů také ne. Nic se nesmaže. Po návratu je formulář prázdný a bez „Smazat natrvalo“.
- **Důkaz:** Pohled majitelky: počet, seznam a nabídka „Smazat natrvalo“; po návratu prázdný formulář. Databáze: všech sedm rezervací existuje beze změny, verze 1, bez záznamu v auditu.

## TC-11-22: Rozmezí dní ukáže zrušené rezervace všech dnů v rozmezí

- **AK:** US-11/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Rozmezí je X až X+2. V něm zrušené „Z1“ (den X, 09:00 až 10:00), „Z2“ (den X+1, 11:00 až 12:00), „Z3“ (den X+2, 14:00 až 15:00). Mimo rozmezí zrušené „Zd“ (den X-1) a „Ze“ (den X+3).
- **Kroky:**
  1. Majitelka zadá „První den“ = X a „Poslední den“ = X+2.
  2. Klikne na „Ukázat zrušené rezervace“.
- **Očekávaný výsledek:** Seznam obsahuje zrušené rezervace všech tří dnů a nic z jiných dnů. Nic se nesmaže.
- **Důkaz:** Pohled majitelky: „Počet rezervací: 3“, jména a telefony Z1, Z2, Z3 v pořadí podle začátku, bez Zd a Ze. Databáze: všech pět rezervací existuje, verze 1, bez záznamu v auditu.

## TC-11-23: Minulé dny jdou vybrat, ukážou zrušené rezervace a jde je smazat

- **AK:** US-11/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Dny jsou v minulosti: den Y je asi 15 dní před dneškem, rozmezí Y až Y+2 je celé v minulosti. Zrušené „Z1“ (den Y, 09:00 až 10:00), „Z2“ (den Y+1, 10:00 až 11:00), „Z3“ (den Y+2, 10:00 až 11:00) a mimo rozmezí zrušená „Zd“ (den Y-1).
- **Kroky:**
  1. Majitelka zadá jen den Y a klikne na „Ukázat zrušené rezervace“.
  2. Zadá rozmezí Y až Y+2 a klikne na „Ukázat zrušené rezervace“.
  3. Klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** Minulé dny aplikace nezamítne: ukáže počet a seznam zrušených rezervací a zeptá se. Po potvrzení smaže Z1, Z2 a Z3, Zd zůstane.
- **Důkaz:** Pohled majitelky: po kroku 1 „Počet rezervací: 1“ (Z1); po kroku 2 „Počet rezervací: 3“ (Z1, Z2, Z3, bez Zd) a nabídka „Smazat natrvalo“ je dostupná; žádná chyba. Databáze: po kroku 2 všechny čtyři existují beze změny; po kroku 3 Z1, Z2, Z3 v databázi nejsou, u každé právě jeden záznam „booking.deleted“; Zd zrušená, verze 1, bez záznamu.

## TC-11-24: Do seznamu patří rezervace, které v rozmezí začínají, ne ty, které do něj jen zasahují

- **AK:** US-11/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Zrušené rezervace: „E“ začíná dne X-1 v 23:30 a končí dne X v 00:30, „Zin“ je dne X 10:00 až 11:00, „H“ začíná dne X v 23:30 a končí dne X+1 v 00:30. Smazání bere rezervace, které v rozmezí začínají; zrušení (první dávka) bere i ty, které do něj zasahují. AK6 říká „které v těch dnech začínají“.
- **Kroky:**
  1. Majitelka zadá jen den X a klikne na „Ukázat zrušené rezervace“.
  2. Zadá jen den X-1 a klikne na „Ukázat zrušené rezervace“.
  3. Zadá jen den X+1 a klikne na „Ukázat zrušené rezervace“.
- **Očekávaný výsledek:** Den X ukáže Zin a H (začínají v něm). Den X-1 ukáže jen E. Den X+1 nic neukáže (nic v něm nezačíná, H do něj jen zasahuje) a aplikace to řekne. Nic se nesmaže.
- **Důkaz:** Pohled majitelky: krok 1 „Počet rezervací: 2“ (Zin, H), krok 2 „Počet rezervací: 1“ (E), krok 3 věta „Ve vybraných dnech není žádná zrušená rezervace.“ bez „Smazat natrvalo“. Databáze: E, Zin a H existují beze změny, bez záznamu v auditu.

## TC-11-25: Neplatné rozmezí při smazání nic nesmaže a vrátí chybu

- **AK:** US-11/AK6
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Den X má zrušenou „Z“ (10:00 až 11:00) a den X-1 zrušenou „Zd“ (10:00 až 11:00). Chyby jsou z kódu (štítek `kód`): AK6 jen říká, že se vybere den nebo souvislé rozmezí.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X a test zachytí tento požadavek.
  2. Test pošle kopii s „První den“ = X a „Poslední den“ = X-1.
  3. Test pošle kopii s prázdným „První den“.
  4. Test pošle kopii s „První den“ = „neplatne“.
  5. Test pošle kopii s „První den“ = X a „Poslední den“ = „zitra“.
  6. Test pošle kopii s „První den“ = X a „Poslední den“ = „0000-00-00“.
  7. Test pošle původní požadavek beze změny.
- **Očekávaný výsledek:** Neplatné rozmezí nic nesmaže ani nevypíše a aplikace vrátí chybu. Platný požadavek vrátí seznam jen se Z.
- **Důkaz:** Odpověď serveru: krok 2 chyba „konec před začátkem“, kroky 3 až 6 chyba „neplatný údaj“ (krok 6 dokazuje, že se údaj kontroluje dřív než pořadí dní), žádná odpověď neukáže seznam ani „provedeno“; krok 7 seznam jen se Z. Databáze: Z a Zd po každém kroku zrušené, verze 1, bez záznamu v auditu.

## TC-11-26: Nezrušené rezervace ve dnech se vypíšou ve varování s počtem a důvodem a zůstanou, zrušené se smažou

- **AK:** US-11/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X má zrušenou „Z1“ (09:00 až 10:00), čekající „P“ (11:00 až 12:00) a potvrzenou „C“ (13:00 až 14:00).
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X.
  2. Klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** K seznamu mazaných aplikace přidá varování s počtem a seznamem nezrušených rezervací (P a C) a s důvodem, že se musí nejdřív zrušit. Zrušená Z1 se smaže i tak, P a C zůstanou.
- **Důkaz:** Pohled majitelky: po kroku 1 seznam mazaných „Počet rezervací: 1“ (Z1) a zvlášť varování o dvou nezrušených rezervacích s jmény a telefony P a C, s větou o důvodu (nejdřív zrušte formulářem výše) a „Tyto rezervace smazání nezmění.“; po kroku 2 „Smazáno natrvalo:“ se Z1 a varování s P a C dál. Databáze: Z1 v databázi není, právě jeden záznam „booking.deleted“; P čekající a C potvrzená, verze 1, bez záznamu.

## TC-11-27: Počet nezrušených rezervací ve varování: jedna, čtyři a pět

- **AK:** US-11/AK7
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Tři kola, každé s vlastním dnem X. V každém je jedna zrušená „Z“ (08:00 až 09:00) a po jedné hodině od 09:00 nezrušené rezervace, střídavě čekající a potvrzené: 1. kolo jedna, 2. kolo čtyři, 3. kolo pět. Znění věty se mění podle počtu (jedna, 2 až 4, 5 a víc); dvojku už pokrývá TC-11-26. Znění je z kódu (štítek `kód`): AK7 říká jen „s jejich počtem“.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X.
  2. Test uklidí a zopakuje krok 1 pro další kolo.
- **Očekávaný výsledek:** Varování v každém kole obsahuje správný počet nezrušených rezervací, jejich seznam a důvod. Nic se nesmaže.
- **Důkaz:** Pohled majitelky: ve formuláři „Počet rezervací: 1“ (Z) a varování s nadpisem pro 1, 4 a 5 nezrušených rezervací a se všemi jejich jmény a telefony. Databáze: všechny rezervace beze změny, bez záznamu v auditu.

## TC-11-28: Čekající a potvrzenou rezervaci jde smazat až po zrušení

- **AK:** US-11/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X má zrušenou „Z“ (09:00 až 10:00), čekající „P“ (11:00 až 12:00) a potvrzenou „C“ (13:00 až 14:00). Majitelka postupuje podle věty na stránce: nejdřív zrušit, pak smazat.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X (varování s P a C).
  2. Ve formuláři „Zrušit rezervace ve dnech“ ukáže rezervace dne X a klikne na „Zrušit vše“.
  3. Ve formuláři smazání znovu ukáže zrušené rezervace dne X.
  4. Klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** Nezrušené rezervace se nejdřív zruší a teprve potom jdou smazat spolu se zrušenou. Varování zmizí, protože už žádná nezrušená není.
- **Důkaz:** Pohled majitelky: po kroku 3 „Počet rezervací: 3“ se jmény Z, P, C a žádné varování. Databáze: po kroku 2 P a C zrušené majitelkou ve verzi 2 s jedním záznamem „booking.cancelled“; po kroku 4 žádná ze tří v databázi není, u každé právě jeden záznam „booking.deleted“ (původně zrušená), u P a C zůstal i záznam „booking.cancelled“.

## TC-11-29: Nezrušená rezervace, která přibyla po zobrazení seznamu, se nesmaže nikdy

- **AK:** US-11/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X má zrušenou „Z“ (09:00 až 10:00). Čekající „Pn“ (14:00 až 15:00) test zapíše až po zobrazení seznamu. Čekající ani potvrzenou hromadné smazání nikdy nesmaže (AK7, AK9), zrušené „jde smazat i tak“, proto se smazání provede hned při prvním potvrzení.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X.
  2. Test zapíše Pn přímo do databáze.
  3. Majitelka klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** Smazání proběhne hned: Z se smaže, Pn zůstane čekající a nevznikne o ní žádný záznam. Varování o nezrušených po provedení ukazuje i Pn.
- **Důkaz:** Pohled majitelky: „Smazáno natrvalo:“ se Z a varování s Pn. Databáze: Z v databázi není, právě jeden záznam „booking.deleted“; Pn čekající, verze 1, bez záznamu.

## TC-11-30: Věta o tom, že jde smazat jen zrušené rezervace, je napsaná na stránce u tlačítka smazání

- **AK:** US-11/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Den X má jednu zrušenou „Z“ (09:00 až 10:00), jen aby se po prvním kroku ukázalo „Smazat natrvalo“. Věta zní: „Z bezpečnostních důvodů jde smazat jen zrušené rezervace. Rezervaci, která čeká nebo je potvrzená, nejdřív zrušte formulářem výše.“
- **Kroky:**
  1. Majitelka otevře stránku pro zrušení dnů a přejde na formulář „Smazat zrušené rezervace natrvalo“.
  2. Majitelka ukáže zrušené rezervace dne X.
  3. Majitelka klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** Věta je viditelně napsaná ve formuláři smazání hned po otevření stránky, po prvním kroku (u tlačítka „Smazat natrvalo“) i po provedení. Je to text na stránce, ne ikona s nápovědou.
- **Důkaz:** Pohled majitelky: ve všech třech okamžicích je věta viditelná ve formuláři smazání, v plném znění, jako běžný odstavec (ne jen v nápovědě tlačítka).

## TC-11-31: Potvrzení smaže všechny zrušené rezervace ze seznamu, každá dostane záznam bez osobních údajů

- **AK:** US-11/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Rozmezí je X až X+1. Zrušené „Z1“ (den X, 09:00 až 10:00, u nás, s jedinečnou poznámkou), zrušená „Z2“ (den X+1, 11:00 až 12:00, u klienta doma, s jedinečnou adresou a poznámkou, zrušila majitelka) a zrušená „Zk“ (den X+1, 15:00 až 16:00, zrušil klient). Mimo smazání zůstanou čekající „P“ (den X, 13:00 až 14:00) a zrušená „Zout“ (den X+2).
- **Kroky:**
  1. Majitelka zadá X až X+1 a klikne na „Ukázat zrušené rezervace“.
  2. Klikne na „Smazat natrvalo“.
  3. Znovu zadá X až X+1 a klikne na „Ukázat zrušené rezervace“.
- **Očekávaný výsledek:** Všechny tři zrušené rezervace jsou smazané natrvalo (i ta zrušená klientem), každá má vlastní záznam „booking.deleted“ a v záznamu nejsou osobní údaje klienta. P a Zout zůstanou. Při opakovaném ukázání aplikace řekne, že žádná zrušená rezervace není, a ve varování je P.
- **Důkaz:** Pohled majitelky: po kroku 2 „Smazáno natrvalo:“ se jmény a telefony Z1, Z2, Zk. Databáze: Z1, Z2 a Zk v databázi nejsou. U každé právě jeden záznam „booking.deleted“ (majitelka, po: nic) s údaji jen o stavu (zrušená), začátku, místu a názvu služby. Celý záznam neobsahuje jméno, telefon, adresu ani poznámku. Žádný jiný záznam těchto tří rezervací. P čekající a Zout zrušená, verze 1, bez záznamu.

## TC-11-32: Hranice dne v běžný zimní a letní den: půlnoc po posledním dni se nesmaže

- **AK:** US-11/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Dvě kola s vlastními daty: zimní den X (první 10. leden aspoň 100 dní po dnešku) a letní den X (první 10. červenec aspoň 100 dní po dnešku). V každém kole je rozmezí jen den X a zrušené rezervace: „B0“ začíná dne X-1 v 23:30 a končí dne X v 00:30 (začíná den před), „B1“ začíná přesně o půlnoci prvního dne (00:00 až 01:00), „B2“ začíná dne X v 23:30 a končí po půlnoci, „B3“ začíná přesně o půlnoci dne po rozmezí (00:00 až 01:00). Správná je pražská půlnoc, ne půlnoc UTC.
- **Kroky:**
  1. Majitelka zadá jen den X a klikne na „Ukázat zrušené rezervace“.
  2. Klikne na „Smazat natrvalo“.
  3. Test uklidí a zopakuje kroky 1 a 2 pro druhé kolo.
- **Očekávaný výsledek:** V obou kolech se smažou B1 a B2 a nesmažou se B0 a B3: rezervace začínající o půlnoci dne po rozmezí se nesmaže. Hranice se počítají od půlnoci do půlnoci pražského času.
- **Důkaz:** Pohled majitelky: „Počet rezervací: 2“ (B1, B2). Databáze: B1 a B2 v databázi nejsou, u každé právě jeden záznam „booking.deleted“; B0 a B3 zrušené, verze 1, bez záznamu.

## TC-11-33: Hranice dne v den přechodu na letní čas

- **AK:** US-11/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jarní den S (poslední neděle března, den má 23 hodin). Rozmezí je jen den S. Zrušené rezervace (po hodině): „S0“ začíná den před v 23:30 pražského času, „S1“ přesně o půlnoci dne S, „S2“ v první hodině po vynechané (03:00), „S3“ v 23:30 dne S (končí po půlnoci), „S4“ přesně o půlnoci po dni S. Hranice vypočtená jako 24 hodin od začátku dne by do seznamu zařadila S4.
- **Kroky:**
  1. Majitelka zadá jen den S a klikne na „Ukázat zrušené rezervace“.
  2. Klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** Smažou se S1, S2 a S3, nesmažou se S0 a S4: i v den přechodu času se hranice počítají od půlnoci do půlnoci pražského času.
- **Důkaz:** Pohled majitelky: „Počet rezervací: 3“ (S1, S2, S3). Databáze: S1, S2, S3 v databázi nejsou, u každé právě jeden záznam „booking.deleted“; S0 a S4 zrušené, verze 1, bez záznamu.

## TC-11-34: Hranice dne v den přechodu na zimní čas

- **AK:** US-11/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Podzimní den A (poslední neděle října, den má 25 hodin). Rozmezí je jen den A. Zrušené rezervace (po hodině): „A0“ začíná den před v 23:30, „A1“ přesně o půlnoci dne A, „A2“ a „A3“ v noci ve dvou stejných pražských 02:30 (před a po změně času, liší se jen okamžikem), „A4“ v 23:30 dne A (končí po půlnoci), „A5“ přesně o půlnoci po dni A. Hranice vypočtená jako 24 hodin od začátku dne by vyřadila A4.
- **Kroky:**
  1. Majitelka zadá jen den A a klikne na „Ukázat zrušené rezervace“.
  2. Klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** Smažou se A1, A2, A3 a A4, nesmažou se A0 a A5. Obě opakované noční hodiny patří do dne přechodu.
- **Důkaz:** Pohled majitelky: „Počet rezervací: 4“ (A1 až A4). Databáze: A1 až A4 v databázi nejsou, u každé právě jeden záznam „booking.deleted“; A0 a A5 zrušené, verze 1, bez záznamu.

## TC-11-35: Zrušená rezervace pozdě poslední den rozmezí (23:30) se smaže

- **AK:** US-11/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Dvě kola s vlastními dny. 1. kolo: rozmezí X až X+2; zrušené „K0“ (den X, 09:00 až 10:00), „K1“ (den X+2, 23:30 až 00:30), „K2“ (den X+2, 23:59 až 00:59) a „K3“ (den X+3, 00:00 až 01:00, po rozmezí). 2. kolo: jen den X (pole „Poslední den“ prázdné); zrušené „K4“ (den X, 23:30 až 00:30) a „K5“ (den X+1, 00:00 až 01:00).
- **Kroky:**
  1. Majitelka zadá rozmezí kola a klikne na „Ukázat zrušené rezervace“.
  2. Klikne na „Smazat natrvalo“.
  3. Test uklidí a zopakuje kroky 1 a 2 pro druhé kolo.
- **Očekávaný výsledek:** Rezervace začínající pozdě v poslední den rozmezí se smaže. 1. kolo: smažou se K0, K1 a K2, K3 ne. 2. kolo: smaže se K4, K5 ne.
- **Důkaz:** Pohled majitelky: v 1. kole „Počet rezervací: 3“, ve 2. kole „Počet rezervací: 1“. Databáze: smazané rezervace v databázi nejsou, u každé právě jeden záznam „booking.deleted“; K3 a K5 zrušené, verze 1, bez záznamu.

## TC-11-36: Dny bez zrušené rezervace nic nesmažou a aplikace to řekne

- **AK:** US-11/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Tři kola, každé s vlastním dnem X. 1. kolo: den X bez jakékoli rezervace. 2. kolo: den X jen s čekající „P“ (09:00 až 10:00) a potvrzenou „C“ (11:00 až 12:00); nezrušené se hromadně nemažou (AK7). 3. kolo: den X bez rezervace, ale zrušená „Zd“ začíná dne X-1 v 23:30 a končí dne X (do dne jen zasahuje) a zrušená „Zn“ začíná hned po dni (X+1, 00:00).
- **Kroky:**
  1. Majitelka zadá jen den X a klikne na „Ukázat zrušené rezervace“.
  2. Test uklidí a zopakuje krok 1 pro další kolo.
- **Očekávaný výsledek:** Když ve vybraných dnech není žádná zrušená rezervace, nic se nesmaže a aplikace to řekne. „Smazat natrvalo“ se nenabídne. Ve 2. kole je ve varování vidět P a C, protože zůstaly.
- **Důkaz:** Pohled majitelky: věta „Ve vybraných dnech není žádná zrušená rezervace.“, bez seznamu mazaných a bez „Smazat natrvalo“; ve 2. kole varování s P a C. Databáze: všechny rezervace existují, verze 1, bez záznamu v auditu.

## TC-11-37: Potvrzení smazání k jinému rozmezí dní nic nesmaže a aplikace ukáže nový seznam

- **AK:** US-11/AK13
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Původní rozmezí je X až X+1. Zrušené „Z1“ (den X, 09:00 až 10:00) a „Z2“ (den X+1, 10:00 až 11:00). Dny X-1 a X+2 jsou prázdné, takže rozšířené rozmezí má stejný seznam a liší se jen rozmezím.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace X až X+1 a test zachytí požadavek, který odesílá „Smazat natrvalo“, odeslání z prohlížeče ale zruší.
  2. Test pošle kopii s „Poslední den“ = X+2.
  3. Test pošle kopii s „První den“ = X-1.
  4. Test pošle kopii s „Poslední den“ = X (zkrácení).
  5. Test pošle kopii s „První den“ = X+1 a „Poslední den“ = X+2 (posun).
  6. Test pošle kopii bez „Poslední den“ (jen den X).
  7. Test pošle původní požadavek beze změny.
- **Očekávaný výsledek:** Potvrzení k jinému rozmezí nic nesmaže a aplikace ukáže nový seznam pro nové rozmezí. Původní potvrzení pro původní rozmezí smaže obě rezervace.
- **Důkaz:** Odpověď serveru: v krocích 2 až 6 seznam pro nové rozmezí (kroky 2 a 3 se Z1 i Z2, krok 4 jen Z1, krok 5 jen Z2, krok 6 jen Z1) a nové potvrzení, žádná odpověď neříká „provedeno“; krok 7 „provedeno“. Databáze: po krocích 2 až 6 Z1 a Z2 zrušené, verze 1, bez záznamu v auditu; po kroku 7 Z1 a Z2 v databázi nejsou, u každé jeden záznam „booking.deleted“.

## TC-11-38: Seznam zrušených se mezi zobrazením a potvrzením změnil: nic se nesmaže a aplikace ukáže nový seznam

- **AK:** US-11/AK13
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Tři kola, každé s vlastním dnem X, majitelka ve dvou záložkách A a B. V záložce A je ukázaný seznam s „Smazat natrvalo“. Všechna kola mají zrušenou „Z1“ (09:00 až 10:00) a zrušenou „Z2“ (10:00 až 11:00). Změna v 1. kole: test zapíše další zrušenou „Z3“ (11:00 až 12:00), seznam přibyl. Ve 2. kole majitelka v záložce B smaže Z2 jednotlivě (US-10), seznam se zmenšil. Ve 3. kole je navíc čekající „P“ (13:00 až 14:00), jen ve varování, a majitelka ji v záložce B zruší („Ruším já“), takže přijde do seznamu.
- **Kroky:**
  1. V záložce A majitelka ukáže zrušené rezervace dne X.
  2. Provede se změna kola (zápis testu, nebo záložka B).
  3. V záložce A majitelka klikne na „Smazat natrvalo“.
  4. V záložce A klikne na nové „Smazat natrvalo“.
  5. Test uklidí a zopakuje kroky 1 až 4 pro další kolo.
- **Očekávaný výsledek:** Zastaralé potvrzení nic nesmaže a aplikace ukáže nový seznam: v 1. kole se třemi rezervacemi, ve 2. kole jen se Z1, ve 3. kole se Z1, Z2 a P. Po novém potvrzení se smažou rezervace z nového seznamu.
- **Důkaz:** Pohled majitelky: po kroku 3 počet 3, 1 a 3 a jména s telefony podle kola. Databáze: po kroku 3 se nic nezměnilo proti stavu po kroku 2 a nevznikl žádný nový záznam „booking.deleted“ (ve 2. kole je jediný záznam u Z2 ze záložky B, ve 3. kole jediný „booking.cancelled“ u P); po kroku 4 rezervace z nového seznamu v databázi nejsou, u každé právě jeden záznam „booking.deleted“.

## TC-11-39: Potvrzení pro stejné rezervace, z nichž se jedna změnila, nic nesmaže

- **AK:** US-11/AK14
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Dvě kola, každé s vlastním dnem X a se zrušenými „Z1“ (09:00 až 10:00) a „Z2“ (11:00 až 12:00). Aplikace zrušenou rezervaci upravit neumí (ALREADY_CANCELLED), proto změnu nahradí příprava: test přímo v databázi zvýší verzi Z2 o 1. V 1. kole k tomu změní telefon a poznámku Z2 (jako by ji někdo upravil), ve 2. kole jen verzi. Spec M-12/AK4: potvrzení platí jen pro stejný seznam „v jejich verzích“.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X.
  2. Test změní Z2 podle kola.
  3. Majitelka klikne na „Smazat natrvalo“.
  4. Majitelka klikne na nové „Smazat natrvalo“.
  5. Test uklidí a zopakuje kroky 1 až 4 pro 2. kolo.
- **Očekávaný výsledek:** Stejná čísla rezervací, ale jedna změněná: nic se nesmaže a aplikace ukáže nový seznam (v 1. kole s novým telefonem Z2). Po novém potvrzení se smažou obě. Platí v obou kolech.
- **Důkaz:** Pohled majitelky: po kroku 3 „Počet rezervací: 2“, jména a telefony Z1 a Z2 (v 1. kole s novým telefonem Z2, starý telefon na stránce není). Databáze: po kroku 3 Z1 a Z2 existují, Z2 ve verzi 2 (v 1. kole se změněným telefonem a poznámkou), žádný záznam „booking.deleted“; po kroku 4 obě v databázi nejsou, u každé jeden záznam „booking.deleted“.

## TC-11-40: Potvrzení vydané pro hromadné zrušení smazání nespustí

- **AK:** US-11/AK15
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Den X má zrušenou „Z“ (09:00 až 10:00) a čekající „P“ (11:00 až 12:00). Dvě podoby cizího potvrzení: (a) skutečné potvrzení z formuláře zrušení pro den X, (b) potvrzení smazání, ve kterém je změněná jen operace. Potvrzení je prostý text bez podpisu (štítek `kód`), takže (b) jde vyrobit jednoduchou náhradou slova. Samostatně se (b) zkouší proto, že ve skutečném průběhu se potvrzení zrušení a smazání liší už seznamem rezervací.
- **Kroky:**
  1. Majitelka ve formuláři zrušení ukáže rezervace dne X (jen P) a test si zapíše potvrzení, ale nic nepotvrdí.
  2. Majitelka ve formuláři smazání ukáže zrušené rezervace dne X a test zachytí požadavek „Smazat natrvalo“, odeslání z prohlížeče zruší.
  3. Test pošle kopii požadavku smazání s potvrzením (a) z formuláře zrušení.
  4. Test pošle kopii s potvrzením smazání, ve kterém je slovo „deleteRange“ nahrazeno slovem „cancelRange“.
  5. Test pošle původní požadavek smazání beze změny.
- **Očekávaný výsledek:** Potvrzení vydané pro zrušení nic nesmaže: ani skutečné z formuláře zrušení, ani to, které se od správného liší jen operací. Správné potvrzení smaže Z.
- **Důkaz:** Odpověď serveru: v krocích 3 a 4 žádost o nové potvrzení se správným potvrzením smazání, žádná chyba a žádné „provedeno“; krok 5 „provedeno“. Databáze: po krocích 3 a 4 Z zrušená, P čekající, verze 1, bez záznamu v auditu; po kroku 5 Z v databázi není, jeden záznam „booking.deleted“, P čekající, verze 1, bez záznamu.

## TC-11-41: Při selhání zápisu auditu u jedné rezervace se nesmaže žádná

- **AK:** US-11/AK16
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X má zrušené „Z1“ (09:00 až 10:00), „Z2“ (11:00 až 12:00) a „Z3“ (14:00 až 15:00, zpracuje se poslední). Zápis auditu smazání u Z3 je v databázi uměle vyvolaný chybou.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X a klikne na „Smazat natrvalo“.
  2. Test chybu zápisu auditu odstraní.
  3. Majitelka znovu ukáže zrušené rezervace dne X a klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** Když zápis auditu u jedné rezervace selže, nesmaže se žádná, ani Z1 a Z2, které se zpracovávají dřív. Majitelka dostane obecnou chybovou hlášku „Něco se pokazilo. Zkuste to prosím znovu.“ Po odstranění příčiny se smažou všechny tři.
- **Důkaz:** Pohled majitelky: po kroku 1 hláška „Něco se pokazilo. Zkuste to prosím znovu.“ a bez „Smazat natrvalo“. Databáze: po kroku 1 všechny tři existují, zrušené, verze 1, žádný záznam „booking.deleted“; po kroku 3 žádná v databázi není, u každé právě jeden záznam „booking.deleted“. Změna po kroku 1 je chyba aplikace; když chyba auditu při přípravě nezabrala, test skončí jako zablokovaný.

## TC-11-42: Při selhání samotného smazání u jedné rezervace se nesmaže žádná

- **AK:** US-11/AK16
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Data jako v TC-11-41, ale bez chyby auditu: smazání Z3 databáze odmítne uměle. Dvě kola: 1. kolo s chybou při smazání, 2. kolo, kdy smazání Z3 tiše nezmění nic (žádná chyba, nula smazaných řádků).
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X a klikne na „Smazat natrvalo“.
  2. Test umělou překážku odstraní.
  3. Majitelka znovu ukáže zrušené rezervace dne X a klikne na „Smazat natrvalo“.
  4. Test uklidí a zopakuje kroky 1 až 3 pro 2. kolo.
- **Očekávaný výsledek:** Když se smazání jedné rezervace nepovede, nesmaže se žádná. Po odstranění příčiny se smažou všechny tři. Platí v obou kolech.
- **Důkaz:** Pohled majitelky: po kroku 1 hláška „Něco se pokazilo. Zkuste to prosím znovu.“ Databáze: po kroku 1 všechny tři existují, zrušené, verze 1, žádný záznam „booking.deleted“; po kroku 3 žádná z nich v databázi není, u každé právě jeden záznam „booking.deleted“.

## TC-11-43: Totéž potvrzení smazání odeslané podruhé nesmaže nic dalšího a aplikace nespadne

- **AK:** US-11/AK17
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Den X má zrušené „Z1“ (09:00 až 10:00) a „Z2“ (11:00 až 12:00). Zrušenou „Z3“ (14:00 až 15:00) test zapíše později. Druhé odeslání po provedení vidí prázdný seznam, vrátí prázdný výsledek a o potvrzení nerozhoduje (štítek `kód`): AK17 říká „nesmaže nic dalšího a nespadne“.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X a test zachytí požadavek „Smazat natrvalo“, odeslání z prohlížeče zruší.
  2. Test pošle požadavek (první odeslání).
  3. Test pošle totéž znovu (druhé odeslání).
  4. Majitelka obnoví stránku a znovu ukáže zrušené rezervace dne X.
  5. Test zapíše Z3 a pošle totéž potvrzení potřetí.
- **Očekávaný výsledek:** Druhé odeslání téhož potvrzení nic dalšího nesmaže a aplikace nespadne. Nevznikne žádný další záznam. Potvrzení, které platilo pro jiný seznam, nesmaže ani později přibyvší Z3.
- **Důkaz:** Odpověď serveru: krok 2 „provedeno“ s oběma rezervacemi; krok 3 „provedeno“ s prázdným seznamem a bez chyby; krok 5 žádost o nové potvrzení (seznam se Z3). Pohled majitelky: po kroku 4 věta „Ve vybraných dnech není žádná zrušená rezervace.“ a aplikace funguje dál. Databáze: po kroku 2 Z1 a Z2 v databázi nejsou, u každé právě jeden záznam „booking.deleted“; po kroku 3 stejné záznamy (počet záznamů se nezvýšil); po kroku 5 Z3 zrušená, verze 1, bez záznamu.

## TC-11-44: Potvrzení smazání odeslané ze druhé záložky po provedení v první nic nesmaže a stránka nespadne

- **AK:** US-11/AK17
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X má zrušené „Z1“ (09:00 až 10:00) a „Z2“ (11:00 až 12:00). Majitelka je přihlášená ve dvou záložkách A a B. V obou je po zobrazení seznamu „Smazat natrvalo“ se stejným potvrzením.
- **Kroky:**
  1. V záložce A majitelka ukáže zrušené rezervace dne X, v záložce B totéž.
  2. V záložce A klikne na „Smazat natrvalo“.
  3. V záložce B klikne na „Smazat natrvalo“ (stejné potvrzení podruhé).
- **Očekávaný výsledek:** Druhé odeslání téhož potvrzení nic dalšího nesmaže a aplikace nespadne: záložka B ukáže, že žádná zrušená rezervace není, bez chyby.
- **Důkaz:** Pohled majitelky: v záložce B věta „Ve vybraných dnech není žádná zrušená rezervace.“, žádná chyba, formulář je použitelný. Databáze: po kroku 2 Z1 a Z2 v databázi nejsou, u každé jeden záznam „booking.deleted“; po kroku 3 stejné záznamy.

## TC-11-45: Dvě totožná potvrzení smazání odeslaná souběžně smažou rezervace jen jednou

- **AK:** US-11/AK17
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Den X má zrušené „Z1“ (09:00 až 10:00) a „Z2“ (11:00 až 12:00). Souběh se vynutí podle TK-04: test drží zámek zápisů a pošle dvě totožné kopie potvrzení, které obě čekají na tento zámek.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X a test zachytí požadavek „Smazat natrvalo“, odeslání z prohlížeče zruší.
  2. Test vezme zámek zápisů a pošle dvě totožné kopie požadavku.
  3. Test počká, až obě kopie čekají na zámek, a zámek uvolní.
- **Očekávaný výsledek:** Souběžné totožné potvrzení smaže rezervace jen jednou a žádná z odpovědí není chyba: jedna odpověď smazala obě rezervace, druhá nic.
- **Důkaz:** Odpověď serveru: obě odpovědi „provedeno“, žádná chyba; seznam smazaných je u právě jedné odpovědi Z1 a Z2 (každá jednou), u druhé prázdný. Databáze: Z1 a Z2 v databázi nejsou, u každé právě jeden záznam „booking.deleted“.

## TC-11-46: Požadavek na smazání bez platného potvrzení nic nesmaže

- **AK:** US-11/AK6
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Den X má zrušené „Z1“ (09:00 až 10:00) a „Z2“ (11:00 až 12:00). Test je obdoba TC-11-02 pro smazání. Potvrzení se porovnává přesným textem (štítek `kód`): AK6 říká „do potvrzení se nic nesmaže“.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X a test zachytí požadavek „Smazat natrvalo“, odeslání z prohlížeče zruší.
  2. Test pošle kopii bez potvrzení.
  3. Test pošle kopii s prázdným potvrzením.
  4. Test pošle kopii s potvrzením „x“.
  5. Test pošle původní požadavek beze změny.
- **Očekávaný výsledek:** Bez platného potvrzení se nic nesmaže: server znovu žádá o potvrzení. Původní požadavek smaže Z1 a Z2, takže rozhodlo potvrzení, ne ostatní údaje.
- **Důkaz:** Odpověď serveru: kroky 2 až 4 žádost o potvrzení se stejným potvrzením jako v kroku 1, bez „provedeno“ a bez chyby; krok 5 „provedeno“ se Z1 a Z2. Databáze: po krocích 2 až 4 Z1 a Z2 zrušené, verze 1, bez záznamu „booking.deleted“; po kroku 5 v databázi nejsou, u každé právě jeden záznam „booking.deleted“.

## TC-11-47: Když před potvrzením zmizí poslední zrušená rezervace ze seznamu, nic se nesmaže a aplikace to řekne

- **AK:** US-11/AK13
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X má jedinou zrušenou „Z“ (09:00 až 10:00) a čekající „P“ (11:00 až 12:00), která je jen ve varování. Majitelka je přihlášená ve dvou záložkách A a B. Chování je z kódu (štítek `kód`): AK13 říká „ukáže nový seznam“, nový seznam je tu prázdný.
- **Kroky:**
  1. V záložce A majitelka ukáže zrušené rezervace dne X.
  2. V záložce B majitelka smaže Z jednotlivě (US-10).
  3. V záložce A klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** Seznam se změnil, zastaralé potvrzení nic nesmaže a aplikace řekne, že žádná zrušená rezervace už není. P zůstane.
- **Důkaz:** Pohled majitelky: věta „Ve vybraných dnech není žádná zrušená rezervace.“ a ve varování P. Databáze: Z v databázi není, právě jeden záznam „booking.deleted“ (ze záložky B; po kroku 3 nepřibyl); P čekající, verze 1, bez záznamu.

## TC-11-48: Změna dnů ve formuláři po zobrazení seznamu: potvrzení smazání nic nesmaže a formulář ukáže nový seznam

- **AK:** US-11/AK13
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Původní rozmezí je X až X+1, po změně X až X+2. Zrušené „Z1“ (den X, 09:00 až 10:00), „Z2“ (den X+1, 10:00 až 11:00) a „Z3“ (den X+2, 10:00 až 11:00). Test doplňuje TC-11-37: tady jde o skutečné chování formuláře, kdy majitelka po zobrazení seznamu přepíše „Poslední den“ a klikne na „Smazat natrvalo“ (tlačítko odešle `from`, `to` i `confirm` z jednoho formuláře).
- **Kroky:**
  1. Majitelka zadá „První den“ = X a „Poslední den“ = X+1 a klikne na „Ukázat zrušené rezervace“ (seznam Z1 a Z2).
  2. Přepíše „Poslední den“ na X+2.
  3. Klikne na „Smazat natrvalo“.
  4. Klikne na nové „Smazat natrvalo“.
- **Očekávaný výsledek:** Potvrzení k jinému rozmezí, než pro které se ukázal seznam, nic nesmaže a aplikace ukáže nový seznam pro nové rozmezí se třemi rezervacemi. Po novém potvrzení se smažou všechny tři.
- **Důkaz:** Pohled majitelky: po kroku 3 „Počet rezervací: 3“, jména a telefony Z1, Z2, Z3 a v poli „Poslední den“ je X+2. Databáze: po kroku 3 všechny tři zrušené, verze 1, bez záznamu v auditu; po kroku 4 v databázi nejsou, u každé právě jeden záznam „booking.deleted“.

## TC-11-49: Zrušená rezervace vyměněná za jinou ve stejném termínu a verzi: potvrzení smazání nic nesmaže

- **AK:** US-11/AK13
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X má zrušené „Z1“ (09:00 až 10:00) a „Z2“ (11:00 až 12:00), obě ve verzi 1. Po zobrazení seznamu test Z2 smaže a na stejný termín (11:00 až 12:00) zapíše novou zrušenou „Z3“ s jiným jménem a telefonem, také ve verzi 1. Počet rezervací i jejich verze zůstanou stejné, liší se jen číslo jedné rezervace. Doplňuje TC-11-38 a 39.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X (seznam Z1 a Z2).
  2. Test Z2 smaže a zapíše Z3.
  3. Majitelka klikne na „Smazat natrvalo“.
  4. Majitelka klikne na nové „Smazat natrvalo“.
- **Očekávaný výsledek:** Seznam se změnil (jiná rezervace ve stejném termínu), proto zastaralé potvrzení nic nesmaže a aplikace ukáže nový seznam se Z1 a Z3. Až po novém potvrzení se smažou Z1 a Z3.
- **Důkaz:** Pohled majitelky: po kroku 3 „Počet rezervací: 2“, jméno a telefon Z1 a Z3, jméno a telefon Z2 tam nejsou. Databáze: po kroku 3 Z1 i Z3 existují, zrušené, verze 1, bez záznamu „booking.deleted“; po kroku 4 obě v databázi nejsou, u každé právě jeden záznam „booking.deleted“.

## TC-11-50: Varování o nezrušených rezervacích ukazuje jen ty, které ve dnech začínají

- **AK:** US-11/AK7
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X má zrušenou „Z“ (09:00 až 10:00) a čekající „Pin“ (11:00 až 12:00). Mimo výběr jsou čekající „Pv“ (začíná dne X-1 v 23:30 a končí dne X v 00:30) a potvrzená „Cn“ (den X+1, 00:00 až 01:00, začíná přesně po půlnoci dne). Že se nezrušené berou podle začátku jako zrušené, je z kódu (štítek `kód`): AK7 říká jen „ve vybraných dnech“, specifikace M-12/AK3 sleduje začátek.
- **Kroky:**
  1. Majitelka zadá jen den X a klikne na „Ukázat zrušené rezervace“.
  2. Klikne na „Smazat natrvalo“.
- **Očekávaný výsledek:** Varování obsahuje jen Pin (jedna nezrušená rezervace); Pv ani Cn v něm nejsou. Po potvrzení se smaže Z a Pin, Pv i Cn zůstanou beze změny.
- **Důkaz:** Pohled majitelky: po kroku 1 i po kroku 2 varování o jedné nezrušené rezervaci s jménem a telefonem Pin, bez Pv a Cn. Databáze: Z v databázi není, právě jeden záznam „booking.deleted“; Pin, Pv a Cn čekající nebo potvrzené, verze 1, bez záznamu.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují. Dávka přebírá beze změny oddíl „Pro automatizaci“ z `docs/test-cases/US-11-hromadne-zruseni.md` (Společné: stránka a prvky, dva kroky a otisk, čekání na odpověď podle `useActionState`, čtení odpovědí jako strukturovaného výsledku, co operace zasáhne, blok dnů a cizí data, pojistka proti chybnému výběru, čas, data, čtení stavu, důkaz uložení, odpověď, která není očekávaná, selhání auditu a změny řádku, úklid, pomocníci) a tím i zásady US-10. Tady jsou jen doplňky.

### Společné

- **Formulář smazání.** „Smazat zrušené rezervace natrvalo“ (`delete-range-form.tsx`): vysvětlující věta (`texts.admin.deleteRange.safety`) je na stránce vždy, tlačítko „Ukázat zrušené rezervace“ a po prvním kroku „Smazat natrvalo“. V kroku „ukázat“ je „Počet rezervací: N“ samostatný odstavec před seznamem mazaných (`delete-range-form.tsx:28-31`), po provedení je počet nápovědou seznamu „Smazáno natrvalo:“. Texty z `data/` (zdroj `app_src/src/texts/cs.ts:179-198`, štítek `kód`): „Natrvalo smažete tyto zrušené rezervace:“, „Smazání nejde vrátit. Smaže všechny najednou, nebo žádnou. V auditu zůstane jen datum a čas.“, „Smazáno natrvalo:“, „Ve vybraných dnech není žádná zrušená rezervace.“ a věta o nezrušených (jednotné číslo, 2 až 4, 5 a víc: `cs.ts:191-195`) s dovětkem „Tyto rezervace smazání nezmění.“
- **Čekání na odpověď.** Platí pravidlo z první dávky (`useActionState`, `docs/decisions.md` 2026-12-12): před každým kliknutím na „Ukázat zrušené rezervace“ a „Smazat natrvalo“ test zachytí odpověď serverové akce a hlášku, seznam a databázi čte až po ní. Platí i pro druhé a další odeslání v testu a pro obě záložky.
- **Co smazání zasáhne (kód, `api.ts:813-851`, `repository.ts:45-59`).** Rezervace, které v rozmezí začínají (půlnoc prvního dne včetně, půlnoc po posledním dni ne), v jakémkoli stavu. Zrušené jsou ke smazání bez ohledu na to, kdo je zrušil (`client` nebo `owner`; kód podmínku `cancelled_by` nemá, `api.ts:831`); čekající a potvrzené se jen vypíšou ve varování a nikdy se nesmažou (`api.ts:831-832`). Otisk (`api.ts:835`) je text `JSON.stringify({operation: "deleteRange", first, last, bookings: [[id, verze], …]})` jen se zrušenými; nezrušené v něm nejsou. První krok vrací obojí (seznam i nezrušené, `api.ts:836`). Když ve dnech není žádná zrušená rezervace, server otisk nezkoumá a vrátí `saved` s prázdným seznamem (`api.ts:834`); to je i odpověď na druhé odeslání téhož potvrzení po provedení.
- **Mazání a audit (kód, `api.ts:838-848`).** Zrušené se mažou po jedné v pořadí začátku a `id`, každé s vlastním záznamem `booking.deleted` (`actor = 'owner'`, `entity_id` = `id` smazané rezervace, `before` s klíči `status`, `startsAt` jako ISO, `location`, `serviceName`, `after` = null), vše v jedné transakci. Databáze dovolí v záznamu rezervace jen známé klíče s textovými hodnotami a odmítne jméno, telefon, adresu a poznámku (obsah záznamů jako vlastnost patří TK-06, tady se ověřuje, že osobní údaje testu v záznamu nejsou). Selhání auditu při smazání se vyvolá pravidlem podle `entity_id` (po smazání už řádek `bookings` ve spouštěči neexistuje, pravidlo podle jména by nezabralo). Nezávislý důkaz zásahu pravidla: v transakci, kterou test vždy vrátí zpět, nejdřív smaže vlastní Z3 a teprve potom vloží záznam `booking.deleted` s `entity_id` Z3; musí skončit chybou spouštěče „qa: forced audit_log failure“. Sonda, která vkládá záznam dokud řádek ještě existuje, by neověřila stejné podmínky jako aplikace.
- **Zrušená rezervace.** Příprava zapisuje zrušenou rezervaci přímo s `cancelled_by = 'owner'`, nebo `'client'` (Zk v TC-11-21 a TC-11-31). Zrušené se smějí překrývat s jinými. U „P“ a „C“ platí zákaz překryvu.
- **Blok dnů.** Číslování a pojistky jako v první dávce: blok test casu `TC-11-nn` je 14 dní od dne 100 + 14·nn od dneška, X leží ve dni 100 + 14·nn + 3, kola začínají ve dni X + 4·(k − 1). Dny „v minulosti“ (TC-11-23) leží 10 až 20 dní před dneškem. Dny přechodu času, zimní a letní den jako v první dávce. Kontrola cizích dat pokrývá sjednocení všech odeslaných rozsahů zvětšené o den na každé straně a termíny pomocných rezervací zapsaných až po zobrazení seznamu. Odchylka seznamu od vlastních rezervací zastaví test před potvrzením: `BLOKOVÁNO` jen když databáze doloží cizí rezervaci, která podle času a stavu do výběru patří, jinak pád (první dávka, „Pojistka proti chybnému výběru“).
- **Výsledek akce.** `status`, `affected`, `done`, `kept`, `fingerprint` (`admin-actions.ts:83-87, 296-305`), spárované s konkrétním POST. Porovnání přesné, včetně počtu výskytů každého `id`. Dočasný spouštěč je nový druh zásahu do testovací databáze, schválený Tomášem 2026-12-12 (první dávka), podoby (a) chyba a (b) `BEFORE` spouštěč vracející `NULL` (nula smazaných řádků, `repository.ts:227-233`).

### TC-11-21

- Odpověď kroku 3: HTTP 200, `"status":"confirm"`, otisk s operací smazání, dnem X a právě třemi rezervacemi (Z1, Z2 a Zk ve verzi 1). Zk je zapsaná s `cancelled_by = 'client'`.

### TC-11-23

- Minulé dny: odpovědi `"status":"confirm"`, žádná nenese `"status":"error"`. Krok 3 dokazuje, že tlačítko „Smazat natrvalo“ je v minulých dnech dostupné a funguje: odpověď `"status":"saved"` s `done` přesně Z1, Z2, Z3.

### TC-11-24

- Zapsané s koncem po půlnoci (pomocník viz první dávka). Odeslaná rozmezí X-1, X, X+1, kontrola cizích dat X-2 až X+2. Kód: smazání bere rezervace, které začínají v rozmezí (`repository.ts:43-44`). Odpověď kroku 3: `"status":"saved"` s prázdným seznamem.

### TC-11-25

- Požadavek prvního kroku formuláře smazání vznikne v prohlížeči, zachytí se a odeslání se zruší (US-10); `from` a `to` se mění v kopiích. Odeslaná rozmezí leží v X-1 až X, kontrola cizích dat X-2 až X+1. Chyby z kódu (`api.ts:819-823`, `cs.ts:378, 408`, štítek `kód`): krok 2 `"code":"RANGE_ENDS_BEFORE_START"`, kroky 3 až 6 `"code":"INVALID_INPUT"`. Krok 6 (`"0000-00-00"`) ověřuje pořadí kontrol: platnost před porovnáním dnů.

### TC-11-26

- Seznam nezrušených s nadpisem o dvou nezrušených rezervacích (text z `data/`, `cs.ts:191-195`). Odpověď kroku 2: `"status":"saved"`; otisk 1. kroku je jen se Z1 (nezrušené v něm nejsou).

### TC-11-27

- Znění nadpisu varování se ověřuje podle počtu 1, 4 a 5 (jednotné číslo, 2 až 4, 5 a víc, `cs.ts:191-195`, štítek `kód`). Počet „Počet rezervací: 1“ se čte z odstavce před seznamem mazaných, ne ze seznamu. Odpověď: `"status":"confirm"`, otisk jen se Z.

### TC-11-30

- Věta je odstavec s textem (ověří se jeho textový obsah), uvnitř formuláře smazání, ne jen v atributu `title` nebo `aria-label`. Ve třech okamžicích: po načtení, po prvním kroku a po provedení. „U tlačítka“ z AK8 se zkouší tak, že věta a tlačítko jsou ve stejném formuláři; vzdálenost na obrazovce se neměří (AK žádnou mez nedává).

### TC-11-31

- Porovnání `before` jako celého objektu `{status: 'cancelled', startsAt: <původní začátek jako ISO text>, location: 'studio' (u Z2 'client_home'), serviceName: <název služby>}` bez dalšího klíče (`api.ts:841-846`). Celý záznam (všechna pole jako text) neobsahuje jméno, telefon (v uloženém tvaru ani bez mezer), adresu ani poznámku. Odpověď kroku 2: `"status":"saved"`, `done` přesně Z1, Z2, Zk.

### TC-11-32 až TC-11-34

- Časy fixtur se zapisují jako okamžiky UTC (začátek i konec). TC-11-32: pražská půlnoc dne X je v zimě 23:00 UTC dne X-1, v létě 22:00 UTC dne X-1; v zimě by se při půlnoci UTC „B3“ dostala dovnitř a „B1“ vypadla. TC-11-33: den S trvá od 23:00 UTC dne S-1 do 22:00 UTC (23 h); „S0“ od 22:30 UTC dne S-1, „S1“ od 23:00 UTC dne S-1, „S2“ od 01:00 UTC dne S, „S3“ od 21:30 UTC dne S, „S4“ od 22:00 UTC dne S. TC-11-34: den A trvá od 22:00 UTC dne A-1 do 23:00 UTC (25 h); „A0“ od 21:30 UTC dne A-1, „A1“ od 22:00 UTC dne A-1, „A2“ od 00:30 UTC dne A, „A3“ od 01:30 UTC dne A, „A4“ od 22:30 UTC dne A, „A5“ od 23:00 UTC dne A. Před akcí test v databázi ověří, že A2 a A3 mají dva různé začátky. Odpověď prvního kroku: HTTP 200, výsledek `confirm` (jiný stav je pád), přesný seznam ve `affected` i v UI.

### TC-11-35

- Pole „Poslední den“ ve 2. kole je prázdné. Rezervace s koncem po půlnoci (pomocník viz první dávka).

### TC-11-36

- Odpověď: HTTP 200, `"status":"saved"` (ne `confirm`, ne `error`), prvek s rolí `status` s textem „Ve vybraných dnech není žádná zrušená rezervace.“ z `data/`. Tlačítko „Smazat natrvalo“ není. Chování pro prázdný výběr je ve specifikaci výslovně (M-12/AK3: „Prázdný seznam nic nemaže a řekne to“).

### TC-11-37

- Požadavek druhého kroku vznikne v prohlížeči a odeslání se zruší (US-10). Kód: otisk obsahuje první a poslední den (`api.ts:835`, štítek `kód`). Odeslaná rozmezí sahají od X-1 do X+2, kontrola cizích dat pokrývá X-2 až X+3. Odpověď kroků 2 až 6: `"status":"confirm"`, otisk jiný než původní s novým `first` a `last`, přesné dvojice `id` a verze a přesná množina `id` v `affected`; do UI se nic nepřekresluje (kopie posílá test), UI ověřuje TC-11-48.

### TC-11-38

- Odpověď kroku 3: HTTP 200 s výsledkem `confirm`, bez kódu chyby, otisk jiný než původní; přesné dvojice `id` a verze, množina `id` v `affected` a jména a telefony v UI: 1. kolo Z1, Z2, Z3 (verze 1), 2. kolo jen Z1, 3. kolo Z1, Z2 (verze 1) a P (verze 2, zrušená). Termín Z3 a P se kontroluje před prvním zápisem testu.
- Každé odeslání v záložce B má vlastní odpověď. Zrušení ověří HTTP 200 a `"status":"saved"`. Jednotlivé smazání (`deleteBookingAction`) po úspěchu přesměruje na `/sprava` (`admin-actions.ts:276`): odpověď druhého odeslání nemá strukturovaný výsledek, ale hlavičku `x-action-redirect` s cílem `/sprava` (tvar `<cesta>;<typ>`, porovnává se část před středníkem; hlavička je v nainstalovaném Next.js nastavena v `app-render/action-handler.js:267`, ověřeno). Stavový kód tohoto POST builder zjistí při psaní testu přímo na něm, odděleně od následného načtení `/sprava`, a zapíše ho do testu; stránka pak skončí na `/sprava`.

### TC-11-39

- Aplikace zrušenou rezervaci upravit neumí (`api.ts:320`, ALREADY_CANCELLED), proto změnu dělá příprava přímo v databázi: zvýšení `version` Z2 o 1; v 1. kole navíc nový telefon (jiný jedinečný `NNN NNN NNN`) a poznámka. Odpověď kroku 3: HTTP 200, `"status":"confirm"`, otisk jiný než původní se stejnými `id` Z1 (verze 1) a Z2 (verze 2) a nic dalšího (verze jsou jen v otisku). V UI se po zastaralém potvrzení musí objevit nový telefon Z2 a nesmí tam být starý (položka seznamu telefon ukazuje, verzi ne, `contracts.ts:103`).

### TC-11-40

- Požadavky vznikají v prohlížeči a zachytí se podle US-10. Otisk je prostý text bez podpisu (`api.ts:274-276`, štítek `kód`). Odpověď kroků 3 a 4: HTTP 200, `"status":"confirm"` a otisk rovný otisku z kroku 2 (bez `"status":"saved"`, bez kódu chyby).

### TC-11-41

- Pravidlo selhání auditu pro akci `booking.deleted` a `entity_id` = `id` Z3 (v pořadí zpracování poslední). Nezávislý důkaz zásahu podle „Mazání a audit“ výše. Kód: mazání a audit všech jsou v jedné transakci, chyba se zachytí v akci a vrátí `UNEXPECTED` (`api.ts:838-848`, `admin-actions.ts:77-82`, štítek `kód`). Odpověď: HTTP 200, `"status":"error"`, `"code":"UNEXPECTED"`, `alert` s textem `UNEXPECTED` z `data/`, bez „Smazat natrvalo“. Změna po zásahu je pád, `BLOKOVÁNO: pravidlo selhání auditu nezabralo` jen když zásah chybu nevyvolal.

### TC-11-42

- Podoba (a) v 1. kole, podoba (b) ve 2. kole, vždy jen pro `id` Z3; spouštěč se odstraní před úklidem fixtur i při pádu. Nezávislý důkaz zásahu z druhého spojení: v transakci vrácené zpět smazání Z3 skončí chybou (a), nebo smaže nula řádků (b). Kód: `deleteRow` vrací `undefined`, akce vyhodí výjimku a transakce se vrátí (`api.ts:839-840`, `repository.ts:227-233`, štítek `kód`). Odpověď: `"status":"error"`, `"code":"UNEXPECTED"`; chybějící zásah spouštěče je `BLOKOVÁNO`, změna po zásahu pád.

### TC-11-43

- Požadavek druhého kroku vznikne v prohlížeči a odeslání se zruší; všechna tři odeslání jsou kopie z Node, které stránku nepřekreslí. Kód: druhé odeslání vidí prázdný seznam, vrátí `saved` s prázdným `done` a o otisku nerozhoduje (`api.ts:834`, štítek `kód`). Odpověď kroku 2: HTTP 200, `"status":"saved"`, `done` přesně Z1 a Z2; kroku 3: HTTP 200, `"status":"saved"`, prázdné `done`, bez `"status":"error"` a bez `UNEXPECTED`. Větu „Ve vybraných dnech není žádná zrušená rezervace.“ čte test až z vykreslené stránky po obnovení (krok 4), ne z odpovědi POST, která ji nenese (větu doplňuje formulář, `delete-range-form.tsx:34`). Krok 5: odpověď `"status":"confirm"` s novým potvrzením se Z3.

### TC-11-44

- Odpověď kroku 3: HTTP 200, `"status":"saved"`, prázdný seznam; v záložce B text z `data/`, žádný prvek s rolí `alert` s chybou a stránka se vykreslila.

### TC-11-45

- Souběh podle TK-04: zámek zápisů `pg_advisory_xact_lock(4210001)` drží a pozoruje spojení testu mimo pool aplikace (vlastní spojení vlastníka databáze). Test odešle dvě totožné kopie zachyceného druhého kroku a čeká na stav: `pg_locks` se čte opakovaně (`expect.poll`, limit 5 s), dokud nejsou dvě čekající žádosti o tento zámek od dvou různých PID (a různých od PID spojení, které zámek drží). Jedno čtení s jedním čekajícím PID neznamená chybu, čtení se zopakuje. Teprve pak test zámek uvolní; uvolní ho a spojení ukončí i při vypršení limitu nebo pádu (`finally`) a počká na obě kopie. Pool aplikace má 2 spojení, souběh jde proto doložit právě pro tyto 2 transakce.
- Rozlišení: když přijde odpověď některé kopie, zatímco test zámek drží, je to pád „aplikace nečeká na zámek zápisů“. Když do limitu nejsou dvě čekající žádosti, je to také pád, ale text nesmí tvrdit, že kopie nedorazila: požadavek se před transakcí ověřuje (relace majitelky, `api.ts:817-818`, `client.ts:23-26`) a může jen trvat. Text je „méně než dvě čekající žádosti o zámek“ a uvede, kolik jich čekalo a kolik odpovědí přišlo. Není to `BLOKOVÁNO`. Pořadí vyřízení se nepředpokládá. Obě transakce berou zámek hned na začátku (`api.ts:828`) a druhá už vidí výsledek první.
- Důkaz souběhu je čekání dvou různých PID na zámek (ne samotné dvě odpovědi). Odpovědi dokazují výsledek: obě HTTP 200 s `"status":"saved"`, v poli `done` právě jedné odpovědi přesně `id` Z1 a Z2 (každé jednou, ne jen jména) a `done` druhé prázdné.

### TC-11-46

- Potvrzení se porovnává přesným textem (`api.ts:274-275, 835-836`, štítek `kód`). Odpověď kroků 2 až 4: HTTP 200, výsledek `confirm` s otiskem rovným otisku z prvního kroku, bez `saved` a bez kódu chyby. Krok 5: `saved`, `done` přesně Z1 a Z2.

### TC-11-47

- Kód: když při potvrzení už není žádná zrušená rezervace, server otisk nezkoumá a vrátí prázdné `saved` (`api.ts:834`, štítek `kód`). Jednotlivé smazání v záložce B (US-10, dvojí odeslání na detailu): první odeslání je `"status":"confirm"`, druhé přesměrování na `/sprava` bez strukturovaného výsledku (hlavička `x-action-redirect`, viz TC-11-38); test počká na adresu `/sprava`. Odpověď kroku 3: HTTP 200, `saved`, prázdné `done`, `kept` s P. Databáze: test přímo ověří, že Z v tabulce neexistuje (nejen že jsou čtené P a audit), a že záznamů `booking.deleted` je právě jeden.

### TC-11-48

- Kontrola cizích dat pokrývá X-1 až X+3 a provede se před prvním zápisem. Doplňuje TC-11-37 na úrovni formuláře. Odpověď kroku 3: HTTP 200, `"status":"confirm"`, bez kódu chyby, otisk s `first` = X, `last` = X+2 a dvojicemi `id` a verze Z1, Z2, Z3 (verze 1); `affected` přesně těch tří `id`. Krok 4: `"status":"saved"`, `done` přesně Z1, Z2, Z3.

### TC-11-49

- Číslo bloku 49. Termín Z3 (stejný jako Z2) se kontroluje před prvním zápisem. Test Z2 smaže a Z3 zapíše přímo v databázi (příprava) a obě `id` zaregistruje k úklidu. Kód: otisk obsahuje `id` (`api.ts:835`), takže se změní, i když počet a verze zůstanou. Odpověď kroku 3: HTTP 200, `"status":"confirm"`, otisk jiný než z kroku 1, dvojice `id` a verze přesně Z1 a Z3 (verze 1), `affected` a UI přesně Z1 a Z3; jméno a telefon Z2 se v UI neobjeví. Krok 4: `"status":"saved"`.

### TC-11-50

- Číslo bloku 50. Pv zapsaná s koncem po půlnoci (pomocník viz první dávka), Pin 11:00 až 12:00 nepřekrývá Pv (konec 00:30) ani Cn. Kód: `listStartingIn` vrací jen rezervace začínající v rozmezí (`repository.ts:45-59`), nezrušené jdou do `kept` ze stejného seznamu (`api.ts:829-833`). Odpověď kroku 1: `"status":"confirm"`, `kept` přesně s Pin, otisk jen se Z; odpověď kroku 2: `"status":"saved"`, `done` přesně Z, `kept` přesně Pin. Úklid po testu: všechny čtyři `id`.
