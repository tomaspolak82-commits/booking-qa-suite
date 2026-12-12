# Test casy: Potvrzení a zrušení rezervace majitelkou

Story: US-10

## Rozsah

- US-10/AK1
- US-10/AK2
- US-10/AK3
- US-10/AK4
- US-10/AK5
- US-10/AK6
- US-10/AK7
- US-10/AK8
- US-10/AK9
- US-10/AK10
- US-10/AK16

## Odloženo

- US-10/AK11: pokryté v dávce `docs/test-cases/US-10-smazani-rezervace.md`
- US-10/AK12: pokryté v dávce `docs/test-cases/US-10-smazani-rezervace.md`
- US-10/AK13: pokryté v dávce `docs/test-cases/US-10-smazani-rezervace.md`
- US-10/AK14: pokryté v dávce `docs/test-cases/US-10-smazani-rezervace.md`
- US-10/AK15: pokryté v dávce `docs/test-cases/US-10-smazani-rezervace.md`

## Otázky pro zadavatele

Žádné.

## TC-10-01: Potvrzení čekající rezervace z detailu změní stav a zapíše audit

- **AK:** US-10/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D je první otevřený den od pozítří. Na den D je čekající rezervace R „u nás“ od 10:00 do 11:00 s jménem a telefonem, které si test vymyslí.
- **Kroky:**
  1. Test si poznamená stav rezervace R a počet jejích záznamů v auditním logu.
  2. Majitelka otevře detail rezervace R. Vidí stav „čeká na potvrzení“ a tlačítko „Potvrdit“.
  3. Majitelka klikne na „Potvrdit“.
  4. Detail ukáže stav „potvrzená“.
  5. Majitelka otevře přehled dne D.
- **Očekávaný výsledek:** Rezervace je potvrzená a potvrzení je v auditním logu. Detail už tlačítko „Potvrdit“ nenabízí. V přehledu je R potvrzená a není v pruhu „Čeká na potvrzení“.
- **Důkaz:** Databáze: před potvrzením je R čekající a nemá žádný záznam v auditu. Po potvrzení je potvrzená, jméno, telefon a čas jsou beze změny a je právě jeden záznam o potvrzení od majitelky (stav před: čekající, po: potvrzená). Jiný záznam rezervace nevznikl. Pohled majitelky: stav v detailu a řádek v přehledu.

## TC-10-02: Potvrzení z přehledu (tlačítko u řádku) změní stav a zapíše audit

- **AK:** US-10/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako v TC-10-01. Přehled potvrzuje jinou cestou než detail, proto je to samostatný test case.
- **Kroky:**
  1. Majitelka otevře přehled dne D. Rezervace R je v pruhu „Čeká na potvrzení“ i v řádku dne se stavem „čeká na potvrzení“.
  2. Majitelka klikne na „Potvrdit“ v řádku dne.
  3. Řádek dne ukáže stav „potvrzená“.
- **Očekávaný výsledek:** Stav je potvrzená a potvrzení je v auditním logu. Rezervace zmizí z pruhu „Čeká na potvrzení“ a u řádku dne už není tlačítko „Potvrdit“.
- **Důkaz:** Databáze: R je potvrzená a je právě jeden záznam o potvrzení od majitelky (stav před: čekající). Pohled majitelky: pruh bez R, řádek dne se stavem „potvrzená“ a bez tlačítka „Potvrdit“.

## TC-10-03: Dvě současná potvrzení z detailu ve dvou záložkách zapíšou jediné potvrzení

- **AK:** US-10/AK2
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako v TC-10-01. Majitelka má detail R otevřený ve dvou záložkách A a B.
- **Kroky:**
  1. Majitelka otevře detail R v záložkách A a B. Obě ukazují tlačítko „Potvrdit“.
  2. Majitelka klikne na „Potvrdit“ v záložce A a hned potom v záložce B. Oba požadavky jsou na serveru současně.
  3. Majitelka obnoví detail R.
- **Očekávaný výsledek:** Zapíše se jediné potvrzení a jediný záznam v auditu. Jedno kliknutí uspěje, druhé se odmítne. Které, test nepředpokládá. Detail po obnovení ukazuje „potvrzená“.
- **Důkaz:** Databáze: R je potvrzená, je právě jeden záznam o potvrzení a žádný jiný záznam rezervace. Odpovědi serveru: obě mají stav 200, jedna bez chyby a jedna s kódem `NOT_PENDING`.

## TC-10-04: Dvě současná potvrzení z přehledu a třetí opožděné z neaktuální záložky zapíšou jediné potvrzení

- **AK:** US-10/AK2
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako v TC-10-03, ale z přehledu dne D. Majitelka má přehled otevřený ve třech záložkách A, B a C, než se cokoli potvrdí. Záložka C je neaktuální: ukazuje starý stav „čeká na potvrzení“.
- **Kroky:**
  1. Majitelka otevře přehled dne D ve třech záložkách. Každá ukazuje R se stavem „čeká na potvrzení“.
  2. Majitelka klikne na „Potvrdit“ v záložce A a hned potom v záložce B. Oba požadavky jsou na serveru současně.
  3. Test se podívá do databáze.
  4. Majitelka klikne na „Potvrdit“ v záložce C.
  5. Test se znovu podívá do databáze a na záložku C.
- **Očekávaný výsledek:** Po souběhu je R potvrzená právě jednou a má jediný záznam v auditu. Opožděné třetí potvrzení nic nezmění: nevznikne druhý záznam a stav i verze zůstanou. Záložka C po akci ukáže R jako „potvrzená“ bez tlačítka „Potvrdit“.
- **Důkaz:** Databáze po kroku 3 i po kroku 5: R je potvrzená a je právě jeden záznam o potvrzení. Pohled majitelky: záložka C.

## TC-10-05: Zrušená rezervace „u nás“ uvolní svůj čas a sousední rezervace ho neuvolní

- **AK:** US-10/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba „A“ trvá 60 minut. Na den D jsou dvě čekající rezervace „u nás“: B od 13:00 do 14:00 (zůstane) a R od 10:00 do 11:00 (zruší se). Platí výchozí pravidla (časy po 30 minutách, u nás bez pauzy, pracovní doba 9:00 až 17:00). Klient je v druhém okně prohlížeče.
- **Kroky:**
  1. Test zapíše rezervaci B.
  2. Klient otevře nabídku pro den D, službu „A“ a místo „U nás“. Test si zapíše seznam nabízených časů „základ“.
  3. Test zapíše rezervaci R.
  4. Klient nabídku obnoví. Test si zapíše seznam „před“.
  5. Majitelka otevře detail R, zvolí „Ruším já“ a klikne na „Zrušit rezervaci“.
  6. Klient nabídku obnoví. Test si zapíše seznam „po“.
- **Očekávaný výsledek:** Po zrušení se čas R znovu nabízí. Rezervace R 10:00 až 11:00 zabírala začátky 9:30, 10:00 a 10:30. Zrušení R neuvolnilo čas rezervace B: začátky 12:30, 13:00 a 13:30 se dál nenabízejí.
- **Důkaz:** Seznam „před“ je „základ“ bez 9:30, 10:00 a 10:30. Seznam „po“ se rovná „základu“. „Základ“ i „po“ neobsahují 12:30, 13:00 ani 13:30. Databáze: R je zrušená, B čekající.

## TC-10-06: Zrušená potvrzená rezervace „u klienta doma“ uvolní i čas kolem sebe (pauza na přesun)

