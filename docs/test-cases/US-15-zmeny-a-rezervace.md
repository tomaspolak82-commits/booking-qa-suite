# Test casy: Co nastavení změní v rezervacích

Story: US-15

## Rozsah

- US-15/AK19
- US-15/AK20
- US-15/AK21
- US-15/AK23
- US-15/AK24
- US-15/AK25
- US-15/AK26
- US-15/AK33
- US-15/AK34
- US-15/AK35

## Odloženo

Story US-15 je rozdělená do tří dávek. Tady je to, co změna nastavení způsobí klientům a existujícím rezervacím: nabídka a lhůty po změně pravidel, limit na telefon, zápis do auditu a upozornění na rezervace mimo novou pracovní dobu. Ostatní kritéria jsou v dalších dvou souborech.

- US-15/AK1: je v dávce `docs/test-cases/US-15-pracovni-doba.md` (TC-15-01 až TC-15-17).
- US-15/AK2: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK3: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK4: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK5: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK6: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK7: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK8: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK9: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK10: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK11: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK12: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK31: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK32: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK13: je v dávce `docs/test-cases/US-15-pravidla-a-kontakt.md` (TC-15-41 až TC-15-62).
- US-15/AK14: je v dávce `docs/test-cases/US-15-pravidla-a-kontakt.md`.
- US-15/AK15: je v dávce `docs/test-cases/US-15-pravidla-a-kontakt.md`.
- US-15/AK16: je v dávce `docs/test-cases/US-15-pravidla-a-kontakt.md`.
- US-15/AK17: je v dávce `docs/test-cases/US-15-pravidla-a-kontakt.md`.
- US-15/AK18: je v dávce `docs/test-cases/US-15-pravidla-a-kontakt.md`.
- US-15/AK22: je v dávce `docs/test-cases/US-15-pravidla-a-kontakt.md`.
- US-15/AK27: je v dávce `docs/test-cases/US-15-pravidla-a-kontakt.md`.
- US-15/AK28: je v dávce `docs/test-cases/US-15-pravidla-a-kontakt.md`.
- US-15/AK29: je v dávce `docs/test-cases/US-15-pravidla-a-kontakt.md`.
- US-15/AK30: je v dávce `docs/test-cases/US-15-pravidla-a-kontakt.md`.

Žádné kritérium US-15 nepokrývá jiná dávka (ověřeno hledáním `US-15/AK` v `docs/test-cases/`). Chování nabídky a lhůt samo o sobě (mřížka, uzávěrka, pauzy) zkouší US-02, US-03 a US-04 s hodnotami zapsanými přímo do databáze; tady se tytéž hodnoty mění přes formulář majitelky. Zápis každé změny nastavení do auditu (co se zapíše, že beze změny nevznikne nic, selhání zápisu) je v TK-06.

## Otázky pro zadavatele

Žádné.

## TC-15-71: Po změně intervalu na 15 minut se v nabídce objeví čas 9:15

- **AK:** US-15/AK19
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Interval začátků je 30 minut. Existuje zapnutá služba na 60 minut. Den D je první otevřený den od pozítří (9:00–17:00), bez cizích rezervací.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den D a klikne na „Zobrazit volné časy“.
  2. Majitelka otevře nastavení, vybere interval 15 minut a klikne na „Uložit“ u pravidel.
  3. Klient znovu otevře úvodní stránku, vybere „U nás“, službu a den D a klikne na „Zobrazit volné časy“.
- **Očekávaný výsledek:** V kroku 1 klient vidí 09:00, 09:30, 10:00 a dál po půlhodinách, čas 09:15 nevidí. Po kroku 2 se ukáže „Uloženo.“. V kroku 3 klient vidí 09:00, 09:15, 09:30, 09:45 a dál po čtvrthodinách.
- **Důkaz:** Databáze: interval je 15. Pohled klienta: seznam časů v krocích 1 a 3.

## TC-15-72: Po změně uzávěrky na 12:00 projde odeslání na zítřek v 11:59

- **AK:** US-15/AK20
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Uzávěrka je v 18:00. Existuje zapnutá služba na 60 minut. Zítřek je otevřený od 9:00 do 17:00 a nejsou na něm cizí rezervace.
- **Kroky:**
  1. Majitelka otevře nastavení, vybere uzávěrku 12:00 a klikne na „Uložit“ u pravidel.
  2. Test nastaví čas aplikace na dnešek 11:00.
  3. Klient otevře úvodní stránku, vybere „U nás“, službu a zítřek, klikne na „Zobrazit volné časy“ a vybere 9:00.
  4. Klient vyplní jméno a platný telefon.
  5. Test nastaví čas aplikace na dnešek 11:59.
  6. Klient klikne na „Odeslat rezervaci“.
- **Očekávaný výsledek:** Po kroku 1 se ukáže „Uloženo.“. Rezervace odeslaná v 11:59, tedy minutu před novou uzávěrkou, projde a čeká na potvrzení.
- **Důkaz:** Databáze: hodina uzávěrky je 12 a je tam jedna rezervace tohoto klienta na zítra v 9:00 ve stavu čekající. Pohled klienta: potvrzení rezervace.

