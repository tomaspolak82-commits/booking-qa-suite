# Test casy: Ruční zápis nové rezervace majitelkou

Story: US-12

## Rozsah

- US-12/AK1
- US-12/AK2
- US-12/AK3
- US-12/AK4
- US-12/AK5
- US-12/AK6
- US-12/AK21
- US-12/AK23

## Odloženo

- US-12/AK7: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK8: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK9: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK10: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK11: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK12: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK13: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK14: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK15: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK16: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK17: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK18: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK19: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK20: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK22: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK24: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK25: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK26: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK27: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK28: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK29: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK30: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK31: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK32: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK33: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK34: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md`
- US-12/AK35: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`

## Otázky pro zadavatele

Žádné.

## TC-12-01: Ruční zápis u klienta se všemi poli se uloží rovnou jako potvrzená, s auditem a bez ALTCHA

- **AK:** US-12/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje služba A (60 minut, 800 Kč). Den D je první otevřený den od pozítří. V čase zápisu není žádná jiná rezervace. Žádné pravidlo se neporuší.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“ z navigace správy.
  2. Majitelka vyplní službu A, místo „u klienta“, den D, čas 10:00, jméno, telefon, adresu `QA Ulice 12, Praha` a poznámku.
  3. Majitelka klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Formulář nemá žádné ověření „Nejsem robot“. Rezervace se uloží rovnou jako potvrzená, bez upozornění. Majitelka skončí na detailu rezervace, který ukazuje stav „potvrzená“, zapsáno „majitelkou“, místo „u klienta“, adresu a poznámku. V auditu je záznam, že rezervaci vytvořila majitelka; záznam neobsahuje jméno, telefon, adresu ani poznámku klienta.
- **Důkaz:** Databáze: jedna potvrzená rezervace od majitelky na den D 10:00 až 11:00 se zadanými údaji a se službou A, jeden auditní záznam o vzniku rezervace od majitelky, jehož obsah po změně je přesně stav, zdroj, služba, začátek, místo a karta klienta (bez osobních údajů). Pohled majitelky: detail rezervace. Počet záznamů o ověření ALTCHA a o odeslaných rezervacích adresy se nezměnil.

## TC-12-02: Zápis u nás bez poznámky v 9:00 se uloží rovnou, s délkou a cenou zvolené služby

- **AK:** US-12/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje služba B (90 minut, 1 200 Kč). Den D je první otevřený den od pozítří. Žádné pravidlo se neporuší (9:00 je přesně otevření).
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“.
  2. Majitelka vyplní službu B, místo „u nás“, den D, čas 09:00, jméno a telefon. Adresu a poznámku nechá prázdné.
  3. Majitelka klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Rezervace se uloží rovnou jako potvrzená, bez upozornění, od 9:00 do 10:30 (podle délky služby B). Cena a délka jsou ze služby B. Adresa a poznámka zůstanou prázdné.
- **Důkaz:** Databáze: potvrzená rezervace od majitelky, 9:00 až 10:30, název služby B, 90 minut, 1 200 Kč, místo „u nás“, bez adresy a bez poznámky, jeden auditní záznam o vzniku. Pohled majitelky: detail bez řádků „Adresa“ a „Poznámka“.

## TC-12-03: Poslední možný začátek (konec přesně v 17:00) se uloží rovnou, bez upozornění

- **AK:** US-12/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A (60 minut). Pracovní doba dne D je 9:00 až 17:00.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“.
  2. Majitelka vyplní službu A, místo „u nás“, den D, čas 16:00, jméno a telefon.
  3. Majitelka klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Rezervace končící přesně v čase zavření žádné pravidlo neporušuje. Uloží se rovnou, bez upozornění.
- **Důkaz:** Databáze: potvrzená rezervace od majitelky na den D 16:00 až 17:00. Pohled majitelky: detail rezervace, žádné upozornění.

## TC-12-04: Telefon o osmi číslicích: rezervace se neuloží a formulář zůstane vyplněný

- **AK:** US-12/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u nás“, čas 10:00. Telefon `77712345` (8 číslic), ostatní pole jsou platná.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“.
  2. Majitelka vyplní formulář s telefonem `77712345`.
  3. Majitelka klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Rezervace se neuloží. Majitelka dostane hlášku „Telefon napište jako 9 číslic, například 777 123 456, případně s +420 na začátku.“ a ve formuláři zůstanou hodnoty, které zadala. Stránka zůstane na formuláři.
- **Důkaz:** Pohled majitelky: hláška „Telefon napište jako 9 číslic, například 777 123 456, případně s +420 na začátku.“, vyplněné jméno a telefon. Databáze: žádná rezervace s tímto jménem, žádná karta klienta, počet záznamů o vzniku rezervace se nezměnil.

## TC-12-05: U klienta s prázdnou adresou: rezervace se neuloží

- **AK:** US-12/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u klienta“, čas 10:00, platné jméno a telefon, adresa prázdná.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“.
  2. Majitelka vyplní formulář s místem „u klienta“ a prázdnou adresou.
  3. Majitelka klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Rezervace se neuloží a majitelka dostane hlášku „U masáže u klienta vyplňte adresu (ulice, číslo domu, obec).“
