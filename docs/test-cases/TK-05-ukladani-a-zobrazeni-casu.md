# Test casy: Ukládání a zobrazení času

Story: TK-05

## Rozsah

- TK-05/AK1
- TK-05/AK2
- TK-05/AK3
- TK-05/AK4
- TK-05/AK5
- TK-05/AK6
- TK-05/AK7
- TK-05/AK8

## Odloženo

Žádné. Všech 8 kritérií je v Rozsahu. Čas už částečně kryjí jiné dávky a tato dávka je neopakuje, jen na ně navazuje. Mřížka nabízených časů ve dnech změny času a nenabízení neexistujícího nebo opakovaného času jsou v `docs/test-cases/US-04-mrizka-zacatku.md` (TC-04-29 až TC-04-39). Uzávěrka, nejzazší termín a pražský den v den změny času jsou v `docs/test-cases/US-03-lhuty-pro-rezervaci.md` (TC-03-11 až TC-03-21). Přehled majitelky v týdnech změny času u řádků zapsaných přímo do databáze je v `docs/test-cases/US-09-prehled-rezervaci.md` (TC-09-21 a TC-09-22). Zákaz ručního zápisu neexistujícího času je v dávkách US-12, celodenní blokace o 23 a 25 hodinách v dávkách US-13. Tady se zkouší jen to, co ty dávky nezkoušejí: čas, který klient zvolil, se uloží správně ve světovém čase a na obrazovkách klienta a majitelky se ukáže tak, jak ho klient zvolil.

## Otázky pro zadavatele

Žádné.

## TC-05-61: Zimní rezervace na 10:00 se uloží jako 09:00 světového času a ukáže se jako 10:00

- **AK:** TK-05/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** V Praze je zimní čas. Test vezme nejbližší budoucí poslední neděli v březnu a den Z je čtvrtek tři dny před ní. Čas aplikace test nastaví na 12:00 deset dní před tou nedělí. Den Z je otevřený 9:00–17:00 a nikdo na něj nemá rezervaci. Existuje služba na 60 minut.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den Z a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas 10:00, vyplní jméno a telefon a odešle rezervaci.
  3. Majitelka se přihlásí a otevře přehled dne Z.
  4. Majitelka otevře detail rezervace.
  5. Test přečte z databáze, kdy rezervace začíná ve světovém čase (UTC).
- **Očekávaný výsledek:** Potvrzení pro klienta ukazuje den Z a čas 10:00. V přehledu majitelky je řádek rezervace s časem 10:00–11:00. Detail rezervace ukazuje také 10:00–11:00. V databázi začíná rezervace v 09:00 světového času téhož dne.
- **Důkaz:** Potvrzení pro klienta, přehled a detail majitelky. Řádek rezervace v databázi: začátek 09:00 UTC.

## TC-05-62: Zimní rezervace na 00:30 se uloží jako 23:30 předchozího dne a ukáže se v původním dni

- **AK:** TK-05/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Jako v TC-05-61 (zimní den Z, čas aplikace nastavený deset dní před poslední nedělí v březnu). Den Z má pro tento test otevřeno od 0:00 do 24:00. Existuje služba na 60 minut. Smysl: v 00:30 pražského času je ve světovém čase ještě předchozí den, takže chyba v převodu by rezervaci přesunula na jiný den.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den Z a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas 00:30, vyplní jméno a telefon a odešle rezervaci.
  3. Majitelka se přihlásí a otevře přehled dne Z.
  4. Majitelka otevře přehled dne před dnem Z.
  5. Test přečte z databáze, kdy rezervace začíná ve světovém čase (UTC).
- **Očekávaný výsledek:** Potvrzení pro klienta ukazuje den Z a čas 00:30. V přehledu dne Z je řádek rezervace s časem 00:30–01:30. V přehledu předchozího dne řádek rezervace není. V databázi začíná rezervace ve 23:30 světového času dne před dnem Z.
- **Důkaz:** Potvrzení pro klienta a oba přehledy majitelky. Řádek rezervace v databázi: začátek 23:30 UTC předchozího dne.

