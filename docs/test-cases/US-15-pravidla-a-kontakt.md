# Test casy: Pravidla rezervací a kontakt

Story: US-15

## Rozsah

- US-15/AK13
- US-15/AK14
- US-15/AK15
- US-15/AK16
- US-15/AK17
- US-15/AK18
- US-15/AK22
- US-15/AK27
- US-15/AK28
- US-15/AK29
- US-15/AK30

## Odloženo

Story US-15 je rozdělená do tří dávek. Tady jsou meze hodnot pravidel (pauzy, interval, uzávěrka, nejzazší termín, limit na telefon), kontaktní telefon a věta s příkladem u uzávěrky. Ostatní kritéria jsou v dalších dvou souborech.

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
- US-15/AK31: je v dávce `docs/test-cases/US-15-pracovni-doba.md` (rozvrh, pravidla i kontakt).
- US-15/AK32: je v dávce `docs/test-cases/US-15-pracovni-doba.md`.
- US-15/AK19: je v dávce `docs/test-cases/US-15-zmeny-a-rezervace.md` (TC-15-71 až TC-15-89).
- US-15/AK20: je v dávce `docs/test-cases/US-15-zmeny-a-rezervace.md`.
- US-15/AK21: je v dávce `docs/test-cases/US-15-zmeny-a-rezervace.md`.
- US-15/AK23: je v dávce `docs/test-cases/US-15-zmeny-a-rezervace.md`.
- US-15/AK24: je v dávce `docs/test-cases/US-15-zmeny-a-rezervace.md`.
- US-15/AK25: je v dávce `docs/test-cases/US-15-zmeny-a-rezervace.md`.
- US-15/AK26: je v dávce `docs/test-cases/US-15-zmeny-a-rezervace.md`.
- US-15/AK33: je v dávce `docs/test-cases/US-15-zmeny-a-rezervace.md`.
- US-15/AK34: je v dávce `docs/test-cases/US-15-zmeny-a-rezervace.md`.
- US-15/AK35: je v dávce `docs/test-cases/US-15-zmeny-a-rezervace.md`.

Žádné kritérium US-15 nepokrývá jiná dávka (ověřeno hledáním `US-15/AK` v `docs/test-cases/`).

## Otázky pro zadavatele

Žádné.

## TC-15-41: Pauzy 0 a 60 minut se uloží

- **AK:** US-15/AK13, US-15/AK18
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Pauza u nás je 15 minut a pauza na přesun 15 minut.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka v pravidlech zadá pauzu u nás 0 a pauzu na přesun 60 a klikne na „Uložit“ u pravidel.
  3. Majitelka zadá pauzu u nás 60 a pauzu na přesun 0 a klikne na „Uložit“ u pravidel.
- **Očekávaný výsledek:** Obě změny se uloží a ukážou „Uloženo.“.
- **Důkaz:** Databáze: po kroku 2 je pauza u nás 0 a pauza na přesun 60, po kroku 3 je pauza u nás 60 a pauza na přesun 0.

## TC-15-42: Pauzy 61 a −1 minut se neuloží

- **AK:** US-15/AK13, US-15/AK18
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Pauza u nás je 15 minut a pauza na přesun 15 minut.
- **Kroky:**
  1. Majitelka v pravidlech zadá pauzu u nás 61 a klikne na „Uložit“ u pravidel.
  2. Majitelka zadá pauzu u nás −1 (znaménko minus) a klikne na „Uložit“ u pravidel.
  3. Majitelka vrátí pauzu u nás na 15, zadá pauzu na přesun 61 a klikne na „Uložit“ u pravidel.
  4. Majitelka zadá pauzu na přesun −1 (znaménko minus) a klikne na „Uložit“ u pravidel.
- **Očekávaný výsledek:** Po každém kroku se ukáže hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ a nic se neuloží. Obě pauzy mají pořád 15 minut.
- **Důkaz:** Databáze: po každém kroku jsou obě pauzy 15. Pohled majitelky: hláška o chybě.

## TC-15-43: Databáze odmítne pauzy 61 a −1 zapsané mimo aplikaci

