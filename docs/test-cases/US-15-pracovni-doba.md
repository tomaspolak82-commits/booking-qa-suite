# Test casy: Pracovní doba (rozvrh)

Story: US-15

## Rozsah

- US-15/AK1
- US-15/AK2
- US-15/AK3
- US-15/AK4
- US-15/AK5
- US-15/AK6
- US-15/AK7
- US-15/AK8
- US-15/AK9
- US-15/AK10
- US-15/AK11
- US-15/AK12
- US-15/AK31
- US-15/AK32

## Odloženo

Story US-15 je rozdělená do tří dávek. Tady je pracovní doba (rozvrh), výchozí nastavení a chování formulářů po chybě. Ostatní kritéria jsou v dalších dvou souborech.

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

Žádné kritérium US-15 nepokrývá jiná dávka (ověřeno hledáním `US-15/AK` v `docs/test-cases/`). Co story vyjmenovává jako „Mimo rozsah“ (auditní záznam každé změny, oprávnění, přihlášení, výpis auditu, nabídka z pohledu klienta, služby, blokace), řeší jiné dávky.

## Otázky pro zadavatele

Žádné.

## TC-15-01: Aplikace má po spuštění výchozí nastavení

- **AK:** US-15/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Nastavení zatím nikdo nezměnil.
- **Kroky:**
  1. Test přečte kopii rozvrhu a pravidel, kterou příprava databáze uložila hned po migracích, ještě před spuštěním aplikace.
  2. Test přečte aktuální rozvrh a pravidla z databáze.
  3. Majitelka otevře stránku nastavení.
- **Očekávaný výsledek:** V kopii čerstvé databáze je pondělí až pátek otevřeno od 9:00 do 17:00, sobota a neděle jsou zavřené. Masáž může začínat každých 30 minut. Pauza u nás je 0 minut, pauza na přesun 30 minut. Uzávěrka je den předem v 18:00. Nejdál se dá rezervovat 90 dní dopředu. Jeden telefon smí mít 2 rezervace (AK1). Aktuální rozvrh a pravidla mají stejné hodnoty a stejné hodnoty ukazuje i stránka nastavení.
- **Důkaz:** Databáze: kopie čerstvé databáze má tyto hodnoty; aktuální rozvrh a pravidla také. Pohled majitelky: pole na stránce nastavení ukazují totéž, u soboty a neděle je zaškrtnuté „Zavřeno“.

## TC-15-02: Změna středy na 10:00–18:00 se hned projeví v nabídce klienta

- **AK:** US-15/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba na 60 minut. Den S je první středa od pozítří, otevřená od 9:00 do 17:00, bez cizích rezervací. V databázi není žádná nezrušená rezervace, která ještě neskončila a ležela by mimo novou pracovní dobu; jinak BLOKOVÁNO.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den S a klikne na „Zobrazit volné časy“.
  2. Majitelka otevře nastavení a u středy změní „Od“ na 10:00 a „Do“ na 18:00.
  3. Majitelka klikne na „Uložit“ u pracovní doby.
  4. Klient znovu otevře úvodní stránku, vybere „U nás“, službu a den S a klikne na „Zobrazit volné časy“.
- **Očekávaný výsledek:** V kroku 1 klient vidí čas 9:00. Po kroku 3 se ukáže „Uloženo.“. V kroku 4 klient vidí časy od 10:00 do 17:00 (60minutová masáž končí v 18:00). Čas 9:00 ani 9:30 se nenabízí. Ostatní dny se nezměnily.
- **Důkaz:** Databáze: středa má 10:00 a 18:00, ostatní dny beze změny. Pohled klienta: seznam časů v kroku 4.

## TC-15-03: Den označený jako zavřený ukáže klientovi jen větu, že není volný termín

- **AK:** US-15/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba. Den S je první otevřený den od pozítří, bez cizích rezervací. V databázi není žádná nezrušená rezervace, která ještě neskončila a ležela by mimo novou pracovní dobu; jinak BLOKOVÁNO.
- **Kroky:**
  1. Majitelka otevře nastavení a u dne v týdnu, na který připadá den S, zaškrtne „Zavřeno“.
  2. Majitelka klikne na „Uložit“ u pracovní doby.
  3. Klient otevře úvodní stránku, vybere „U nás“, službu a den S a klikne na „Zobrazit volné časy“.