## TC-05-63: Letní rezervace na 10:00 se uloží jako 08:00 světového času a ukáže se jako 10:00

- **AK:** TK-05/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** V Praze je letní čas. Test vezme nejbližší budoucí poslední neděli v říjnu a den L je čtvrtek tři dny před ní. Čas aplikace test nastaví na 12:00 deset dní před tou nedělí. Den L je otevřený 9:00–17:00 a nikdo na něj nemá rezervaci. Existuje služba na 60 minut.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den L a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas 10:00, vyplní jméno a telefon a odešle rezervaci.
  3. Majitelka se přihlásí a otevře přehled dne L.
  4. Majitelka otevře detail rezervace.
  5. Test přečte z databáze, kdy rezervace začíná ve světovém čase (UTC).
- **Očekávaný výsledek:** Potvrzení pro klienta ukazuje den L a čas 10:00. V přehledu majitelky je řádek rezervace s časem 10:00–11:00. Detail rezervace ukazuje také 10:00–11:00. V databázi začíná rezervace v 08:00 světového času téhož dne.
- **Důkaz:** Potvrzení pro klienta, přehled a detail majitelky. Řádek rezervace v databázi: začátek 08:00 UTC.

## TC-05-64: Rezervace na den přechodu na letní čas se ukáže jako 10:00

- **AK:** TK-05/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den J je nejbližší budoucí poslední neděle v březnu, tedy den, kdy se v noci hodiny posunou na letní čas. Výchozí rozvrh má neděli zavřenou, proto ji test pro den J otevře 9:00–17:00. Čas aplikace test nastaví na 12:00 deset dní před dnem J. Na den J nikdo nemá rezervaci. Existuje služba na 60 minut.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den J a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas 10:00, vyplní jméno a telefon a odešle rezervaci.
  3. Majitelka se přihlásí a otevře přehled dne J.
  4. Test přečte z databáze, kdy rezervace začíná ve světovém čase (UTC).
- **Očekávaný výsledek:** Potvrzení pro klienta ukazuje den J a čas 10:00. V přehledu majitelky je řádek rezervace s časem 10:00–11:00. V databázi začíná rezervace v 08:00 světového času, protože v 10:00 už je letní čas.
- **Důkaz:** Potvrzení pro klienta a přehled majitelky. Řádek rezervace v databázi: začátek 08:00 UTC.

## TC-05-65: Rezervace na den přechodu na zimní čas se ukáže jako 10:00

- **AK:** TK-05/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Den Z je nejbližší budoucí poslední neděle v říjnu, tedy den, kdy se v noci hodiny vrátí na zimní čas. Výchozí rozvrh má neděli zavřenou, proto ji test pro den Z otevře 9:00–17:00. Čas aplikace test nastaví na 12:00 deset dní před dnem Z. Na den Z nikdo nemá rezervaci. Existuje služba na 60 minut.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den Z a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas 10:00, vyplní jméno a telefon a odešle rezervaci.
  3. Majitelka se přihlásí a otevře přehled dne Z.
  4. Test přečte z databáze, kdy rezervace začíná ve světovém čase (UTC).
- **Očekávaný výsledek:** Potvrzení pro klienta ukazuje den Z a čas 10:00. V přehledu majitelky je řádek rezervace s časem 10:00–11:00. V databázi začíná rezervace v 09:00 světového času, protože v 10:00 už je zimní čas.
- **Důkaz:** Potvrzení pro klienta a přehled majitelky. Řádek rezervace v databázi: začátek 09:00 UTC.

## TC-05-66: Rezervace zadaná v zimě na letní termín se ukáže jako 10:00, ne jako 11:00