- **AK:** US-15/AK13, US-15/AK18
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Pauza u nás je 15 minut a pauza na přesun 15 minut.
- **Kroky:**
  1. Test zapíše do databáze mimo aplikaci pauzu u nás 20 (kontrola, že zápis jinak funguje).
  2. Test zapíše do databáze pauzu u nás 61.
  3. Test zapíše do databáze pauzu u nás −1.
  4. Test zapíše do databáze pauzu na přesun 61.
  5. Test zapíše do databáze pauzu na přesun −1.
- **Očekávaný výsledek:** Krok 1 projde. Kroky 2 až 5 databáze odmítne chybou a hodnoty zůstanou: pauza u nás 20, pauza na přesun 15.
- **Důkaz:** Databáze: odmítnutí každého ze čtyř zápisů a hodnoty pauz po každém z nich.

## TC-15-44: Interval začátků 10, 15, 20, 30 a 60 minut se uloží a jiné nejsou v nabídce

- **AK:** US-15/AK14
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Interval začátků je 30 minut.
- **Kroky:**
  1. Majitelka otevře nastavení a podívá se na nabídku „Masáž může začínat každých“.
  2. Majitelka vybere 10 minut a klikne na „Uložit“ u pravidel.
  3. Majitelka vybere 15 minut a klikne na „Uložit“ u pravidel.
  4. Majitelka vybere 20 minut a klikne na „Uložit“ u pravidel.
  5. Majitelka vybere 60 minut a klikne na „Uložit“ u pravidel.
  6. Majitelka vybere 30 minut a klikne na „Uložit“ u pravidel.
- **Očekávaný výsledek:** V kroku 1 jsou v nabídce právě volby 10, 15, 20, 30 a 60 minut. Každé uložení v krocích 2 až 6 ukáže „Uloženo.“.
- **Důkaz:** Databáze: po každém kroku je interval právě ten vybraný. Pohled majitelky: volby v kroku 1.

## TC-15-45: Interval 25 minut se neuloží

- **AK:** US-15/AK14
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Interval začátků je 30 minut.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Test přidá do nabídky „Masáž může začínat každých“ volbu 25 minut, protože formulář ji sám nenabízí.
  3. Majitelka vybere 25 minut a klikne na „Uložit“ u pravidel.
- **Očekávaný výsledek:** Ukáže se hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ a nic se neuloží. Interval zůstane 30 minut.
- **Důkaz:** Databáze: interval je pořád 30. Pohled majitelky: hláška o chybě.

## TC-15-46: Databáze odmítne interval, který není povolený

- **AK:** US-15/AK14
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Interval začátků je 30 minut.
- **Kroky:**
  1. Test zapíše do databáze mimo aplikaci interval 15 (kontrola, že zápis jinak funguje).
  2. Test zapíše do databáze interval 25.
  3. Test zapíše do databáze interval 5.
  4. Test zapíše do databáze interval 90.
- **Očekávaný výsledek:** Krok 1 projde. Kroky 2 až 4 databáze odmítne chybou a interval zůstane 15.
- **Důkaz:** Databáze: odmítnutí tří zápisů a hodnota intervalu po každém z nich.

## TC-15-47: Uzávěrka v hodině 0 a 23 se uloží

- **AK:** US-15/AK15
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Uzávěrka je v 18:00.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka vybere uzávěrku 0:00 a klikne na „Uložit“ u pravidel.
  3. Majitelka vybere uzávěrku 23:00 a klikne na „Uložit“ u pravidel.
- **Očekávaný výsledek:** Obě změny se uloží a ukážou „Uloženo.“.
- **Důkaz:** Databáze: po kroku 2 je hodina uzávěrky 0, po kroku 3 je 23.

## TC-15-48: Uzávěrka v hodině 24 a −1 se neuloží

- **AK:** US-15/AK15
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Uzávěrka je v 18:00.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Test přidá do nabídky uzávěrky volbu 24, protože formulář ji sám nenabízí.
  3. Majitelka vybere tuto volbu a klikne na „Uložit“ u pravidel.
  4. Test přidá do nabídky uzávěrky volbu −1.
  5. Majitelka vybere tuto volbu a klikne na „Uložit“ u pravidel.