- **Důkaz:** Pohled majitelky: hláška „U masáže u klienta vyplňte adresu (ulice, číslo domu, obec).“ Databáze: žádná rezervace s tímto jménem, žádná karta klienta, počet záznamů o vzniku rezervace se nezměnil.

## TC-12-06: Neplatné telefony se neuloží, platný telefon se uloží v jednom tvaru

- **AK:** US-12/AK2, US-12/AK3
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u nás“, čas 10:00. Neplatné telefony: `77712345` (8 číslic), `7771234567` (10 číslic), `00420777123456` (předvolba 00420), `+421777123456` (předvolba +421), `077123456` (první číslice 0), `777 12A 456` (písmeno).
- **Kroky:**
  1. Majitelka vyplní platný formulář a klikne na „Zapsat rezervaci“. Požadavek se do aplikace neodešle, jen se zachytí.
  2. Test pošle kopii požadavku s prvním neplatným telefonem.
  3. Test zopakuje krok 2 pro dalších pět telefonů.
  4. Test pošle kopii s platným telefonem zapsaným jako `+420` a devět číslic bez mezer.
- **Očekávaný výsledek:** Žádný z šesti neplatných telefonů se neuloží (stejná kontrola jako u klienta). Platný telefon se uloží a v databázi je ve tvaru `NNN NNN NNN`.
- **Důkaz:** Odpověď na každou neplatnou kopii: odmítnutí kvůli telefonu. Databáze: po každé neplatné kopii žádná rezervace s jejím jménem, žádná karta klienta; po platné kopii jedna rezervace s telefonem ve tvaru `NNN NNN NNN`.

## TC-12-07: Adresa u klienta: prázdná, jen z mezer, o 4 znacích a o 201 znacích se neuloží; po ořezání mezer o 5 znacích se uloží

- **AK:** US-12/AK2, US-12/AK4
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u klienta“, čas 10:00, platné jméno a telefon. Neplatné adresy: prázdná, osm mezer, `Dom1`, `  Dom1  `, text o 201 znacích. Kontrolní adresa: `  Dom 1  `.
- **Kroky:**
  1. Majitelka vyplní platný formulář u klienta a klikne na „Zapsat rezervaci“. Požadavek se do aplikace neodešle, jen se zachytí.
  2. Test pošle kopii s prázdnou adresou.
  3. Test zopakuje krok 2 pro osm mezer, `Dom1`, `  Dom1  ` a 201 znaků.
  4. Test pošle kopii s adresou `  Dom 1  `.
- **Očekávaný výsledek:** Žádná z pěti neplatných adres se neuloží. Adresa, která má po ořezání mezer 5 znaků, se uloží bez okrajových mezer. O odmítnutí tedy rozhodla délka po ořezání.
- **Důkaz:** Odpověď na každou neplatnou kopii: odmítnutí kvůli adrese. Databáze: po každé neplatné kopii žádná rezervace s jejím jménem, žádná karta klienta; po kontrolní kopii jedna rezervace s adresou `Dom 1`.

## TC-12-08: Adresa o 200 znacích se uloží celá

- **AK:** US-12/AK4
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u klienta“, čas 10:00, platné jméno a telefon. Adresa má přesně 200 znaků.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“.
  2. Majitelka vyplní formulář s adresou o 200 znacích.
  3. Majitelka klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Rezervace se uloží a adresa je celá, beze změny.
- **Důkaz:** Databáze: adresa má 200 znaků a rovná se zadané adrese. Pohled majitelky: detail ukazuje adresu.

## TC-12-09: U nás se adresa nekontroluje a neukládá, ani když je napsaná krátká nebo příliš dlouhá

- **AK:** US-12/AK4
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u nás“. Dvě rezervace v různých časech (10:00 a 12:00), každá s jiným jménem a telefonem.
- **Kroky:**
  1. Majitelka vyplní platný formulář „u nás“ a klikne na „Zapsat rezervaci“. Požadavek se do aplikace neodešle, jen se zachytí.
  2. Test pošle kopii s adresou `Dom1` a časem 10:00.
  3. Test pošle kopii s adresou o 201 znacích a časem 12:00.
- **Očekávaný výsledek:** U místa „u nás“ se adresa nekontroluje: obě rezervace se uloží a adresa se neuloží.
- **Důkaz:** Obě odpovědi bez chyby. Databáze: dvě rezervace „u nás“ bez adresy.

## TC-12-10: Čas mimo krok 5 minut se neuloží; čas na kroku 5 minut mimo mřížku jen upozorní

- **AK:** US-12/AK5
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u nás“, platné jméno a telefon. Neplatné časy: `09:01`, `09:03`, `09:04`, `09:06`, `09:59`, `9:03`, `24:00`. Kontrolní čas: `09:05`.
- **Kroky:**
  1. Majitelka vyplní platný formulář a klikne na „Zapsat rezervaci“. Požadavek se do aplikace neodešle, jen se zachytí.
  2. Test pošle kopii s časem `09:03`.
  3. Test zopakuje krok 2 pro zbylých šest časů.
  4. Test pošle kopii s časem `09:05`.