- **AK:** TK-05/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Klient rezervuje v zimě. Čas aplikace test nastaví na 12:00 deset dní před nejbližší budoucí poslední nedělí v březnu. Termín je čtvrtek čtyři dny po té neděli, tedy už v létě (den T). Den T je otevřený 9:00–17:00 a nikdo na něj nemá rezervaci. Existuje služba na 60 minut. Příklad z kritéria (únor a červen) test zkracuje, protože klient smí rezervovat nejvýš 90 dní dopředu. Rozdíl mezi zimou a létem je stejný.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den T a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas 10:00, vyplní jméno a telefon a odešle rezervaci.
  3. Majitelka se přihlásí a otevře přehled dne T.
  4. Test přečte z databáze, kdy rezervace začíná ve světovém čase (UTC).
- **Očekávaný výsledek:** Potvrzení pro klienta ukazuje den T a čas 10:00, ne 11:00. V přehledu majitelky je řádek rezervace s časem 10:00–11:00. V databázi začíná rezervace v 08:00 světového času, protože v den T je letní čas.
- **Důkaz:** Potvrzení pro klienta a přehled majitelky. Řádek rezervace v databázi: začátek 08:00 UTC.

## TC-05-67: Rezervace zadaná v létě na zimní termín se ukáže jako 10:00, ne jako 09:00

- **AK:** TK-05/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Klient rezervuje v létě. Čas aplikace test nastaví na 12:00 deset dní před nejbližší budoucí poslední nedělí v říjnu. Termín je čtvrtek čtyři dny po té neděli, tedy už v zimě (den T). Den T je otevřený 9:00–17:00 a nikdo na něj nemá rezervaci. Existuje služba na 60 minut. Příklad z kritéria (září a prosinec) test zkracuje ze stejného důvodu jako TC-05-66.
- **Kroky:**
  1. Klient otevře úvodní stránku, vybere „U nás“, službu a den T a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas 10:00, vyplní jméno a telefon a odešle rezervaci.
  3. Majitelka se přihlásí a otevře přehled dne T.
  4. Test přečte z databáze, kdy rezervace začíná ve světovém čase (UTC).
- **Očekávaný výsledek:** Potvrzení pro klienta ukazuje den T a čas 10:00, ne 09:00. V přehledu majitelky je řádek rezervace s časem 10:00–11:00. V databázi začíná rezervace v 09:00 světového času, protože v den T je zimní čas.
- **Důkaz:** Potvrzení pro klienta a přehled majitelky. Řádek rezervace v databázi: začátek 09:00 UTC.

## TC-05-68: Přechod na letní čas rezervace neposune a její čas zůstane 10:00

- **AK:** TK-05/AK7
- **Typ:** pozitivní
- **Vrstva:** databáze, API
- **Předpoklady:** Den J je nejbližší budoucí poslední neděle v březnu. Test zapíše dvě potvrzené rezervace, každou na 10:00–11:00 pražského času: jednu v sobotu před dnem J (zimní čas) a jednu v pondělí po dni J (letní čas). Na oba dny nikdo jiný nemá rezervaci. Existuje služba na 60 minut. Majitelka je přihlášená.
- **Kroky:**
  1. Test zapíše obě rezervace a přečte z databáze, kdy začínají ve světovém čase (UTC).
  2. Test nastaví čas aplikace na 12:00 v pátek před dnem J, to je ještě před přechodem.
  3. Test načte jako majitelka přehled soboty a přehled pondělí a přečte čas obou rezervací.
  4. Test nastaví čas aplikace na 12:00 v pondělí po dni J, to je už po přechodu.
  5. Test znovu načte přehled soboty a přehled pondělí a přečte čas obou rezervací.
  6. Test znovu přečte z databáze, kdy obě rezervace začínají ve světovém čase.
- **Očekávaný výsledek:** Sobotní rezervace začíná v 09:00 světového času a pondělní v 08:00, v kroku 1 i v kroku 6. Hodnoty se po přechodu nezměnily. Přehled ukazuje obě rezervace v kroku 3 i v kroku 5 jako 10:00–11:00, každou v jejím původním dni.
- **Důkaz:** Databáze: začátky ve světovém čase před a po přechodu jsou stejné. Odpovědi serveru s přehledem soboty a pondělí před i po přechodu: čas 10:00–11:00.

