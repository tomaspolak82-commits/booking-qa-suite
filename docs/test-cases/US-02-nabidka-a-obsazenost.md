# Test casy: Nabídka volných časů a obsazenost

Story: US-02

## Rozsah

- US-02/AK1
- US-02/AK2
- US-02/AK3
- US-02/AK4
- US-02/AK5
- US-02/AK6
- US-02/AK7
- US-02/AK8

## Odloženo

- US-02/AK9: dávka 2 `docs/test-cases/US-02-pracovni-doba-a-soukromi.md` (soukromí cizích rezervací), píše se souběžně jiným analytikem
- US-02/AK10: dávka 2 `docs/test-cases/US-02-pracovni-doba-a-soukromi.md` (prázdný den), píše se souběžně jiným analytikem
- US-02/AK11: dávka 2 `docs/test-cases/US-02-pracovni-doba-a-soukromi.md` (soukromí cizích rezervací v hlášce), píše se souběžně jiným analytikem
- US-02/AK12: dávka 2 `docs/test-cases/US-02-pracovni-doba-a-soukromi.md` (pracovní doba), píše se souběžně jiným analytikem
- US-02/AK13: dávka 2 `docs/test-cases/US-02-pracovni-doba-a-soukromi.md` (pracovní doba), píše se souběžně jiným analytikem
- US-02/AK14: dávka 2 `docs/test-cases/US-02-pracovni-doba-a-soukromi.md` (zavřený den), píše se souběžně jiným analytikem
- US-02/AK15: dávka 2 `docs/test-cases/US-02-pracovni-doba-a-soukromi.md` (služba delší než pracovní doba, celodenní blokace), píše se souběžně jiným analytikem
- US-02/AK16: dávka 2 `docs/test-cases/US-02-pracovni-doba-a-soukromi.md` (den, na který se rezervovat nedá), píše se souběžně jiným analytikem

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich.