- **Očekávaný výsledek:** Rezervace s časem mimo 5minutový krok se neuloží. Čas `09:05` krok splňuje, takže ho aplikace nezamítne jako neplatný: jen upozorní, že leží mimo mřížku, a nic neuloží (to je AK7, tady jen kontrola hranice kroku).
- **Důkaz:** Odpověď na sedm neplatných kopií: odmítnutí kvůli neplatným údajům. Odpověď na kopii s `09:05`: upozornění na mřížku. Databáze: po žádné kopii není rezervace ani karta klienta.

## TC-12-11: Prohlížeč nepustí čas 9:03 do odeslání

- **AK:** US-12/AK5
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u nás“, platné jméno a telefon.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“.
  2. Majitelka vyplní formulář s časem 09:03.
  3. Majitelka klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Formulář se neodešle. Stránka zůstane na formuláři a pole času je neplatné. Nic se neuloží.
- **Důkaz:** Pohled majitelky: pole času je neplatné a žádný požadavek na server neodešel. Databáze: žádná rezervace s tímto jménem, žádná karta klienta.

## TC-12-12: Dvojklik na „Zapsat rezervaci“ uloží jedinou rezervaci

- **AK:** US-12/AK6
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u nás“, čas 10:00, platné jméno a telefon.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“ a vyplní formulář.
  2. Majitelka dvakrát rychle klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Uloží se jediná rezervace, jeden auditní záznam a jedna karta klienta. Majitelka skončí na detailu této rezervace.
- **Důkaz:** Databáze: jedna rezervace s tímto jménem, jeden záznam o vzniku s ID této rezervace, jedna karta klienta s tímto telefonem. Pohled majitelky: detail rezervace.

## TC-12-13: Týž požadavek odeslaný dvakrát po sobě vrátí tutéž rezervaci a nic nepřidá

- **AK:** US-12/AK6
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u nás“, čas 10:00, platné jméno a telefon.
- **Kroky:**
  1. Majitelka vyplní platný formulář a klikne na „Zapsat rezervaci“. Požadavek se do aplikace neodešle, jen se zachytí.
  2. Test pošle kopii požadavku beze změny.
  3. Test pošle stejnou kopii znovu.
- **Očekávaný výsledek:** Obě odeslání skončí uloženou rezervací, ale v databázi je jediná. Druhé odeslání novou nevytvoří.
- **Důkaz:** Obě odpovědi vedou na detail téže rezervace. Databáze: jedna rezervace s tímto jménem, jeden záznam o vzniku, jedna karta klienta.

## TC-12-14: Dvě současná odeslání téhož požadavku uloží jedinou rezervaci

- **AK:** US-12/AK6
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Jako TC-12-13.
- **Kroky:**
  1. Majitelka vyplní platný formulář a klikne na „Zapsat rezervaci“. Požadavek se do aplikace neodešle, jen se zachytí.
  2. Test zablokuje zápisy rezervací v databázi.
  3. Test pošle dvě kopie požadavku beze změny najednou.
  4. Test počká, až obě čekají na odblokování, a pak zápisy odblokuje.
- **Očekávaný výsledek:** Dvě současná odeslání téhož formuláře uloží jedinou rezervaci. Obě odpovědi vedou na ni.
- **Důkaz:** Databáze: v okamžiku odblokování čekají aspoň dvě žádosti o zápis. Po něm je jedna rezervace s tímto jménem, jeden záznam o vzniku, jedna karta klienta. Obě odpovědi vedou na detail téže rezervace.

## TC-12-15: Potvrzení upozornění odeslané dvakrát uloží jedinou rezervaci

- **AK:** US-12/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u nás“, čas 9:15 (mimo mřížku, jediné porušené pravidlo), platné jméno a telefon. Upozornění samo patří do dávky `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`.
- **Kroky:**
  1. Majitelka vyplní formulář a klikne na „Zapsat rezervaci“. Aplikace upozorní na mřížku a nic neuloží.
  2. Majitelka dvakrát rychle klikne na „Přesto uložit“.
  3. Test pošle stejný požadavek potvrzení ještě jednou.
- **Očekávaný výsledek:** Uloží se jediná rezervace od 9:15 do 10:15. Žádné další odeslání nevytvoří druhou.
- **Důkaz:** Databáze: jedna rezervace s tímto jménem, jeden záznam o vzniku, jedna karta klienta. Pohled majitelky: detail rezervace. Opakovaný požadavek vede na tutéž rezervaci.

## TC-12-16: Telefon, který už má dvě budoucí rezervace přes web, jde zapsat další rezervaci majitelkou

- **AK:** US-12/AK21
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Limit rezervací na telefon test nastaví na 2 a přečte zpět. Telefon P je jedinečný. Ve dni D má P dvě budoucí rezervace přes web: čekající 10:00 až 11:00 a potvrzenou 13:00 až 14:00. Nová rezervace: služba A, „u nás“, den D, čas 15:00, nové jméno a telefon P zapsaný jako `+420` a devět číslic.
- **Kroky:**
  1. Majitelka otevře „Zapsat rezervaci“.
  2. Majitelka vyplní formulář (den D, „u nás“, 15:00, jméno, telefon `+420…`).
  3. Majitelka klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Rezervace se uloží bez ohledu na limit rezervací na telefon: třetí rezervace tohoto telefonu vznikne. Počet rezervací přes web se nezmění.