- **AK:** US-10/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba „A“ trvá 60 minut. Na den D je potvrzená rezervace R u klienta doma (adresa 5 až 200 znaků) od 10:00 do 11:00. Platí výchozí pravidla (časy po 30 minutách, pauza na přesun 30 minut). Rezervace u klienta doma zabírá i pauzu kolem sebe.
- **Kroky:**
  1. Klient otevře nabídku pro den D a službu „A“. Test si zapíše seznamy „základ“ pro místo „U nás“ i pro „U vás doma“ (před zápisem R).
  2. Test zapíše rezervaci R.
  3. Klient nabídky obnoví. Test si zapíše seznamy „před“.
  4. Majitelka otevře detail R, zvolí „Na přání klienta“ a klikne na „Zrušit rezervaci“.
  5. Klient nabídky obnoví. Test si zapíše seznamy „po“.
- **Očekávaný výsledek:** Po zrušení je nabídka dne D pro obě místa stejná jako před zápisem rezervace. Zrušení vrátí celý blok včetně pauz, ne jen začátek R.
- **Důkaz:** Rezervace R zabírala pět začátků: 9:00, 9:30, 10:00, 10:30 a 11:00 (9:00 a 11:00 jen kvůli pauze). „Základ“ je pro obě místa obsahuje, „před“ pro obě místa neobsahuje žádný z nich, „po“ se rovná „základu“ pro obě místa. Databáze: R je zrušená, zrušil klient.

## TC-10-07: Zrušení bez volby důvodu se v prohlížeči neodešle

- **AK:** US-10/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je čekající rezervace R.
- **Kroky:**
  1. Majitelka otevře detail R. Ani jedna z voleb „Na přání klienta“ a „Ruším já“ není vybraná.
  2. Majitelka klikne na „Zrušit rezervaci“, aniž cokoli zvolí.
- **Očekávaný výsledek:** Rezervace se nezruší. Stránka zůstane na detailu, stav je „čeká na potvrzení“ a prohlížeč volbu důvodu označí jako povinnou.
- **Důkaz:** Databáze: R je čekající, verze 1, žádný záznam v auditu. Žádný požadavek na server neodešel. Pohled majitelky: detail se stavem „čeká na potvrzení“.

## TC-10-08: Server odmítne zrušení bez platné volby důvodu (chybí, prázdná, neznámá hodnota)

- **AK:** US-10/AK4
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je čekající rezervace R.
- **Kroky:**
  1. Majitelka v detailu R zvolí „Ruším já“ a klikne na „Zrušit rezervaci“. Test požadavek zachytí a jeho odeslání z prohlížeče zruší.
  2. Test pošle kopii požadavku bez volby důvodu.
  3. Test pošle kopii s prázdnou volbou důvodu.
  4. Test pošle kopii s hodnotou důvodu `nikdo`.
  5. Test pošle původní požadavek beze změny (kontrolní větev).
- **Očekávaný výsledek:** Žádná ze tří upravených kopií rezervaci nezruší. Kontrolní odeslání se stejnými ostatními údaji rezervaci zruší, takže odmítnutí způsobila jen chybějící nebo neplatná volba.
- **Důkaz:** Odpovědi serveru na kroky 2 až 4: stav 200 s kódem `CANCEL_REASON_MISSING`. Databáze po každé z nich: R je čekající, verze 1, žádný záznam v auditu. Po kroku 5: bez chyby, R zrušená majitelkou, verze 2, právě jeden záznam o zrušení.

## TC-10-09: Zrušení potvrzené rezervace s volbou „Na přání klienta“ uloží stav, údaj o klientovi a audit

- **AK:** US-10/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je potvrzená rezervace R.
- **Kroky:**
  1. Test si poznamená řádek R.
  2. Majitelka otevře detail R, zvolí „Na přání klienta“ a klikne na „Zrušit rezervaci“.
  3. Detail ukáže stav „zrušená“.
  4. Majitelka otevře přehled dne D.
- **Očekávaný výsledek:** Rezervace je zrušená, je uložené, že zrušil klient, a v auditu je záznam. Detail ukazuje „zrušeno na přání klienta“ a nenabízí potvrzení, úpravu ani zrušení. Přehled ukazuje R jako „zrušená“.
- **Důkaz:** Databáze: R je zrušená, zrušil klient, verze 2, jméno, telefon a začátek beze změny. Je právě jeden záznam o zrušení od majitelky (stav před: potvrzená, po: zrušená, zrušil klient). Pohled majitelky: text „zrušeno na přání klienta“ v detailu a stav v přehledu.

## TC-10-10: Zrušení čekající rezervace s volbou „Na přání klienta“ uloží i původní stav do auditu

- **AK:** US-10/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je čekající rezervace R. Doplňuje TC-10-09 o druhý výchozí stav.
- **Kroky:**
  1. Majitelka otevře detail R, zvolí „Na přání klienta“ a klikne na „Zrušit rezervaci“.
  2. Detail ukáže stav „zrušená“.
- **Očekávaný výsledek:** Čekající rezervace je zrušená na přání klienta a audit to zapíše.
- **Důkaz:** Databáze: R je zrušená, zrušil klient, verze 2, právě jeden záznam o zrušení se stavem před „čekající“ a po „zrušená, zrušil klient“.

## TC-10-11: Zrušení čekající rezervace s volbou „Ruším já“ uloží stav, údaj o majitelce a audit

- **AK:** US-10/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je čekající rezervace R.
- **Kroky:**
  1. Majitelka otevře detail R, zvolí „Ruším já“ a klikne na „Zrušit rezervaci“.
  2. Detail ukáže stav „zrušená“.
  3. Majitelka otevře přehled dne D.
- **Očekávaný výsledek:** Rezervace je zrušená, je uložené, že zrušila majitelka, a v auditu je záznam. Detail ukazuje „zrušila majitelka“.
- **Důkaz:** Databáze: R je zrušená, zrušila majitelka, verze 2, právě jeden záznam o zrušení od majitelky (stav před: čekající, po: zrušená, zrušila majitelka). Pohled majitelky: text „zrušila majitelka“ v detailu a stav „zrušená“ v přehledu.

## TC-10-12: Zrušení potvrzené rezervace s volbou „Ruším já“ uloží i původní stav do auditu

- **AK:** US-10/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je potvrzená rezervace R u klienta doma (adresa 5 až 200 znaků). Doplňuje TC-10-11 o druhý výchozí stav a druhé místo.
- **Kroky:**
  1. Majitelka otevře detail R, zvolí „Ruším já“ a klikne na „Zrušit rezervaci“.
  2. Detail ukáže stav „zrušená“.
- **Očekávaný výsledek:** Potvrzená rezervace je zrušená majitelkou a audit to zapíše. Adresa a ostatní údaje rezervace zůstanou.
- **Důkaz:** Databáze: R je zrušená, zrušila majitelka, verze 2, adresa a jméno beze změny, právě jeden záznam o zrušení se stavem před „potvrzená“ a po „zrušená, zrušila majitelka“.

## TC-10-13: Při selhání zápisu auditu se rezervace nezruší a po odstranění příčiny se zruší

- **AK:** US-10/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je čekající rezervace R. Test si připraví, aby zápis auditního záznamu o zrušení R selhal.
- **Kroky:**
  1. Test zapne selhání auditu pro R a poznamená si řádek R a její záznamy v auditu.
  2. Majitelka otevře detail R, zvolí „Ruším já“ a klikne na „Zrušit rezervaci“.
  3. Test si přečte hlášku formuláře, řádek R a záznamy auditu. Klient obnoví nabídku dne D.
  4. Test selhání auditu vypne.
  5. Majitelka obnoví detail R, zvolí „Ruším já“ a klikne na „Zrušit rezervaci“ znovu.
  6. Test si přečte řádek R a záznamy auditu.