- **Den D.** Den D je první den od pozítří, který je podle výchozího rozvrhu otevřený (pondělí až pátek 9:00–17:00, `app_src/migrations/0004_settings.sql`). Pozítří proto, že zítřek se po 18:00 zavírá; tato dávka uzávěrku netestuje (patří US-03), hodiny serveru se tu neřídí a stačí skutečný čas. V den přechodu času (neděle) otevřeno není, takže D není den se změnou času. Den D2 je následující otevřený den po D.
- **Nastavení.** Test před začátkem zapíše do tabulky `booking_rules` výchozí hodnoty (interval začátků 30 minut, pauza na přesun 30, pauza u nás 0, uzávěrka 18, nejzazší termín 90 dní) a po sobě vrátí původní hodnoty i při pádu. Pauza „u nás“ (`home_pause_minutes`) je 0 už ve výchozím stavu (migrace 0004); AK7 na ní stojí, proto ji test nastaví výslovně. Rozvrh dne D (9:00–17:00) test také ověří a při rozdílu je výsledek `BLOKOVÁNO`, ne tichá úprava.
- **Služby.** Každý test si vytvoří vlastní aktivní službu s jedinečným jménem. Pokud není uvedeno jinak, má délku 60 minut a cena je libovolná platná. Služba A = 60 minut, služba B = 90 minut.
- **Cizí rezervace a blokace.** Test je zapisuje přímo do databáze jako předpoklad (ne chování pod testem): rezervace do tabulky `bookings` s jedinečným jménem a telefonem klienta, stavem `pending` nebo `confirmed` (zrušení: `status = 'cancelled'` a `cancelled_by = 'owner'`, jinak tabulku odmítne kontrola `bookings_cancelled_by_with_status`), blokace do tabulky `blocks`. Zrušení a blokace se nepřipravují přes administraci majitelky (ta patří US-10 a US-13). Konec rezervace zapsané testem určuje test sám (u AK7 na minutu přesně), délka služby v jejím snímku se s ním nemusí shodovat; aplikace při výpočtu čte jen začátek a konec. Jména se zaregistrují k úklidu před zápisem, blokace i rezervace se po testu smažou.
- **Místo.** Pokud není uvedeno jinak, vybírá klient místo „U nás“ a všechny cizí rezervace jsou u nás (`location = 'studio'`). Cizí rezervace „u klienta“ potřebuje v databázi adresu o 5 až 200 znacích.
- **Nabídka časů.** Aplikace nabízí volné časy jako volby se začátkem v pravidelné mřížce (přepínač `radio` s popiskem času, například „10:00“, ve skupině „Čas“). Test porovnává celý seznam nabízených časů s očekávaným seznamem, který je v každém test casu napsaný z pravidel (mřížka po 30 minutách od 9:00, celá služba do 17:00, bez překryvu), ne opsaný z aplikace. Seznam se čte po načtení stránky s nabídkou; test nečeká na čas, ale na to, že formulář je vykreslený.
- **Odeslání.** Klient vyplní jméno (jedinečné, zaregistrované k úklidu) a telefon (jedinečný, ve tvaru `NNN NNN NNN`) a odešle formulář; ALTCHA řeší skutečný widget, klient posílá vlastní adresu v hlavičce `x-forwarded-for`.
- **Čas měl klient otevřený z doby, kdy byl volný (zastaralá nabídka).** Klient otevře nabídku, vybere čas T, a teprve potom test do databáze zapíše obsazení tohoto času. Server tak dostane čas, který byl při zobrazení formuláře volný a už není.
- **Podvržený čas.** Test do skupiny časů ve formuláři doplní přepínač s hodnotou T, který aplikace nenabídla, a vybere ho. Mění se jen stránka v prohlížeči testu, ne aplikace; stejný druh zásahu jako v TC-05-03. Server dostane čas, který klient nikdy neviděl nabízený.
- **Co dokazuje odmítnutí.** Dvě věci dohromady: prvek s rolí `alert` ve formuláři s hláškou obsazeného času (`SLOT_TAKEN`; pro pauzu mezi masážemi a pro blokaci vrací aplikace tentýž kód, `app_src/src/modules/bookings/domain/availability.ts:113-133`; text je v `data/` a pochází z `app_src/src/texts/cs.ts:440`, štítek `kód`: specifikace znění nepředepisuje) a databáze, ve které není žádná rezervace s jedinečným jménem klienta. Samotná hláška nestačí (mohla by mít jinou příčinu), samotná databáze také ne. Proto má každé odmítnutí v témže test casu protějšek, který projde a uloží se (volný čas téhož dne): ostatní údaje jsou tedy platné a příčinou odmítnutí je jen zkoušený čas.
- **Co dokazuje přijetí.** Řádek v tabulce `bookings` s jedinečným jménem klienta, stavem `pending` a začátkem ve zvoleném čase (pražský čas), ne hláška „Děkujeme, rezervaci jsme přijali“.
- **Dvě cesty obsazenosti.** AK2 až AK4 vyžadují, aby se čas nenabídl (stránka) a aby odeslání na něj neprošlo (server). Proto má každé z nich dva test casy: první čte nabídku, druhý odesílá na obsazený čas jak se zastaralou nabídkou, tak s podvrženým časem. Kontrolu čehokoli na serveru dělá jeden kód pro nabídku i pro odeslání (`availability.ts:5-6`, `checkStart`); odeslání při uložení běží pod zámkem zápisů (`app_src/src/modules/bookings/api.ts:167`) a tabulka navíc nepřipustí překryv dvou nezrušených rezervací (`bookings_no_overlap`, migrace 0005); tuto vrstvu dokládá US-06, ne tato dávka.

## TC-02-01: Nabídka ukáže jen volné časy zvolené služby a zvoleného dne

- **AK:** US-02/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** služba A (60 minut) a služba B (90 minut); cizí rezervace ve stavu `pending` u nás v den D od 11:00 do 12:00; v den D2 žádná rezervace ani blokace. Rozvrh obou dnů 9:00–17:00, interval 30 minut, pauza u nás 0.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Klient zvolí službu B (stejné místo a den D) a klikne na „Zobrazit volné časy“.
  4. Test přečte seznam nabízených časů.
  5. Klient zvolí službu A a den D2 a klikne na „Zobrazit volné časy“.
  6. Test přečte seznam nabízených časů.