- **Očekávaný výsledek:** Po kroku 2 se ukáže „Uloženo.“. V kroku 3 klient vidí jen větu „V tento den není volný termín“ a žádný čas.
- **Důkaz:** Databáze: den je uložený jako zavřený. Pohled klienta: věta a žádný čas, žádné pole pro odeslání rezervace.

## TC-15-04: Zavřený den si pamatuje pracovní dobu, po zrušení „Zavřeno“ se vrátí

- **AK:** US-15/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba. Den S je první otevřený den od pozítří a jeho den v týdnu má pracovní dobu 9:00–17:00. V databázi není žádná nezrušená rezervace, která ještě neskončila a ležela by mimo novou pracovní dobu; jinak BLOKOVÁNO.
- **Kroky:**
  1. Majitelka otevře nastavení, u dne v týdnu dne S zaškrtne „Zavřeno“ a klikne na „Uložit“ u pracovní doby.
  2. Klient otevře úvodní stránku, vybere „U nás“, službu a den S a klikne na „Zobrazit volné časy“.
  3. Majitelka znovu otevře stránku nastavení.
  4. Majitelka zruší zaškrtnutí „Zavřeno“ u téhož dne.
  5. Majitelka klikne na „Uložit“ u pracovní doby.
  6. Klient znovu otevře úvodní stránku, vybere „U nás“, službu a den S a klikne na „Zobrazit volné časy“.
- **Očekávaný výsledek:** V kroku 2 je den pro klienta zavřený (jen věta „V tento den není volný termín“). V kroku 3 jsou u zavřeného dne v polích pořád časy 9:00 a 17:00. Po kroku 5 je den zase otevřený od 9:00 do 17:00 a v kroku 6 klient vidí časy.
- **Důkaz:** Databáze: po kroku 1 je den zavřený a uložené časy zůstaly 9:00 a 17:00, po kroku 5 je den otevřený se stejnými časy. Pohled majitelky: pole v kroku 3. Pohled klienta: nabídka v krocích 2 a 6.

## TC-15-05: Pátek jen s časem „od“ se neuloží a hláška je u pátku

- **AK:** US-15/AK5, US-15/AK9
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Pátek má pracovní dobu 9:00–17:00. Pondělí má 9:00–17:00.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka u pátku nechá „Od“ 9:00 a políčko „Do“ vymaže.
  3. Majitelka u pondělí změní „Od“ na 10:00.
  4. Majitelka klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Rozvrh se neuloží, ani pondělní změna. Nahoře se ukáže „Pracovní doba se neuložila. Opravte prosím dny označené níže.“ U pátku (a jen u něj) se ukáže hláška „Pátek: vyplňte čas od a do, nebo zaškrtněte Zavřeno.“.
- **Důkaz:** Databáze: všech sedm dnů má stejné hodnoty jako před krokem 4. Pohled majitelky: hláška u pátku, u ostatních dnů žádná.

## TC-15-06: Konec před začátkem a stejný začátek i konec se neuloží

- **AK:** US-15/AK6
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Středa má pracovní dobu 9:00–17:00.
- **Kroky:**
  1. Majitelka u středy zadá „Od“ 17:00 a „Do“ 09:00 a klikne na „Uložit“ u pracovní doby.
  2. Majitelka u středy zadá „Od“ 09:00 a „Do“ 09:00 a klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Po každém kroku se nic neuloží a u středy se ukáže „Středa: pracovní doba musí začínat dřív, než končí.“ Středa má pořád 9:00–17:00.
- **Důkaz:** Databáze: po každém kroku má středa původní hodnoty. Pohled majitelky: hláška u středy.

## TC-15-07: Nejkratší pracovní doba 5 minut se uloží

- **AK:** US-15/AK6, US-15/AK7
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Středa má pracovní dobu 9:00–17:00. V databázi není žádná nezrušená rezervace, která ještě neskončila a ležela by mimo novou pracovní dobu; jinak BLOKOVÁNO.
- **Kroky:**
  1. Majitelka u středy zadá „Od“ 09:00 a „Do“ 09:05 a klikne na „Uložit“ u pracovní doby.
  2. Majitelka u středy zadá „Od“ 09:05 a „Do“ 17:05 a klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Obě změny se uloží a ukážou „Uloženo.“. Konec je o 5 minut později než začátek, čas je po 5 minutách.
- **Důkaz:** Databáze: po kroku 1 má středa 09:00 a 09:05, po kroku 2 má 09:05 a 17:05.