## TC-05-69: Přechod na zimní čas rezervace neposune a její čas zůstane 10:00

- **AK:** TK-05/AK7
- **Typ:** pozitivní
- **Vrstva:** databáze, API
- **Předpoklady:** Den Z je nejbližší budoucí poslední neděle v říjnu. Test zapíše dvě potvrzené rezervace, každou na 10:00–11:00 pražského času: jednu v sobotu před dnem Z (letní čas) a jednu v pondělí po dni Z (zimní čas). Na oba dny nikdo jiný nemá rezervaci. Existuje služba na 60 minut. Majitelka je přihlášená.
- **Kroky:**
  1. Test zapíše obě rezervace a přečte z databáze, kdy začínají ve světovém čase (UTC).
  2. Test nastaví čas aplikace na 12:00 v pátek před dnem Z, to je ještě před přechodem.
  3. Test načte jako majitelka přehled soboty a přehled pondělí a přečte čas obou rezervací.
  4. Test nastaví čas aplikace na 12:00 v pondělí po dni Z, to je už po přechodu.
  5. Test znovu načte přehled soboty a přehled pondělí a přečte čas obou rezervací.
  6. Test znovu přečte z databáze, kdy obě rezervace začínají ve světovém čase.
- **Očekávaný výsledek:** Sobotní rezervace začíná v 08:00 světového času a pondělní v 09:00, v kroku 1 i v kroku 6. Hodnoty se po přechodu nezměnily. Přehled ukazuje obě rezervace v kroku 3 i v kroku 5 jako 10:00–11:00, každou v jejím původním dni.
- **Důkaz:** Databáze: začátky ve světovém čase před a po přechodu jsou stejné. Odpovědi serveru s přehledem soboty a pondělí před i po přechodu: čas 10:00–11:00.

## TC-05-70: Při pásmu prohlížeče New York se čas pořád ukáže pražský

- **AK:** TK-05/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Prohlížeč klienta i majitelky běží v pásmu New York. Server aplikace běží v jiném pásmu než Praha (sada ho spouští ve světovém čase). Test vezme zimní den Z jako v TC-05-61 (čtvrtek tři dny před nejbližší budoucí poslední nedělí v březnu, čas aplikace nastavený na 12:00 deset dní před tou nedělí). Den Z je otevřený 9:00–17:00 a nikdo na něj nemá rezervaci. Existuje služba na 60 minut.
- **Kroky:**
  1. Test ověří, že prohlížeč opravdu běží v pásmu New York.
  2. Klient otevře úvodní stránku, vybere „U nás“, službu a den Z a klikne na „Zobrazit volné časy“.
  3. Klient vybere čas 10:00, vyplní jméno a telefon a odešle rezervaci.
  4. Majitelka se přihlásí a otevře přehled dne Z.
  5. Majitelka otevře auditní log rezervace.
  6. Test přečte z databáze, kdy rezervace začíná ve světovém čase (UTC).
- **Očekávaný výsledek:** Potvrzení pro klienta ukazuje den Z a čas 10:00. V přehledu majitelky je řádek rezervace s časem 10:00–11:00. V auditním logu je u záznamu „Nová rezervace“ v řádku „začátek“ den Z a čas 10:00. Žádný z těchto časů se neposune o hodiny rozdílu mezi New Yorkem a Prahou. V databázi začíná rezervace v 09:00 světového času.
- **Důkaz:** Prohlížeč v pásmu New York (krok 1). Potvrzení pro klienta, přehled majitelky a řádek v auditním logu. Řádek rezervace v databázi: začátek 09:00 UTC.

## TC-05-71: Při serveru v pásmu New York se čas pořád ukáže pražský

