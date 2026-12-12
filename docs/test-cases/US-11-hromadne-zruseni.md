# Test casy: Hromadné zrušení rezervací ve dnech

Story: US-11

## Rozsah

- US-11/AK1
- US-11/AK2
- US-11/AK3
- US-11/AK4
- US-11/AK5
- US-11/AK18

## Odloženo

- US-11/AK6: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK7: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK8: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK9: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK10: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK11: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK12: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK13: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK14: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK15: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK16: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK17: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`

## Otázky pro zadavatele

Žádné.

## TC-11-01: Ukázání jednoho dne vypíše počet a seznam čekajících a potvrzených rezervací a nic nezruší

- **AK:** US-11/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den X je volný blok dnů pro tento test. V něm jsou čekající „P“ (09:00 až 10:00, u nás), potvrzená „C“ (11:00 až 12:00, u klienta doma) a zrušená „Z“ (13:00 až 14:00). Čekající „N“ je až následující den X+1.
- **Kroky:**
  1. Majitelka otevře stránku pro zrušení dnů.
  2. Ve formuláři „Zrušit rezervace ve dnech“ zadá „První den“ = X a „Poslední den“ nechá prázdné.
  3. Klikne na „Ukázat rezervace“.
  4. Přejde na jinou stránku správy a vrátí se na stránku zrušení dnů.
- **Očekávaný výsledek:** Aplikace ukáže „Počet rezervací: 2“ a seznam s jménem a telefonem P a C. Zrušená Z a rezervace jiného dne N v seznamu nejsou. Aplikace se zeptá (nabídne „Zrušit vše“) a nic nezruší. Po návratu je formulář prázdný, bez seznamu a bez „Zrušit vše“.
- **Důkaz:** Pohled majitelky: počet, seznam a nabídka „Zrušit vše“; po návratu prázdný formulář. Databáze: P je čekající, C potvrzená, Z zrušená, N čekající, všechny ve verzi 1 a bez záznamu v auditu.

## TC-11-02: Požadavek na zrušení bez platného potvrzení nic nezruší

- **AK:** US-11/AK1
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Jako v TC-11-01 (P, C a Z dne X).
- **Kroky:**
  1. Majitelka ukáže rezervace dne X.
  2. Test zachytí požadavek, který se odesílá tlačítkem „Zrušit vše“, ale odeslání z prohlížeče zruší.
  3. Test pošle tentýž požadavek bez potvrzení.
  4. Test pošle tentýž požadavek s prázdným potvrzením.
  5. Test pošle tentýž požadavek s potvrzením „x“.
  6. Test pošle původní požadavek beze změny.
- **Očekávaný výsledek:** Kroky 3 až 5: nic se nezruší, server znovu žádá o potvrzení. Krok 6: P a C se zruší. Rozhodlo tedy samotné potvrzení, ne ostatní údaje.
- **Důkaz:** Odpověď serveru: v krocích 3 až 5 žádost o potvrzení se stejným otiskem jako v kroku 1, v kroku 6 výsledek „provedeno“. Databáze: po krocích 3 až 5 beze změny (P čekající, C potvrzená, Z zrušená, verze 1, žádný audit); po kroku 6 P a C zrušené majitelkou ve verzi 2, Z beze změny.

## TC-11-03: Dny bez čekajících a potvrzených rezervací nic nezruší a aplikace to řekne

- **AK:** US-11/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X je prázdný. Den Y (o tři dny později) má jen zrušenou „Z“ (10:00 až 11:00). Chování je z kódu (štítek `kód`): AK1 prázdný seznam neřeší, „zeptá se“ tu nemá co potvrdit.
- **Kroky:**
  1. Majitelka zadá jen den X a klikne na „Ukázat rezervace“.
  2. Majitelka zadá jen den Y a klikne na „Ukázat rezervace“.
- **Očekávaný výsledek:** V obou případech aplikace řekne, že v těchto dnech není žádná čekající ani potvrzená rezervace. Neukáže seznam, nenabídne „Zrušit vše“ a nic nezmění.
- **Důkaz:** Pohled majitelky: věta „V těchto dnech není žádná čekající ani potvrzená rezervace.“, bez seznamu a bez „Zrušit vše“. Databáze: Z je zrušená, verze 1, bez záznamu v auditu.

## TC-11-04: Rozmezí dní vypíše čekající a potvrzené rezervace všech dnů v rozmezí

- **AK:** US-11/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Rozmezí je X až X+2. V něm: čekající „P1“ (den X, 09:00 až 10:00), potvrzená „C1“ (den X+1, 11:00 až 12:00), čekající „P2“ (den X+2, 15:00 až 16:00) a zrušená „Z1“ (den X+1, 13:00 až 14:00). Mimo rozmezí: čekající „Pd“ (den X-1) a „Pe“ (den X+3).
- **Kroky:**
  1. Majitelka zadá „První den“ = X a „Poslední den“ = X+2.
  2. Klikne na „Ukázat rezervace“.
- **Očekávaný výsledek:** Seznam obsahuje čekající a potvrzené rezervace všech tří dnů (P1, C1, P2) v pořadí podle začátku. Zrušená Z1 ani rezervace mimo rozmezí (Pd, Pe) v něm nejsou. Nic se nezruší.
- **Důkaz:** Pohled majitelky: „Počet rezervací: 3“ a tři položky se jmény a telefony P1, C1, P2. Databáze: všech šest rezervací beze změny, žádný záznam v auditu.

## TC-11-05: Hranice rozmezí: půlnoc prvního dne a půlnoc po posledním dni

- **AK:** US-11/AK2
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Rozmezí je X až X+1. Čekající rezervace: „A1“ začíná přesně o půlnoci prvního dne (X 00:00 až 01:00), „A2“ je poslední hodina posledního dne (X+1 23:00 až 24:00), „B1“ je den před rozmezím (X-1 22:00 až 23:00), „B2“ začíná přesně o půlnoci po posledním dni (X+2 00:00 až 01:00). Dny jsou pražské dny od půlnoci do půlnoci (spec R-16, R-05/AK6).
- **Kroky:**
  1. Majitelka zadá X až X+1.
  2. Klikne na „Ukázat rezervace“.
- **Očekávaný výsledek:** Seznam obsahuje A1 a A2, neobsahuje B1 ani B2. Nic se nezruší.
- **Důkaz:** Pohled majitelky: „Počet rezervací: 2“, jména A1 a A2, bez B1 a B2. Databáze: všechny čtyři čekající, verze 1, žádný audit.

## TC-11-06: V den přechodu na letní a zimní čas se den počítá od půlnoci do půlnoci pražského času

- **AK:** US-11/AK2
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Dvě kola s vlastními daty. 1. kolo: jarní den S (poslední neděle března, den má 23 hodin). 2. kolo: podzimní den A (poslední neděle října, den má 25 hodin). Rozmezí je vždy jen ten jeden den. V každém kole jsou čekající rezervace: některé uvnitř dne (včetně první a poslední hodiny dne a hodin kolem změny času), jedna celou hodinu před dnem a jedna začínající přesně o půlnoci po dni. Přesné časy jsou v oddílu „Pro automatizaci“. Správná hranice je pražská půlnoc, ne pevných 24 hodin od začátku dne ani půlnoc UTC.
- **Kroky:**
  1. Majitelka zadá den přechodu (v 1. kole S) a klikne na „Ukázat rezervace“.
  2. Test uklidí data 1. kola, připraví 2. kolo a zopakuje krok 1 pro den A.
- **Očekávaný výsledek:** V každém kole seznam obsahuje přesně rezervace, které se dotýkají pražského dne od půlnoci do půlnoci, v den přechodu času stejně jako v jiný den. Rezervace hodinu před dnem a ta začínající o půlnoci po dni v seznamu nejsou. Nic se nezruší.
- **Důkaz:** Pohled majitelky: v 1. kole „Počet rezervací: 3“ (S1, S2, S3), ve 2. kole „Počet rezervací: 4“ (A1 až A4) a jména podle toho. Databáze: po každém kole všechny rezervace čekající, verze 1, žádný audit.

## TC-11-07: Neplatné rozmezí nic nezruší a vrátí chybu

- **AK:** US-11/AK2
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Den X má čekající „P“ (10:00 až 11:00), den X-1 čekající „Pd“ (10:00 až 11:00). Chyby jsou z kódu (štítek `kód`): AK2 neříká, co se stane s neplatným rozmezím.
- **Kroky:**
  1. Majitelka ukáže rezervace dne X a test zachytí tento požadavek.
  2. Test pošle kopii s „První den“ = X a „Poslední den“ = X-1.
  3. Test pošle kopii s prázdným „První den“.
  4. Test pošle kopii s „První den“ = „neplatne“.
  5. Test pošle kopii s „První den“ = neexistující den (30. únor).
  6. Test pošle kopii s „První den“ = X a „Poslední den“ = „zitra“.
  7. Test pošle kopii s „První den“ = X a „Poslední den“ = „0000-00-00“.
  8. Test pošle původní požadavek beze změny.
- **Očekávaný výsledek:** Neplatné rozmezí nic nezruší, nevypíše seznam a aplikace vrátí chybu. Platný požadavek vrátí seznam jen s P.
- **Důkaz:** Odpověď serveru: krok 2 chyba „konec před začátkem“, kroky 3 až 7 chyba „neplatný údaj“ (krok 7 dokazuje, že se údaj kontroluje dřív než pořadí dní), žádná odpověď neukáže seznam ani „provedeno“; krok 8 seznam jen s P. Databáze: P a Pd po každém kroku čekající, verze 1, žádný audit.

## TC-11-08: Potvrzení zruší všechny rezervace ze seznamu, každá dostane vlastní audit a aplikace vypíše jména a telefony

- **AK:** US-11/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Rozmezí je X až X+2. V něm: čekající „P1“ (den X, 09:00 až 10:00, u nás), potvrzená „C1“ (den X+1, 11:00 až 12:00, u klienta doma s adresou a poznámkou), čekající „P2“ (den X+2, 15:00 až 16:00). Beze změny mají zůstat zrušená „Z1“ (den X+1) a čekající „Pe“ (den X+3).
- **Kroky:**
  1. Majitelka zadá X až X+2 a klikne na „Ukázat rezervace“.
  2. Klikne na „Zrušit vše“.
  3. Znovu zadá X až X+2 a klikne na „Ukázat rezervace“.
- **Očekávaný výsledek:** P1, C1 a P2 jsou zrušené majitelkou, každá má vlastní záznam v auditu a aplikace vypíše jména a telefony dotčených klientů. Z1 a Pe zůstanou beze změny. Při opakovaném ukázání aplikace řekne, že už žádná čekající ani potvrzená rezervace není.
- **Důkaz:** Pohled majitelky: věta „Rezervace jsou zrušené. Ozvěte se prosím těmto klientům:“, „Počet rezervací: 3“ a jména s telefony P1, C1, P2. Databáze: P1, C1, P2 zrušené majitelkou ve verzi 2, jméno, telefon, adresa, poznámka a čas beze změny. U každé právě jeden záznam „booking.cancelled“ (majitelka, před: čekající, u C1 potvrzená, po: zrušená majitelkou), bez jména, telefonu, adresy a poznámky. Z1 a Pe beze změny a bez záznamu.

## TC-11-09: Při selhání zápisu auditu u jedné rezervace se nezruší žádná

- **AK:** US-11/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X má čekající „P1“ (09:00 až 10:00), potvrzenou „C1“ (11:00 až 12:00) a čekající „P3“ (14:00 až 15:00). Zápis auditu zrušení u P3 je v databázi uměle vyvolaný chybou. Zápis auditu zatím nikdo selhat nenechal.
- **Kroky:**
  1. Majitelka ukáže rezervace dne X a klikne na „Zrušit vše“.
  2. Test chybu zápisu auditu odstraní.
  3. Majitelka znovu ukáže rezervace dne X a klikne na „Zrušit vše“.
- **Očekávaný výsledek:** Když zápis auditu u jedné rezervace selže, nezruší se žádná, ani P1 a C1, které se zpracovávají dřív. Majitelka dostane obecnou chybovou hlášku „Něco se pokazilo. Zkuste to prosím znovu.“ Po odstranění příčiny se zruší všechny tři.
- **Důkaz:** Pohled majitelky: po kroku 1 hláška „Něco se pokazilo. Zkuste to prosím znovu.“ a bez „Zrušit vše“. Databáze: po kroku 1 P1 a P3 čekající, C1 potvrzená, verze 1, žádný záznam „booking.cancelled“; po kroku 3 všechny tři zrušené majitelkou ve verzi 2, u každé právě jeden záznam „booking.cancelled“. Když se po kroku 1 něco změnilo, je to chyba aplikace (nevrátila změny); když chyba auditu při přípravě nezabrala, test skončí jako zablokovaný.

## TC-11-10: Při selhání samotného zrušení u jedné rezervace se nezruší žádná

- **AK:** US-11/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Data jako v TC-11-09 (P1, C1, P3 dne X), ale bez chyby auditu. Změnu řádku P3 databáze odmítne uměle. Dvě kola: 1. kolo s chybou při změně, 2. kolo tak, že změna P3 tiše nezmění nic (žádná chyba, nula změněných řádků).
- **Kroky:**
  1. Majitelka ukáže rezervace dne X a klikne na „Zrušit vše“.
  2. Test umělou překážku odstraní.
  3. Majitelka znovu ukáže rezervace dne X a klikne na „Zrušit vše“.
  4. Test uklidí a zopakuje kroky 1 až 3 pro 2. kolo.
- **Očekávaný výsledek:** Když se zrušení jedné rezervace nepovede, nezruší se žádná. Po odstranění příčiny se zruší všechny tři. Platí v obou kolech.
- **Důkaz:** Pohled majitelky: po kroku 1 hláška „Něco se pokazilo. Zkuste to prosím znovu.“ Databáze: po kroku 1 P1 a P3 čekající, C1 potvrzená, verze 1, žádný záznam „booking.cancelled“; po kroku 3 všechny tři zrušené ve verzi 2 s jedním záznamem „booking.cancelled“ u každé.

## TC-11-11: Rezervace, která přibyla mezi zobrazením a potvrzením, způsobí, že se nezruší nic a aplikace ukáže nový seznam

- **AK:** US-11/AK5
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X má čekající „P1“ (09:00 až 10:00) a potvrzenou „C1“ (11:00 až 12:00). Čekající „P2“ (14:00 až 15:00) test zapíše až po zobrazení seznamu, jako by přibyla nová rezervace.
- **Kroky:**
  1. Majitelka ukáže rezervace dne X (seznam P1 a C1).
  2. Test zapíše P2 přímo do databáze.
  3. Majitelka klikne na „Zrušit vše“.
  4. Majitelka klikne na nové „Zrušit vše“.
- **Očekávaný výsledek:** Zastaralé potvrzení nic nezruší a aplikace ukáže nový seznam se třemi rezervacemi. Až po novém potvrzení se zruší všechny tři.
- **Důkaz:** Pohled majitelky: po kroku 3 „Počet rezervací: 3“ a jména s telefony P1, C1, P2. Databáze: po kroku 3 P1 a P2 čekající, C1 potvrzená, verze 1, žádný audit; po kroku 4 všechny tři zrušené majitelkou ve verzi 2 s jedním záznamem „booking.cancelled“ u každé.

## TC-11-12: Změna nebo zmizení rezervace ze seznamu ve druhé záložce: potvrzení nic nezruší

- **AK:** US-11/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Tři kola, každé s vlastním dnem X a s čekající „P“ (09:00 až 10:00) a potvrzenou „C“ (11:00 až 12:00). Majitelka je přihlášená ve dvou záložkách A a B. V záložce A je ukázaný seznam s „Zrušit vše“. Ve druhé záložce B se v 1. kole potvrdí P (seznam zůstane stejný, jen P je potvrzená), ve 2. kole se změní poznámka C (změní se jen verze), ve 3. kole se C zruší („Ruším já“, C ze seznamu vypadne). Změna jen verze je záměrná: stejné rezervace v jiné verzi se musí brát jako změněný seznam (spec M-12/AK4).
- **Kroky:**
  1. V záložce A majitelka ukáže rezervace dne X.
  2. V záložce B majitelka provede změnu podle kola.
  3. V záložce A klikne na „Zrušit vše“.
  4. V záložce A klikne na nové „Zrušit vše“.
  5. Test uklidí a zopakuje kroky 1 až 4 pro další kolo.
- **Očekávaný výsledek:** Zastaralé potvrzení nic nezruší a aplikace ukáže nový seznam: v 1. a 2. kole se dvěma rezervacemi, ve 3. kole jen s P. Po novém potvrzení se zruší rezervace z nového seznamu.
- **Důkaz:** Pohled majitelky: po kroku 3 počet 2 (ve 3. kole 1) a jména s telefony podle kola. Databáze: po kroku 3 se nic nezměnilo proti stavu po kroku 2 a nevznikl žádný nový záznam „booking.cancelled“ (ve 3. kole je jediný záznam u C ze záložky B); po kroku 4 jsou rezervace z nového seznamu zrušené majitelkou, každá s právě jedním záznamem „booking.cancelled“.

## TC-11-13: Změna, která seznam nemění, potvrzení nezablokuje

- **AK:** US-11/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Rozmezí je X až X+1 s čekající „P1“ (den X, 09:00 až 10:00) a „P2“ (den X+1, 10:00 až 11:00). Po zobrazení seznamu test zapíše čekající „Q1“ (den X-2) a „Q2“ (den X+3), obě mimo rozmezí, a zrušenou „Z“ (den X, 13:00 až 14:00), která do seznamu nepatří. Test doplňuje TC-11-11: zastaralost se pozná podle seznamu, ne podle jakékoli změny v tabulce.
- **Kroky:**
  1. Majitelka ukáže rezervace X až X+1.
  2. Test zapíše Q1, Q2 a Z přímo do databáze.
  3. Majitelka klikne na „Zrušit vše“.
- **Očekávaný výsledek:** Seznam se nezměnil, proto potvrzení proběhne: zruší se P1 a P2, ostatní zůstanou.
- **Důkaz:** Pohled majitelky: „Počet rezervací: 2“ a položky P1 a P2. Databáze: P1 a P2 zrušené majitelkou ve verzi 2 s jedním záznamem „booking.cancelled“ u každé; Q1 a Q2 čekající ve verzi 1, Z zrušená s původní verzí, bez záznamu v auditu.

## TC-11-14: Rezervace z předchozího večera, která končí v prvním dni rozmezí, je v seznamu a po potvrzení se zruší

- **AK:** US-11/AK18
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Rozmezí je jen den X. Potvrzená „E“ začíná dne X-1 v 23:30 a končí dne X v 00:30. Čekající „P“ je dne X 09:00 až 10:00. Čekající „F“ je dne X-1 21:00 až 22:00 (skončí před rozmezím). Chování je z kódu (štítek `kód` u AK18): rezervace se bere, když se s rozmezím dotýká.
- **Kroky:**
  1. Majitelka ukáže rezervace dne X.
  2. Klikne na „Zrušit vše“.
- **Očekávaný výsledek:** Seznam obsahuje E i P a po potvrzení jsou obě zrušené. F skončila před rozmezím, proto zůstane.
- **Důkaz:** Pohled majitelky: „Počet rezervací: 2“, jména E a P, bez F; po potvrzení jména a telefony E a P. Databáze: E a P zrušené majitelkou ve verzi 2, u každé právě jeden záznam „booking.cancelled“ (před: u E potvrzená, u P čekající); F čekající, verze 1, bez záznamu.

## TC-11-15: Rezervace dotýkající se rozmezí: konec přesně o půlnoci se nezahrne, začátek v posledním dni končící po půlnoci ano

- **AK:** US-11/AK18
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Dvě kola, každé s vlastními dny. Rozmezí je X až X+1 a čekající „P“ je dne X 10:00 až 11:00. 1. kolo (rezervace těsně mimo): potvrzená „G“ dne X-1 23:00 až 24:00 (končí přesně o půlnoci prvního dne) a čekající „I“ dne X+2 00:00 až 01:00 (začíná přesně o půlnoci po posledním dni). 2. kolo (rezervace přesahující konec): čekající „H“ začíná dne X+1 v 23:30 a končí dne X+2 v 00:30. Pravidlo „rezervace se bere, když se s rozmezím dotýká“ je z kódu (štítek `kód`); AK18 určuje jen přesah z večera před rozmezím.
- **Kroky:**
  1. Majitelka ukáže rezervace X až X+1.
  2. Klikne na „Zrušit vše“.
  3. Test uklidí a zopakuje kroky 1 a 2 pro druhé kolo.
- **Očekávaný výsledek:** V 1. kole se zruší jen P, G ani I se nezruší, protože se rozmezí nedotýkají. Ve 2. kole se zruší P i H.
- **Důkaz:** Pohled majitelky: v 1. kole „Počet rezervací: 1“ (P), ve 2. kole „Počet rezervací: 2“ (P, H). Databáze: zrušené rezervace jsou zrušené majitelkou ve verzi 2 s jedním záznamem „booking.cancelled“; G a I zůstanou (potvrzená, čekající), verze 1, bez záznamu.

## TC-11-16: Když před potvrzením zmizí poslední položka seznamu, nic se nezruší a aplikace to řekne

- **AK:** US-11/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X má jedinou čekající „P“ (09:00 až 10:00). Majitelka je přihlášená ve dvou záložkách A a B. Chování je z kódu (štítek `kód`): AK5 říká „ukáže nový seznam“, nový seznam je tady prázdný.
- **Kroky:**
  1. V záložce A majitelka ukáže rezervace dne X.
  2. V záložce B majitelka zruší P („Ruším já“).
  3. V záložce A klikne na „Zrušit vše“.
- **Očekávaný výsledek:** Seznam se změnil, proto zastaralé potvrzení nic nezruší a aplikace ukáže, že v dnech už žádná čekající ani potvrzená rezervace není.
- **Důkaz:** Pohled majitelky: věta „V těchto dnech není žádná čekající ani potvrzená rezervace.“ a žádný seznam. Databáze: P zrušená majitelkou ve verzi 2 s právě jedním záznamem „booking.cancelled“ (ze záložky B); po kroku 3 nic nepřibylo.

## TC-11-17: Rezervace vyměněná za jinou ve stejném termínu a verzi: potvrzení nic nezruší

- **AK:** US-11/AK5
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den X má čekající „P1“ (09:00 až 10:00) a čekající „C1“ (11:00 až 12:00), obě ve verzi 1. Po zobrazení seznamu test C1 smaže a na stejný termín (11:00 až 12:00) zapíše novou čekající „C2“ s jiným jménem a telefonem, také ve verzi 1. Počet rezervací i jejich verze zůstanou stejné, liší se jen číslo jedné rezervace. Doplňuje TC-11-11, 12 a 13.
- **Kroky:**
  1. Majitelka ukáže rezervace dne X (seznam P1 a C1).
  2. Test C1 smaže a zapíše C2.
  3. Majitelka klikne na „Zrušit vše“.
  4. Majitelka klikne na nové „Zrušit vše“.
- **Očekávaný výsledek:** Seznam se změnil (jiná rezervace ve stejném termínu), proto zastaralé potvrzení nic nezruší a aplikace ukáže nový seznam s P1 a C2. Až po novém potvrzení se zruší P1 a C2.
- **Důkaz:** Pohled majitelky: po kroku 3 „Počet rezervací: 2“, jméno a telefon P1 a C2, jméno a telefon C1 tam nejsou. Databáze: po kroku 3 P1 i C2 čekající, verze 1, žádný audit; po kroku 4 P1 i C2 zrušené majitelkou ve verzi 2 s jedním záznamem „booking.cancelled“ u každé.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují. Dávka `docs/test-cases/US-11-hromadne-smazani.md` na tento oddíl odkazuje a přebírá z něj všechno, co neupraví.

### Společné

Navazuje na `docs/test-cases/US-10-potvrzeni-a-zruseni.md` a `docs/test-cases/US-10-smazani-rezervace.md` a přebírá z nich beze změny: přihlášenou majitelku podle US-08, vlastní data a úklid, zachycení a opakování požadavku (`support/replay.ts`), tvar auditu podle akce, vynucení souběhu zámkem podle TK-04 (pool aplikace má 2 spojení, souběh jde doložit jen pro 2 transakce) a vyvolání selhání auditu podle `entity_id`.

- **Stránka a prvky.** Obě operace jsou na `/sprava/zrusit-dny` (`app_src/src/app/sprava/zrusit-dny/page.tsx`, `cancel-range-section.tsx`): nadpis „Zrušit nebo smazat rezervace“ a dva formuláře. „Zrušit rezervace ve dnech“ (`cancel-range-form.tsx`) má pole „První den“ (`date`, povinné) a „Poslední den“ (nepovinné), tlačítko „Ukázat rezervace“ a po prvním kroku „Zrušit vše“. „Smazat zrušené rezervace natrvalo“ (`delete-range-form.tsx`) má stejná pole, „Ukázat zrušené rezervace“ a po prvním kroku „Smazat natrvalo“. Pole a nadpisy se opakují, proto se prvky hledají vždy uvnitř formuláře podle jeho přístupného názvu (`aria-labelledby`), seznamy podle `data-testid="affected"` (role `alert`; ve formuláři smazání jsou dva, rozliší je nadpis). Počet („Počet rezervací: N“) je samostatný odstavec před seznamem v kroku „ukázat“ a nápověda seznamu po provedení. Texty se berou z `data/` (zdroj `app_src/src/texts/cs.ts:161-198`, štítek `kód`: specifikace znění nepředepisuje). Položka seznamu je „<datum a čas>–<konec>, <jméno>, <telefon>“ (`affected-bookings.tsx:13`); test hledá jedinečné jméno a telefon, ne celý řádek.
- **Dva kroky a otisk.** První odeslání („Ukázat …“) nic nemění: server vrátí stav `confirm` se seznamem a otiskem (`api.ts:788-790`, `admin-actions.ts:84`). Otisk je prostý text `JSON.stringify({operation, first, last, bookings: [[id, verze], …]})` bez podpisu (`api.ts:274-276, 789, 835`), seřazený podle začátku a `id`. Druhé odeslání („Zrušit vše“, „Smazat natrvalo“) pošle stejná pole `from`, `to` a navíc `confirm` s otiskem. Odpověď druhého kroku je `"status":"saved"`, `"status":"confirm"` (seznam se změnil, nový otisk) nebo `"status":"error"` s kódem. Přesměrování tu není. Tvar těla odpovědi se z kódu nedá určit (`admin-actions.ts:36-56` ukazuje jen typ), builder ho ověří při psaní testu. Položky `affected`, `done` a `kept` nesou `id`, jméno, telefon a časy, ne verzi (`contracts.ts:103`); dvojice `id` a verze jsou jen v otisku.
- **Čekání na odpověď (rozhodnutí 2026-12-12, `useActionState`).** Oba formuláře jsou `useActionState` (`cancel-range-form.tsx:15`, `delete-range-form.tsx:16`): hláška, seznam a chyba z minulého odeslání zůstávají na stránce, dokud nedojde nová odpověď. Proto test před každým kliknutím na „Ukázat …“, „Zrušit vše“ a „Smazat natrvalo“ nejdřív zachytí odpověď serverové akce (POST stránky; vzor `submitAndWaitForReply` v `pages/booking-page.ts:230-237`, čekání se připraví před kliknutím) a teprve po ní čte hlášku, seznam a databázi. Hláška z předchozího kroku není výsledek. Platí pro každé odeslání v testu.
- **Čtení odpovědí jako strukturovaného výsledku.** Test nehledá podřetězce v těle, ale z těla odpovědi serverové akce přečte `status`, `affected`, `done`, `kept`, `fingerprint` a u chyby `code` (`admin-actions.ts:36-56, 83-87, 287-304`) a spáruje ho s konkrétním POST. Seznamy se porovnávají přesně: množina `id` i počet výskytů každého `id` (duplicita `[Z1, Z1, Z2]` neprojde), u otisku přesný text. Porovnává se i obsah v UI (jména a telefony). Odpověď, která není HTTP 200, nebo výsledek, který neodpovídá typu, je **pád testu**, nikdy `BLOKOVÁNO`. V test casech psané „odpověď s `"status":"…"`“ znamená tento výsledek.
- **Co operace zasáhne (kód, `api.ts:781-782`, `repository.ts:27-59`).** Dny jsou celé pražské dny od půlnoci do půlnoci (`pragueToUtc`, `prague-time.ts:46-50`). Zrušení bere nezrušené rezervace, které se s rozmezím dotýkají (začínají před jeho koncem a končí po jeho začátku, `repository.ts:39`). Hranice jsou ostré: rezervace začínající přesně o půlnoci po posledním dni se nezahrne, končící přesně o půlnoci prvního dne také ne. Smazání (druhá dávka) bere jen ty, které v rozmezí začínají.
- **Blok dnů a cizí data.** Hromadná operace sahá na všechny rezervace dnů, ne jen na vlastní. Test proto nejdřív ověří, že je blok dnů prázdný, jinak skončí `BLOKOVÁNO: v rozsahu dnů jsou cizí rezervace`. Každý test case `TC-11-nn` (číslo nn je jedinečné v obou dávkách) má vlastní blok 14 dnů za horizontem rezervací: od dne 100 + 14·nn od dneška. „X“ je první den rozmezí testu a leží ve dni 100 + 14·nn + 3 (dny X-3 až X+10 patří test casu). Test case s více koly začíná kolo k ve dni X + 4·(k − 1) a mezi koly uklidí. Dny „v minulosti“ (druhá dávka, AK6) leží 10 až 20 dní před dneškem. Dny přechodu času a zimní a letní den se počítají od dneška, ne z bloku: „jarní den“ je první poslední neděle března a „podzimní den“ první poslední neděle října, který leží nejméně 100 dní po dnešku (pražský čas podle hodin serveru); „zimní den“ je první 10. leden a „letní den“ první 10. červenec ve stejném odstupu. Pro ně platí ověření prázdného bloku (den před, den přechodu a dva dny po). Existující `requireEmptyDays` (`support/empty-days.ts`) nestačí (jen nezrušené rezervace a blokace kolem jednoho dne), je potřeba nový pomocník, který hledá rezervace v jakémkoli stavu v celém rozsahu. Kontrola pokrývá sjednocení všech rozsahů, které test odešle (včetně kopií se změněným rozmezím a kol), zvětšené o sousední den na každé straně, a to před prvním zápisem testu včetně termínů pomocných rezervací, které test zapíše až po zobrazení seznamu.
- **Pojistka proti chybnému výběru.** Seznam z prvního kroku se před potvrzením porovná s vlastními rezervacemi podle přesných `id`. Při jakékoli odchylce se test před potvrzením zastaví (první krok nic nemění). Položka, která není vlastní, je **pád testu** (chybný výběr aplikace). `BLOKOVÁNO: v seznamu je cizí rezervace` je jen tehdy, když databáze nezávisle doloží, že ta rezervace opravdu existuje a podle času a stavu do vybraného rozmezí patří (a vznikla po kontrole prázdnosti bloku). Cizí rezervace z jiného týdne nebo nepatřící do výběru je proto vždy pád, ne `BLOKOVÁNO`. Chybějící vlastní položka, vlastní položka ze sousedního dne a položka navíc bez takové cizí rezervace v databázi jsou také pád.
- **Čas.** Hromadné operace nepoužívají hodiny (žádné `now` v `api.ts:770-851`). Test přesto před první akcí, která volá server, nastaví fixturou `serverClock` hodiny serveru na dnešek 12:00 v Praze a dny počítá ze stejného „dneška“. Přihlášení majitelky se řídí hodinami databáze (US-08).
- **Data.** Aktivní služba „A“ (60 minut) připravená testem; rezervace zapisuje test přímo do tabulky `bookings` (příprava, ne zkoušené chování) pomocníkem `insertOccupying`. Každá má jedinečné jméno (ASCII, např. `QA Hromadne <jedinecne>`) a telefon `NNN NNN NNN`, u „u klienta doma“ jedinečnou adresu (5 až 200 znaků), u některých jedinečnou poznámku. Nezrušené rezervace se nesmějí překrývat (`bookings_no_overlap`, `0005_…sql:6-7`), zrušené smějí. Zrušená rezervace zapsaná testem má `cancelled_by = 'owner'` (kde jde o zrušení klientem, druhá dávka, je `'client'`). Značení: „P“ čekající, „C“ potvrzená, „Z“ zrušená. Časy `HH:MM` jsou pražské.
- **Čtení stavu.** „Test přečte stav“ znamená: pro všechny vlastní rezervace řádek (existuje, `status`, `cancelled_by`, `version`, začátek jako okamžik, jméno, telefon, adresa, poznámka) a záznamy `audit_log` podle `entity_id` v pořadí `id` (`action`, `actor`, `before`, `after`). Jméno, telefon, adresa a poznámka se čtou z databáze, protože odpověď akce nese kontakty načtené před zápisem. Zápis přímo do tabulky nevytváří záznam auditu.
- **Důkaz uložení.** Databáze (stav a audit), ne hláška; pohled majitelky je druhý důkaz: seznam jmen a telefonů po zrušení a opětovné „Ukázat rezervace“ pro stejné dny.
- **Odpověď, která není očekávaná.** Odpověď, která není HTTP 200, nebo ukazuje jiný stav či kód, než test case uvádí, je pád testu. `BLOKOVÁNO` je jen chybějící prostředí nebo příprava (databáze, cookie, cizí data v bloku, pravidlo selhání, které nezabralo). Kódy chyb (`INVALID_INPUT`, `RANGE_ENDS_BEFORE_START`, `UNEXPECTED`) jsou z kódu (`api.ts:777, 780`, `admin-actions.ts:80-82`, `cs.ts:378, 387, 408`, štítek `kód`).
- **Selhání zápisu auditu.** Pravidlo podle `entity_id` rezervace (US-10, Společné zásady). Rezervace, u které záznam selže, musí být v pořadí zpracování (podle začátku, `repository.ts:40`) až za ostatními, aby se ověřilo vrácení už provedených změn. Před použitím test zásah pravidla doloží nezávisle na aplikaci: vložení záznamu `booking.cancelled` s tímto `entity_id` v transakci, kterou vždy vrátí zpět, musí skončit chybou spouštěče „qa: forced audit_log failure“ (`scripts/lib/test-db.mjs:150-157`); jinak `BLOKOVÁNO`. Pro smazání se stejně doloží `booking.deleted` (viz druhá dávka).
- **Selhání samotné změny řádku.** Aplikace k tomu žádný vstup nemá. Test ho vyvolá dočasným spouštěčem na tabulce `bookings` pro `id` vlastní rezervace (vlastník testové databáze smí spouštěče zakládat). Dvě podoby: (a) spouštěč vyvolá chybu při `UPDATE` (u druhé dávky `DELETE`); (b) `BEFORE` spouštěč vrátí `NULL`, takže se řádek tiše nezmění (`UPDATE 0`, `DELETE 0`; ověřeno v dokumentaci PostgreSQL přes Context7: řádková `BEFORE` funkce vracející `NULL` operaci pro řádek přeskočí bez chyby). Podoba (b) odhalí aplikaci, která po nezměněném řádku pokračuje a uloží zbytek dávky (kód ji dnes zachytí: `api.ts:793, 839-840`). Nezávislý důkaz zásahu: z druhého spojení (jiného než to, které spouštěč založilo) test v transakci, kterou vždy vrátí zpět, zkusí řádek změnit a čeká chybu spouštěče (a), nebo nula změněných řádků (b); bez toho `BLOKOVÁNO`. Spouštěč je omezen výhradně na `id` vlastní rezervace, odstraní se po testu i při pádu, a to dřív než úklid fixtur. Jde o nový druh zásahu do testovací databáze (jen `booking_qa_test`), který Tomáš schválil 2026-12-12 („je potřeba vyzkoušet i psaní do db“, `docs/decisions.md`). Pomocník sada nemá.
- **Úklid.** Rezervace podle všech vlastních `id` a jmen (fixtura `testBookings`), záznamy `audit_log` podle `entity_id` (vlastník databáze). Karta klienta vzniká jen v TC-11-12 (potvrzení v 1. kole), tam ji test uklidí. Pravidla selhání auditu a dočasné spouštěče se odstraní vždy. Cizí řádky se nemažou. Při pádu se uklízí i rezervace dalších kol a těch, které vznikly v druhé záložce.
- **Pro buildera (pomocníci, které sada zatím nemá, jen pojmenování).** (1) Page object stránky `/sprava/zrusit-dny` (oba formuláře, pole, tlačítka, počty, seznamy, hlášky, zúžení podle názvu formuláře). (2) `requireNoBookingsInRange`: rezervace v jakémkoli stavu v celých pražských dnech od dne před prvním do dne po posledním; vyhodí `BLOKOVÁNO` s výpisem nálezů. (3) Rozšíření `insertOccupying`: **začátek i konec** rezervace jako okamžik UTC nebo jako den a čas jiného dne (konec po půlnoci, např. 23:30 až 00:30; a obě půlhodiny opakované hodiny v noci podzimního přechodu, které pražským časem nejde rozlišit). (4) Čtení stavu (viz výše) a nastavení `version` řádku přímo (US-10). (5) Pravidlo selhání auditu podle `entity_id` (US-10). (6) Dočasný spouštěč (podoby a, b) s nezávislým důkazem zásahu a úklidem. (7) Zachycení požadavku akce majitelky, jeho kopie a změna nebo vyjmutí polí `from`, `to`, `confirm` (rozšíření `support/replay.ts`). (8) Vyhledání dnů přechodu času (poslední neděle března a října) a 10. ledna a 10. července: první výskyt nejméně 100 dní po dnešku. (9) Držení zámku zápisů a čekání na `pg_locks` podle TK-04.

### TC-11-01

- Odpověď 1. kroku: HTTP 200, `"status":"confirm"`, otisk s operací `cancelRange`, dnem X jako prvním i posledním a právě dvojicemi `id` a verze P a C (verze 1). Seznam v UI: dvě položky, žádná se jménem Z nebo N.
- Vrácení na stránku: otevřít přehled `/sprava` a vrátit se; formulář musí být prázdný (bez seznamu a „Zrušit vše“).

### TC-11-02

- Požadavky vznikají v prohlížeči a zachytí se podle US-10. Kopie: pole `confirm` vyjmuté, prázdné, `x`. Odpověď kroků 3 až 5: HTTP 200, `"status":"confirm"` a otisk rovný otisku z 1. kroku (bez kódu chyby, bez `"status":"saved"`). Krok 6: `"status":"saved"`.

### TC-11-03

- Chování z kódu (`api.ts:788`, `cancel-range-form.tsx:32`, `cs.ts:173`). Odpověď je `"status":"saved"` (ne `confirm`, ne `error`) s prázdným seznamem a prvek s rolí `status` s textem z `data/`.

### TC-11-05

- Hranice podle `api.ts:781-782`. Otisk v 1. kroku obsahuje právě A1 a A2.

### TC-11-06

- Všechny časy fixtur se zapisují jako okamžiky UTC (začátek i konec), „24:00“ je 00:00 dalšího dne. Jarní den S trvá od 23:00 UTC dne S-1 do 22:00 UTC dne S (23 h), podzimní den A od 22:00 UTC dne A-1 do 23:00 UTC dne A (25 h). Každá rezervace trvá 60 minut.
- 1. kolo (jarní): „S1“ od 23:00 UTC dne S-1 (00:00 pražského času), „S2“ od 01:00 UTC dne S (03:00 letního času, první hodina po vynechané), „S3“ od 21:00 UTC dne S (23:00, konec přesně o půlnoci), „Sb“ od 22:00 UTC dne S-1 (23:00 pražského času, celá hodina těsně před dnem), „Sc“ od 22:00 UTC dne S (00:00 dne S+1). Sb leží přímo před S1, takže i hranice posunutá o hodinu dřív (22:00 UTC) by Sb zahrnula a test by padl; kdyby končila Sb už ve 22:00 UTC, posun by se neprojevil (podmínka konce je ostrá, `repository.ts:39`).
- 2. kolo (podzimní): „A1“ od 22:00 UTC dne A-1 (00:00 letního času), „A2“ od 00:30 UTC dne A (02:30 letního času), „A3“ od 01:30 UTC dne A (02:30 zimního času, opakovaná hodina), „A4“ od 22:00 UTC dne A (23:00 zimního času, konec = půlnoc), „Ab“ od 21:00 UTC dne A-1 (23:00 letního času, hodina těsně před dnem), „Ac“ od 23:00 UTC dne A (00:00 dne A+1).
- Hranice musí vyjít podle pražské půlnoci, ne podle pevných 24 hodin (v 1. kole by se do seznamu dostala „Sc“, ve 2. by vypadla „A4“) ani podle půlnoci UTC. A2 a A3 mají v pražském čase stejný začátek 02:30, liší se jen okamžikem: před akcí test v databázi ověří, že jsou uložené dva různé začátky (00:30 UTC a 01:30 UTC).
- Odpověď: HTTP 200 a výsledek `confirm` (jiný stav je pád), `affected` i seznam v UI přesně S1, S2, S3 (v 2. kole A1 až A4), otisk s právě těmito `id` ve verzi 1.

### TC-11-07

- Odeslaná rozmezí jsou X (kontrolní větev), X až X-1 a neplatná pole. Kontrola cizích dat proto pokrývá X-2 až X+1 a termíny P i Pd se zapisují až po ní. Pole `from` a `to` se mění v kopiích zachyceného požadavku 1. kroku.
- Kódy: krok 2 `"status":"error"`, `"code":"RANGE_ENDS_BEFORE_START"`; kroky 3 až 7 `"code":"INVALID_INPUT"` (`api.ts:777, 780`, `contracts.ts:192`, `cs.ts:378, 408`, štítek `kód`: AK2 neříká, co s neplatným rozmezím). Krok 7: `"0000-00-00"` je neplatný den a zároveň textově menší než platné `from`; kdyby aplikace porovnávala pořadí dřív než platnost, vrátila by `RANGE_ENDS_BEFORE_START`. Zod 4 odmítá i neexistující den kalendáře (`z.iso.date()`, `app_src/package.json` ^4.6.7, ověřeno v dokumentaci přes Context7).
- Žádná odpověď nenese `confirm` ani `saved`. Krok 8: `"status":"confirm"` s otiskem jen s P.

### TC-11-08

- Odpověď 2. kroku: HTTP 200, `"status":"saved"` a `done` přesně s `id` P1, C1, P2. Telefon v uloženém tvaru `NNN NNN NNN`.
- Audit: `booking.cancelled`, `actor = 'owner'`, `before` `{"status":"pending"}` (u C1 `confirmed`), `after` `{"status":"cancelled","cancelledBy":"owner"}`. Z1 beze změny (verze 1, původní `cancelled_by`).

### TC-11-09

- Pravidlo selhání auditu pro akci `booking.cancelled` a `entity_id` = `id` P3 (v pořadí zpracování poslední). Kód: zrušení a audit jsou v jedné transakci, chyba se zachytí v akci a vrátí `UNEXPECTED` (`api.ts:792-801`, `admin-actions.ts:77-82`, štítek `kód`).
- Odpověď: HTTP 200 s `"status":"error"` a `"code":"UNEXPECTED"`; prvek s rolí `alert` s textem `UNEXPECTED` z `data/` (`cs.ts:387`); „Zrušit vše“ už není. Změna rezervací po zásahu je pád testu, `BLOKOVÁNO: pravidlo selhání auditu nezabralo` jen když nezávislý důkaz chybu spouštěče nevyvolal.

### TC-11-10

- Podoba (a) v 1. kole, podoba (b) ve 2. kole, vždy jen pro `id` P3 (pomocník viz Společné). Kód: když se zrušení nepovede (`cancel` vrátí `false`), vyhodí se výjimka a vrátí se celá transakce (`repository.ts:216-223`, `api.ts:793`, štítek `kód`).
- Odpověď: `"status":"error"`, `"code":"UNEXPECTED"`, `alert` s `UNEXPECTED`. Chybějící zásah spouštěče je `BLOKOVÁNO`, změna po zásahu pád.

### TC-11-11

- P2 se zapisuje až po zobrazení seznamu, její termín se kontroluje před prvním zápisem. Odpověď kroku 3: HTTP 200, `"status":"confirm"`, bez kódu chyby, otisk B jiný než A; pole `bookings` otisku B přesně dvojice `id` a verze P1, C1, P2 (verze 1), `affected` tytéž tři `id`, seznam v UI jména a telefony P1, C1, P2. Krok 4: `"status":"saved"`.

### TC-11-12

- Kola: 1. potvrzení P z detailu (tlačítko „Potvrdit: <jméno>“, `confirmFromDetailAction`, `admin-actions.ts:159-165`, `detail-forms.tsx:35-44`; stejné tlačítko v přehledu volá `confirmAction`, která nevrací výsledek a chyby spolkne, `actions.ts:99-110`, proto se tam nepoužije; vznikne karta klienta, kterou test uklidí), 2. změna poznámky C („Uložit změny“), 3. zrušení C („Ruším já“).
- Každé odeslání v záložce B test dokončí vlastní odpovědí (HTTP 200, `"status":"saved"`) a počká, až se změna v B ukáže; teprve potom čte databázi a pokračuje v záložce A.
- Otisky po změně: 1. kolo P ve verzi 2 a C ve verzi 1, 2. kolo P ve verzi 1 a C ve verzi 2, 3. kolo jen P ve verzi 1. Přesné dvojice `id` a verze v otisku, přesná množina `id` v `affected` a přesná jména a telefony v UI.

### TC-11-13

- Kontrola cizích dat pokrývá X-3 až X+4 a termíny Q1, Q2 a Z se kontrolují před prvním zápisem, i když se zapisují až po zobrazení seznamu. Odpověď kroku 3: `"status":"saved"` (ne `confirm`).

### TC-11-14

- Rezervace E zapsaná s koncem po půlnoci (pomocník viz Společné). Chování z kódu (`repository.ts:39`). Odpověď 1. kroku: `"status":"confirm"`, otisk s E a P; odpověď 2. kroku `"status":"saved"`.

### TC-11-15

- Dvě kola, v každém nový blok dnů. Odpověď 2. kroku: `"status":"saved"` s `done` přesně s `id` zrušených (v 1. kole jen P).

### TC-11-16

- Kód: když při potvrzení už není žádná čekající ani potvrzená rezervace, server otisk nezkoumá a vrátí prázdné `saved` (`api.ts:788`, štítek `kód`). Odpověď kroku 3: HTTP 200, `"status":"saved"`, prázdné `done`, prvek s rolí `status` s textem z `data/`.

### TC-11-17

- Číslo bloku 17: den X je 100 + 14·17 + 3 dní od dneška. Termín C2 (stejný jako C1) se kontroluje před prvním zápisem. Test smaže C1 a zapíše C2 přímo v databázi (příprava, ne zkoušené chování) a obě `id` zaregistruje k úklidu.
- Kód: otisk obsahuje `id` (`api.ts:789`), takže se změní, i když počet a verze zůstanou. Odpověď kroku 3: HTTP 200, `"status":"confirm"`, otisk jiný než z kroku 1, pole `bookings` přesně dvojice `id` a verze P1 a C2 (verze 1), `affected` a UI přesně P1 a C2. Jméno a telefon C1 se v UI nesmějí objevit. Krok 4: `"status":"saved"`.