## TC-15-08: Čas, který není po 5 minutách, se neuloží

- **AK:** US-15/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Středa má pracovní dobu 9:00–17:00.
- **Kroky:**
  1. Majitelka u středy zadá „Od“ 09:03 a „Do“ 17:00 a klikne na „Uložit“ u pracovní doby.
  2. Majitelka u středy zadá „Od“ 09:00 a „Do“ 17:02 a klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Po každém kroku se nic neuloží a u středy se ukáže „Středa: čas pište jako 09:00, po 5 minutách, nejpozději 24:00.“ Středa má pořád 9:00–17:00.
- **Důkaz:** Databáze: po každém kroku má středa původní hodnoty. Pohled majitelky: hláška u středy.

## TC-15-09: Čas se sekundami se neuloží

- **AK:** US-15/AK8
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Středa má pracovní dobu 9:00–17:00.
- **Kroky:**
  1. Test odstraní z políček „Od“ a „Do“ u středy omezení délky, aby šlo napsat i delší čas.
  2. Majitelka u středy zadá „Od“ 09:00:30 a „Do“ 17:00 a klikne na „Uložit“ u pracovní doby.
  3. Majitelka u středy zadá „Od“ 09:00 a „Do“ 17:00:30 a klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Po každém z kroků 2 a 3 se nic neuloží a u středy se ukáže „Středa: čas pište jako 09:00, po 5 minutách, nejpozději 24:00.“ Středa má pořád 9:00–17:00.
- **Důkaz:** Databáze: po každém kroku má středa původní hodnoty. Pohled majitelky: hláška u středy; v poli zůstal celý zadaný čas se sekundami.

## TC-15-10: Hláška u chybného dne řekne, co je špatně

- **AK:** US-15/AK9
- **Typ:** negativní
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Pátek má pracovní dobu 9:00–17:00.
- **Kroky:**
  1. Majitelka u pátku zadá „Od“ 09:03 a „Do“ 17:00 a klikne na „Uložit“ u pracovní doby.
  2. Majitelka u pátku zadá „Od“ 17:00 a „Do“ 09:00 a klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Po kroku 1 je u pátku hláška, že čas se píše po 5 minutách. Po kroku 2 je u pátku hláška, že pracovní doba musí začínat dřív, než končí. Obě hlášky jsou jen u pátku a každá jen jednou. Hláška pro chybějící čas je v TC-15-05.
- **Důkaz:** Pohled majitelky: text hlášky u pátku po každém kroku, u ostatních dnů žádná hláška.

## TC-15-11: Databáze odmítne neplatný den zapsaný mimo aplikaci

- **AK:** US-15/AK10
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Středa má v databázi pracovní dobu 9:00–17:00.
- **Kroky:**
  1. Test zapíše do databáze mimo aplikaci pro středu platnou dobu 09:05–17:00 (kontrola, že zápis jinak funguje).
  2. Test zapíše do databáze středu jen s časem „od“ 09:00 a bez času „do“.
  3. Test zapíše do databáze středu jen s časem „do“ 17:00 a bez času „od“.
  4. Test zapíše do databáze středu s časem „od“ 17:00 a „do“ 09:00.
  5. Test zapíše do databáze středu s časem „od“ 09:03 a „do“ 17:00.
  6. Test zapíše do databáze středu s časem „od“ 09:00:30 a „do“ 17:00.
- **Očekávaný výsledek:** Krok 1 projde. Kroky 2 až 6 databáze odmítne chybou a středa zůstane tak, jak ji nechal krok 1.
- **Důkaz:** Databáze: odmítnutí u každého z pěti zápisů a stav středy 09:05–17:00 po každém z nich.

## TC-15-12: Databáze odmítne den se stejným začátkem i koncem

- **AK:** US-15/AK11
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Středa má v databázi pracovní dobu 9:00–17:00.
- **Kroky:**
  1. Test zapíše do databáze mimo aplikaci pro středu platnou dobu 09:00–09:05 (kontrola, že zápis jinak funguje).
  2. Test zapíše do databáze středu s časem „od“ 09:00 a „do“ 09:00.
- **Očekávaný výsledek:** Krok 1 projde. Krok 2 databáze odmítne chybou a středa zůstane 09:00–09:05.
- **Důkaz:** Databáze: odmítnutí kroku 2 a stav středy 09:00–09:05.

## TC-15-13: Pracovní doba 0:00–24:00 se uloží