- **AK:** TK-05/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Spolu se sadou běží druhý server aplikace v časovém pásmu New York: stejná aplikace, stejná testovací databáze, vlastní hodiny. Prohlížeč klienta i majitelky běží také v pásmu New York. Test vezme zimní den Z jako v TC-05-70 (čtvrtek tři dny před nejbližší budoucí poslední nedělí v březnu, čas druhého serveru nastavený na 12:00 deset dní před tou nedělí). Den Z je otevřený 9:00–17:00 a nikdo na něj nemá rezervaci. Existuje služba na 60 minut. Všechno v testu jde přes druhý server.
- **Kroky:**
  1. Test ověří, že druhý server opravdu běží v pásmu New York a že prohlížeč také.
  2. Klient otevře úvodní stránku druhého serveru, vybere „U nás“, službu a den Z a klikne na „Zobrazit volné časy“.
  3. Klient vybere čas 10:00, vyplní jméno a telefon a odešle rezervaci.
  4. Majitelka se na druhém serveru přihlásí a otevře přehled dne Z.
  5. Majitelka otevře auditní log rezervace.
  6. Test přečte z databáze, kdy rezervace začíná ve světovém čase (UTC).
- **Očekávaný výsledek:** Potvrzení pro klienta ukazuje den Z a čas 10:00. V přehledu majitelky je řádek rezervace s časem 10:00–11:00. V auditním logu je u záznamu „Nová rezervace“ v řádku „začátek“ den Z a čas 10:00 (AK8). Žádný z těchto časů se neposune o hodiny rozdílu mezi New Yorkem a Prahou. V databázi začíná rezervace v 09:00 světového času.
- **Důkaz:** Pásmo druhého serveru (krok 1) a pásmo prohlížeče. Potvrzení pro klienta, přehled majitelky a řádek v auditním logu. Řádek rezervace v databázi: začátek 09:00 UTC.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Čísla.** TK-05 sdílí číslo 05 s US-05 (TC-05-01 až 44). Tato dávka má TC-05-61 až 71, čísla 72 až 99 zůstávají volná.
- **Dny a hodiny.** Pomocník `clockChangeWeek('spring' | 'autumn')` v `support/clock-days.ts` vrací `change` (neděle změny času, ověřená), `clockAt` (12:00 pražského času deset dní před ní) a kontrolní den. Dny kolem změny se berou přes `daysAfter(change, n)`. Jaro: den Z z TC-05-61, 62 a 70 je `change − 3` (čtvrtek, zima), den T z TC-05-66 je `change + 4` (čtvrtek, léto), den J z TC-05-64 je `change`. Podzim: den L z TC-05-63 je `change − 3` (čtvrtek, léto), den T z TC-05-67 je `change + 4` (čtvrtek, zima), den Z z TC-05-65 je `change`. Hodiny serveru (`clockAt`) a termín jsou v TC-05-61 až 65 ve stejném období a v TC-05-66 a 67 v jiném (proto tam je termín čtyři dny po neděli změny, ne před ní).
- **Hodiny serveru.** `serverClock.set(clockAt)` před první akcí, která volá server, včetně výzvy ověření proti robotům (ta čte čas serveru, `docs/decisions.md`, Řízení času aplikace). Fixtura hodiny po testu vrátí. Je-li nejbližší změna času blíž než deset dní, hodiny se posunou do minulosti; stejné riziko má US-04 (`docs/test-cases/US-04-mrizka-zacatku.md`, Společné zásady, bod Úklid a limity), první běh ho ověří.
- **Příprava dnů a pravidel.** `prepareDays` (`support/clock-days.ts`): `requireEmptyDays`, výchozí pravidla, rozvrh dne 9:00–17:00. U TC-05-64 a 65 se přidá den s `closed: false` (neděle je ve výchozím rozvrhu zavřená). U TC-05-62 se rozvrh dne zapíše jako 00:00–24:00 přes `setWeekday` (PostgreSQL u typu `time` bere 24:00:00, viz `docs/test-cases/US-04-mrizka-zacatku.md`); fixtura `testSettings` ho po testu vrátí. Cizí data na použitých dnech znamenají `BLOKOVÁNO` (pravidlo z `requireEmptyDays`).
- **Klient.** Služba `testServices.create` (60 minut, jedinečný název), jméno `uniqueName` a telefon `uniquePhone`, jméno se zaregistruje (`testBookings.track`) před odesláním. Postup jako v TC-04-29 (`docs/test-cases/US-04-mrizka-zacatku.md`): `BookingOffer`, `BookingPage.submitAndWaitForReply`; test čeká na odpověď serverové akce tohoto odeslání (HTTP 200) a na potvrzení. Ověření proti robotům řeší skutečný widget.
- **Potvrzení klienta.** `data-testid="confirmation"`, dvojice „Termín“ ve výpisu (`booking-form.tsx:36-45`). Text vzniká ve `formatDateTime` (`app_src/src/app/format.ts:2-16`): den týdne, datum, čas. Přesný tvar zápisu specifikace nepředepisuje a nebyl spuštěním ověřen (mezery, pořadí částí), proto test celý text neporovnává: den ověří `czechDatePattern(day)` (`support/dates.ts`) a čas regulárním výrazem na jediný výskyt `\d{2}:\d{2}`, který se musí rovnat očekávanému (10:00, u TC-05-62 00:30). Tím test pozná i posun o hodinu.
- **Přehled majitelky.** `/sprava?pohled=den&den=<RRRR-MM-DD>`, řádek `booking-row` podle jedinečného jména; začíná `HH:MM–HH:MM` s půlčárkou (`admin-section.tsx:121`). Přihlášení jako v US-08 (`docs/test-cases/US-08-prihlaseni-majitelky.md`, fixtura `testOwner`, heslo z fixtury `ownerPassword`). Cizí řádky v přehledu test ignoruje.
- **Detail.** `/sprava/rezervace/<id>`, `data-testid="booking-detail"`, hodnota u „Termín“ je `formatDateTime`–`formatTime` (`detail-section.tsx:43`); `id` z databáze podle jména (`TestBookings.findByCustomerName`).
- **Databáze.** Očekávané hodnoty jsou z kritéria (zima 09:00, léto 08:00 světového času, `docs/user-stories/TK-05-ukladani-a-zobrazeni-casu.md`), ne z aplikace. Čtení `to_char(starts_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI')`: s výslovným pásmem nezávisí na pásmu spojení (PostgreSQL ukládá `timestamptz` ve světovém čase a `AT TIME ZONE` převádí; ověřeno v dokumentaci PostgreSQL přes Context7, 2026-12-12). `findByCustomerName` vrací jen pražský den a čas, čtení ve světovém čase přidá builder do `support/bookings.ts` (nebo použije `instantsOf`, milisekundy od roku 1970, a převede je v testu).
- **Úklid.** Rezervace podle jména (`testBookings`), služby, rozvrh, hodiny serveru a přihlášení majitelky vrací fixtury i při pádu. Záznamy v auditním logu se neuklízejí (stejně jako v jiných dávkách).
- **Co dělá aplikace (čteno v kódu, štítek `kód`).** Všechny časy se vypisují na serveru ve funkcích s pevným pásmem Europe/Prague (`format.ts`, `prague-time.ts`); v `app_src/src` není žádný výpis času v prohlížeči ani přes pásmo serveru. Čas ukládá `pragueToUtc` (`prague-time.ts:46`), do auditu jde `startsAt.toISOString()` (`modules/bookings/api.ts:209`) a výpis auditu ho převádí zpět `formatDateTime` (`audit-text.ts:24-26`). Sloupce časů jsou `timestamptz` (`modules/bookings/db/schema.ts:16-17`).