- **Očekávaný výsledek:** Pro službu A ve dni D se nabídne právě 09:00, 09:30, 10:00, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (10:30, 11:00 a 11:30 se překrývají s cizí rezervací, 16:30 a později služba nestihne do 17:00, nic není před 9:00). Pro službu B ve dni D právě 09:00, 09:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30 (10:00 a později až do 11:30 se překrývají, 16:00 a později služba nestihne). Seznam se liší podle služby (AK1: časy „pro tuto službu“). Ve dni D2 je u služby A nabídnuto všech 15 časů od 09:00 do 16:00: obsazenost dne D se do jiného dne nepřenáší. Obsazené ani nedostupné časy v seznamu nejsou.
- **Důkaz:** seznam voleb ve skupině „Čas“ na stránce se přesně rovná očekávanému seznamu (stejné časy, stejné pořadí, žádný navíc) ve všech třech krocích; seznam kroku 2 neobsahuje žádný z časů 10:30, 11:00, 11:30, 16:30, 17:00

## TC-02-02: Čekající rezervace svůj čas klientům nenabídne

- **AK:** US-02/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** služba A; v den D cizí rezervace ve stavu `pending` u nás od 10:00 do 11:00; žádná jiná rezervace ani blokace v den D.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
- **Očekávaný výsledek:** Nabídne se právě 09:00, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00. Časy 09:30, 10:00 a 10:30 chybí, protože se překrývají s čekající rezervací (09:00 a 11:00 s ní jen sousedí a při pauze 0 projdou).
- **Důkaz:** seznam voleb ve skupině „Čas“ se přesně rovná očekávanému seznamu; v tabulce `bookings` je stav cizí rezervace stále `pending` (čas obsadila čekající rezervace, ne jiný důvod)

## TC-02-03: Odeslání na čas čekající rezervace neprojde, ani s nabídkou otevřenou před obsazením, ani s podvrženým časem

- **AK:** US-02/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; v den D zatím žádná rezervace ani blokace; jedinečné jméno a telefon klienta pro každé odeslání.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D, klikne na „Zobrazit volné časy“ a vybere čas 10:00 (je v nabídce, je volný).
  2. Test zapíše do databáze cizí rezervaci ve stavu `pending` u nás v den D od 10:00 do 11:00.
  3. Klient vyplní jméno a telefon a klikne na „Odeslat rezervaci“.
  4. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  5. Klient klikne na „Zobrazit volné časy“ znovu (nová nabídka téhož dne) a test ověří, že čas 10:00 v nabídce není.
  6. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  7. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  8. Klient vybere čas 11:00 (volný, sousedí s cizí rezervací), vyplní jméno a telefon a odešle formulář.
  9. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání v krocích 3 a 6 neprojde: formulář ukáže hlášku obsazeného času a nic se neuloží (AK2: „odeslání na tento čas neprojde“). Odeslání v kroku 8 projde a rezervace se uloží ve stavu `pending` na 11:00.
- **Důkaz:** po kroku 3 a po kroku 6 prvek s rolí `alert` s textem `SLOT_TAKEN`, potvrzení (`data-testid="confirmation"`) na stránce není a v tabulce `bookings` není žádný řádek s jménem klienta z toho odeslání; v tabulce `bookings` je stále jediná rezervace na 10:00 (cizí, `pending`); po kroku 8 řádek s jménem klienta, `status = 'pending'`, začátek 11:00 v pražském čase

## TC-02-04: Potvrzená rezervace svůj čas nenabídne stejně jako čekající

- **AK:** US-02/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** jako TC-02-02, jen cizí rezervace v den D od 10:00 do 11:00 je ve stavu `confirmed`.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
- **Očekávaný výsledek:** Seznam je stejný jako v TC-02-02: 09:00, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00. Časy 09:30, 10:00 a 10:30 chybí (AK3: potvrzená rezervace obsadí čas stejně jako čekající).
- **Důkaz:** seznam voleb ve skupině „Čas“ se přesně rovná očekávanému seznamu; v tabulce `bookings` je stav cizí rezervace `confirmed`