- **Očekávaný výsledek:** Po kroku 3 i po kroku 5 se ukáže hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ a nic se neuloží. Uzávěrka zůstane v 18:00.
- **Důkaz:** Databáze: hodina uzávěrky je po každém kroku 18. Pohled majitelky: hláška o chybě.

## TC-15-49: Databáze odmítne uzávěrku v hodině 24 a −1

- **AK:** US-15/AK15
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Uzávěrka je v 18:00.
- **Kroky:**
  1. Test zapíše do databáze mimo aplikaci hodinu uzávěrky 23 (kontrola, že zápis jinak funguje).
  2. Test zapíše do databáze hodinu uzávěrky 24.
  3. Test zapíše do databáze hodinu uzávěrky −1.
- **Očekávaný výsledek:** Krok 1 projde. Kroky 2 a 3 databáze odmítne chybou a hodina zůstane 23.
- **Důkaz:** Databáze: odmítnutí obou zápisů a hodina uzávěrky po každém z nich.

## TC-15-50: Uzávěrka 12:30 se neuloží, ani přímo v databázi

- **AK:** US-15/AK16
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Uzávěrka je v 18:00.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Test přidá do nabídky uzávěrky volbu 12:30, protože formulář ji sám nenabízí.
  3. Majitelka vybere tuto volbu a klikne na „Uložit“ u pravidel.
  4. Test zapíše do databáze mimo aplikaci uzávěrku v hodině 12 (kontrola, že zápis jinak funguje).
  5. Test zapíše do databáze mimo aplikaci uzávěrku „12:30“.
- **Očekávaný výsledek:** Po kroku 3 se ukáže hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ a nic se neuloží. Krok 4 projde. Krok 5 databáze odmítne chybou, protože „12:30“ není celé číslo. Uzávěrka zůstane v 18:00 po kroku 3 a v 12:00 po krocích 4 a 5.
- **Důkaz:** Databáze: po kroku 3 je hodina uzávěrky 18, po kroku 4 je 12, po kroku 5 je pořád 12 a krok 5 skončil chybou (číselný zápis, kód `22P02`). Pohled majitelky: hláška o chybě po kroku 3.

## TC-15-51: Nejzazší termín 1 a 365 dní se uloží

- **AK:** US-15/AK17
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Nejzazší termín je 90 dní.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka zadá „Nejdál dopředu“ 1 a klikne na „Uložit“ u pravidel.
  3. Majitelka zadá „Nejdál dopředu“ 365 a klikne na „Uložit“ u pravidel.
- **Očekávaný výsledek:** Obě změny se uloží a ukážou „Uloženo.“.
- **Důkaz:** Databáze: po kroku 2 je nejzazší termín 1, po kroku 3 je 365.

## TC-15-52: Nejzazší termín 0 a 366 dní se neuloží

- **AK:** US-15/AK17
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Nejzazší termín je 90 dní.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka zadá „Nejdál dopředu“ 0 a klikne na „Uložit“ u pravidel.
  3. Majitelka zadá „Nejdál dopředu“ 366 a klikne na „Uložit“ u pravidel.
- **Očekávaný výsledek:** Po každém kroku se ukáže hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ a nic se neuloží. Nejzazší termín zůstane 90 dní.
- **Důkaz:** Databáze: po každém kroku je nejzazší termín 90. Pohled majitelky: hláška o chybě.

## TC-15-53: Databáze odmítne nejzazší termín 0 a 366 dní

- **AK:** US-15/AK17
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Nejzazší termín je 90 dní.
- **Kroky:**
  1. Test zapíše do databáze mimo aplikaci nejzazší termín 30 (kontrola, že zápis jinak funguje).
  2. Test zapíše do databáze nejzazší termín 0.
  3. Test zapíše do databáze nejzazší termín 366.
- **Očekávaný výsledek:** Krok 1 projde. Kroky 2 a 3 databáze odmítne chybou a termín zůstane 30.
- **Důkaz:** Databáze: odmítnutí obou zápisů a nejzazší termín po každém z nich.