### TC-05-61

- Hodnoty: jaro, den Z = `change − 3`, `clockAt` jako v pomocníku, služba 60 minut. Kroky 3 a 4 jsou přímá načtení stránky s odpovědí HTTP 200 (jako ve Společných zásadách `docs/test-cases/US-09-prehled-rezervaci.md`). Databáze: začátek `YYYY-MM-DD 09:00` pro den Z.
- Přehled i detail se hledají podle jedinečného jména klienta; řádek musí být právě jeden.

### TC-05-62

- Čas 00:30 je v nabídce jen když má den Z rozvrh od 00:00; test před odesláním ověří, že seznam časů 00:30 obsahuje (jinak pád: pravidlo mřížky je v US-04, tady jde o ověření přípravy).
- Databáze: začátek `<Z − 1 den> 23:30`. Přehled předchozího dne (`daysAfter(Z, -1)`) řádek s tímto jménem nesmí obsahovat. Rozvrh dne předchozího se nemění.

### TC-05-63

- Podzim, den L = `change − 3` (čtvrtek, ještě letní čas), `clockAt` = 12:00 deset dní před nedělí. Databáze: `YYYY-MM-DD 08:00`.

### TC-05-64

- Jaro, den J = `change`; `prepareDays` s `closed: false` pro neděli. Databáze: 08:00. Mřížku (10:00 se nabízí) dokládá `docs/test-cases/US-04-mrizka-zacatku.md`, tady se jen vybírá.
- Neděli test otevřel jen pro sebe; po testu se vrátí zavřená (fixtura `testSettings`).