## TC-02-05: Odeslání na čas potvrzené rezervace neprojde, ani s nabídkou otevřenou před obsazením, ani s podvrženým časem

- **AK:** US-02/AK3
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-02-03, jen cizí rezervace zapsaná v kroku 2 je ve stavu `confirmed`.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D, klikne na „Zobrazit volné časy“ a vybere čas 10:00 (je v nabídce, je volný).
  2. Test zapíše do databáze cizí rezervaci ve stavu `confirmed` u nás v den D od 10:00 do 11:00.
  3. Klient vyplní jméno a telefon a klikne na „Odeslat rezervaci“.
  4. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  5. Klient klikne na „Zobrazit volné časy“ znovu a test ověří, že čas 10:00 v nabídce není.
  6. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  7. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  8. Klient vybere čas 11:00 (volný), vyplní jméno a telefon a odešle formulář.
  9. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání v krocích 3 a 6 neprojde a nic se neuloží (AK3: odeslání na čas potvrzené rezervace neprojde). Odeslání v kroku 8 projde a uloží se na 11:00.
- **Důkaz:** jako v TC-02-03: po krocích 3 a 6 prvek s rolí `alert` s textem `SLOT_TAKEN`, žádné potvrzení, žádný řádek s jménem klienta; na 10:00 je jen cizí rezervace (`confirmed`); po kroku 8 řádek s jménem klienta, `status = 'pending'`, začátek 11:00

## TC-02-06: Blokovaný úsek dne se nenabídne a časy těsně před a za ním ano

- **AK:** US-02/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** služba A; v den D blokace od 12:00 do 13:00 zapsaná přímo do tabulky `blocks`; žádná rezervace v den D.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
- **Očekávaný výsledek:** Nabídne se právě 09:00, 09:30, 10:00, 10:30, 11:00, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00. Časy 11:30, 12:00 a 12:30 chybí, protože masáž by zasáhla do blokace. Čas 11:00 (končí přesně v 12:00) a 13:00 (začíná přesně v 13:00) se nabízejí: kolem blokace se pauza nevyžaduje (R-02/AK7).
- **Důkaz:** seznam voleb ve skupině „Čas“ se přesně rovná očekávanému seznamu; v tabulce `blocks` je jediná blokace dne D (12:00–13:00)

## TC-02-07: Odeslání na blokovaný čas neprojde, ani s nabídkou otevřenou před blokací, ani s podvrženým časem

- **AK:** US-02/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; v den D zatím žádná rezervace ani blokace; jedinečné jméno a telefon klienta pro každé odeslání.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D, klikne na „Zobrazit volné časy“ a vybere čas 12:00 (je v nabídce, je volný).
  2. Test zapíše do databáze blokaci v den D od 12:00 do 13:00.
  3. Klient vyplní jméno a telefon a klikne na „Odeslat rezervaci“.
  4. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  5. Klient klikne na „Zobrazit volné časy“ znovu a test ověří, že čas 12:00 v nabídce není.
  6. Test do skupiny časů doplní přepínač s hodnotou 12:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  7. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
  8. Klient vybere čas 13:00 (volný, těsně za blokací), vyplní jméno a telefon a odešle formulář.
  9. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání v krocích 3 a 6 neprojde a nic se neuloží (AK4: odeslání na blokovaný čas neprojde). Odeslání v kroku 8 projde a uloží se na 13:00.
- **Důkaz:** po krocích 3 a 6 prvek s rolí `alert` s textem `SLOT_TAKEN`, žádné potvrzení, žádný řádek s jménem klienta; po kroku 8 řádek s jménem klienta, `status = 'pending'`, začátek 13:00 v pražském čase

## TC-02-08: Krátká blokace uprostřed masáže vyřadí všechny časy, do kterých zasahuje