- **Důkaz:** Databáze: před zápisem právě 2 budoucí rezervace přes web a limit 2 (webový klient by další nesměl); po zápisu nová potvrzená rezervace od majitelky s telefonem P ve tvaru `NNN NNN NNN` a pořád 2 rezervace přes web.

## TC-12-17: Z adresy, ze které za poslední hodinu přišlo 10 rezervací, jde zapsat další rezervaci majitelkou

- **AK:** US-12/AK23
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Hodiny serveru zůstanou skutečné. Připojení testu je stejné pro klienta i majitelku. Test pro jeho připojení zapíše do databáze deset uložených rezervací z posledních 30 minut (limit připojení u klienta je 10 za hodinu). Služba A, den D, „u nás“, čas 10:00, platné jméno a telefon.
- **Kroky:**
  1. Test zapíše deset řádků o uložených rezervacích pro své připojení.
  2. Klient z téhož připojení zkusí odeslat rezervaci přes web. Aplikace ji odmítne, protože limit připojení je vyčerpaný.
  3. Majitelka otevře „Zapsat rezervaci“ a vyplní formulář (den D, „u nás“, 10:00, jméno, telefon).
  4. Majitelka klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Rezervace majitelky se uloží i při deseti rezervacích z téhož připojení za poslední hodinu. Zápis majitelky se do počítadla připojení nezapíše.
- **Důkaz:** Databáze: po kroku 1 právě deset řádků pro připojení testu; po kroku 2 klient dostal hlášku o překročeném limitu a žádná rezervace nevznikla (to dokazuje, že řádky z kroku 1 platí pro to připojení, které server pro test rozpoznal); po kroku 4 nová potvrzená rezervace od majitelky, pořád právě deset řádků pro připojení a stejný počet řádků v celé tabulce i stejný počet použitých řešení ALTCHA jako po kroku 2.

## TC-12-18: Adresa s emoji se počítá po znacích, ne po kódových jednotkách

- **AK:** US-12/AK4
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u klienta“, platné jméno a telefon pro každou kopii (každá uložená má jiné). Adresa 1: 199 písmen `A` a na konci emoji `🏠` (celkem 200 znaků, v kódových jednotkách textu 201). Adresa 2: `Dom🏠` (4 znaky, v kódových jednotkách 5).
- **Kroky:**
  1. Majitelka vyplní platný formulář u klienta a klikne na „Zapsat rezervaci“. Požadavek se do aplikace neodešle, jen se zachytí.
  2. Test pošle kopii s adresou 1 v čase 10:00.
  3. Test pošle kopii s adresou 2 v čase 12:00.
- **Očekávaný výsledek:** Adresa 1 má 200 znaků, takže se uloží celá a beze změny. Adresa 2 má 4 znaky, takže se neuloží (AK4 mluví o znacích). Výklad (ne přímo text AK): „znak“ je jeden znak, jak ho počítá databáze (`char_length`, emoji `🏠` je jeden znak), protože spec R-09/AK1 říká, že „délky hlídá aplikace i databáze“, a obě kontroly se proto musí shodnout. Aplikace dnes počítá jednotky UTF-16 (viz Pro automatizaci); kdyby zadavatel „znak“ vyložil jinak, test case se přepíše.
- **Důkaz:** Databáze: po kopii 1 jedna rezervace s adresou rovnou zadanému textu a délkou 200 znaků; po kopii 2 žádná rezervace s jejím jménem a žádná karta klienta. Odpověď na kopii 2: odmítnutí kvůli adrese.

## TC-12-19: Při selhání zápisu auditu se rezervace ani karta klienta neuloží a po odstranění příčiny se uloží

- **AK:** US-12/AK1
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, místo „u nás“, čas 10:00, platné jméno a telefon. Test si před prvním odesláním připraví vynucené selhání zápisu auditu.
- **Kroky:**
  1. Test vynutí selhání zápisu auditu o vzniku rezervace s tímto jménem.
  2. Majitelka otevře „Zapsat rezervaci“ a vyplní formulář.
  3. Majitelka klikne na „Zapsat rezervaci“.
  4. Test selhání zápisu auditu zruší.
  5. Majitelka klikne na „Zapsat rezervaci“ znovu.