- **Očekávaný výsledek:** Když zápis auditu selže, rezervace zůstane nezrušená a její čas se klientům dál nenabízí. Majitelka dostane hlášku „Něco se pokazilo. Zkuste to prosím znovu.“ Po odstranění příčiny se tatáž rezervace zruší, takže selhání nic nezablokovalo.
- **Důkaz:** Po kroku 2: odpověď serveru má kód `UNEXPECTED`, formulář ukáže hlášku „Něco se pokazilo. Zkuste to prosím znovu.“. Po kroku 3: R i její záznamy v auditu jsou stejné jako před akcí (čekající, bez zrušení, verze 1, žádný záznam o zrušení), nabídka klienta neobsahuje 10:00. Po kroku 5: R je zrušená, verze 2, právě jeden záznam o zrušení.

## TC-10-14: Zrušenou rezervaci nejde potvrdit z neaktuálního detailu

- **AK:** US-10/AK8
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená a má dvě záložky A a B. Na den D je čekající rezervace R.
- **Kroky:**
  1. Majitelka otevře detail R v záložce A. Vidí tlačítko „Potvrdit“. Záložka A zůstane na tomto starém detailu.
  2. Majitelka v záložce B otevře detail R, zvolí „Ruším já“ a rezervaci zruší. Záložka B ukáže „zrušená“.
  3. Test si přečte řádek R a záznamy auditu.
  4. Majitelka v záložce A klikne na „Potvrdit“.
  5. Záložka A ukáže stav „zrušená“.
  6. Test si znovu přečte řádek R a záznamy auditu.
- **Očekávaný výsledek:** Zrušenou rezervaci nejde potvrdit: stav zůstane zrušená, nevznikne potvrzení ani záznam v auditu. Záložka A po akci ukáže skutečný stav „zrušená“ a větu, že zrušenou rezervaci nejde potvrdit ani upravit.
- **Důkaz:** Odpověď serveru na krok 4: stav 200 s kódem `NOT_PENDING`. Databáze: po kroku 6 stejné jako po kroku 3 (zrušená majitelkou, verze 2, jediný záznam je o zrušení, žádný o potvrzení). Pohled majitelky: věta „Zrušenou rezervaci nejde potvrdit ani upravit“ a žádné tlačítko „Potvrdit“.

## TC-10-15: Zrušená rezervace v přehledu nemá tlačítko potvrzení a opožděné potvrzení z přehledu nic nezmění

- **AK:** US-10/AK8
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je čekající rezervace P a rezervace C, kterou test zapíše rovnou jako zrušenou majitelkou. Časy jsou jiné než u cizích rezervací dne D. Přehled potvrzuje bez čísla verze, takže o odmítnutí rozhoduje jen stav rezervace.
- **Kroky:**
  1. Majitelka otevře přehled dne D v záložce A. P je v pruhu „Čeká na potvrzení“ a v řádku dne má tlačítko „Potvrdit“.
  2. Test zruší P přímo v databázi.
  3. Majitelka otevře přehled dne D v záložce B. P i C mají stav „zrušená“, bez tlačítka „Potvrdit“, a pruh „Čeká na potvrzení“ je neobsahuje.
  4. Majitelka otevře detail C. Chybí tlačítko „Potvrdit“ i formulář „Upravit rezervaci“ a je vidět věta „Zrušenou rezervaci nejde potvrdit ani upravit“.
  5. Majitelka v záložce A klikne na „Potvrdit“ u P (stará stránka).
  6. Záložka A ukáže P se stavem „zrušená“.
- **Očekávaný výsledek:** Zrušenou rezervaci nejde potvrdit: přehled pro ni žádné potvrzení nenabízí a opožděné potvrzení ze staré stránky ji nezmění.
- **Důkaz:** Databáze: P i C jsou zrušené majitelkou, verze 1, žádný záznam o potvrzení u P ani u C. Pohled majitelky: kroky 3 a 4.

## TC-10-16: Zrušenou rezervaci nejde upravit (změna poznámky z neaktuálního detailu)

- **AK:** US-10/AK9
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená a má dvě záložky A a B. Na den D je čekající rezervace R s poznámkou „QA poznamka puvodni“.
- **Kroky:**
  1. Majitelka otevře detail R v záložce A. Vidí formulář „Upravit rezervaci“ s původní poznámkou. Záložka A zůstane na tomto detailu.
  2. Majitelka v záložce B zruší R volbou „Ruším já“.
  3. Majitelka v záložce B obnoví detail R. Chybí formulář „Upravit rezervaci“ i tlačítko „Uložit změny“.
  4. Majitelka v záložce A změní poznámku na „QA poznamka nova“ a klikne na „Uložit změny“.
  5. Záložka A ukáže stav „zrušená“.
- **Očekávaný výsledek:** Zrušenou rezervaci nejde upravit: poznámka zůstane původní, nevznikne záznam o úpravě a rezervace zůstane zrušená.
- **Důkaz:** Odpověď serveru na krok 4: stav 200 s kódem `ALREADY_CANCELLED`. Databáze: poznámka „QA poznamka puvodni“, R zrušená, verze 2, jediný záznam rezervace je o zrušení, žádný o úpravě.

## TC-10-17: Zrušenou rezervaci nejde přesunout na jiný čas a čas zůstane volný

- **AK:** US-10/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako v TC-10-16, ale úprava mění čas. R je od 10:00 do 11:00, úprava ji posouvá na 12:00 (volný čas, který by pravidla pustila).
- **Kroky:**
  1. Majitelka otevře detail R v záložce A. Vidí formulář „Upravit rezervaci“ s časem 10:00.
  2. Majitelka v záložce B zruší R volbou „Na přání klienta“.
  3. Majitelka v záložce A změní čas na 12:00 a klikne na „Uložit změny“.
  4. Záložka A ukáže stav „zrušená“.
  5. Test si přečte řádek R. Klient otevře nabídku pro den D.
- **Očekávaný výsledek:** Přesun zrušené rezervace se odmítne. R zůstane na 10:00, čas 12:00 zůstane volný a nabízí se. Čas 10:00 se po zrušení také nabízí.
- **Důkaz:** Odpověď serveru na krok 3: stav 200 s kódem `ALREADY_CANCELLED`. Databáze: R začíná v 10:00, je zrušená, zrušil klient, žádná nezrušená rezervace nezačíná ve 12:00, žádný záznam o úpravě. Pohled klienta: nabídka obsahuje 10:00 i 12:00.

## TC-10-18: Potvrzení, zrušení, úprava a smazání téže rezervace naráz: výsledek i audit odpovídají jednomu pořadí

- **AK:** US-10/AK10
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je čekající rezervace R s poznámkou „QA poznamka puvodni“. Majitelka má čtyři záložky T1 až T4 otevřené na detailu R. T1: tlačítko „Potvrdit“. T2: zvolené „Ruším já“. T3: poznámka změněná na „QA poznamka nova“. T4: po prvním kliknutí na „Smazat rezervaci“ ukazuje upozornění a tlačítko „Smazat natrvalo“.
- **Kroky:**
  1. Test připraví rezervaci R a čtyři záložky.
  2. Majitelka klikne ve čtyřech záložkách téměř současně na „Potvrdit“, „Zrušit rezervaci“, „Uložit změny“ a „Smazat natrvalo“. Všechny čtyři požadavky jsou na serveru současně.
  3. Test se podívá do databáze (rezervace R a její záznamy v auditu).
  4. Test uklidí a celé zopakuje ještě dvakrát s novou rezervací a jiným pořadím kliknutí.
  5. Potom test čtyřikrát zopakuje celé bez souběhu: pokaždé jedna operace uspěje sama a ze zbylých tří záložek se až potom pošlou zastaralé formuláře.