## TC-15-54: Limit rezervací na telefon 1 a 10 se uloží

- **AK:** US-15/AK22
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Limit na telefon je 2.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka zadá limit rezervací na telefon 1 a klikne na „Uložit“ u pravidel.
  3. Majitelka zadá limit rezervací na telefon 10 a klikne na „Uložit“ u pravidel.
- **Očekávaný výsledek:** Obě změny se uloží a ukážou „Uloženo.“.
- **Důkaz:** Databáze: po kroku 2 je limit 1, po kroku 3 je 10.

## TC-15-55: Limit rezervací na telefon 0 a 11 se neuloží

- **AK:** US-15/AK22
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Limit na telefon je 2.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka zadá limit rezervací na telefon 0 a klikne na „Uložit“ u pravidel.
  3. Majitelka zadá limit rezervací na telefon 11 a klikne na „Uložit“ u pravidel.
- **Očekávaný výsledek:** Po každém kroku se ukáže hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ a nic se neuloží. Limit zůstane 2.
- **Důkaz:** Databáze: po každém kroku je limit 2. Pohled majitelky: hláška o chybě.

## TC-15-56: Databáze odmítne limit rezervací na telefon 0 a 11

- **AK:** US-15/AK22
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Limit na telefon je 2.
- **Kroky:**
  1. Test zapíše do databáze mimo aplikaci limit 3 (kontrola, že zápis jinak funguje).
  2. Test zapíše do databáze limit 0.
  3. Test zapíše do databáze limit 11.
- **Očekávaný výsledek:** Krok 1 projde. Kroky 2 a 3 databáze odmítne chybou a limit zůstane 3.
- **Důkaz:** Databáze: odmítnutí obou zápisů a limit po každém z nich.

## TC-15-57: Nový kontaktní telefon se ukáže na obrazovce potvrzení další rezervace

- **AK:** US-15/AK27
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Kontaktní telefon je nastavený na číslo, které si test vymyslí. Pravidla rezervací jsou výchozí. Telefon klienta si test vymyslí a nemá žádnou jinou rezervaci. Existuje zapnutá služba. Den D je první otevřený den od pozítří, bez cizích rezervací.
- **Kroky:**
  1. Majitelka otevře nastavení a do kontaktního telefonu napíše „+420 777 123 456“.
  2. Majitelka klikne na „Uložit“ u kontaktu.
  3. Klient otevře úvodní stránku, vybere „U nás“, službu a den D a klikne na „Zobrazit volné časy“.
  4. Klient vybere první čas, vyplní jméno a platný telefon a klikne na „Odeslat rezervaci“.
- **Očekávaný výsledek:** Po kroku 2 se ukáže „Uloženo.“. V kroku 4 se ukáže potvrzení rezervace a v něm jako telefon pro zrušení nebo změnu termínu „+420 777 123 456“. Původní číslo se na potvrzení neukáže.
- **Důkaz:** Databáze: kontaktní telefon je „+420 777 123 456“ a rezervace klienta je uložená. Pohled klienta: obrazovka potvrzení s novým číslem.

## TC-15-58: Platné české číslo se uloží v každém běžném zápisu

- **AK:** US-15/AK27
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Kontaktní telefon je nastavený na číslo, které si test vymyslí.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka zadá kontaktní telefon „777123456“ a klikne na „Uložit“ u kontaktu.
  3. Majitelka zadá „777 123 456“ a klikne na „Uložit“ u kontaktu.
  4. Majitelka zadá „+420777123456“ a klikne na „Uložit“ u kontaktu.
  5. Majitelka zadá „+420 777 123 456“ a klikne na „Uložit“ u kontaktu.
- **Očekávaný výsledek:** Každé číslo se uloží a ukáže „Uloženo.“.
- **Důkaz:** Databáze: po každém kroku je kontaktní telefon přesně tak, jak ho majitelka napsala.

## TC-15-59: Číslo s osmi číslicemi se neuloží a potvrzení ukazuje původní telefon