- **AK:** US-15/AK12
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Středa má pracovní dobu 9:00–17:00.
- **Kroky:**
  1. Majitelka u středy zadá „Od“ 00:00 a „Do“ 24:00.
  2. Majitelka klikne na „Uložit“ u pracovní doby.
  3. Majitelka znovu otevře stránku nastavení.
- **Očekávaný výsledek:** Po kroku 2 se ukáže „Uloženo.“. V kroku 3 jsou u středy v polích časy 00:00 a 24:00.
- **Důkaz:** Databáze: středa má začátek 00:00 a konec 24:00. Pohled majitelky: pole v kroku 3.

## TC-15-14: Po chybě rozvrh ukáže odeslané hodnoty včetně „Zavřeno“, ne původní

- **AK:** US-15/AK31
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Středa je otevřená 9:00–17:00. Sobota je zavřená a nemá žádné časy.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka u středy zaškrtne „Zavřeno“.
  3. Majitelka u soboty zruší zaškrtnutí „Zavřeno“ a časy nechá prázdné.
  4. Majitelka klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Rozvrh se neuloží (sobota nemá časy). Formulář ukáže to, co majitelka odeslala: u středy je „Zavřeno“ zaškrtnuté a časy 9:00 a 17:00 zůstaly, u soboty „Zavřeno“ zaškrtnuté není a časy jsou prázdné. Formulář se nevrátil k uloženým hodnotám.
- **Důkaz:** Pohled majitelky: stav zaškrtávátek a polí u středy a soboty po chybě. Databáze: středa je pořád otevřená, sobota pořád zavřená.

## TC-15-15: Po chybě v pravidlech formulář ukáže odeslané hodnoty, ne původní

- **AK:** US-15/AK31
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Pravidla jsou výchozí (pauza u nás 0, pauza na přesun 30, interval 30 minut, uzávěrka 18:00, nejdál 90 dní, limit 2).
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka v pravidlech zadá pauzu u nás 10, pauzu na přesun ke klientovi 20, vybere interval 15 minut a uzávěrku 12:00.
  3. Majitelka zadá „Nejdál dopředu“ 400 a limit rezervací na telefon 5.
  4. Majitelka klikne na „Uložit“ u pravidel.
- **Očekávaný výsledek:** Pravidla se neuložila (400 dní je moc). Ukáže se „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ Formulář ukazuje to, co majitelka odeslala: pauza u nás 10, pauza na přesun 20, interval 15 minut, uzávěrka 12:00, nejdál 400, limit 5. Původní hodnoty se ve formuláři nevrátí.
- **Důkaz:** Pohled majitelky: hodnoty všech šesti polí po chybě. Databáze: pravidla mají pořád výchozí hodnoty (včetně pauzy na přesun 30).

## TC-15-16: Po chybě v kontaktu formulář ukáže odeslaný telefon, ne původní

- **AK:** US-15/AK31
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Kontaktní telefon je nastavený na číslo, které si test vymyslí.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka do kontaktního telefonu napíše „abc“.
  3. Majitelka klikne na „Uložit“ u kontaktu.
- **Očekávaný výsledek:** Telefon se neuloží a ukáže se „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ V políčku zůstane „abc“, původní číslo se nevrátí.
- **Důkaz:** Pohled majitelky: hodnota v poli po chybě. Databáze: kontaktní telefon je beze změny.

## TC-15-17: Chybný rozvrh ve více dnech ukáže hlášku u každého chybného dne

- **AK:** US-15/AK32
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Pondělí až pátek mají 9:00–17:00.
- **Kroky:**
  1. Majitelka otevře nastavení.
  2. Majitelka u pondělí vymaže čas „Do“.
  3. Majitelka u středy zadá „Od“ 17:00 a „Do“ 09:00.
  4. Majitelka u pátku zadá „Od“ 09:03.
  5. Majitelka u úterý vymaže čas „Od“ a čas „Do“ nechá 17:00.
  6. Majitelka klikne na „Uložit“ u pracovní doby.
- **Očekávaný výsledek:** Rozvrh se neuloží. Hláška je u pondělí, úterý, středy i pátku, u každého právě jedna a podle jeho chyby (u pondělí a úterý chybí čas). U čtvrtka a víkendu žádná hláška není.
- **Důkaz:** Pohled majitelky: čtyři hlášky, každá u svého dne. Databáze: žádný den se nezměnil.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují. Věci společné všem třem dávkám US-15 jsou popsané tady; v dalších dvou souborech jsou jen odkazy.