## TC-15-73: Po změně uzávěrky na 12:00 neprojde odeslání na zítřek ve 12:00

- **AK:** US-15/AK20
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Stejné jako v TC-15-72, které je kontrola: stejný postup a stejný formulář, liší se jen minuta odeslání.
- **Kroky:**
  1. Majitelka otevře nastavení, vybere uzávěrku 12:00 a klikne na „Uložit“ u pravidel.
  2. Test nastaví čas aplikace na dnešek 11:00.
  3. Klient otevře úvodní stránku, vybere „U nás“, službu a zítřek, klikne na „Zobrazit volné časy“ a vybere 9:00.
  4. Klient vyplní jméno a platný telefon.
  5. Test nastaví čas aplikace na dnešek 12:00.
  6. Klient klikne na „Odeslat rezervaci“.
- **Očekávaný výsledek:** Odeslání neprojde: klient dostane hlášku, že na tento den už rezervaci přijmout nemůžeme, a nic se neuloží.
- **Důkaz:** Pohled klienta: hláška s chybou, potvrzení se neukáže. Databáze: žádná rezervace tohoto klienta.

## TC-15-74: Po změně nejzazšího termínu na 30 dní projde rezervace na 30. den

- **AK:** US-15/AK21
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Nejzazší termín je 90 dní. Existuje zapnutá služba. Den P je 30. den od dneška, den Q je 31. den od dneška. Oba mají pracovní dobu 9:00–17:00 (ať jsou to jakékoli dny v týdnu) a žádné cizí rezervace.
- **Kroky:**
  1. Majitelka otevře nastavení, zadá „Nejdál dopředu“ 30 a klikne na „Uložit“ u pravidel.
  2. Klient otevře úvodní stránku, vybere „U nás“ a službu a podívá se na nabídku dnů.
  3. Klient zvolí den P, klikne na „Zobrazit volné časy“ a vybere 9:00.
  4. Klient vyplní jméno a platný telefon a klikne na „Odeslat rezervaci“.
- **Očekávaný výsledek:** Po kroku 1 se ukáže „Uloženo.“. V kroku 2 je poslední nabízený den den P, den Q v nabídce není. Rezervace na den P projde a čeká na potvrzení.
- **Důkaz:** Databáze: nejzazší termín je 30 a je tam jedna rezervace tohoto klienta na den P v 9:00 ve stavu čekající. Pohled klienta: nabídka dnů a potvrzení.

## TC-15-75: Po změně nejzazšího termínu na 30 dní neprojde rezervace na 31. den

- **AK:** US-15/AK21
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Stejné jako v TC-15-74, které je kontrola: rezervace na den P prošla se stejným nastavením.
- **Kroky:**
  1. Majitelka otevře nastavení, zadá „Nejdál dopředu“ 30 a klikne na „Uložit“ u pravidel.
  2. Klient odešle rezervaci na den P (kontrola, že 30. den prochází).
  3. Test pošle serveru stejnou rezervaci, ale na den Q (31. den), s jiným jménem a telefonem.
- **Očekávaný výsledek:** Rezervace na den P projde. Rezervaci na den Q server odmítne s hláškou „Tak daleko dopředu zatím rezervace nepřijímáme.“ a nic se neuloží.
- **Důkaz:** Odpověď serveru na krok 3: chyba „Tak daleko dopředu zatím rezervace nepřijímáme.“. Databáze: rezervace na den P je uložená, žádná rezervace s jménem z kroku 3.

## TC-15-76: Snížený limit na telefon platí pro další odeslání, i když klient formulář otevřel dřív

- **AK:** US-15/AK23
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Limit na telefon je 2. Telefon P má jednu budoucí rezervaci zapsanou přes web (připravenou testem). Den D je první otevřený den od pozítří, volný od 11:00.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den D, vybere čas 11:00 a vyplní jméno a telefon P (zatím neodesílá).
  2. Majitelka otevře nastavení, zadá limit rezervací na telefon 1 a klikne na „Uložit“ u pravidel.
  3. Klient klikne na „Odeslat rezervaci“.
  4. Majitelka vrátí limit na 2 a klikne na „Uložit“ u pravidel.
  5. Klient znovu otevře úvodní stránku, vybere „U nás“, službu a den D, vybere čas 11:00 a odešle rezervaci se stejným telefonem P a jiným jménem.
- **Očekávaný výsledek:** Po kroku 3 odeslání neprojde: klient dostane hlášku „Přes web už na toto číslo další termín rezervovat nejde.“ s telefonem majitelky a nic se neuloží. Po kroku 5 rezervace projde, protože limit je zase 2.
- **Důkaz:** Po kroku 3 hláška s chybou a v databázi nepřibyla žádná rezervace s jménem klienta. Po kroku 5 databáze: nová rezervace tohoto klienta s telefonem P na den D v 11:00 ve stavu čekající.

## TC-15-77: Zvýšený limit na telefon platí pro další odeslání