- **AK:** US-15/AK28
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Kontaktní telefon je „+420 111 222 333“. Pravidla rezervací jsou výchozí. Telefon klienta si test vymyslí a nemá žádnou jinou rezervaci. Existuje zapnutá služba. Den D je první otevřený den od pozítří, bez cizích rezervací.
- **Kroky:**
  1. Majitelka otevře nastavení a do kontaktního telefonu napíše „77712345“ (osm číslic).
  2. Majitelka klikne na „Uložit“ u kontaktu.
  3. Klient otevře úvodní stránku, vybere „U nás“, službu a den D a klikne na „Zobrazit volné časy“.
  4. Klient vybere první čas, vyplní jméno a platný telefon a klikne na „Odeslat rezervaci“.
- **Očekávaný výsledek:** Po kroku 2 se ukáže hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ a telefon se neuloží. V kroku 4 se ukáže potvrzení rezervace a v něm telefon „+420 111 222 333“.
- **Důkaz:** Databáze: kontaktní telefon je pořád „+420 111 222 333“. Pohled majitelky: hláška o chybě. Pohled klienta: obrazovka potvrzení s původním číslem.

## TC-15-60: Telefon s písmeny a další neplatné zápisy se neuloží

- **AK:** US-15/AK28
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Kontaktní telefon je „+420 111 222 333“.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka zadá kontaktní telefon „abcdefghi“ a klikne na „Uložit“ u kontaktu.
  3. Majitelka zadá „777 12a 456“ a klikne na „Uložit“ u kontaktu.
  4. Majitelka zadá „7771234567“ (deset číslic) a klikne na „Uložit“ u kontaktu.
  5. Majitelka zadá „0777123456“ (první číslice nula) a klikne na „Uložit“ u kontaktu.
  6. Majitelka zadá „+421777123456“ a klikne na „Uložit“ u kontaktu.
  7. Majitelka zadá „00420777123456“ a klikne na „Uložit“ u kontaktu.
- **Očekávaný výsledek:** Po každém kroku se ukáže hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ a nic se neuloží. Kontaktní telefon zůstane „+420 111 222 333“.
- **Důkaz:** Databáze: po každém kroku je kontaktní telefon „+420 111 222 333“. Pohled majitelky: hláška o chybě.

## TC-15-61: Uzávěrka v 18:00 ukáže větu s příkladem

- **AK:** US-15/AK29
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Uzávěrka je v 12:00.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka vybere uzávěrku 18:00 (ještě neukládá).
  3. Majitelka klikne na „Uložit“ u pravidel.
  4. Majitelka znovu otevře stránku nastavení.
- **Očekávaný výsledek:** V kroku 1 je pod uzávěrkou věta „Rezervaci na středu lze poslat nejpozději v úterý do 12:00“. V kroku 2 se věta hned změní na „Rezervaci na středu lze poslat nejpozději v úterý do 18:00“. Po kroku 3 se ukáže „Uloženo.“. V kroku 4 je uzávěrka 18:00 a věta je stejná.
- **Důkaz:** Pohled majitelky: věta pod uzávěrkou v krocích 2 a 4. Databáze: po kroku 3 je hodina uzávěrky 18.

## TC-15-62: Uzávěrka o půlnoci ukáže větu s pondělím do 24:00

- **AK:** US-15/AK30
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Uzávěrka je v 18:00.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka vybere uzávěrku 0:00 (ještě neukládá).
  3. Majitelka klikne na „Uložit“ u pravidel.
  4. Majitelka znovu otevře stránku nastavení.
- **Očekávaný výsledek:** V kroku 2 se věta hned změní na „Rezervaci na středu lze poslat nejpozději v pondělí do 24:00“. Po kroku 3 se ukáže „Uloženo.“. V kroku 4 je uzávěrka 0:00 a věta je stejná.
- **Důkaz:** Pohled majitelky: věta pod uzávěrkou v krocích 2 a 4. Databáze: po kroku 3 je hodina uzávěrky 0.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují. Společné věci všech tří dávek US-15 (místa v kódu, lokátory formulářů, texty, přihlášení, úklid nastavení, pražské dny) jsou v `docs/test-cases/US-15-pracovni-doba.md`, oddíl „Pro automatizaci“, „Společné“. Tady je jen to, co je pro tuto dávku nové.