### TC-05-65

- Podzim, den Z = `change`. Databáze: 09:00 (10:00 pražského času po návratu hodin je zimní čas, o hodinu víc než světový čas).

### TC-05-66

- Hodiny `clockAt` (jaro, zima), den T = `change + 4` (léto). Databáze: 08:00. Kdyby aplikace použila posun z okamžiku vytvoření (zima) místo posunu termínu, uložila by 09:00 a ukázala 11:00; proto se u TC-05-66 kontroluje jak uložení, tak výpis.

### TC-05-67

- Hodiny `clockAt` (podzim, léto), den T = `change + 4` (zima). Databáze: 09:00. Chyba z posunu při vytvoření by dala 08:00 a výpis 09:00.

### TC-05-68

- Čas je jen z databáze a z hodin serveru, rezervace vznikají přímo v databázi (`testBookings.insertOccupying`, stav `confirmed`, místo `studio`, `from` 10:00, `to` 11:00); uložení aplikací dokládají TC-05-61 až 67, tady se zkoumá, co udělá přechod hodin. Dny: `change − 1` (sobota), `change + 1` (pondělí), oba přes `requireEmptyDays`.
- Hodiny před přechodem: `pragueInstant(daysAfter(change, -2).iso, '12:00')`; po přechodu: `pragueInstant(daysAfter(change, 1).iso, '12:00')`. Hodiny se nastavují před přihlášením majitelky; relace platí podle hodin databáze (US-08), takže posun hodin serveru ji neukončí.
- Vrstva API: po přihlášení v prohlížeči (fixtura `testOwner`) test posílá požadavky `GET /sprava?pohled=den&den=<den>` přes `context.request` s cookie majitelky, bez vykreslení stránky. Stav 200. Z těla (HTML) vyřadit značky a komentáře (React vkládá mezi sousední textové uzly `<!-- -->`; neověřeno spuštěním), pak v HTML najít řádek `data-testid="booking-row"`, který obsahuje jedinečné jméno, a čas číst jen z jeho textu (pořadí v řádku: čas, služba, místo, jméno, telefon, stav; `app_src/src/app/sprava/admin-section.tsx:120-122`); v něm najít `10:00–11:00`. Řádek najít podle jména, ne podle pozice.
- Databáze: `to_char(starts_at at time zone 'UTC', …)` ve dvou chvílích (krok 1 a krok 6) a porovnání se zapsanými hodnotami i mezi sebou; `id` obou řádků se mezi tím nemění.
- Pozor: po posunu hodin už rezervace v sobotu patří vůči hodinám serveru do minulosti, přehled minulých dnů ale ukazuje i je (`docs/test-cases/US-09-prehled-rezervaci.md`, TC-09-01).

### TC-05-69