- **Očekávaný výsledek:** Po kroku 3 majitelka dostane obecnou chybovou hlášku „Něco se pokazilo. Zkuste to prosím znovu.“ a nic se neuloží: ani rezervace, ani karta klienta, ani záznam o její vzniku. Rezervace a audit se ukládají jako jedna celistvá změna. Po kroku 5 se tatáž rezervace uloží, takže selhání nic nezablokovalo.
- **Důkaz:** Databáze po kroku 3: žádná rezervace s tímto jménem, žádná karta klienta s tímto telefonem, žádný záznam o vzniku rezervace ani karty. Po kroku 5: jedna potvrzená rezervace a jeden záznam o jejím vzniku. Pohled majitelky: po kroku 3 obecná chyba, po kroku 5 detail rezervace.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Navazuje na** `docs/test-cases/US-08-prihlaseni-majitelky.md` (přihlášení), `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (odpověď serveru, zachycení požadavku, selhání auditu) a `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md` (souběh). Upozornění na porušená pravidla a jejich potvrzení (kroky Z1 až Z5) jsou v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`. Tady se zapisuje čas, který žádné pravidlo neporušuje (kromě TC-12-10 a TC-12-15, kde je upozornění jen prostředek).
- **Přihlášení.** Správné heslo z fixtury `ownerPassword`, fixtura `testOwner`, úklid relace, jako v US-10 (Společné, „Přihlášená majitelka“). Přihlášení se tu nezkouší.
- **Data.** Služba A (60 minut, 800 Kč) a tam, kde je řečeno, služba B (90 minut, 1 200 Kč), obě s jedinečným názvem. Den D je `firstOpenDayFromDayAfterTomorrow` (zítřek se po uzávěrce zavírá). Výchozí pravidla (mřížka 30, pauza na přesun 30, pauza u nás 0, uzávěrka 18:00, nejzazší termín 90 dní) a rozvrh pondělí až pátek 9:00 až 17:00 si test zapíše (`useRules`, `requireOpeningHours` v `support/settings.ts`) a po testu vrátí i při pádu. Adresa u klienta má vždy 5 až 200 znaků. Každá rezervace, která se má uložit, má jedinečné jméno (ASCII, např. `QA Zapis <jedinečné>`) a jedinečný telefon `NNN NNN NNN`: druhá karta se stejným jménem nebo telefonem by vyvolala nabídku karet (`needs_client`, `api.ts:462-469`), a to patří US-16. Jména a telefony se zaregistrují k úklidu před zápisem. Před zápisem `requireEmptyDays`, jinak `BLOKOVÁNO: v použitém čase je cizí rezervace`.
- **Čas.** Test před první akcí, která volá server, nastaví fixturou `serverClock` hodiny serveru na dnešek 12:00 v Praze a den D počítá ze stejného „dneška“. Výjimka je TC-12-17: počítadlo připojení porovnává `saved_at` s hodinami serveru (`protection/db/repository.ts:18-24`), takže tam hodiny zůstanou skutečné.
- **Formulář.** `/sprava/rezervace/nova` (odkaz „Zapsat rezervaci“ v navigaci; `manual-form.tsx`). Pole „Služba“ (výchozí první služba, test vybírá podle jedinečného názvu), „Místo“ („u nás“ a „u klienta“, `texts.admin.places`), „Den“, „Čas (po 5 minutách)“, „Jméno“, „Telefon“, „Adresa“, „Poznámka“, „Klient“ (výchozí „Nový klient“, test ho nemění) a tlačítko „Zapsat rezervaci“. Žádný widget ALTCHA. Prohlížeč hlídá část omezení (krok času 5 minut, adresa `maxlength` 200, jméno 100, poznámka 500; `booking-fields.tsx:47-64`), proto hodnoty mimo ně test posílá kopií požadavku (vrstva API). Texty a hlášky z `data/` (zdroj `app_src/src/texts/cs.ts`, štítek `kód`).
- **Čekání na odpověď (rozhodnutí 2026-12-12, `useActionState`).** Formulář používá `useActionState` (`manual-form.tsx:20`), takže hláška z minulého odeslání zůstává ve stránce, dokud nedojde nová odpověď. Proto test před každým kliknutím na „Zapsat rezervaci“ a „Přesto uložit“ zachytí odpověď právě tohoto odeslání (POST stránky s hlavičkou `next-action`; vzor `submitAndWaitForReply`, `pages/booking-page.ts:230-237`) a hlášku i databázi čte až po ní. Hláška z předchozího kroku není výsledek. Platí pro každé odeslání v testu, i opakované a přípravné.
- **Čtení odpovědi.** Odpověď POST se čte jako strukturovaný výsledek (`status`, `code`, `violations`, `fingerprint`, hlavička s cílem přesměrování; typ v `admin-actions.ts:36-56, 83-87`), ne jako podřetězce v těle: kódy a otisk mohou být i v odeslaných hodnotách (`values`). Upozornění a odmítnutí mají HTTP 200 (`status` `confirm` nebo `error`). Úspěšné uložení končí `redirect()` (`admin-actions.ts:210-234`) a konkrétní transportní kód (303 nebo 200) z kódu určit nejde, proto ho test nepředpokládá: cíl `/sprava/rezervace/<id>` čte z hlavičky `x-action-redirect` (tvar `<cesta>;<typ>`, porovnává se část před středníkem, `action-handler.js:860-865`; Next.js předává cíl v této hlavičce, `server-action-reducer.ts`, Context7) a v prohlížeči z adresy stránky. Builder tvar ověří v TC-12-01 jednou na prvním platném zápisu: odpověď původního POST v prohlížeči i kopie přes API bez sledování přesměrování (stav, hlavička, `id` uložené rezervace). Od té chvíle je odpověď, kterou dekodér nepřečte, **pád testu**, ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen chybějící prostředí nebo příprava (databáze, cookie, cizí rezervace v použitém čase, pravidlo selhání auditu, které nezabralo).
- **Kontrola údajů dělá aplikace, ne databáze** (`api.ts:250-270`, `contracts.ts:8-11, 91-93`). Odmítnutí musí přijít kódem z aplikace: `INVALID_PHONE`, `INVALID_ADDRESS`, `INVALID_INPUT` (čas mimo krok 5 minut a ostatní pole). Databáze má vlastní kontroly (`bookings_phone_format`, `bookings_address_by_location`, `schema.ts:49-53`), ale jejich porušení by aplikace vrátila jako obecné `UNEXPECTED` (`admin-actions.ts:77-82`) a test by pak nepoznal, že aplikace kontrolu vynechala (stejný důvod jako v US-05). AK říká jen „neuloží se“, kódy jsou z kódu (štítek `kód`). Jiný kód než očekávaný je pád testu.
- **Uložení (Du).** Řádek `bookings` podle jedinečného jména: `status = 'confirmed'`, `source = 'owner'`, `version = 1`, `client_id` vyplněné, snímek služby (název, délka, cena), začátek a konec v pražském čase podle test casu (počítá se z dne a času, ne z aplikace), místo, jméno, telefon ve tvaru `NNN NNN NNN`, adresa a poznámka podle vstupu (`null`, když nejsou). Právě jeden záznam `audit_log` s akcí `booking.created`, `actor = 'owner'`, `entity_id` = `id` rezervace, `before` null, `after` `{"status":"confirmed","source":"owner","serviceId":"<id služby>","startsAt":"<začátek jako ISO UTC>","location":"<místo>","clientId":"<id karty>"}` (kód: `api.ts:481-482`; `clientId` patří US-16, jiný klíč tu být nesmí, osobní údaje klienta tam nejsou). Důkaz uložení je databáze, ne hláška.
- **Zachycení a kopie požadavku (vrstva API).** Požadavek akce majitelky vznikne skutečným kliknutím. Kde má test číst i odpověď původního odeslání nebo reakci stránky, originál se zachytí a propustí (`page.on('request')`). Kde se z něj dělají jen kopie (TC-12-06, 07, 09, 10, 13, 14, 18), originál se po zachycení zruší (`page.route` s `abort`), takže nic neodejde. Kopie jde přes `context.request` (nese přihlášení), s původními hlavičkami `origin`, `next-action` a `content-type` a se změněnými poli v těle (pole `client` zůstane z originálu). Kopie, která se má uložit, dostane vlastní `formToken`, jméno a telefon; kopie bez změny `formToken` vrátí dřívější rezervaci (`api.ts:431-433`). V TC-12-13 až 15 pomocník zachová původní `formToken` i všechny hodnoty, jinak by nezkoušel dvojí odeslání téhož formuláře. Kopie, kterou aplikace odmítne, nic neuložila, takže jí nový `formToken` nevadí.
- **Selhání zápisu auditu (TC-12-19).** Pravidlo do `qa.audit_fail_rules` s akcí `booking.created` a začátkem jména klienta (jedinečné jméno testu; mechanismus z `docs/decisions.md`, „Vyvolání chyby zápisu auditu“; pravidlo bez omezení databáze nepřijme), jako v TC-05-32 a TC-10-13. Zásah pravidla test doloží nezávisle na aplikaci (vložení záznamu v transakci, kterou vždy vrátí zpět, očekává chybu spouštěče „qa: forced audit_log failure“, `scripts/lib/test-db.mjs:150-157`). Když rezervace přes zapnuté pravidlo projde, je výsledek `BLOKOVÁNO`. Pravidlo se maže i při pádu.
- **Úklid.** Rezervace uklízí fixtura `testBookings`, vlastní službu test uklidí až po rezervacích (`testServices`). Karty klientů vzniklé zápisem (`clients`, podle jedinečného telefonu) a jejich záznamy `client.created` smaže test po rezervacích (rezervace na kartu odkazuje). Záznamy `audit_log` vlastních rezervací (podle `entity_id`) smaže vlastník databáze. Řádky `booking_submissions` smaže test podle evidovaných `id`, která sám vložil (jediný klíč úklidu, ne podle adresy: úvodní kontrola prázdnosti by při selhání mohla smazat cizí řádek). Úklid běží i při pádu a jen nad vlastními řádky, nikdy plošně.
- **Pro buildera (pomocníci, které sada zatím nemá, jen pojmenování).** Page object zápisu rezervace (pole, „Zapsat rezervaci“, „Přesto uložit“, `alert`, `violations`); fixtura `testOwner`; zachycení akce majitelky, její kopie, změna pole a čtení hlaviček odpovědi včetně `x-action-redirect` (rozšíření `support/replay.ts`: `Answer` hlavičky zatím nenese); čtení `source`, `version`, `client_id` a konce rezervace (rozšíření `TestBookings`); čtení záznamů `audit_log` podle `entity_id` v pořadí zápisu (`TestAudit` umí jen počítat `booking.created`); počet řádků `altcha_used_challenges` a zápis řádků `booking_submissions` (TC-12-17); úklid karet klientů vzniklých zápisem; držení zámku zápisů a čekání na `pg_locks` podle TK-04 (TC-12-14); zápis rezervace s libovolným začátkem, koncem a stavem a zdrojem `web` (`insertOccupying` už je, výchozí zdroj je `web`).