### Společné

- **Pole pravidel.** `#travelPauseMinutes` („Pauza na přesun ke klientovi (0–60 minut)“), `#homePauseMinutes` („Pauza mezi masážemi u nás (0–60 minut)“), `#slotIntervalMinutes` (select „Masáž může začínat každých“, volby `10`, `15`, `20`, `30`, `60`, popisek „N minut“), `#cutoffHour` (select „Uzávěrka: rezervace nejpozději den předem do“, volby „0:00“ až „23:00“), `#maxDaysAhead` („Nejdál dopředu (1–365 dní)“), `#maxBookingsPerPhone` („Nejvýš budoucích rezervací přes web na jeden telefon (1–10)“); `rules-form.tsx`, texty `cs.ts:272-285`. Tlačítko „Uložit“ patří do formuláře „Pravidla rezervací“, nebo „Kontakt pro klienty“ (zúžit na formulář). Čtyři pole jsou textová (`inputMode="numeric"`, `required`), dvě jsou selecty.
- **Co server odmítne.** `RulesInput` (`modules/settings/contracts.ts:49-56`): hodnota musí být 1 až 6 číslic (`wholeNumber`), proto „−1“ a „12:30“ padnou už na tvaru, ne na rozsahu; potom rozsah 0–60, interval jen z `[10, 15, 20, 30, 60]`, hodina 0–23, termín 1–365, limit 1–10. Odpověď je `INVALID_INPUT` (`cs.ts:378`), nic se nezapíše (`settings/api.ts:167-187`). Stejné rozsahy má databáze (`booking_rules_pauses_range`, `_interval_allowed`, `_cutoff_hour`, `_max_days_range`, `_phone_limit_range`, `schema.ts:46-53`, migrace `0006`, `0011`).
- **Přidání volby do selectu (TC-15-45, 48, 50).** Select nabízí jen platné volby, takže test přidá `<option>` do DOM (`page.evaluate`: nový `option` s hodnotou `25`, `24`, `-1`, `12:30`) a vybere ji (`selectOption`). Před odesláním ověřit `toHaveValue` s přidanou hodnotou, jinak by test odeslal původní volbu. Důkaz, že test prověřuje server: hodnota dorazila na server (chybová hláška `alert` + databáze beze změny). Select se po chybě znovu vytvoří (`key`, `rules-form.tsx:45, 58`), lokátor proto držet přes `getByLabel`, ne přes uložený prvek.
- **Zápis do databáze (TC-15-43, 46, 49, 50 kroky 4 a 5, 53, 56).** Jako majitel testovací databáze (`db`): `update booking_rules set travel_pause_minutes = $1 where id = 1` (podobně `home_pause_minutes`, `slot_interval_minutes`, `cutoff_hour`, `max_days_ahead`, `max_bookings_per_phone`). Odmítnutí kontrolou je chyba `23514`. Hodnota „12:30“ se pošle jako text parametru: sloupec `cutoff_hour` je `smallint`, text „12:30“ není celé číslo a databáze ho odmítne chybou `22P02` (neplatný zápis čísla). Desetinné číslo (např. `12.5`) test nepoužívá: jeho chování u typu `smallint` není ověřené (a AK mluví o „12:30“). Kontrolní zápis platné hodnoty v kroku 1 má dokázat, že zápis neselhává z jiné příčiny (oprávnění, název sloupce). Po každém odmítnutém zápisu řádek znovu přečíst. `booking_rules` má jediný řádek (`id = 1`); původní stav vrací `testSettings` (rozšířený o `maxBookingsPerPhone`, viz Společné v první dávce), a protože testy poběží za sebou v jednom workeru, souběh se nehlídá. Rozšíření `testSettings`: viz „Rozšíření testSettings“ ve Společném.
- **Rozšíření testSettings.** `TestSettings` (`support/settings.ts`) dnes limit na telefon nezná (`RuleValues` ř. 8-14, `DEFAULT_RULES` ř. 18-24, `readRules` ř. 98, `writeRules` ř. 113). Rozšířit o `maxBookingsPerPhone` v `RuleValues`, v `DEFAULT_RULES` (hodnota 2), v `readRules` a `writeRules`, aby `restore()` vrátil limit i při pádu. Do té doby je TC-15-54 až 56 `BLOKOVÁNO`, jinak by limit 1 nebo 10 rozbil testy US-06.
- **Příprava výchozích hodnot.** `testSettings.useRules({...})` před otevřením stránky; zapamatuje původní stav, ten se vrátí i při pádu.
- **Čekání.** Po „Uložit“ čekat na `status` „Uloženo.“ nebo `alert` ve formuláři pravidel (nebo kontaktu), ne na čas; databáze se čte až potom. Formuláře jsou `useActionState` (`rules-form.tsx:22`, `contact-form.tsx`), takže hláška `status` nebo `alert` (`form-message.tsx`) z minulého odeslání zůstává ve stránce, dokud nedojde nová odpověď. Proto před každým kliknutím na „Uložit“ nejdřív zachytit odpověď serverové akce (POST stránky; vzor `submitAndWaitForReply` v `pages/booking-page.ts:230-237`, čekání na odpověď se připraví před kliknutím) a teprve po ní číst hlášku a databázi. Hláška z předchozího kroku není výsledek. Platí pro každé odeslání v testu, zvlášť u testů s několika uloženími za sebou (TC-15-41, 42, 44, 47, 48, 51, 52, 54, 55, 58, 60).