- **Očekávaný výsledek:** Platí právě jedno pořadí operací a výsledek i záznamy v auditu mu odpovídají. Uspěje právě jedna operace, ostatní tři se odmítnou. Nikdy nevznikne potvrzená zrušená rezervace. Když uspěje smazání, rezervace zmizí a její poslední záznam je o smazání. Když uspěje jiná operace, ostatní nezměnily nic (včetně poznámky).
- **Důkaz:** Databáze a odpovědi serveru podle tabulky v části Pro automatizaci. V žádném kole není u rezervace, která v tabulce zůstala, zároveň záznam o potvrzení i o zrušení.

## TC-10-19: Potvrzení a zrušení naráz v obou pořadích: nikdy potvrzená zrušená rezervace

- **AK:** US-10/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako v TC-10-18, ale jen dvě operace, nejrizikovější dvojice. Záložka T1 s „Potvrdit“, záložka T2 se zvolenou volbou „Na přání klienta“. Klient je v druhém okně.
- **Kroky:**
  1. Test připraví čekající rezervaci R a záložky T1 a T2.
  2. Majitelka klikne v T1 na „Potvrdit“ a v T2 na „Zrušit rezervaci“ téměř současně. Oba požadavky jsou na serveru současně.
  3. Test se podívá do databáze. Klient obnoví nabídku dne D.
  4. Test uklidí a zopakuje kroky 1 až 3 s opačným pořadím kliknutí.
  5. Potom test zopakuje dvě kola bez souběhu: v prvním uspěje potvrzení a až potom se pošle zastaralé zrušení, ve druhém uspěje zrušení a až potom se pošle zastaralé potvrzení. Po každém klient obnoví nabídku.
- **Očekávaný výsledek:** Rezervace skončí buď potvrzená, nebo zrušená, nikdy obojí. Audit má právě jeden záznam odpovídající výsledku a druhá operace je odmítnutá. Čas rezervace se klientům nabízí právě tehdy, když je zrušená. Oba výsledky se ověří, i kdyby souběžná kola vyšla vždy stejně.
- **Důkaz:** Podle výsledku. Potvrzená: potvrzená, jediný záznam o potvrzení, odpověď zrušení je `STALE`, nabídka 10:00 neobsahuje. Zrušená: zrušil klient, jediný záznam o zrušení, odpověď potvrzení je `NOT_PENDING`, nabídka 10:00 obsahuje. Vítěz každého kola se zapíše do výstupu testu.

## TC-10-20: Druhé zrušení téže rezervace se odmítne, nic nepřepíše a nezapíše další audit

- **AK:** US-10/AK16
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená a má tři záložky A, B a C otevřené na detailu čekající rezervace R. V každé je formulář „Zrušit rezervaci“.
- **Kroky:**
  1. Majitelka otevře detail R v záložkách A, B a C.
  2. Majitelka v záložce A zvolí „Na přání klienta“ a klikne na „Zrušit rezervaci“. Test si přečte řádek R a záznamy auditu („po prvním“).
  3. Majitelka v záložce B zvolí „Ruším já“ a klikne na „Zrušit rezervaci“.
  4. Test si přečte řádek R a záznamy auditu.
  5. Majitelka v záložce C zvolí znovu „Na přání klienta“ a klikne na „Zrušit rezervaci“.
  6. Test si přečte řádek R a záznamy auditu.
- **Očekávaný výsledek:** Druhé zrušení se odmítne a nezapíše se další záznam v auditu, ať majitelka zvolí jiný, nebo stejný důvod. Údaj o tom, kdo rezervaci zrušil, zůstane z prvního zrušení.
- **Důkaz:** Databáze po kroku 2: R je zrušená, zrušil klient, verze 2, právě jeden záznam o zrušení. Odpovědi serveru na kroky 3 a 5: stav 200 s kódem `ALREADY_CANCELLED`. Databáze po krocích 4 a 6: beze změny proti kroku 2.

## TC-10-32: Zrušenou rezervaci nejde potvrdit, upravit ani znovu zrušit, ani když stará stránka nese stejné číslo verze

- **AK:** US-10/AK8, US-10/AK9, US-10/AK16
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je čekající rezervace R s poznámkou „QA poznamka puvodni“. Majitelka má tři záložky A, B a C otevřené na detailu R. Rezervaci pak někdo zruší tak, že její číslo verze zůstane stejné jako na starých stránkách. U ostatních test casů se číslo verze zvýší, takže je odmítne i kontrola verze. Tady o odmítnutí rozhoduje jen to, že je rezervace zrušená.
- **Kroky:**
  1. Majitelka otevře detail R ve třech záložkách. A ukazuje „Potvrdit“, B formulář „Upravit rezervaci“, C formulář „Zrušit rezervaci“.
  2. Test zruší R přímo v databázi a přečte řádek R.
  3. Majitelka v záložce A klikne na „Potvrdit“.
  4. Majitelka v záložce B změní poznámku na „QA poznamka nova“ a klikne na „Uložit změny“.
  5. Majitelka v záložce C zvolí „Ruším já“ a klikne na „Zrušit rezervaci“.
  6. Po každém z kroků 3 až 5 test přečte řádek R a záznamy auditu.
- **Očekávaný výsledek:** Žádná ze tří akcí nic nezmění: R zůstane zrušená, poznámka původní a nevznikne žádný záznam o potvrzení, úpravě ani zrušení. Každá záložka po akci ukáže stav „zrušená“.
- **Důkaz:** Odpovědi serveru: krok 3 stav 200 s kódem `NOT_PENDING`, kroky 4 a 5 stav 200 s kódem `ALREADY_CANCELLED`. Databáze po každém kroku: R je zrušená majitelkou, číslo verze je stejné jako po kroku 2 i na starých stránkách, poznámka „QA poznamka puvodni“, žádný záznam auditu rezervace R.

## TC-10-33: Úprava a potvrzení z přehledu naráz: výsledek i audit odpovídají jednomu pořadí

- **AK:** US-10/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je čekající rezervace R s poznámkou „QA poznamka puvodni“. Záložka A je detail R se změněnou poznámkou „QA poznamka nova“. Záložka B je přehled dne D s tlačítkem „Potvrdit“ u R. Potvrzení z přehledu nenese číslo verze, takže po úpravě může uspět. To je běžná cesta, po které uspějí dvě operace za sebou.
- **Kroky:**
  1. Majitelka otevře záložky A a B podle předpokladů.
  2. Majitelka klikne v A na „Uložit změny“ a hned potom v B na „Potvrdit“. Oba požadavky jsou na serveru současně.
  3. Test se podívá do databáze (R a její záznamy v auditu seřazené podle pořadí zápisu).
  4. Test uklidí a zopakuje kroky 1 až 3 s opačným pořadím kliknutí.
- **Očekávaný výsledek:** Platí právě jedno pořadí a výsledek mu odpovídá. Buď proběhla nejdřív úprava a potom potvrzení (obě operace uspěly), nebo nejdřív potvrzení a úprava se odmítla. Nikdy není poznámka nová a zároveň chybí záznam o úpravě, ani záznam o úpravě bez nové poznámky.
- **Důkaz:** Databáze. Úprava první: R je potvrzená, poznámka „QA poznamka nova“, verze 3, záznamy v tomto pořadí: úprava, potvrzení; úprava i potvrzení bez chyby. Potvrzení první: R je potvrzená, poznámka „QA poznamka puvodni“, verze 2, jediný záznam je o potvrzení; odpověď úpravy má kód `STALE`. Vítěz každého kola se zapíše do výstupu testu.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují. Navazuje na `docs/test-cases/US-08-prihlaseni-majitelky.md` (přihlášení) a `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md` (souběh) a jejich zásady nepřekrývá.

### Společné