- **AK:** US-15/AK23
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Limit na telefon je 2. Telefon P má dvě budoucí rezervace zapsané přes web (připravené testem). Den D je první otevřený den od pozítří, volný od 11:00.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den D, vybere čas 11:00 a vyplní jméno a telefon P (zatím neodesílá).
  2. Majitelka otevře nastavení, zadá limit rezervací na telefon 3 a klikne na „Uložit“ u pravidel.
  3. Klient klikne na „Odeslat rezervaci“.
- **Očekávaný výsledek:** Odeslání projde a rezervace čeká na potvrzení, protože limit je teď 3.
- **Důkaz:** Databáze: telefon P má tři rezervace, nová patří klientovi a je na den D v 11:00 ve stavu čekající. Pohled klienta: potvrzení rezervace.

## TC-15-78: Změna limitu na telefon se zapíše do auditního logu jako změna pravidel

- **AK:** US-15/AK24
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Limit na telefon je 2.
- **Kroky:**
  1. Test si zapamatuje, který záznam auditu je nejnovější.
  2. Majitelka otevře nastavení, zadá limit rezervací na telefon 5 a klikne na „Uložit“ u pravidel.
  3. Majitelka otevře auditní log.
- **Očekávaný výsledek:** Po kroku 2 přibyl právě jeden záznam o změně pravidel rezervací. Zapisuje, že limit na telefon se změnil z 2 na 5, a žádnou jinou hodnotu pravidel. V kroku 3 majitelka vidí nejnovější záznam „Změněna pravidla rezervací“ s řádkem „rezervací na telefon: 2 → 5“.
- **Důkaz:** Databáze: nový záznam o změně pravidel, od majitelky, s hodnotami před a po. Pohled majitelky: řádek v auditním logu.

## TC-15-79: Snížení limitu pod počet rezervací telefonu je nezruší a další z toho telefonu neprojde

- **AK:** US-15/AK25
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Limit na telefon je 2. Telefon P má dvě budoucí rezervace zapsané přes web, jednu čekající a jednu potvrzenou (připravené testem). Den D je první otevřený den od pozítří, volný od 13:00.
- **Kroky:**
  1. Test si zapamatuje obě rezervace telefonu P (čas, službu, stav).
  2. Majitelka otevře nastavení, zadá limit rezervací na telefon 1 a klikne na „Uložit“ u pravidel.
  3. Klient otevře úvodní stránku, vybere „U nás“, službu a den D, vybere čas 13:00, vyplní jméno a telefon P a klikne na „Odeslat rezervaci“.
- **Očekávaný výsledek:** Po kroku 2 se ukáže „Uloženo.“; obě rezervace zůstanou. Po kroku 3 odeslání neprojde: klient dostane hlášku „Přes web už na toto číslo další termín rezervovat nejde.“ s telefonem majitelky a nic se neuloží.
- **Důkaz:** Databáze: obě rezervace telefonu P mají po kroku 2 i po kroku 3 stejný čas, službu a stav jako v kroku 1, žádná nepřibyla. Pohled klienta: hláška o limitu.

## TC-15-80: Změna pracovní doby dne nezmění existující rezervace

- **AK:** US-15/AK26
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D je první otevřený den od pozítří (9:00–17:00). Na dni D jsou dvě rezervace: čekající 10:00–11:00 a potvrzená 13:00–14:00, obě u téže služby. V databázi nejsou žádné jiné rezervace, které neskončily.
- **Kroky:**
  1. Test si zapamatuje obě rezervace (celý řádek: čas, služba, stav).
  2. Majitelka otevře nastavení a u dne v týdnu dne D změní pracovní dobu na 09:30–16:30.
  3. Majitelka klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Obě rezervace leží v nové pracovní době, takže se ukáže „Uloženo.“ a žádné upozornění. Obě rezervace jsou stejné jako před změnou: stejný čas, služba i stav.
- **Důkaz:** Databáze: pracovní doba dne je 09:30–16:30 a oba řádky rezervací se po kroku 3 shodují s řádky z kroku 1.

## TC-15-81: Rezervace před novým začátkem pracovní doby se vypíšou a rozvrh se uloží až po potvrzení

- **AK:** US-15/AK33
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D je první otevřený den od pozítří (9:00–17:00). Na dni D jsou tři rezervace: R1 čekající 09:00–10:00, R2 potvrzená 10:30–11:30 a R3 čekající 13:00–14:00. Každá má jedinečné jméno klienta.
- **Kroky:**
  1. Majitelka otevře nastavení a u dne v týdnu dne D změní „Od“ na 11:00.
  2. Majitelka klikne na „Uložit“ u pracovní doby.
  3. Test se podívá do databáze na pracovní dobu dne.
  4. Majitelka klikne na „Přesto uložit“.
  5. Test se podívá do databáze na pracovní dobu dne a na rezervace R1, R2 a R3.