### TC-15-41

- Příprava: pauzy 15/15 (`useRules({ homePauseMinutes: 15, travelPauseMinutes: 15 })`). Dvojice hodnot (u nás 0 / přesun 60, potom naopak) odhalí zaměněná pole. Nulu zapsat jako `0` (prázdné pole server odmítne, `contracts.ts:38`).

### TC-15-42

- Hodnota „−1“ projde polem (textové pole) a server ji odmítne, protože obsahuje „-“ (`wholeNumber`, `contracts.ts:38`). Po každé chybě formulář ukazuje odeslané hodnoty (viz TC-15-15 v první dávce), proto před dalším krokem pole přepsat (`fill`) a v kroku 3 vrátit pauzu u nás na 15, aby chybu způsobovala jen zkoušená hodnota.

### TC-15-43

- Sloupce `home_pause_minutes` (pauza u nás) a `travel_pause_minutes` (přesun). Omezení `booking_rules_pauses_range` platí pro oba, test proto zkouší každý sloupec zvlášť.

### TC-15-44

- Seznam voleb přečíst z prvků `option` (hodnoty `10`, `15`, `20`, `30`, `60`, v tomto pořadí). Pořadí uložení 10, 15, 20, 60, 30 zajistí, že se hodnota při každém kroku mění.

### TC-15-45

- Server odmítne jako `INVALID_INPUT` (`z.literal([10, 15, 20, 30, 60])`, `contracts.ts:52`).

### TC-15-46

- Hodnoty 25, 5 a 90 jsou „jiné hodnoty“ z AK14; omezení `booking_rules_interval_allowed`.

### TC-15-47

- Preset `useRules({ cutoffHour: 18 })`. Volby selectu jsou „0:00“ a „23:00“ (hodnoty `0` a `23`).

### TC-15-48

- Volba 24 ani −1 v selectu není; přidat podle „Přidání volby do selectu“. `24` a `-1` odmítne tvar (číslice) i rozsah.

### TC-15-49

- Omezení `booking_rules_cutoff_hour` (`between 0 and 23`).

### TC-15-50

- Pozor na pořadí: před krokem 4 ověřit, že po kroku 3 je `cutoff_hour = 18`. Krok 4 zapíše platnou hodinu `12` (musí projít, dokazuje, že zápis neselhává z jiné příčiny; hodnota 12 se liší od 18, takže změna je vidět). Krok 5 zapíše text `'12:30'` a musí skončit chybou s kódem `22P02` (neplatný zápis čísla pro `smallint`). Jiný kód (např. `23514`) nebo žádná chyba je pád testu, ne úspěch: kód `23514` by znamenal, že hodnotu zachytila jiná kontrola, než AK16 popisuje. Po kroku 5 řádek znovu přečíst (`cutoff_hour = 12`). Původní hodnotu vrací `testSettings`.