- **Přihlášená majitelka.** Každý test se přihlásí správným heslem z fixtury `ownerPassword` přes formulář „Přihlášení“ (postup, úklid session a pojistka kolem cookie `Secure` jsou v US-08, Společné zásady, fixtura `testOwner`). „Správa viditelná“ znamená navigaci „Správa“, tlačítko „Odhlásit“ a přehled dnů, jak to popisuje US-08. Přihlášení samo se tu nezkouší. Druhý kontext prohlížeče, kde má test klienta, je bez cookie majitelky a posílá vlastní hlavičku `x-forwarded-for`.
- **Data.** Test si připraví aktivní službu „A“ (60 minut, jedinečný název) a rezervace zapisuje přímo do tabulky `bookings` (příprava, ne zkoušené chování): `insertOccupying` (stav `pending`, `confirmed` nebo `cancelled`, místo, adresa u klienta doma, jedinečné jméno a telefon ve tvaru `NNN NNN NNN`), které vrací `id`. Nová rezervace má `version = 1`, `source = web`. Den D je `firstOpenDayFromDayAfterTomorrow`, rezervace R je pokud není řečeno jinak „u nás“ od 10:00 do 11:00. Před testem nesmí být v den D (celý den) žádná nezrušená rezervace ani blokace, kterou si test nepřipravil, jinak `BLOKOVÁNO: v použitém dni je cizí rezervace nebo blokace` (databáze by cizí překryv odmítla a nabídka klienta by se lišila od očekávané). Kartotéka klientů nemá kartu se stejným jménem nebo telefonem, takže výběr klienta u potvrzení je předvyplněný na „Nový klient“ (`app_src/src/app/sprava/client-select.tsx:30`) a potvrzení je jedno kliknutí.
- **Čas.** Test nepotřebuje skutečný čas. Před první akcí, která volá server, nastaví fixturou `serverClock` hodiny serveru na dnešek 12:00 v Praze a den D spočítá ze stejného „dneška“. Přihlášení majitelky se řídí hodinami databáze (`now()`), ne hodinami serveru (US-08, Společné zásady, „Čas“). Čas v auditním záznamu (`occurred_at`) je začátek transakce (`now()`, dokumentace PostgreSQL, Context7), takže se podle něj nepozná pořadí zápisů; záznamy se řadí podle `id`.
- **Jak majitelka pracuje.** Detail rezervace je `/sprava/rezervace/<id>`, přehled dne D `/sprava?pohled=den&den=<D>` (výchozí týden by den D nemusel zahrnout). Ovládací prvky: „Potvrdit: <jméno>“ (název tlačítka je `aria-label`, v přehledu i v detailu), formulář „Zrušit rezervaci“ s volbami „Na přání klienta“ a „Ruším já“ (obě `required`, `detail-forms.tsx:109-113`), formulář „Upravit rezervaci“ s tlačítkem „Uložit změny“. Řádky se hledají podle `data-testid` (`pending-row`, `booking-row`, `booking-detail`, `booking-status`, `cancelled-by`) a jedinečného jména. Texty (stavy, hlášky chyb) se berou z `data/` (zdroj `app_src/src/texts/cs.ts`, štítek `kód`: specifikace znění nepředepisuje).
- **Formuláře správy čtou odpověď před hláškou.** Formuláře používají `useActionState`, takže hláška `status` nebo `alert` z minulého odeslání zůstává na stránce, dokud nedojde nová odpověď (pravidlo v `docs/decisions.md`, 2026-12-12). U každého odeslání test před kliknutím začne čekat na odpověď právě tohoto odeslání (požadavek POST s hlavičkou `next-action`; vzor `submitAndWaitForReply` v `pages/booking-page.ts`) a hlášku i databázi čte až po ní. Platí pro každé odeslání v testu, i přípravné (zrušení v druhé záložce, první krok smazání). Přehled potvrzuje obyčejným formulářem bez hlášky (`actions.ts:99-110`); i tam test počká na odpověď akce (stav HTTP 200) a výsledek čte z databáze.
- **Čtení odpovědi akce.** Odpověď je HTTP 200 i u akce, která končí přesměrováním (úspěšné smazání, `admin-actions.ts:276`). Test čte výsledek akce, ne podřetězec v celém těle: tělo nese vedle výsledku i `values` (odeslané hodnoty, u smazání včetně pole `confirm` se starým otiskem). Hledá `"status":"error"` a `"code":"…"` (např. `"code":"NOT_PENDING"`), u prvního kroku smazání `"status":"confirm"` a pole `fingerprint`. Tvar těla se nedá z kódu určit (`admin-actions.ts:36-56` ukazuje jen typ). Builder ho ověří při přípravě na prvním úspěšném a prvním odmítnutém odeslání. `BLOKOVÁNO` je jen to, že ho při přípravě nepřečte. Jakmile je tvar ustálený, odpověď, která nemá očekávaný výsledek, je pád testu, ne `BLOKOVÁNO` (jinak by regrese schovala chybu). Hláška v DOM není pro odmítnutí spolehlivá: po každé akci se majitelčiny stránky znovu vykreslí (`revalidatePath`, `admin-actions.ts:157`) a u zrušené rezervace formulář, který chybu ukazoval, zmizí (`detail-section.tsx:96-98`). Test proto kód chyby čte z odpovědi a stránku ověřuje podle stavu rezervace; hlášku `role="alert"` ověřuje jen tam, kde formulář po akci zůstane (je výslovně uvedeno). Kódy chyb jsou z kódu (`app_src/src/modules/bookings/api.ts`, štítek `kód`: AK říká jen „nejde“, „odmítne se“).
- **Zachycení a opakování požadavku (vrstva API).** Požadavek akce majitelky vznikne v prohlížeči (skutečné kliknutí), test ho zachytí a odeslání v prohlížeči zruší (`page.route` s `abort`), takže nic neodejde. Kopie jde mimo prohlížeč přes `context.request`, který sdílí cookie s kontextem (dokumentace Playwrightu, Context7), takže nese přihlášení majitelky; hlavičky `origin` a `content-type` s hranicí a ostatní pole zůstanou z originálu. Změněné nebo vyjmuté pole se mění v těle. Kopie, která má skončit přesměrováním, se posílá s `maxRedirects: 0` (jinak Playwright přesměrování sleduje a vrátí cílovou stránku). U takové kopie se ověří odpověď (HTTP 200, `x-action-redirect` s částí před středníkem `/sprava`, bez `"status":"error"`) a databáze; záložka se nenaviguje, takže adresu stránky dokládá jen skutečné kliknutí (TC-10-21).
- **Co dokazuje uložení.** Databáze, ne hláška: řádek `bookings` (stav, `cancelled_by`, `version`, jméno, telefon, začátek, poznámka) a řádky `audit_log` podle `entity_id` = `id` rezervace, řazené podle `id`, s poli `action`, `actor`, `before`, `after`. Rezervace zapsané přímo nemají záznam `booking.created`, takže „záznamy rezervace“ jsou jen ty, které vznikly v testu. Každá změna zvedne `version` o 1 (`app_src/src/modules/bookings/db/repository.ts:175`). Pohled majitelky (přehled, detail) je druhý důkaz tam, kde je uveden.
- **Obsazený čas.** Čas obsazuje jen rezervace čekající a potvrzená; zrušená ho neobsazuje a smazaná neexistuje (`repository.ts:16-21`). Nabídka klienta se čte pro den D, službu „A“ a místo (`pages/booking-offer.ts`). Rezervace „u nás“ ve výchozím nastavení (pauza u nás 0, mřížka 30 minut, služba 60 minut) zabírá začátky, které se s ní překrývají: pro 10:00 až 11:00 to je 9:30, 10:00 a 10:30 (`availability.ts:69-70, 111-124`: překryv `start < konec + pauza` a `začátek druhé < konec`).
- **Úklid.** Rezervace uklízí fixtura `testBookings`; řádky `audit_log` vlastních rezervací (podle `entity_id`) smaže po testu vlastník databáze (aplikační role je smazat nemůže, vlastník ano); kartu klienta, kterou potvrzení vytvoří (`clients`, podle jedinečného telefonu), a její záznam `client.created` smaže test až po rezervaci (pořadí úklidu: rezervace před kartou). Uklízí se i při pádu, jen vlastní řádky a podle všech vlastních `id` (i rezervací z dalších kol), jmen, telefonů a vlastní adresy z `x-forwarded-for`. Hodnoty označené `kód` (kódy chyb, čísla verzí, tvar záznamů auditu) jsou z kódu, specifikace je nepředepisuje.
- **Tvar auditu podle akce (kód, `api.ts:380-404, 659-665, 717-723`).** Potvrzení: `before` `{"status":"pending"}`, `after` `{"status":"confirmed"}` (u potvrzení s volbou klienta navíc `clientId`). Zrušení: `before` `{"status":"<předchozí stav>"}`, `after` `{"status":"cancelled","cancelledBy":"client|owner"}`. Úprava samotné poznámky: `before` prázdné `{}` a `after` `{"changedPersonal":"note"}`, tedy bez `before.status`. Smazání: `before` `{status, startsAt, location, serviceName}`, `after` null. Řetěz `before.status` se kontroluje jen u záznamů, které ho mají.
- **Odpověď, která není očekávaná.** Odpověď aplikace, která není HTTP 200 nebo ukazuje něco jiného, než říká test case, je pád testu, ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen chybějící prostředí nebo příprava (databáze, cookie, pravidlo selhání auditu, které nezabralo, tvar odpovědi, který builder nepřečte při přípravě).
- **Souběh podle TK-04.** Aplikace bere před každou změnou rezervace společný zámek `pg_advisory_xact_lock(4210001)` (`app_src/src/db/transaction.ts:25-28`; v této dávce `api.ts:640, 712, 317`). Test si ten zámek vezme sám na spojení vlastníka, požadavky odešle a zámek drží, dokud v `pg_locks` nejsou aspoň dvě neudělené žádosti `advisory` s klíčem 4210001 (`expect.poll` čeká na stav databáze, limit 5 s, pod limitem čekání na spojení 10 s v aplikaci); teprve potom transakci zruší a zámek se uvolní. Když se do limitu žádosti nezařadí, je to pád „aplikace nečeká na zámek zápisů“, ne `BLOKOVÁNO`. Pořadí přidělení zámku PostgreSQL nezaručuje, test proto vítěze neočekává předem, zaznamená ho a posuzuje výsledek vůči všem přípustným pořadím. Před koncem se vždy (i při pádu) zruší transakce se zámkem, ukončí spojení a počká se na všechny odeslané požadavky, a teprve potom se uklízí.
- **Souběh čtyř požadavků.** Pool aplikace má jen 2 spojení (`app_src/src/db/client.ts:25`), takže na zámku čekají nejvýš 2 transakce a další požadavky čekají na spojení. Aby bylo dokázané, že se překrývají všechny čtyři, test před uvolněním zámku ověří z událostí prohlížeče, že všechny čtyři požadavky akce odešly (`request`) a žádný z nich ještě nemá odpověď (`response`); teprve potom zámek uvolní. Bez toho by test prošel i tehdy, kdyby třetí a čtvrtý požadavek dorazily až po dokončení první dvojice.
- **Pro buildera (pomocníci, které sada zatím nemá, jen pojmenování).** Page object přehledu a detailu rezervace majitelky (pruh `pending-row`, řádky dne, tlačítka potvrzení, zrušení, uložení změn, smazání, stav, `cancelled-by`); přihlášení a fixtura `testOwner` z US-08; zápis rezervace se stavem a `version` (rozšíření `insertOccupying`; stav `cancelled` už zapisuje `cancelled_by = 'owner'`, u `client` musí být zapsáno výslovně, jinak ho odmítne omezení `bookings_cancelled_by_with_status`) a čtení `version`, `cancelled_by`, `note` a `client_id` rezervace; čtení záznamů `audit_log` rezervace podle `id` v pořadí zápisu (`TestAudit` umí jen počítat `booking.created`); pravidlo selhání auditu podle `entity_id` (`TestAuditFailure.arm` umí jen začátek jména, tabulka `qa.audit_fail_rules` ale sloupec `entity_id` má, `scripts/lib/test-db.mjs:253-278`; odstranění pravidla také podle `entity_id`); držení zámku zápisů a čekání na `pg_locks` podle TK-04; sledování událostí `request` a `response` požadavků akce; úklid karet klientů vzniklých potvrzením; zachycení akce majitelky, její kopie a vyjmutí pole (rozšíření `support/replay.ts`); čtení nabídky klienta pro den D, službu „A“ a místo (`pages/booking-offer.ts`).