- **Očekávaný výsledek:** Po kroku 2 se rozvrh neuloží. Ukáže se upozornění „Tyto rezervace by po změně ležely mimo pracovní dobu:“, v něm jsou R1 a R2 (čas, jméno a telefon klienta); R3 v něm není. V kroku 3 má den pořád 9:00–17:00. Po kroku 4 se rozvrh uloží (11:00–17:00) a všechny tři rezervace zůstanou beze změny.
- **Důkaz:** Pohled majitelky: upozornění obsahuje jména klientů R1 a R2 a jméno klienta R3 v něm není. Databáze: po kroku 3 původní rozvrh, po kroku 5 nový rozvrh a rezervace R1, R2, R3 se shodují se stavem před změnou.

## TC-15-82: Rezervace po novém konci pracovní doby se vypíšou

- **AK:** US-15/AK33
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D je první otevřený den od pozítří (9:00–17:00). Na dni D jsou tři rezervace: R1 čekající 15:30–16:30 (zčásti mimo novou dobu), R2 potvrzená 16:30–17:00 (celá mimo; navazuje na R1, protože dvě rezervace se v databázi nesmí překrývat) a R3 čekající 09:00–10:00. Každá má jedinečné jméno klienta.
- **Kroky:**
  1. Majitelka otevře nastavení a u dne v týdnu dne D změní „Do“ na 16:00.
  2. Majitelka klikne na „Uložit“ u pracovní doby.
  3. Test se podívá do databáze na pracovní dobu dne.
- **Očekávaný výsledek:** Rozvrh se neuloží. Ukáže se upozornění, v něm jsou R1 a R2; R3 v něm není. Den má pořád 9:00–17:00.
- **Důkaz:** Pohled majitelky: upozornění obsahuje jména klientů R1 a R2 a jméno klienta R3 v něm není. Databáze: původní rozvrh dne a rezervace beze změny.

## TC-15-83: Zavření dne s rezervacemi je vypíše a po potvrzení se den zavře

- **AK:** US-15/AK33
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D je první otevřený den od pozítří (9:00–17:00). Na dni D jsou dvě rezervace: R1 čekající 10:00–11:00 a R2 potvrzená 14:00–15:00. Každá má jedinečné jméno klienta.
- **Kroky:**
  1. Majitelka otevře nastavení a u dne v týdnu dne D zaškrtne „Zavřeno“.
  2. Majitelka klikne na „Uložit“ u pracovní doby.
  3. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Po kroku 2 se rozvrh neuloží a upozornění obsahuje R1 a R2. Po kroku 3 je den uložený jako zavřený a obě rezervace zůstanou beze změny.
- **Důkaz:** Pohled majitelky: upozornění obsahuje jména klientů R1 a R2. Databáze: po kroku 2 je den pořád otevřený, po kroku 3 zavřený; R1 a R2 mají stejný čas, službu i stav jako před změnou.

## TC-15-84: Právě probíhající rezervace se do upozornění taky zařadí

- **AK:** US-15/AK33
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D je první otevřený den od pozítří (9:00–17:00). Na dni D je potvrzená rezervace R 10:00–11:00 s jedinečným jménem klienta.
- **Kroky:**
  1. Test nastaví čas aplikace na den D 10:30 (rezervace R právě probíhá).
  2. Majitelka otevře nastavení a u dne v týdnu dne D změní „Od“ na 11:00.
  3. Majitelka klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Rozvrh se neuloží a upozornění vypíše rezervaci R, přestože už začala.
- **Důkaz:** Pohled majitelky: upozornění s rezervací R. Databáze: původní rozvrh dne a rezervace R beze změny.

## TC-15-85: Rezervace přesně v nové pracovní době upozornění nevyvolá

- **AK:** US-15/AK33
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D je první otevřený den od pozítří (9:00–17:00). Na dni D je čekající rezervace R 10:00–11:00. V databázi nejsou žádné jiné rezervace, které neskončily.
- **Kroky:**
  1. Majitelka otevře nastavení a u dne v týdnu dne D nastaví pracovní dobu 10:00–11:00.
  2. Majitelka klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Rezervace začíná i končí přesně na hranicích nové doby, takže leží celá uvnitř. Upozornění se neukáže a rozvrh se uloží hned („Uloženo.“).
- **Důkaz:** Databáze: den má 10:00–11:00 a rezervace R je beze změny. Pohled majitelky: „Uloženo.“, žádné upozornění.

## TC-15-86: Rezervace o 5 minut mimo novou dobu upozornění vyvolá

- **AK:** US-15/AK33
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Stejné jako v TC-15-85, které je kontrola: stejná rezervace R 10:00–11:00 a rozvrh se mění jen o 5 minut.
- **Kroky:**
  1. Majitelka otevře nastavení a u dne v týdnu dne D nastaví pracovní dobu 10:05–11:00.
  2. Majitelka klikne na „Uložit“ u pracovní doby.
  3. Test se podívá do databáze na pracovní dobu dne.
  4. Majitelka změní pracovní dobu na 10:00–10:55.
  5. Majitelka klikne na „Uložit“ u pracovní doby.
  6. Test se podívá do databáze na pracovní dobu dne.