- **AK:** US-02/AK4
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** služba A; v den D blokace od 12:10 do 12:20 (neleží v mřížce začátků ani nekončí na jejím okraji) zapsaná přímo do tabulky `blocks`; žádná rezervace v den D.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
- **Očekávaný výsledek:** Nabídne se právě 09:00, 09:30, 10:00, 10:30, 11:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00. Chybí 11:30 (11:30–12:30 obsahuje 12:10–12:20) a 12:00 (12:00–13:00 ho obsahuje). Čas 11:00 končí v 12:00 před blokací a čas 12:30 začíná po ní, oba se nabízejí.
- **Důkaz:** seznam voleb ve skupině „Čas“ se přesně rovná očekávanému seznamu

## TC-02-09: Po zrušení čekající i potvrzené rezervace se jejich časy znovu nabízejí a projdou odesláním

- **AK:** US-02/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; v den D cizí rezervace u nás: čekající od 10:00 do 11:00 a potvrzená od 14:00 do 15:00; žádná blokace. Zrušení připraví test v databázi (ne administrací majitelky).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů (stav před zrušením).
  3. Test v databázi zruší obě rezervace (`status = 'cancelled'`, `cancelled_by = 'owner'`).
  4. Klient klikne na „Zobrazit volné časy“ znovu a test přečte seznam nabízených časů.
  5. Klient vybere čas 10:00, vyplní jméno a telefon a odešle formulář.
  6. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Před zrušením chybí 09:30, 10:00, 10:30 a 13:30, 14:00, 14:30. Po zrušení je nabídnuto všech 15 časů od 09:00 do 16:00 (AK5: čas se znovu nabízí, nic jiného ho neblokuje). Odeslání na 10:00 projde a rezervace se uloží ve stavu `pending`.
- **Důkaz:** seznam v kroku 2 se přesně rovná 09:00, 11:00, 11:30, 12:00, 12:30, 13:00, 15:00, 15:30, 16:00; seznam v kroku 4 má všech 15 časů; v tabulce `bookings` jsou obě zrušené rezervace stále s `status = 'cancelled'` (zrušení rezervaci nesmazalo) a rezervace klienta na 10:00 má `status = 'pending'` (počet řádků s jeho jménem = 1)

## TC-02-10: Zrušená rezervace pod blokací čas neuvolní, uvolní jen to, co blokace nekryje

- **AK:** US-02/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; v den D blokace od 12:00 do 13:00 a cizí rezervace u nás ve stavu `pending` od 12:30 do 13:30, která leží zčásti pod blokací a zčásti za ní. Zrušení připraví test v databázi.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů (stav před zrušením).
  3. Test v databázi zruší cizí rezervaci (`status = 'cancelled'`, `cancelled_by = 'owner'`), blokaci nechá.
  4. Klient klikne na „Zobrazit volné časy“ znovu a test přečte seznam nabízených časů.
  5. Test do skupiny časů doplní přepínač s hodnotou 12:30 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  6. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Před zrušením chybí 11:30, 12:00, 12:30 a 13:00 (blokace a rezervace). Po zrušení zůstanou nedostupné 11:30, 12:00 a 12:30, protože je dál blokuje blokace (AK6), a znovu se nabízí 13:00 (už ho neblokuje nic). Odeslání na 12:30 s podvrženým časem neprojde.
- **Důkaz:** seznam v kroku 2 neobsahuje 11:30, 12:00, 12:30, 13:00 a obsahuje 11:00 a 13:30; seznam v kroku 4 neobsahuje 11:30, 12:00, 12:30 a obsahuje 11:00, 13:00, 13:30 (ostatní časy dne se nemění); po kroku 5 prvek s rolí `alert` s textem `SLOT_TAKEN`, žádné potvrzení a v tabulce `bookings` žádný řádek s jménem klienta; blokace v tabulce `blocks` dál existuje a cizí rezervace má `status = 'cancelled'`

## TC-02-11: Rezervace končící v 10:00 a další začínající v 10:00 se nepřekrývají a projdou obě

- **AK:** US-02/AK7
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza u nás 0 (`booking_rules.home_pause_minutes = 0`, nastaví test); v den D sousední cizí rezervace u nás ve stavu `pending` od 09:00 do přesně 10:00 zapsaná přímo do tabulky `bookings`. Nový začátek 10:00 leží v mřížce začátků.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Klient vybere čas 10:00, vyplní jméno a telefon a odešle formulář.
  4. Test počká na výsledek odeslání a načte z databáze rezervace dne D podle jména klienta a podle cizího jména.