### TC-12-01

- Před zápisem test přečte počty `booking.created`, řádků `altcha_used_challenges` a `booking_submissions` pro své připojení; po zápisu jsou počty posledních dvou stejné. Zachycený požadavek nenese pole `altcha`. Formulář nemá žádný prvek ALTCHA ani text „Ověřujeme“.
- Odpověď: žádná `violations`, přesměrování na `/sprava/rezervace/<id>`, žádný „Přesto uložit“. Řádek a audit podle Du, začátek D 10:00, konec 11:00, `location = 'client_home'`.

### TC-12-02

- Službu B vybrat podle jedinečného názvu. Řádek podle Du: konec 10:30, snímek B (`service_duration_minutes = 90`, `service_price_czk = 1200`), `customer_address is null`, `note is null`, `after.location = 'studio'`. Čas 9:00 je přesně otevírací doba, mřížka sedí (9:00 − 9:00 = 0).

### TC-12-03

- Kód: konec se porovnává „větší než zavírací doba“ (`availability.ts:107-108`), takže 17:00 je v pořádku. Odpověď bez `confirm`.

### TC-12-04

- Odpověď `status` `error`, `code` `INVALID_PHONE`; prvek s rolí `alert` s textem `INVALID_PHONE` z `data/`; pole „Jméno“ a „Telefon“ drží odeslané hodnoty (`state.values`; po akci React formulář nejdřív vrátí na výchozí hodnoty a pak nastaví odeslané, proto čekat s `toHaveValue`); adresa stránky zůstává `/sprava/rezervace/nova`.