- **Očekávaný výsledek:** Po kroku 2 i po kroku 5 se rozvrh neuloží a upozornění vypíše rezervaci R. V krocích 3 a 6 má den pořád 9:00–17:00.
- **Důkaz:** Pohled majitelky: upozornění s rezervací R po obou krocích. Databáze: původní rozvrh dne a rezervace R beze změny.

## TC-15-87: Rezervace, která už skončila, upozornění nevyvolá

- **AK:** US-15/AK34
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D je první otevřený den od pozítří (9:00–17:00). Na dni D je potvrzená rezervace R 09:00–10:00. V databázi nejsou žádné jiné rezervace, které neskončily.
- **Kroky:**
  1. Test nastaví čas aplikace na den D 12:00 (rezervace R už skončila).
  2. Majitelka otevře nastavení a u dne v týdnu dne D změní „Od“ na 11:00.
  3. Majitelka klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Rezervace R leží mimo novou dobu, ale už skončila. Upozornění se neukáže a rozvrh se uloží hned („Uloženo.“).
- **Důkaz:** Databáze: den má 11:00–17:00 a rezervace R je beze změny. Pohled majitelky: „Uloženo.“, žádné upozornění.

## TC-15-88: Zrušená rezervace upozornění nevyvolá

- **AK:** US-15/AK34
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D je první otevřený den od pozítří (9:00–17:00). Na dni D je zrušená rezervace R 09:00–10:00. V databázi nejsou žádné jiné rezervace, které neskončily. Kontrola: stejná změna s čekající rezervací upozorní (TC-15-81).
- **Kroky:**
  1. Majitelka otevře nastavení a u dne v týdnu dne D změní „Od“ na 11:00.
  2. Majitelka klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Zrušená rezervace do upozornění nepatří. Upozornění se neukáže a rozvrh se uloží hned („Uloženo.“).
- **Důkaz:** Databáze: den má 11:00–17:00 a rezervace R je pořád zrušená a beze změny. Pohled majitelky: „Uloženo.“, žádné upozornění.

## TC-15-89: Nová rezervace mezi upozorněním a potvrzením se nepřehlédne

- **AK:** US-15/AK35
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D je první otevřený den od pozítří (9:00–17:00). Na dni D je čekající rezervace R1 09:00–10:00. R1 i později přidaná R2 mají jedinečná jména klientů.
- **Kroky:**
  1. Majitelka otevře nastavení a u dne v týdnu dne D změní „Od“ na 11:00.
  2. Majitelka klikne na „Uložit“ u pracovní doby; ukáže se upozornění s R1.
  3. Test zapíše do databáze novou čekající rezervaci R2 na dni D, 10:00–10:30 (mimo novou dobu).
  4. Majitelka klikne na „Přesto uložit“.
  5. Test se podívá do databáze na pracovní dobu dne.
  6. Majitelka klikne na „Přesto uložit“ ještě jednou.
  7. Test se podívá do databáze na pracovní dobu dne a na rezervace R1 a R2.
- **Očekávaný výsledek:** Po kroku 4 se rozvrh potichu neuloží. Ukáže se nové upozornění, které obsahuje R1 i R2. V kroku 5 má den pořád 9:00–17:00. Po kroku 6 se rozvrh uloží (11:00–17:00) a obě rezervace zůstanou beze změny.
- **Důkaz:** Pohled majitelky: upozornění po kroku 2 obsahuje R1 a neobsahuje R2, upozornění po kroku 4 obsahuje R1 i R2. Databáze: po kroku 5 původní rozvrh, po kroku 7 nový rozvrh a R1 i R2 beze změny.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují. Společné věci všech tří dávek US-15 (místa v kódu, lokátory formulářů, texty, přihlášení, úklid nastavení, pražské dny, pole pravidel) jsou v `docs/test-cases/US-15-pracovni-doba.md` a `docs/test-cases/US-15-pravidla-a-kontakt.md`, oddíly „Pro automatizaci“, „Společné“. Tady je jen to, co je pro tuto dávku nové.

### Společné