- **Očekávaný výsledek:** Čas 10:00 se nabízí (rezervace končící v 10:00 a ta začínající v 10:00 se nepřekrývají). Nabídne se právě 10:00, 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00; 09:00 a 09:30 chybí (překrývají se s první rezervací). Odeslání projde a uloží se rezervace 10:00–11:00 vedle původní.
- **Důkaz:** seznam voleb ve skupině „Čas“ se přesně rovná očekávanému seznamu; v tabulce `bookings` řádek s jménem klienta: `status = 'pending'`, začátek 10:00 a konec 11:00 v pražském čase, a řádek cizí rezervace nezměněný (09:00–10:00); obě rezervace dne D jsou nezrušené (počet nezrušených řádků dne D z tohoto testu = 2)

## TC-02-12: Překryv o jednu minutu odeslání nepustí, o minutu později už ano

- **AK:** US-02/AK7
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-02-11, ale sousední cizí rezervace u nás ve stavu `pending` je od 09:00 do 10:01 (konec o jednu minutu později, jinak totéž; ostatní údaje i nový začátek 10:00 beze změny). Konec 10:01 zapíše test přímo do databáze; tabulka `bookings` ho připouští.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Test do skupiny časů doplní přepínač s hodnotou 10:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  4. Test počká na výsledek odeslání a načte z databáze rezervace dne D podle jména klienta.
  5. Klient vybere čas 10:30 (první volný čas za sousední rezervací), vyplní jméno a telefon a odešle formulář.
  6. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Čas 10:00 se nenabízí a odeslání na něj neprojde, protože se rezervace překrývají o jednu minutu (AK7). Nabídne se právě 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00. Odeslání na 10:30 projde a uloží se.
- **Důkaz:** seznam v kroku 2 se rovná očekávanému seznamu a neobsahuje 10:00; po kroku 3 prvek s rolí `alert` s textem `SLOT_TAKEN`, žádné potvrzení a v tabulce `bookings` žádný řádek s jménem klienta z kroku 3; po kroku 5 řádek s jménem klienta, `status = 'pending'`, začátek 10:30 v pražském čase

## TC-02-13: Zrušená rezervace neobsazuje ani pauzu před sebou a za sebou

- **AK:** US-02/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 30 minut (`booking_rules.travel_pause_minutes = 30`, nastaví test); klient volí místo „U nás“; v den D cizí rezervace ve stavu `pending` u klienta (`location = 'client_home'`, s platnou adresou) od 12:00 do 13:00. Protože je aspoň jedna z masáží u klienta, platí mezi nimi pauza na přesun (R-02). Zrušení připraví test v databázi.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů (stav před zrušením).
  3. Test v databázi zruší cizí rezervaci (`status = 'cancelled'`, `cancelled_by = 'owner'`).
  4. Klient klikne na „Zobrazit volné časy“ znovu a test přečte seznam nabízených časů.
  5. Klient vybere čas 13:00, vyplní jméno a telefon a odešle formulář.
  6. Test počká na výsledek odeslání a načte z databáze rezervace podle jména klienta.
- **Očekávaný výsledek:** Před zrušením chybí 11:00 a 13:00 (jen kvůli pauze před a za rezervací) a 11:30, 12:00, 12:30 (překryv); 10:30 a 13:30 se nabízejí, protože od rezervace jsou odděleny právě 30 minutami. Po zrušení se nabízí všech 15 časů od 09:00 do 16:00, tedy i 11:00 a 13:00, které blokovala pauza zrušené rezervace (AK8). Odeslání na 13:00 projde a uloží se.
- **Důkaz:** seznam v kroku 2 se rovná 09:00, 09:30, 10:00, 10:30, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (11:00 až 13:00 chybí); seznam v kroku 4 má všech 15 časů; v tabulce `bookings` je cizí rezervace stále `cancelled` a rezervace klienta má `status = 'pending'`, začátek 13:00 v pražském čase