- Totéž jako TC-05-68 s `clockChangeWeek('autumn')`. Očekávané hodnoty ve světovém čase: sobota 08:00, pondělí 09:00. Zimní návrat hodin v noci z neděle: pondělní 10:00 je už zimní čas.

### TC-05-70

- `test.use({ timezoneId: 'America/New_York' })` přepíše výchozí `timezoneId: 'Europe/Prague'` z `playwright.config.ts:75`; `timezoneId` je volba kontextu prohlížeče a jde ji nastavit i přes `test.use` (dokumentace Playwrightu přes Context7, 2026-12-12). Důkaz pásma v kroku 1: `page.evaluate(() => new Date().getTimezoneOffset())` musí být 300 nebo 240 (New York v zimě nebo v létě), ne −60 nebo −120; bez toho test nic nedokazuje (pád přípravy, ne `BLOKOVÁNO`).
- Server běží v UTC díky `TZ: 'UTC'` v `webServer.env` (`playwright.config.ts:93`, `docs/decisions.md`, 2026-12-12). Že to server opravdu dostal, je odvozeno ze stejné cesty jako `DATABASE_URL`, přímo pozorované není. Server v pásmu New York tento test nezkouší (TC-05-71).
- Auditní log: `/sprava/audit?rezervace=<id rezervace>`, řádek `audit-row`, akce „Nová rezervace“, řádek změny `začátek: <formatDateTime>` (`audit-text.ts:24-26`, popisek `cs.ts:333`). Čas rezervace číst jen z řádku změn „začátek: …“ ve sloupci změn (`audit-row`); sloupec „Kdy“ je okamžik zápisu a test ho nečte (`audit-section.tsx:167`, `:173-178`). Ověřit ho stejně jako u potvrzení: den přes `czechDatePattern`, čas přes jediný `\d{2}:\d{2}` v tom řádku.
- Prohlížeč testu je jeden kontext (klient i majitelka v něm po sobě); stačí, aby cookie majitelky vznikla až v kroku 4.
- Pozn.: v kódu není žádný výpis času v prohlížeči, takže test v prohlížeči New York v dnešní aplikaci hlavně hlídá, aby se takový výpis nepřidal.

### TC-05-71

- Druhý server přidala údržba soudců 2026-12-12 (commit 9b0e9d2; `docs/decisions.md`, oddíl „Doplněk soudců běhu hned po bráně“): druhý `next start` téhož buildu s `TZ=America/New_York` (`playwright.config.ts:94`), stejná databáze a hodnoty běhu, vlastní hodiny. Test jde postavit jako TC-05-70, jen s jinou adresou aplikace (volba `newYorkBaseURL`, `playwright.config.ts:81`) a jinou adresou hodin (volba `newYorkServerClockUrl`, `:82`). Volby jsou deklarované jen v konfiguraci (typ `RunJudgeOptions`); test je dostane až po deklaraci v `support/fixtures.ts` jako `['', { option: true, scope: 'worker' }]` (napíše builder).
- Důkaz pásma serveru v kroku 1: GET na adresu hodin druhého serveru vrací i `timeZone` procesu; musí být `America/New_York` (bez toho test nic nedokazuje: pád přípravy, ne `BLOKOVÁNO`). Pásmo prohlížeče jako v TC-05-70 (`timezoneId: 'America/New_York'`, `getTimezoneOffset()` 300 nebo 240).
- Hodiny nastavuje test jen na druhém serveru a po testu je vrátí. Jeho hodiny jsou oddělené od hodin hlavního serveru, takže test nepřepne čas ostatním testům. Ve čtvrtek Z je New York už na letním čase (od druhé neděle v březnu, UTC−4), Praha ještě na zimním (UTC+1); rozdíl pásem tak není „celé hodiny jako vždy“, ale to na očekávání nic nemění: aplikace má ukazovat pražský čas.
- Přihlášení majitelky jde přes druhý server; cookie přihlášení platí pro hostitele bez ohledu na port, takže se test nesmí spoléhat na to, že přihlášení „není“ (začne s novým kontextem prohlížeče).