### TC-12-05

- Pole „Adresa“ není pro prohlížeč povinné (`booking-fields.tsx:59`), zastaví ji až server. Odpověď `error` s `INVALID_ADDRESS`, prvek `alert` s textem `INVALID_ADDRESS`.

### TC-12-06

- Odpověď na každou neplatnou kopii je HTTP 200 se `status` `error` a `code` `INVALID_PHONE`. Platná kopie: nový `formToken`, jiné jedinečné jméno a telefon; po ní řádek podle Du s `customer_phone` ve tvaru `NNN NNN NNN`, odpověď s přesměrováním.

### TC-12-07

- Kód: adresa se ořezává a musí mít 5 až 200 znaků (`contracts.ts:11`, `api.ts:261-265`). Odpovědi pět `error` s `INVALID_ADDRESS`. Kontrolní kopie dostane jiné jedinečné jméno a telefon a nový `formToken`; řádek podle Du s `customer_address = 'Dom 1'`.
- 201 znaků: jeden opakovaný znak z `data/`. Použít jen běžná písmena (emoji viz TC-12-18).

### TC-12-08

- Pole „Adresa“ má `maxlength` 200 (`booking-fields.tsx:59`), takže ji jde napsat celou. Jeden opakovaný znak bez mezer na okrajích z `data/`. Databáze: `char_length(customer_address) = 200`.

### TC-12-09

- Kód: u místa „u nás“ se adresa zahodí (`api.ts:259-266`). Každá uložená rezervace má jiné jedinečné jméno a telefon a nový `formToken`. Řádky podle Du s `location = 'studio'` a `customer_address is null`. Odpovědi bez `status` `error`.

### TC-12-10

- Kód: čas musí mít tvar `HH:MM` s minutami končícími 0 nebo 5 (`contracts.ts:91-93`). Sedm odpovědí HTTP 200 se `status` `error` a `code` `INVALID_INPUT` (`api.ts:253-258`; AK říká jen „neuloží se“). Kontrolní kopie `09:05` (nový `formToken`): `status` `confirm`, `violations` přesně `["NOT_ON_GRID"]`, neprázdný `fingerprint`, v databázi žádný řádek ani karta.

### TC-12-11

- Pole „Čas (po 5 minutách)“ má krok 300 sekund (`booking-fields.tsx:47`). Test ověří `validity.stepMismatch`, že neodešel žádný POST s hlavičkou `next-action` a že stránka zůstala na formuláři. Server totéž hlídá zvlášť (TC-12-10).

### TC-12-12

- Tlačítko je během odesílání vypnuté (`manual-form.tsx:45`), druhý klik může zůstat bez účinku. Test eviduje všechny zahájené POST s `next-action` (každý má vlastní zachycenou odpověď), požaduje aspoň jeden (jinak pád), počká, až stránka stojí na detailu, a vyhodnotí odpověď každého zahájeného POST (HTTP 200 nebo přesměrování, bez `error`) ještě před čtením databáze. Přesměrování vedou na tentýž `/sprava/rezervace/<id>`. Ochranu na serveru dokládají TC-12-13 a TC-12-14.

### TC-12-13

- Kód: druhé odeslání téhož `formToken` odpoví dřívější rezervací dřív, než se cokoli kontroluje (`api.ts:431-433`). Obě kopie jsou z téhož zachyceného požadavku beze změny (stejný `formToken` a hodnoty). Počet `booking.created` vzrostl právě o 1.

### TC-12-14