### TC-10-01

- Detail pošle potvrzení s číslem verze 1. Po potvrzení: `status = 'confirmed'`, `cancelled_by is null`, `version = 2`. Záznam: `booking.confirmed`, `actor = 'owner'`, `before` `{"status":"pending"}`, `after` se `status = confirmed` (další klíč smí být jen `clientId`, patří US-16).
- Potvrzení vytvoří kartu klienta (vlastní kontrola patří US-16); test ji po sobě uklidí.
- Odpověď akce: HTTP 200 bez `"status":"error"`; stav „potvrzená“ v detailu se čeká až po této odpovědi.

### TC-10-02

- Jiná cesta kódu než v detailu: přehled posílá potvrzení bez čísla verze (`actions.ts:99-110`, `confirmBooking(…, undefined, …)`). O odmítnutí tato cesta nic neukáže (výsledek akce se zahodí, `actions.ts:105`), jen stránku obnoví.
- Databáze: `status = 'confirmed'`, `version = 2`, právě jeden záznam `booking.confirmed` (`actor = 'owner'`, `before.status = 'pending'`).

### TC-10-03

- Souběh podle Společných zásad. Obě záložky mají `version = 1`. Kód: druhé potvrzení najde rezervaci už potvrzenou a skončí kódem `NOT_PENDING`, dřív než by cokoli zapsalo (`api.ts:644`, štítek `kód`). Kdyby aplikace kontrolu stavu neměla, narazila by druhá žádost na starou verzi a vrátila `STALE` (verze 1 se nerovná 2), takže test by to poznal podle kódu. Nevrátila by obecnou chybu `UNEXPECTED`.
- Odpovědi: obě HTTP 200, právě jedna bez chyby a právě jedna s `"code":"NOT_PENDING"`. Zámek: aspoň dvě neudělené žádosti, jinak pád. Databáze: `status = 'confirmed'`, `version = 2` (zvýšila se jen jednou), právě jeden záznam `booking.confirmed` s `entity_id` = `id` R, žádný jiný záznam rezervace.

### TC-10-04

- Cesta přes přehled (potvrzení bez verze, `actions.ts:105`). Přehled žádnou hlášku neukáže, proto se výsledek dokládá jen databází a stavem stránky. Odpovědi akcí A a B z kroku 2: HTTP 200.
- Třetí potvrzení po souběhu: záložka C počká na odpověď akce (HTTP 200), potom se čte databáze i stránka.
- Databáze po souběhu i po třetím potvrzení: `status = 'confirmed'`, `version = 2`, právě jeden záznam `booking.confirmed`.

### TC-10-05

- Dvě čekající rezervace „u nás“ zapsané přes `insertOccupying`. Seznamy časů z nabídky klienta (`pages/booking-offer.ts`) se porovnávají jako množiny po částech: „před“ = „základ“ minus {9:30, 10:00, 10:30}, „po“ = „základ“, 12:30, 13:00 a 13:30 chybí v „základu“ i v „po“ (obsazuje je B). Rozdíl musí být přesně tři časy; obsazení jen přesného začátku by test odhalil.
- Odpověď zrušení: HTTP 200 bez kódu chyby. Databáze: R `status = 'cancelled'`, B `status = 'pending'`.