### Společné

- **Místa v kódu.** Stránka je `/sprava/nastaveni` (`app_src/src/app/sprava/nastaveni/settings-section.tsx`) a má tři formuláře: pracovní doba (`schedule-form.tsx`), pravidla (`rules-form.tsx`), kontakt (`contact-form.tsx`). Akce jsou v `app_src/src/app/sprava/admin-actions.ts:119-153`, logika v `modules/settings/api.ts`, pravidla hodnot v `modules/settings/contracts.ts:38-61` a `modules/settings/domain/schedule.ts`, omezení databáze v `modules/settings/db/schema.ts:10-68` (migrace `0006`, `0008`, `0009`, `0011`).
- **Lokátory.** Každý formulář je oblast s rolí `form` a názvem podle nadpisu („Pracovní doba“, „Pravidla rezervací“, „Kontakt pro klienty“, `aria-labelledby`). Tlačítko „Uložit“ je ve všech třech, proto vždy zúžit na formulář. Den je `fieldset` s legendou (Pondělí až Neděle); v něm zaškrtávátko „Zavřeno“ (`name="closed-N"`) a pole „Od“ (`#opensAt-N`) a „Do“ (`#closesAt-N`), N = ISO den v týdnu, pondělí 1 až neděle 7. Hláška u dne je `data-testid="day-error"` uvnitř fieldsetu dne. Úspěch je prvek s rolí `status` s textem „Uloženo.“ (společný text `texts.services.saved`, `cs.ts:245`, komponenta `form-message.tsx`), chyba prvek s rolí `alert`. Seznam dotčených rezervací je `data-testid="affected"` (role `alert`); tlačítko „Přesto uložit“ je jen po upozornění.
- **Texty.** Znění hlášek se bere z `data/` (zdroj `app_src/src/texts/cs.ts`, štítek `kód`: specifikace znění nepředepisuje): celková chyba `adminErrors.SCHEDULE_DAYS` (`cs.ts:379`), chyby u dne `settings.dayErrors` (`cs.ts:267-271`), obecná chyba `adminErrors.INVALID_INPUT` (`cs.ts:378`). Jediné znění, které předepisuje AK, je „Pátek: vyplňte čas od a do, nebo zaškrtněte Zavřeno.“ (AK9) a věta „V tento den není volný termín“ (AK3, v kódu s tečkou, `cs.ts:25`).
- **Přihlášení** jako v `docs/test-cases/US-08-prihlaseni-majitelky.md` (fixtura `ownerPassword`, úklid relace).
- **Upozornění na rezervace mimo novou dobu (AK33).** Uložení rozvrhu bere v úvahu všechny nezrušené rezervace, které ještě neskončily, v celé databázi (`bookings/api.ts:561`). Před prvním uložením v TC-15-02, 03, 04 a 07 test dotazem ověří, že žádná taková rezervace mimo novou dobu není; jinak skončí BLOKOVÁNO. Uložení přes „Přesto uložit“ tyto testy nepoužívají.
- **Znění hlášek u neplatných dnů** spec nepředepisuje (štítek `kód`), kromě věty z AK9. Test je bere z `data/` (`cs.ts:267-271`, `:378-379`).
- **Data a úklid.** Testy mění skutečné tabulky `weekly_schedule`, `booking_rules` a `contact`, které sdílí celý běh. Původní stav se musí zapamatovat před prvním uložením přes formulář, ne až po něm, aby ho fixtura vrátila i při pádu. `support/settings.ts` na to potřebuje: (1) zapamatovat řádek dne bez zápisu (dnes to umí jen `setWeekday`, který zároveň zapisuje); (2) `setWeekday` s dnem bez časů (zavřená sobota má `opens_at` a `closes_at` prázdné, typ `StoredWeekday` už `null` snese, parametr metody ne); (3) sloupec `max_bookings_per_phone` v `RuleValues` a `DEFAULT_RULES` (výchozí 2, migrace `0011`; používá ho i US-06). Kontakt se zapamatuje voláním `testContact.set(testContact.current())`. Zápisy přes formulář vytvoří řádky v `audit_log` (`schedule.updated`, `rules.updated`, `contact.updated`), které se po testech nemažou (`support/audit.ts`); testy je nevyhodnocují (to dělá TK-06) a porovnávají jen rozdíl.
- **Den a den v týdnu.** Rozvrh platí pro den v týdnu, ne pro datum. Dny z test casů (den S, první středa od pozítří) se počítají v pražském čase (`support/dates.ts`: `firstOpenDayFromDayAfterTomorrow`, `dayFromToday`; „první středa od pozítří“ je nová malá funkce). Na dnech testu a jejich sousedech nesmí být cizí rezervace a blokace (`requireEmptyDays`). Rozvrh celý odesílá formulář, tedy vždy všech sedm dnů; ostatní dny zůstanou, jak je stránka ukázala.
- **Časy píše test jako `09:00`** (dvě číslice hodiny). Zápis `9:00` aplikace odmítne jako špatný formát (`domain/schedule.ts:8`), ačkoli AK píše „9:00“; formulář radí „09:00“ (`cs.ts:257`). Specifikace zápis nepředepisuje, rozdíl je jen nález nízké závažnosti, test ho nezkouší.
- **Čekání.** Po kliknutí na „Uložit“ čekat na `status` „Uloženo.“ nebo `alert`, ne na čas. Formuláře používají `useActionState` (`schedule-form.tsx:17`, `rules-form.tsx`, `contact-form.tsx`), takže hláška `status` nebo `alert` (`form-message.tsx`), hlášky u dnů `day-error` i seznam `affected` z minulého odeslání zůstávají ve stránce, dokud nedojde nová odpověď. Proto před každým kliknutím na „Uložit“ nejdřív zachytit odpověď serverové akce (POST stránky; vzor `submitAndWaitForReply` v `pages/booking-page.ts:230-237`, čekání na odpověď se připraví před kliknutím) a teprve po ní číst hlášku a databázi. Hláška z předchozího kroku není výsledek. Platí pro každé odeslání v testu. Po chybě React formulář nejdřív vrátí na výchozí hodnoty a pak nastaví odeslané (`schedule-form.tsx:44, 53, 63`), proto kontroly polí a zaškrtávátek až po objevení hlášky a s čekáním (`toHaveValue`, `toBeChecked`).
- **Databáze dokládá každé uložení i neuložení.** Dotaz na `weekly_schedule` (`weekday`, `closed`, `opens_at::text`, `closes_at::text`), `booking_rules`, `contact`. „Beze změny“ znamená, že se řádek před akcí přečte a po ní porovná; nespoléhat na výchozí hodnoty.
- **Pohled klienta.** Úvodní stránka čte rozvrh při každém požadavku (`booking-section.tsx:29`, stránka používá `searchParams`, viz `docs/test-cases/US-14-sprava-sluzeb.md`, „Pohled klienta“). Klient je druhý kontext prohlížeče bez přihlášení, každé „znovu otevře“ je nové načtení stránky. Zavřený den jde zvolit a stránka ukáže jen větu (jako TC-02-58 v `US-02-pracovni-doba-a-soukromi.md`). Seznam nabízených časů se počítá v testu z pracovní doby, délky služby a intervalu, ne opisuje z aplikace.