- **Místa v kódu.** Upozornění a uložení rozvrhu: `app_src/src/modules/bookings/api.ts:543-571` (`saveSchedule`), výběr rezervací `modules/bookings/db/repository.ts:62-75` (`listNotEnded`), rozhodnutí „uvnitř pracovní doby“ `modules/bookings/domain/availability.ts:163-170` (`insideHours`), zápis `modules/settings/api.ts:140-162`, formulář `schedule-form.tsx:26-28, 72-76` a seznam `affected-bookings.tsx`.
- **Co se vypíše.** `listNotEnded` bere všechny čekající a potvrzené rezervace, které ještě neskončily, ve všech dnech (bez filtru na změněný den). Do upozornění jdou ty, které `insideHours` označí za mimo. Proto každý test case této dávky, který dokazuje „žádné upozornění“ (TC-15-80, 85, 87 a 88), před zápisem dat ověří, že v databázi není žádná jiná čekající nebo potvrzená rezervace s koncem v budoucnosti; jinak je výsledek `BLOKOVÁNO` (nová malá funkce v `support/`, podle vzoru `requireEmptyDays`; nic nemaže). Testy, které upozornění čekají (TC-15-81 až 84 a 89), tuto pojistku nepotřebují: neověřují počet položek, ale jedinečná jména vlastních rezervací (jména těch, které v upozornění mají být, tam jsou; jména ostatních vlastních rezervací tam nejsou), takže cizí rezervace v seznamu výsledek nezmění. Aplikace i tak vypíše podle znění AK33 i rezervace, které mimo dobu leží už teď.
- **Upozornění.** Prvek `data-testid="affected"` (role `alert`) obsahuje nadpis „Tyto rezervace by po změně ležely mimo pracovní dobu:“ (`texts.settings.scheduleWarningHeading`, `cs.ts:259`), položky seznamu (`li`) ve tvaru „čas, jméno, telefon“ (`affected-bookings.tsx:13`) a větu `scheduleWarningHint`. Test počet položek nepočítá. Ověřuje podle jedinečných jmen vlastních rezervací: položka s jménem a telefonem každé rezervace, která má být v upozornění, tam je; jméno žádné jiné vlastní rezervace (např. R3 v TC-15-81 a 82) tam není. Formát času z aplikace neopisuje. Tlačítko „Přesto uložit“ (`saveAnyway`, `cs.ts:261`) je jen po upozornění. Úspěch je `status` „Uloženo.“ (společný text, `cs.ts:245`), znění upozornění je z `data/` (štítek `kód`: AK předepisuje jen, že se rezervace „vypíšou“).
- **Data.** Rezervace zapisuje `testBookings.insertOccupying` (`support/bookings.ts:126`): stav `pending`, `confirmed` nebo `cancelled`, „u nás“, jedinečné jméno a telefon (jméno se zaregistruje k úklidu před zápisem), vlastní služba z `testServices.create`. Den D je `firstOpenDayFromDayAfterTomorrow`; jeho den v týdnu test před zápisem nastaví na 09:00–17:00 otevřeno (`setWeekday`, ne spoléhat na výchozí rozvrh) a ověří `requireEmptyDays`. Změny rozvrhu dělá majitelka přes formulář, pozor: platí pro všechny dny v týdnu stejného jména, takže rezervace v dalších týdnech téhož dne by se vypsaly také (viz předchozí odrážka).
- **Čekání na odpověď.** Formulář rozvrhu je `useActionState` (`schedule-form.tsx:17`, stejně pravidla), takže hláška `status` nebo `alert`, `day-error` i upozornění `affected` z minulého odeslání zůstávají ve stránce, dokud nedojde nová odpověď. Před každým kliknutím na „Uložit“, „Přesto uložit“ i „Uložit“ u pravidel proto nejdřív zachytit odpověď serverové akce (POST stránky; vzor `submitAndWaitForReply` v `pages/booking-page.ts:230-237`, čekání se připraví před kliknutím) a teprve po ní číst hlášku, upozornění a databázi. Staré upozornění nebo „Uloženo.“ z předchozího kroku není výsledek. Platí pro každé odeslání v testu.
- **Porovnání „beze změny“.** Před akcí přečíst celé řádky rezervací (`select * from bookings where id = any($1)`, včetně `version`) a po akci je porovnat se stavem před; rozvrh přes sloupce `weekly_schedule` (`opens_at::text`, `closes_at::text`, `closed`).
- **Čas aplikace** nastavuje fixtura `serverClock` (`docs/decisions.md`, Řízení času aplikace; vzorový postup je v `docs/test-cases/US-03-lhuty-pro-rezervaci.md`, „Postup A“ a „Postup B“). Čas se nastavuje až po přihlášení majitelky a po přípravě dat; platnost přihlášení počítá databáze, ne hodiny aplikace (`docs/decisions.md`, US-08), takže posun hodin přihlášení nerozbije. Fixtura čas po testu vrátí i při pádu.
- **Klient odesílá rezervace** jako v US-03 a US-06: skutečný widget ALTCHA, vlastní adresa v `x-forwarded-for`, jedinečné jméno a telefon, úklid podle jména (`testBookings`). Ostatní nástroje a data z US-06 (`uniquePhone`, `insertOccupying` pro rezervace telefonu P se `source = 'web'`) platí i zde.
- **Pravidla se nastavují přes formulář majitelky** (`#slotIntervalMinutes`, `#cutoffHour`, `#maxDaysAhead`, `#maxBookingsPerPhone`, tlačítko „Uložit“ ve formuláři „Pravidla rezervací“). Výchozí hodnoty před testem a návrat po něm zajišťuje `testSettings` (rozšířený o `maxBookingsPerPhone`, viz první dávka). Klientská část (nabídka, lhůty) se kontroluje jako v US-02, US-03 a US-04; rozdíl je jen v tom, že pravidlo nastaví majitelka formulářem, ne databáze.

### TC-15-71

- Očekávaný seznam v kroku 3: `09:00, 09:15, …` až poslední start, po kterém 60minutová masáž končí v 17:00 (16:00); seznam se počítá v testu z pracovní doby, délky služby a intervalu. Krok 1 je kontrola, že 9:15 předtím není. Kontrola mřížky při začátku v 9:15 je v `US-04-mrizka-zacatku.md`.