### TC-10-06

- Při výchozích pravidlech zabírá R pět začátků (`availability.ts:118-124`, pauza u rezervace u klienta doma platí pro obě místa). „Před“ je kratší než „základ“ právě o těchto pět časů. Odpověď zrušení: HTTP 200 bez kódu chyby. Databáze: `status = 'cancelled'`, `cancelled_by = 'client'`.

### TC-10-07

- Volby jsou povinné (`required`, `detail-forms.tsx:109-113`), prohlížeč prázdné odeslání zastaví. Server hlídá totéž zvlášť (TC-10-08).
- Test zachytává požadavky kontextu a ověří, že neodešel žádný POST s hlavičkou `next-action`. Databáze: `status = 'pending'`, `cancelled_by is null`, `version = 1`, žádný záznam auditu.

### TC-10-08

- Kód: server povolí jen `client` a `owner` (`app_src/src/modules/bookings/contracts.ts:169`, `CancelledBy`) a jinak vrátí `CANCEL_REASON_MISSING` (`api.ts:704-708`, štítek `kód`: AK říká jen „nezruší se“).
- Tři kopie požadavku: pole `cancelledBy` vyjmuté, s prázdnou hodnotou, s hodnotou `nikdo`. Každá odpověď HTTP 200 s `"code":"CANCEL_REASON_MISSING"`; po každé databáze: `status = 'pending'`, `cancelled_by is null`, `version = 1`, žádný záznam auditu.
- Kontrolní větev: zachycený požadavek beze změny (`cancelledBy = owner`): odpověď bez chyby; `status = 'cancelled'`, `cancelled_by = 'owner'`, `version = 2`, právě jeden záznam `booking.cancelled`.

### TC-10-09

- Rezervace R zapsaná přímo, bez karty klienta. Záznam: `booking.cancelled`, `actor = 'owner'`, `before` `{"status":"confirmed"}`, `after` `{"status":"cancelled","cancelledBy":"client"}`. `cancelled_by = 'client'`, `version = 2`. Odpověď akce HTTP 200 bez kódu chyby. Texty „zrušeno na přání klienta“ (`cancelled-by`) a „zrušená“ z `data/`.

### TC-10-10

- Záznam `before` `{"status":"pending"}`, `after` `{"status":"cancelled","cancelledBy":"client"}` (`api.ts:717-723`). `version = 2`.

### TC-10-11

- Záznam `actor = 'owner'`, `before` `{"status":"pending"}`, `after` `{"status":"cancelled","cancelledBy":"owner"}`. `cancelled_by = 'owner'`, `version = 2`. Text „zrušila majitelka“ (`cancelled-by`).

### TC-10-12

- Místo „u klienta doma“, adresa 5 až 200 znaků. Záznam `before` `{"status":"confirmed"}`, `after` `{"status":"cancelled","cancelledBy":"owner"}`; adresa a jméno v řádku beze změny.

### TC-10-13

- Pravidlo selhání auditu podle `entity_id` = `id` R, akce `booking.cancelled` (mechanismus `docs/decisions.md`, Vyvolání chyby zápisu auditu); test ho po sobě smaže i při pádu. Zásah pravidla test doloží nezávisle na aplikaci: v transakci, kterou vždy vrátí zpět, vloží do `audit_log` záznam `booking.cancelled` s `entity_id` = `id` R a očekává chybu spouštěče „qa: forced audit_log failure“ (`scripts/lib/test-db.mjs:253-278`).
- Kód: akce chybu zachytí a vrátí `UNEXPECTED` (`app_src/src/app/sprava/admin-actions.ts:77-82`). Hláška `role="alert"` s textem `UNEXPECTED` z `data/` se čte po odpovědi akce (formulář zrušení na stránce zůstane).
- Důkaz, že pravidlo zabralo při pokusu aplikace: stejné kliknutí s pravidlem skončí kódem `UNEXPECTED` a beze změny, po smazání pravidla (nic jiného se mezi pokusy nemění) projde. Počítadlo zásahů, které by přežilo vrácení transakce, sada zatím nemá a vyžadovalo by změnu soudce (`scripts/lib/test-db.mjs`); proto se důkaz opírá o tento kontrast.
- Snímek „před“ (řádek R všechna pole, záznamy auditu) se po pokusu rovná: `status = 'pending'`, `cancelled_by is null`, `version = 1`, žádný záznam `booking.cancelled`. Jakákoli změna proti snímku, včetně zrušené rezervace, je pád testu (aplikace rollback nedodržela), ne `BLOKOVÁNO`. `BLOKOVÁNO: pravidlo selhání auditu nezabralo` je jen tehdy, když nezávislý důkaz neprojde. Po druhém pokusu: `status = 'cancelled'`, `version = 2`, právě jeden záznam `booking.cancelled`.
- Selhání zápisu auditu u potvrzení AK1 nepožaduje (AK7 říká jen zrušení), proto se tu nezkouší.

### TC-10-14

- Kód: potvrzení kontroluje stav dřív než verzi (`api.ts:644-645`) a vrátí `NOT_PENDING`. Kdyby stavovou kontrolu aplikace neměla, vrátila by `STALE` (formulář z detailu nese verzi 1, rezervace po zrušení verzi 2), takže test by to poznal podle kódu. Rozhoduje-li jen stav a ne verze, rozlišuje TC-10-32.
- Odpověď kroku 4: HTTP 200 s `"code":"NOT_PENDING"` (hlášku v DOM test nevyžaduje, formulář po obnovení zmizí). Databáze po kroku 6 se rovná kroku 3: `status = 'cancelled'`, `cancelled_by = 'owner'`, `version = 2`, jediný záznam `booking.cancelled`, žádný `booking.confirmed`.

### TC-10-15

- Zrušení P se dělá přímo v databázi (`cancelByOwner`, `version` zůstane 1): o odmítnutí rozhoduje stav, ne verze. Cesta přes přehled (`actions.ts:105`) posílá potvrzení bez verze. C zapsaná rovnou jako zrušená (`insertOccupying` se stavem `cancelled`).
- Databáze na konci: P i C `status = 'cancelled'`, `cancelled_by = 'owner'`, `version = 1`, žádný `booking.confirmed` u P ani u C.

### TC-10-16

- Kód: úprava rezervace odmítne zrušenou dřív než verzi (`api.ts:320`, kód `ALREADY_CANCELLED`). Zrušení v záložce B zvedne verzi na 2 a záložka A nese verzi 1, takže tento test case ověřuje i pořadí kontrol; případ se stejnou verzí je TC-10-32.
- Odpověď kroku 4: HTTP 200 s `"code":"ALREADY_CANCELLED"`. Databáze: `note = 'QA poznamka puvodni'`, `status = 'cancelled'`, `version = 2`, jediný záznam rezervace je `booking.cancelled`, žádný `booking.updated`.

### TC-10-17

- Úprava, která by zrušenou rezervaci přesunula, by znovu obsadila čas. Pozor: samotné chybné přesunutí zrušeného řádku by mohlo nechat oba časy volné (dotaz na obsazenost zrušené řádky vyřazuje, `repository.ts:16-21`), proto rozhoduje uložený `starts_at`, ne jen nabídka.
- Odpověď kroku 3: HTTP 200 s `"code":"ALREADY_CANCELLED"`. Databáze: `starts_at` se rovná původnímu 10:00, `status = 'cancelled'`, `cancelled_by = 'client'`, počet nezrušených rezervací v 12:00 (`countOpenStartingAt`) je 0, žádný `booking.updated`.

### TC-10-18