### TC-15-01

- Krok 1: příprava databáze uloží hned po migracích, před startem aplikace, kopii tabulek do `qa.fresh_weekly_schedule` a `qa.fresh_booking_rules` (`scripts/lib/test-db.mjs:246-249`, volání `:136`; údržba soudců 2026-12-12, commit 1712176; čte ji jen role vlastníka). Výchozí hodnoty zapisují migrace, aplikace při startu do nastavení nic nezapisuje; kopie před startem je proto stav, nad kterým se aplikace spouští. AK1 dokládá přímo tato kopie: ostatní testy ve sdílené databázi rozvrh a pravidla mění a vracejí, kopie zůstává. Výchozí hodnoty podle migrací: `0004_settings.sql`, `0011_phase5-phone-limit.sql`, sobota a neděle `closed = true` a časy prázdné podle `0009`. Když kopie chybí, je to `BLOKOVÁNO` (příprava databáze neproběhla podle soudců), ne pád.
- Kroky 2 a 3 čtou sdílenou databázi a stránku: aktuální řádky se porovnají s kopií. Když se liší, je to pád testu; příčinou může být i cizí test, který po sobě nic nevrátil (hlásí se jako takový, AK1 tím není vyvrácené).
- Stránka nastavení ukazuje zavřený den s prázdnými poli (`getOwnerSettings`, `settings/api.ts:102-113`). Vybranou hodnotu selectů číst přes `toHaveValue` (`30`, `18`).