### TC-15-72

- Postup A z US-03 (T0 = 11:00, T1 = 11:59:00, pojistka 50 s před nastavením T1, jinak `BLOKOVÁNO`). Zítřek má test nastavený jako otevřený 09:00–17:00 (`setWeekday` pro den v týdnu zítřka, může být víkend). Majitelka uzávěrku mění (krok 1) ještě před nastavením hodin; podle `dayError` (`availability.ts:53-58`) se porovnává čas pražského dne s `12:00` jako text, proto je 11:59:00 uvnitř a 12:00:00 venku.
- Hláška u odmítnutí (TC-15-73): kód `BOOKING_CLOSED` („Na tento den už rezervaci přijmout nemůžeme. Vyberte prosím pozdější den.“, `cs.ts:441`), celý text `alert` včetně věty o telefonu majitelky, jako v US-03 (TC-03-02). Znění z `data/`.
- Číslo `12` volí test v selectu „12:00“ (hodnota `12`).

### TC-15-73

- Stejný postup jako TC-15-72, T1 = 12:00:00. Kontrolní větev je TC-15-72.

### TC-15-74

- Dny P (dnes + 30) a Q (dnes + 31) v pražském čase (`dayFromToday(30)`, `dayFromToday(31)`). Oba dny v týdnu test nastaví jako otevřené 09:00–17:00 (mohou být víkend) a ověří prázdné dny. Hodiny aplikace test nastaví na dnešek 12:00 pražského času (aby výsledek nezávisel na půlnoci, jako v US-03). Seznam dnů je volba „Den“ (`#den`): poslední položka je den P, den Q chybí (`bookableDays`, `availability.ts:47-50`: počet dní = nejzazší termín).
- Služba vlastní, 60 minut.

### TC-15-75

- Hodiny aplikace test nastaví na dnešek 12:00 pražského času jako v TC-15-74 (dny P a Q nesmí záviset na půlnoci).
- Vrstva API: postup B z US-03. Rezervace na den P v kroku 2 se odešle v prohlížeči, zachytí se její požadavek a v kopii se vymění `date`, `time`, `formToken`, `altcha`, jméno a telefon (každá kopie vlastní). Očekávaný kód odmítnutí je `TOO_FAR_AHEAD` (`availability.ts:57`, „Tak daleko dopředu zatím rezervace nepřijímáme…“, `cs.ts:442`, štítek `kód`); jiný kód je pád testu. Nesmí se odmítnout z jiné příčiny: čas 09:00 den Q je otevřený a volný (kontrolní větev: rezervace na den P v kroku 2 prošla).

### TC-15-76

- Telefon P je jedinečný, v uloženém tvaru `NNN NNN NNN` (`uniquePhone()`). Rezervace telefonu P zapsat `insertOccupying` na den D v 09:00–10:00, `source` má výchozí `web`. Obě odeslání (krok 3 a krok 5) jsou na čas 11:00, každé s jiným jedinečným jménem. Formulář z kroku 5 je z nové nabídky, protože odmítnutí limitem odčerpá řešení ALTCHA (stejné zjištění jako `US-06-limit-na-telefon.md`, společné zásady). Odmítnutí: kód `PHONE_LIMIT`, `alert` s celým textem (`texts.errors.PHONE_LIMIT` + věta o telefonu + telefon majitelky, `booking-form.tsx:62-64`); obojí z `data/`.
- Limit nastavuje majitelka formulářem (krok 2 a 4). Při pádu vrací původní stav `testSettings`.
- Smysl: formulář zůstal otevřený, limit čte server při každém odeslání (`bookings/api.ts:194`), ne při vykreslení stránky.

### TC-15-77

- Telefon P má dvě rezervace na dni D (09:00–10:00 a 10:00–11:00, `insertOccupying`, `pending`), čas 11:00 je volný (`pause u nás 0`, výchozí). Mimo test se limit bere z databáze (výchozí 2).

### TC-15-78

- Audit je tabulka `audit_log` (sloupce `id`, `occurred_at`, `action`, `actor`, `entity_id`, `before`, `after`). Očekávaný nový řádek: `action = 'rules.updated'`, `actor = 'owner'`, `entity_id = 'booking_rules'`, `before = {"maxBookingsPerPhone": "2"}`, `after = {"maxBookingsPerPhone": "5"}` (`settings/api.ts:167-187`, uloží se jen změněné hodnoty, `audit/domain/changes.ts`; hodnoty jsou řetězce). Tabulka se po testech nemaže, proto test v kroku 1 přečte největší `id` a po akci hledá jen řádky s větším (a celkem právě jeden).
- Pohled majitelky: `/sprava/audit?typ=rules.updated`, první řádek `data-testid="audit-row"` s textem „Změněna pravidla rezervací“ (`cs.ts:316`) a řádkem „rezervací na telefon: 2 → 5“ (`cs.ts:354`, `audit-text.ts:69-71`); texty z `data/`, štítek `kód` (spec M-9 znění neurčuje). Jak se auditní log vypisuje a co se zapíše při jiných změnách, řeší US-18 a TK-06.
- Úklid: test řádek nemaže (viz „Společné“ první dávky).