### TC-15-51

- Hodnoty `1` a `365`. Preset `useRules({ maxDaysAhead: 90 })`.

### TC-15-52

- `0` projde tvarem a padne na rozsahu (`min(1)`), `366` padne na rozsahu (`max(365)`).

### TC-15-53

- `booking_rules_max_days_range`.

### TC-15-54

- Limit `1` a `10`. Preset limit 2 přes rozšířený `useRules` (`maxBookingsPerPhone`, výchozí 2 podle migrace `0011`; rozšíření viz „Rozšíření testSettings“ ve Společném). Testy US-06 spoléhají na limit 2 a vrací ho stejnou cestou.

### TC-15-55

- `0` a `11` padnou na rozsahu (`contracts.ts:55`).

### TC-15-56

- `booking_rules_phone_limit_range`.

### TC-15-57

- Číslo „+420 777 123 456“ je zvolené tak, aby se lišilo od výchozího „+420 123 456 789“ (migrace `0008`) i od čísla, které test nastaví před testem (`testContact.set('+420 111 222 333')`). Úklid: kontakt vrací fixtura `testContact`; rezervaci klienta uklidí `testBookings` podle jména (zaregistrovat před odesláním), službu `testServices`. Klient odesílá vlastní adresu v `x-forwarded-for` (fixtura `extraHTTPHeaders`) a ALTCHA řeší skutečný widget; celý průběh jako `tests/us-07/confirmation.spec.ts`.
- Potvrzení: `data-testid="confirmation"` a v něm „Zrušení nebo změna termínu na telefonu: <číslo>“ s odkazem `tel:` (`booking-form.tsx:47`, `cs.ts:44`). Telefon na potvrzení čte stránka z databáze při načtení (`booking-section.tsx:32`), klient proto otevře stránku až po uložení nastavení (krok 3).
- Text potvrzení z `data/` (`cancelContact`), číslo z hodnoty, kterou test zadal majitelce.

### TC-15-58

- Čtyři zápisy podle R-08/AK1 (spec; stejné čtyři zápisy jako u telefonu klienta). Server číslo ořízne od okrajových mezer a uloží, jak je (`ContactInput`, `contracts.ts:59-61`; databáze `contact_phone_format`, migrace `0008`); „uloženo tak, jak napsáno“ je z kódu (štítek `kód`), AK říká jen „uloží se“.

### TC-15-59

- Příprava kontaktu: `testContact.set('+420 111 222 333')`; hodnota z `data/`. „77712345“ má 8 číslic. Potvrzení se ověřuje na obrazovce klienta (jako v TC-15-57), tedy rezervace vznikne a uklidí se podle jména.

### TC-15-60

- Zápisy mimo AK28 (deset číslic, nula na začátku, `+421`, `00420`) jsou z definice českého čísla ve spec R-08/AK1 (u telefonu klienta); M-8/AK4 říká jen „neplatný formát“. Server je odmítne regulárním výrazem (`^(\+420 ?)?[1-9][0-9]{2} ?[0-9]{3} ?[0-9]{3}$`). Pole po každé chybě ukazuje odeslanou hodnotu, proto před dalším krokem přepsat (`fill`). Hláška: `INVALID_INPUT`.

### TC-15-61

- Preset `useRules({ cutoffHour: 12 })`. Věta je prvek `#cutoff-example` (`rules-form.tsx:72`); mění se hned po výběru (stav v prohlížeči, `onChange`, `rules-form.tsx:63`), po načtení stránky ukazuje uloženou hodinu. Test porovnává, že text obsahuje větu z AK bez závěrečné tečky („Rezervaci na středu lze poslat nejpozději v úterý do 18:00“, `cs.ts:279` ji má s tečkou).

### TC-15-62

- Hodina 0 se vybere volbou „0:00“ (`value=0`); věta „Rezervaci na středu lze poslat nejpozději v pondělí do 24:00“ (`cs.ts:280`, `rules-form.tsx:17`).