### TC-15-02

- Den S je první středa od pozítří (ISO den 3). Středu před testem nastavit na 09:00–17:00 (`setWeekday`).
- Očekávaný seznam: první čas 10:00, poslední 17:00, krok 30 minut (výchozí interval); 9:00, 9:30 a 17:30 nejsou. Konec masáže v pracovní době je pravidlo z US-02 (TC-02-49), AK píše jen „v rozmezí 10:00–18:00“.
- Služba „na 60 minut“: vlastní služba testu (`testServices.create`).

### TC-15-03

- Zavřený den: zaškrtnout „Zavřeno“ u dne v týdnu dne S, časy v polích nechat. Databáze: `closed = true`. Klient nesmí vidět formulář pro odeslání (`booking-form.tsx:53`) ani žádný čas.

### TC-15-04

- Den S má den v týdnu s 09:00–17:00 (`setWeekday`, pak zapamatovat). V kroku 3 stránku znovu načíst (`goto`) a ověřit pole „Od“ a „Do“ dřív, než se zaškrtávátko změní. Server drží časy zavřeného dne jen když dávají platný otevřený den (`storedDay`, `domain/schedule.ts:27-30`); tady ano.
- Databáze po kroku 1: `closed = true`, `opens_at = 09:00:00`, `closes_at = 17:00:00`.

### TC-15-05

- Pátek je ISO den 5, pondělí 1. Číslo „Do“ pátku se maže přes `fill('')`. Server vrací `SCHEDULE_DAYS` a `days` s pátkem (`admin-actions.ts:125-136`); stav uloží všech sedm dnů v jedné transakci nebo žádný (`settings/api.ts:140-162`), proto se neuloží ani pondělí; to test ověřuje porovnáním všech sedmi řádků.
- Text u pátku: „Pátek: vyplňte čas od a do, nebo zaškrtněte Zavřeno.“ (`cs.ts:268`, shoduje se s AK9). Právě jeden prvek `day-error`.
- Příprava pátku a pondělí: `setWeekday` na 09:00–17:00 otevřeno (rozvrh se nesmí brát jako daný).

### TC-15-06

- Středa je ISO den 3. Každé odeslání dokládá databáze; mezi kroky pole znovu přepsat (`fill`), protože formulář po chybě ukazuje odeslané hodnoty. Důvod chyby: `CLOSES_BEFORE_OPENS` (`domain/schedule.ts:13`, text se porovnává ve TC-15-10); 17:00 a 09:00 se porovnává jako text, což je u formátu `HH:MM` totéž co čas.

### TC-15-07

- Úklid: středu vrací fixtura. Obě změny se čtou z databáze (`opens_at::text` = `09:05:00`).

### TC-15-08

- Hodnoty `09:03` a `17:02` projdou polem (to nemá omezení kromě 5 znaků) a server je odmítne (`CLOCK_TIME`, `domain/schedule.ts:8`, chyba `DAY_TIME_FORMAT`). Obě pole se před druhým krokem přepíšou.

### TC-15-09

- Pole „Od“ a „Do“ mají `maxLength=5` (`schedule-form.tsx:51, 61`). `09:00:30` má 8 znaků, proto test před vyplněním odstraní atribut `maxlength` z prvku (jako v `US-14-sprava-sluzeb.md`, TC-14-08) a před odesláním ověří `toHaveValue` s celým textem; jinak by se odeslal zkrácený čas `09:00` a test by prokázal něco jiného. Na serveru je limit 20 znaků (`contracts.ts:42`), regulární výraz sekundy odmítne.
- Použít `09:00:30`, ne `9:00:30` z AK: u druhého by příčinou odmítnutí byla i chybějící nula.

### TC-15-10

- Texty z `data/` (`DAY_TIME_FORMAT`: „Pátek: čas pište jako 09:00, po 5 minutách, nejpozději 24:00.“, `CLOSES_BEFORE_OPENS`: „Pátek: pracovní doba musí začínat dřív, než končí.“, `cs.ts:269-270`; štítek `kód`). Spec M-8/AK7 předepisuje jen příklad „Pátek: vyplňte čas od a do…“ (TC-15-05), AK9 říká „hláška u chybného dne“. Test proto ověřuje: prvek `day-error` je uvnitř fieldsetu pátku, je jediný na stránce a obsahuje jméno dne a text dané chyby.