- Zámek zápisů je `pg_advisory_xact_lock(4210001)` (`app_src/src/db/transaction.ts:25-28`, v akci `api.ts:430`). Test ho drží na vlastním spojení `pg` mimo pool aplikace i pool fixtury `db` (samostatný klient pro zámek a pro čtení `pg_locks`, aby žádné nečekalo na volné spojení; pool aplikace má 2 spojení, souběh je tedy doložený pro 2 transakce).
- Obě kopie (stejný `formToken`) se pošlou najednou. Zámek se drží, dokud nejsou v `pg_locks` aspoň dvě neudělené žádosti o ten zámek (čekání na stav `expect.poll`, limit 5 s, ne čekání na čas); teprve potom se transakce zruší. Když se do limitu žádosti nezařadí, je to pád „aplikace nečeká na zámek zápisů“, ne `BLOKOVÁNO`. Pořadí přidělení PostgreSQL nezaručuje, test proto vítěze neočekává: obě odpovědi musí být stejné bez ohledu na to, která kopie uspěje. Před koncem se vždy (i při pádu) zruší transakce, ukončí spojení a počká na obě odpovědi, teprve potom se uklízí.

### TC-12-15

- Kód: i druhé potvrzení se stejným `formToken` odpoví dřívější rezervací (`api.ts:431-433`, komentář „„Přesto uložit“ twice“). Krok 2 vyhodnotí odpověď prvního odeslání jako upozornění (`status` `confirm`, `violations` přesně `["NOT_ON_GRID"]`, otisk) a ověří, že nic není uloženo. Požadavek tlačítka „Přesto uložit“ se zachytí a propustí (odeslání se neruší), dvojklik eviduje všechny zahájené POST a vyhodnotí každou odpověď před čtením databáze; kopie v kroku 3 je ten zachycený požadavek beze změny. Řádek 9:15 až 10:15.

### TC-12-16

- Limit test nastaví na 2 (`useRules({ maxBookingsPerPhone: 2 })`, pole `maxBookingsPerPhone` je v pravidlech, `admin-actions.ts:146`), přečte zpět a po testu obnoví; nenastavitelnost je `BLOKOVÁNO`, jiná hodnota ve výchozím stavu ne. Kód: zápis majitelky počet rezervací na telefon nekontroluje (`api.ts:416-485` nevolá `countFutureByPhone`). Dvě rezervace s telefonem P zapsat přímo (`insertOccupying`, zdroj `web`, jiná jména). Žádný `PHONE_LIMIT`. Telefon se porovnává po normalizaci (R-06/AK2, stejné číslo v jiném zápisu).

### TC-12-17

- Limit připojení je 10 uložených rezervací za hodinu (`protection/domain/rules.ts:8-9, 18-20`); počítá se každý řádek posledních 60 minut (`db/repository.ts:18-24`). Klíč je první adresa z `x-forwarded-for`, oříznutá (`request-guard.ts:20-25`); fixtura `extraHTTPHeaders` ji posílá. Deset řádků `booking_submissions` s `saved_at` před 30 minutami a vlastními `id` (úklid podle nich).
- Krok 2 dokazuje, že klíč platí: klient z téhož kontextu odešle rezervaci s platným řešením ALTCHA podle postupu z US-05 (`support/altcha.ts`) a dostane `IP_LIMIT`. Test před ním ověří, že pro adresu testu není v `booking_submissions` žádný řádek, a přečte počet řádků v celé tabulce a v `altcha_used_challenges` (jeden worker, jiný zápis při testu neběží); po kroku 4 má být v celé tabulce stejný počet (zápis majitelky nepřidal žádný řádek, výsledek nezávisí na tom, jakou adresu server určil) a stejný počet `altcha_used_challenges` jako po kroku 2. Bez odmítnutí klienta v kroku 2 je to pád (příprava je platná, aplikace limit nehlídá), ne `BLOKOVÁNO`. Odpověď majitelky bez `IP_LIMIT`.

### TC-12-18

- Kód: adresa se ověřuje přes Zod `.trim().min(5).max(200)` (`contracts.ts:11`), které počítá kódové jednotky UTF-16, databáze znaky (`bookings_address_by_location`). Emoji `🏠` je jeden znak a dvě jednotky UTF-16. Adresa 1 má v databázi 200 znaků (`char_length`), ve Zod 201: **pravděpodobně spadne** (Nález, viz hlášení; v `docs/decisions.md` už je jako domněnka „Zod počítá délku v UTF-16, databáze ve znacích“). Adresa 2 má 4 znaky, 5 jednotek: aplikace ji možná pustí a odmítne ji až databáze jako `UNEXPECTED`; očekávání je `INVALID_ADDRESS`. Test se kvůli tomu nemění.
- Porovnání uložené adresy s přesně zadaným textem a `char_length(customer_address) = 200`.

### TC-12-19

- Pravidlo selhání auditu: akce `booking.created`, začátek jména klienta = jedinečné jméno testu. Kód: audit se píše ve stejné transakci jako rezervace a karta (`audit/api.ts:9-14`), chyba se vrátí až do akce, která ji zaloguje a vrátí `UNEXPECTED` (`admin-actions.ts:77-82`, štítek `kód`). Odpověď HTTP 200 se `status` `error` a `code` `UNEXPECTED`, prvek `alert` s obecnou hláškou z `data/`. Databáze: žádný řádek `bookings` s jménem, žádný `clients` s telefonem, žádný `audit_log` `booking.created` s jejich `entity_id` ani `client.created`. Po zrušení pravidla druhé odeslání (nová odpověď akce, stejný `formToken`, pole drží hodnoty po chybě) uloží rezervaci a jeden `booking.created`.