- Čtyři záložky na detailu R s `version = 1`. Příprava T4: první odeslání smazání nic nemaže (TC-10-23 v druhé dávce), jeho odpověď test také přečte (`"status":"confirm"`). Tři kola se souběhem: (potvrdit, zrušit, upravit, smazat), (smazat, upravit, zrušit, potvrdit), (zrušit, potvrdit, smazat, upravit). Podle Společných zásad („Souběh čtyř požadavků“) test před uvolněním zámku ověří, že všechny čtyři požadavky odešly a žádný nemá odpověď.
- Řízená kola (bez souběhu): pro každou ze čtyř operací jako vítěze test připraví novou rezervaci a čtyři záložky (každé kolo s vlastním jedinečným jménem a telefonem), provede jen operaci vítěze (odpověď bez chyby; u vítěze Smazat s hlavičkou `x-action-redirect` začínající `/sprava`), počká na její výsledek a potom pošle ze zbývajících tří záložek zastaralé formuláře; u každého čeká na jeho odpověď a čte kód. Po každém kole rezervaci, kartu klienta (po vítězi Potvrdit) a záznamy auditu uklidí, dřív než připraví další kolo: potvrzená nebo upravená rezervace v 10:00 až 11:00 by jinak vložení další rezervace na stejný čas odmítlo omezení překryvu (`app_src/migrations/0005_booking-location-and-overlap-guard.sql:7`, zruší se jen u stavu `cancelled`).
- Kontroly (a) až (d) pro každé kolo. (a) Záznamy auditu seřazené podle `id` tvoří řetěz, ve kterém `before.status` záznamu, který ho má (potvrzení, zrušení, smazání), rovná stavu po předchozím záznamu (výchozí je „čeká na potvrzení“); úprava a potvrzení navazují jen na nezrušenou rezervaci a smazání je poslední. (b) Konečný řádek v tabulce (nebo jeho nepřítomnost po smazání) odpovídá koncovému stavu řetězu. (c) Každá operace, jejíž odpověď byla bez chyby, má právě jeden záznam svého druhu a každá odmítnutá žádný. (d) Kód odmítnuté operace je podle vítěze (kód: výchozí stav „čeká na potvrzení“, všechny formuláře mají verzi 1, smazání nese otisk pro verzi 1; `api.ts:316-321, 639-665, 711-724, 744-761`):

  | Vítěz | Potvrdit | Zrušit | Upravit | Smazat |
  |---|---|---|---|---|
  | Potvrdit | (uspěje) | `STALE` | `STALE` | `STALE` |
  | Zrušit | `NOT_PENDING` | (uspěje) | `ALREADY_CANCELLED` | `STALE` |
  | Upravit | `STALE` | `STALE` | (uspěje) | `STALE` |
  | Smazat | `BOOKING_NOT_FOUND` | `BOOKING_NOT_FOUND` | `BOOKING_NOT_FOUND` | (uspěje) |

- Podle kódu uspěje právě jedna operace; test to ověří jako druhý, samostatně hlášený bod (AK10 samo žádá jen jedno platné pořadí).
- Vítěz kola je určen z databáze: potvrzená (`status = 'confirmed'`, `cancelled_by is null`, `booking.confirmed`), zrušená (`cancelled_by = 'owner'`, `booking.cancelled`), upravená (nová poznámka, stav „čeká na potvrzení“, `booking.updated` s `before` `{}` a `after` `{"changedPersonal":"note"}`), smazaná (žádný řádek, `booking.deleted` s `before` `{status, startsAt, location, serviceName}` a `after` null). Poznámka je „QA poznamka puvodni“ u každého vítěze kromě Upravit, aby neprošel tichý zápis odmítnuté úpravy. V žádném kole neexistuje zároveň `booking.confirmed` a `booking.cancelled` u rezervace, která zůstala v tabulce. Odpovědi všech čtyř záložek: HTTP 200; odpověď smazání, když vyhrála, bez kódu chyby a s `x-action-redirect` (část před středníkem `/sprava`). Vítěz každého kola se zapíše do výstupu testu.

### TC-10-19

- Záložka T1 s „Potvrdit“, T2 s volbou „Na přání klienta“. Dvě kola se souběhem (jiné pořadí kliknutí, vítěze test nepředpokládá, protože pořadí zámku není zaručené) a dvě řízená kola bez souběhu, ve kterých se oba výsledky ověří vždy. Souběžná kola prokazují, že nevznikne obojí; řízená kola prokazují každý přípustný výsledek včetně nabídky klienta.
- Potvrzená: `status = 'confirmed'`, `cancelled_by is null`, jediný `booking.confirmed` s `before.status = 'pending'`, odpověď zrušení právě `STALE` (kód: potvrzením se zvedla verze), nabídka 10:00 neobsahuje. Zrušená: `cancelled_by = 'client'`, jediný `booking.cancelled` s `before.status = 'pending'`, odpověď potvrzení právě `NOT_PENDING` (kód: stav se kontroluje před verzí, `api.ts:644-645`), nabídka 10:00 obsahuje. Obě odpovědi HTTP 200, právě jedna bez chyby (v souběhu). Zámek: aspoň dvě čekající žádosti.

### TC-10-20

- Chování je z kódu (štítek `kód`: `api.ts:715`, kód `ALREADY_CANCELLED`, kontrola před kontrolou verze) a hlídá, aby druhé zrušení nepřepsalo údaj o tom, kdo rezervaci zrušil.
- Odpovědi kroků 3 a 5: HTTP 200 s `"code":"ALREADY_CANCELLED"`. Databáze po krocích 4 a 6: `cancelled_by = 'client'`, `version = 2`, jediný záznam `booking.cancelled`.

### TC-10-32

- Zrušení přímo v databázi: `cancelByOwner` (`support/bookings.ts:168`) mění jen `status` a `cancelled_by`, ne `version`. Test po kroku 2 ověří, že `version` řádku je 1, stejná jako na stránkách záložek; jinak příprava selhala (`BLOKOVÁNO`, ne pád).
- Kód: potvrzení `NOT_PENDING` (`api.ts:644`), úprava `ALREADY_CANCELLED` (`api.ts:320`), zrušení `ALREADY_CANCELLED` (`api.ts:715`). Při stejné verzi je stavová kontrola jediná zábrana, kontrola verze nezabrání ničemu. Každá záložka čeká na odpověď vlastního odeslání (HTTP 200).
- Rezervace R je zapsaná s poznámkou „QA poznamka puvodni“. Po každém kroku: `note` původní, `status = 'cancelled'`, `cancelled_by = 'owner'`, `version = 1`, žádný záznam `audit_log` s `entity_id` = `id` R.

### TC-10-33

- Úprava z detailu nese číslo verze (1), potvrzení z přehledu ne (`actions.ts:99-110`). Souběh podle Společných zásad: dva požadavky, zámek se uvolní, až jsou v `pg_locks` aspoň dvě neudělené žádosti. Odpověď úpravy čte test z odpovědi akce (HTTP 200); odpověď potvrzení z přehledu žádný kód nemá (výsledek se zahazuje, `actions.ts:105`), její výsledek se čte z databáze.
- Úprava první (kód): úprava uspěje a zvedne verzi na 2, potvrzení bez verze potom uspěje (verze 3). Záznamy podle `id`: `booking.updated` (`before` `{}`, `after` `{"changedPersonal":"note"}`), potom `booking.confirmed` (`before.status = 'pending'`). Potvrzení první: potvrzení zvedne verzi na 2, úprava s verzí 1 skončí `STALE` (`api.ts:321`), poznámka zůstane původní, jediný záznam je `booking.confirmed`. Jakákoli jiná kombinace (např. nová poznámka bez `booking.updated`, nebo `booking.updated` před `booking.confirmed` při původní poznámce) je pád.
- Vítěz každého kola se zapíše do výstupu testu. Potvrzení vytvoří kartu klienta; test ji po kole uklidí (rezervace před kartou).