### TC-15-11

- Zápis jako majitel testovací databáze (`db`, ne role aplikace): `update weekly_schedule set opens_at = $2::time, closes_at = $3::time, closed = false where weekday = 3`. Odmítnutí je chyba `23514` (porušení kontroly). Které omezení zabralo: (a) jen jeden čas, ať chybí „do“ (krok 2), nebo „od“ (krok 3, `opens_at = null`, `closes_at` vyplněné): `weekly_schedule_open_or_closed` (kontrola kroku po 5 minutách u prázdného času vyjde „neznámo“ a PostgreSQL ji pustí, ověřeno v dokumentaci PostgreSQL, „Check Constraints“: kontrola projde při hodnotě true nebo null; proto stojí za zápisem kroků 2 a 3 právě `open_or_closed`); (b) konec před začátkem (krok 4): `weekly_schedule_open_or_closed`; (c) 09:03 (krok 5) a (d) 09:00:30 (krok 6): `weekly_schedule_five_minute_step` (`schema.ts:22-29`). Test názvy omezení neuvádí jako očekávání (AK říká jen „odmítne“), ale do hlášení pádu je vypíše.
- Před zápisem zaregistrovat původní řádek středy (úklid), po každém odmítnutí řádek znovu přečíst a porovnat se stavem po kroku 1.
- Středa se nepoužívá souběžně s jiným testem (jeden worker).

### TC-15-12

- Stejně jako TC-15-11. Odmítne ho `weekly_schedule_open_or_closed` (`opens_at < closes_at` je u stejných časů nepravda).

### TC-15-13

- Hodnoty `00:00` a `24:00` projdou serverem (`CLOCK_TIME`, `domain/schedule.ts:8`) i databází (typ `time` přijímá 24:00:00, `weekly_schedule_five_minute_step` počítá 86400 s % 300 = 0; použití 24:00 v jiných dávkách: `US-04-mrizka-zacatku.md`, TC-04-36). Databáze se čte jako text (`closes_at::text` = `24:00:00`). Po načtení stránky pole ukazují `00:00` a `24:00` (`hhmm`, `settings/api.ts:35`).

### TC-15-14

- Příprava: středa `setWeekday` 09:00–17:00 otevřeno, sobota zavřená bez časů (rozšíření `setWeekday`, viz Společné). Po chybě uvidí stránka: zaškrtávátko středy `toBeChecked`, zaškrtávátko soboty ne, pole soboty prázdná, pole středy `09:00` a `17:00` (`schedule-form.tsx:44, 53, 63`). Chyba je u soboty (`DAY_TIMES_MISSING`); zavřená středa chybná není (`scheduleProblems`, `domain/schedule.ts:18-23`).

### TC-15-15

- Pole: `#travelPauseMinutes` (`rules-form.tsx:35-36`, hodnota `20`, výchozí je 30), `#homePauseMinutes`, `#slotIntervalMinutes` (select, volba „15 minut“), `#cutoffHour` (select, volba „12:00“), `#maxDaysAhead`, `#maxBookingsPerPhone`. Selecty se po chybě znovu vytvoří s odeslanou hodnotou (`rules-form.tsx:45, 58`), proto `toHaveValue` s čekáním (hodnoty `15`, `12`). Příklad pod uzávěrkou má po chybě ukazovat větu pro 12 (`#cutoff-example`); to je vedlejší pozorování, ne podmínka testu.
- Příprava: `useRules()` (výchozí hodnoty) před otevřením stránky. Neplatná je jen hodnota 400 (`contracts.ts:54`, `max(365)`).

### TC-15-16

- `#contactPhone` je `type="tel"` s `required`; „abc“ projde prohlížečem, server odmítne (`ContactInput`, `contracts.ts:59-61`). Příprava: `testContact.set('+420 111 222 333')` (jiné než výchozí).

### TC-15-17

- Pondělí (1): „Do“ prázdné → `DAY_TIMES_MISSING`; středa (3): 17:00/09:00 → `CLOSES_BEFORE_OPENS`; pátek (5): „Od“ `09:03` → `DAY_TIME_FORMAT`. Celkem právě čtyři `day-error`, každý ve fieldsetu svého dne s jeho textem z `settings.dayErrors`; fieldsety čtvrtka, soboty a neděle žádný nemají. Kód: `checkSchedule` vrací všechny chybné dny (`settings/api.ts:117-120`).