### TC-15-79

- Rezervace telefonu P: čekající 09:00–10:00 a potvrzená 10:00–11:00 na dni D, `insertOccupying` (`source` výchozí `web`). Porovnání před a po přes celé řádky. Aplikace při snížení limitu nic nekontroluje ani neupozorňuje (`saveRules`, `settings/api.ts:167-187`): upozornění by znamenalo nález (AK25 mluví jen o tom, že se nic nezruší). Klientské odeslání jako v TC-15-76; čas 13:00 je volný.

### TC-15-80

- Pracovní doba 09:30–16:30 pro den v týdnu dne D; obě rezervace (10:00–11:00 čekající, 13:00–14:00 potvrzená) jsou uvnitř. „Služba“ v AK26 znamená odkaz na službu i její opis uložený v rezervaci (`service_id`, `service_name`, `service_duration_minutes`, `service_price_czk`); proto se porovnává celý řádek.

### TC-15-81

- Změna „Od“ pro den v týdnu dne D na `11:00`; ostatní dny zůstanou z formuláře. Rezervace R1 9:00–10:00 je celá mimo, R2 10:30–11:30 zčásti (začíná před otevřením), R3 uvnitř. Klik na „Přesto uložit“ pošle stejné pole spolu se skrytým otiskem; po kliknutí test čeká na „Uloženo.“.

### TC-15-82

- Změna „Do“ na `16:00`. R1 15:30–16:30 zčásti, R2 16:30–17:00 celá mimo, R3 uvnitř. Původní R2 16:00–17:00 by se s R1 překrývala a databáze ji odmítne (`bookings_no_overlap`; oprava 2026-12-12 po prvním běhu).

### TC-15-83

- Zaškrtnout „Zavřeno“, časy v polích nechat. Po potvrzení: `closed = true` a časy 09:00 a 17:00 zůstanou uložené (`storedDay`, `domain/schedule.ts:27-30`).

### TC-15-84

- Hodiny aplikace `pragueInstant(D, '10:30')`. Aplikace bere „ještě neskončila“ z hodin serveru (`bookings/api.ts:552`, `new Date()`; konec rezervace musí být po tomto okamžiku, `listNotEnded`). Nastavit až po přihlášení majitelky a po zápisu rezervace.

### TC-15-85

- Pracovní doba `10:00`–`11:00` pro den v týdnu dne D; rezervace 10:00–11:00. `insideHours` porovnává `>=` začátek a `<=` konec (`availability.ts:169`). Důkaz bez upozornění: v obrazovce není prvek `data-testid="affected"` a objeví se `status` „Uloženo.“.

### TC-15-86

- Dva pokusy za sebou na tentýž formulář po chybě „potvrzení“ (formulář zůstane ve stavu upozornění, pole ukazují odeslané hodnoty, `schedule-form.tsx:19`); před druhým pokusem pole přepsat (`fill`). Klikat na „Uložit“, ne na „Přesto uložit“. Upozornění z prvního pokusu zůstává ve stránce, dokud nedojde odpověď na druhý: po každém kliknutí nejdřív zachytit odpověď serverové akce (viz Čekání na odpověď ve Společném) a teprve potom číst upozornění a databázi, jinak by druhý krok „prošel“ na starém upozornění.

### TC-15-87

- Hodiny aplikace `pragueInstant(D, '12:00')`: rezervace 09:00–10:00 skončila. Nová pracovní doba od 11:00 je mimo ni. Stejná změna u neskončené rezervace upozorní (TC-15-81), takže absence upozornění se dá přičíst jen tomu, že rezervace skončila.

### TC-15-88

- Zrušená rezervace: `insertOccupying` se stavem `cancelled` (doplní `cancelled_by = 'owner'`, kontrola `bookings_cancelled_by_with_status`). Kontrolní větev je TC-15-81.

### TC-15-89

- Krok 3: `insertOccupying` v databázi (nová rezervace R2, `pending`, 10:00–10:30). Otisk potvrzení v tlačítku „Přesto uložit“ z kroku 2 už neplatí, protože se změnil seznam rezervací mimo dobu (`saveSchedule`, `bookings/api.ts:562-568`); aplikace vrátí nové upozornění s novým otiskem. Test po kroku 4 nejdřív zachytí odpověď serverové akce na toto kliknutí (viz Čekání na odpověď ve Společném; staré upozornění z kroku 2 je ve stránce pořád, proto ho nelze brát jako odpověď), počká na nové upozornění, ověří v něm jméno R2 (jméno R1 tam taky zůstane; počet položek se nepočítá) a až potom čte databázi. Totéž platí pro odeslání v kroku 6. Rezervace uvnitř nové doby otisk nemění, takže jejich přibytí potvrzení nezastaví (AK35 mluví jen o rezervaci mimo dobu).
