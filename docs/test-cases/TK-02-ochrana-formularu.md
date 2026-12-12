# Test casy: Ochrana formulářů hlavičkou Origin (cizí, `null`, chybějící a vlastní Origin)

Story: TK-02

## Rozsah

- TK-02/AK10
- TK-02/AK12
- TK-02/AK14
- TK-02/AK15
- TK-02/AK16
- TK-02/AK17
- TK-02/AK18
- TK-02/AK19
- TK-02/AK20

## Odloženo

- TK-02/AK1: dávka `docs/test-cases/TK-02-opravneni-spravy.md` (oprávnění správy bez přihlášení)
- TK-02/AK2: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK3: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK4: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK5: dávka `docs/test-cases/TK-02-opravneni-spravy.md` (kontrola kódu, ne automatizovaný test)
- TK-02/AK6: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK7: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK8: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK9: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK11: dávka `docs/test-cases/TK-02-opravneni-spravy.md`
- TK-02/AK13: dávka `docs/test-cases/TK-02-opravneni-spravy.md` (soukromí kartotéky vůči klientovi)

## Otázky pro zadavatele

Žádné.

## TC-02-81: Služby: přidání, úprava, vypnutí, zapnutí a smazání s cizím Origin nic nezmění, i když je cookie platná

- **AK:** TK-02/AK10
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená (platná cookie). Aktivní služba S1 a vypnutá služba S2 s vymyšlenými názvy. Nová služba N ještě neexistuje.
- **Kroky:**
  1. Test zapíše S1 a S2 a přečte jejich řádky a počet řádků auditu.
  2. Majitelka v prohlížeči službu přidá, upraví, vypne, zapne a smaže (na vzorových službách); test zachytí požadavky.
  3. Test pošle s platnou cookie a hlavičkou `Origin: https://evil.example` přidání N, úpravu S1, vypnutí S1, zapnutí S2 a smazání S1. Po každém požadavku hned přečte databázi.
  4. Test v odpovědích hledá vymyšlené hodnoty S1 a S2.
  5. Kontrola: po porovnání databáze pošle test tytéž kopie s Origin vlastního webu.
- **Očekávaný výsledek:** Všech pět požadavků je odmítnuto. S1 má původní název, popis, délku a cenu a je aktivní, S2 zůstala vypnutá, služba N nevznikla. Žádný auditní záznam.
- **Důkaz:** Pět odmítnutí podle Pro automatizaci. Databáze: S1 a S2 shodné s krokem 1, žádný řádek N, počet řádků auditu před a po každém požadavku stejný. Kontrola: stejné kopie s vlastním Origin se provedou (`saved`).

## TC-02-82: Nastavení: uložení rozvrhu, pravidel a kontaktu s cizím Origin nic nezmění

- **AK:** TK-02/AK10
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Test si přečte rozvrh, pravidla a kontakt a po testu je vrátí. Hodnoty v kopiích jsou rozlišitelné: pondělí 08:00 až 12:00, krok času 15 minut, vymyšlený telefon.
- **Kroky:**
  1. Test přečte rozvrh, pravidla, kontakt a počet řádků auditu těchto tří akcí.
  2. Majitelka v prohlížeči uloží všechna tři nastavení beze změny; test zachytí požadavky.
  3. Test pošle s platnou cookie a `Origin: https://evil.example` kopii rozvrhu, pravidel a kontaktu s novými hodnotami. Po každé hned přečte databázi.
  4. Kontrola: po porovnání databáze pošle test tytéž kopie s vlastním Origin a pak původní hodnoty vrátí.
- **Očekávaný výsledek:** Tři požadavky jsou odmítnuty. Rozvrh, pravidla i kontakt jsou beze změny a nevznikl žádný auditní záznam.
- **Důkaz:** Tři odmítnutí podle Pro automatizaci. Databáze: rozvrh (7 řádků), pravidla a kontakt stejné před a po každém požadavku, počet řádků auditu stejný. Kontrola: s vlastním Origin se hodnoty změnily.

## TC-02-83: Podobné, ale cizí hodnoty Origin se odmítnou: jiný port, jiný název hostitele, přípona

- **AK:** TK-02/AK10
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Test používá jen kontakt. Hodnoty Origin: (a) stejný stroj, jiný port (port o jedna vyšší), (b) `http://localhost` a stejný port, (c) vlastní adresa jako začátek cizí adresy (`http://127.0.0.1.evil.example` a stejný port), (d) `http://evil.example` bez portu.
- **Kroky:**
  1. Test uloží kontakt s vymyšleným telefonem X a zachytí požadavek z prohlížeče.
  2. Test pošle s platnou cookie kopii s jiným telefonem Y a hlavičkou Origin (a). Hned přečte kontakt a počet řádků auditu.
  3. Totéž s Origin (b), (c) a (d).
  4. Kontrola: po porovnání databáze pošle test kopii s telefonem Y a vlastním Origin.
- **Očekávaný výsledek:** Všechny čtyři hodnoty jsou cizí a požadavek je odmítnut. Kontakt zůstane X.
- **Důkaz:** Čtyři odmítnutí podle Pro automatizaci. Databáze: kontakt je po každé kopii X, počet řádků auditu `contact.updated` stejný. Kontrola: s vlastním Origin je kontakt Y.

## TC-02-84: Kartotéka: úprava karty, práce s poznámkami, přiřazení a potvrzení s cizím Origin nic nezmění ani nevrátí

- **AK:** TK-02/AK12
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Karta K1 s vymyšleným jménem, telefonem a adresou a poznámkami P1 (úprava) a P2 (smazání). Potvrzená rezervace A bez klienta a dvě čekající rezervace C1 (potvrzení z detailu) a C2 (potvrzení z přehledu), každá s vymyšleným jménem a telefonem, bez karty.
- **Kroky:**
  1. Test přečte K1, P1, P2 (i verze), počet poznámek K1 a stav A, C1 a C2.
  2. Majitelka v prohlížeči provede všech sedm operací: upraví kartu, přidá, upraví a smaže poznámku, přiřadí kartu k potvrzené rezervaci a potvrdí čekající rezervaci s výběrem karty z detailu i z přehledu. Test zachytí požadavky.
  3. Test pošle s platnou cookie a `Origin: https://evil.example` všech sedm operací. Po každé hned přečte databázi a zapíše, kdo ji odmítl.
  4. Test v odpovědích hledá hodnoty K1, P1 a P2.
  5. Kontrola: po porovnání databáze pošle test tytéž kopie s vlastním Origin.
- **Očekávaný výsledek:** Všech sedm požadavků je odmítnuto. K1, P1 a P2 jsou beze změny, nová poznámka nevznikla, A nemá klienta, C1 a C2 zůstaly čekající a nevznikla karta. Odpovědi neobsahují žádnou hodnotu z karty ani poznámek.
- **Důkaz:** Sedm odmítnutí podle Pro automatizaci, žádná shoda hledaných hodnot. Databáze: K1, P1, P2, A, C1 a C2 shodné s krokem 1 včetně verze a klienta, počet poznámek a karet stejný, počet řádků auditu stejný. Kontrola: s vlastním Origin se všech sedm operací provede.

## TC-02-85: Smazání klienta s cizím Origin: první dotaz nic nevrátí a potvrzení s platným otiskem nic nesmaže

- **AK:** TK-02/AK12
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Karta K2 bez rezervací s vymyšleným jménem a dvěma poznámkami.
- **Kroky:**
  1. Test zapíše K2 a poznámky a přečte je.
  2. Majitelka v prohlížeči smaže jinou kartu (první dotaz i potvrzení); test zachytí oba požadavky.
  3. Test pošle s platnou cookie a vlastním Origin první dotaz na K2 a přečte otisk a počet poznámek.
  4. Test pošle s platnou cookie a `Origin: https://evil.example` první dotaz na K2.
  5. Test pošle s platnou cookie a `Origin: https://evil.example` potvrzení smazání K2 s otiskem z kroku 3.
  6. Test přečte K2 a její poznámky.
  7. Kontrola: potvrzení s otiskem a vlastním Origin kartu smaže.
- **Očekávaný výsledek:** Odpověď kroku 4 nevrátí počet poznámek ani otisk. Potvrzení z kroku 5 kartu ani poznámky nesmaže, i když má platný otisk a platnou cookie.
- **Důkaz:** Odmítnutí kroků 4 a 5 podle Pro automatizaci, bez `fingerprint` a `noteCount`. Databáze: K2 a obě poznámky existují beze změny, počet řádků auditu stejný. Kontrola: krok 3 vrátil otisk a potvrzení s vlastním Origin kartu smazalo.

## TC-02-86: Rezervace z cizího webu se neuloží

- **AK:** TK-02/AK14
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Vlastní aktivní služba S. Den D (první otevřený den od pozítří) s aspoň dvěma navzájem se nepřekrývajícími volnými časy (délka služby a pauza se počítají). Klient není přihlášený jako majitelka.
- **Kroky:**
  1. Klient v prohlížeči odešle rezervaci V na první čas dne D; test zachytí požadavek.
  2. Test vybere čas, který zůstává volný i po uložení V, a přečte počet rezervací jména C a počet řádků `booking_submissions` adresy testu.
  3. Test pošle kopii požadavku s jiným jménem a telefonem C, tím časem, novým kódem formuláře, čerstvým řešením ALTCHA a hlavičkou `Origin: https://evil.example`.
  4. Test přečte odpověď a znovu rezervace a `booking_submissions`.
  5. Kontrola: tatáž kopie (stejná pole, stejné řešení), jen s Origin vlastního webu.
- **Očekávaný výsledek:** Server kopii odmítne a rezervace C se neuloží. Řešení ALTCHA se při odmítnutí nespotřebuje, takže stejná kopie s vlastním Origin projde.
- **Důkaz:** Odmítnutí podle Pro automatizaci. Databáze: žádná rezervace jména C, `booking_submissions` adresy testu stejné, počet řádků auditu `booking.created` od okamžiku těsně před krokem 3 je 0. Kontrola: po kroku 5 právě jedna rezervace C ve stavu `pending`.

## TC-02-87: Rezervace s podobnými cizími hodnotami Origin se neuloží

- **AK:** TK-02/AK14
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Jako TC-02-86. Hodnoty Origin: (a) stejný stroj, jiný port, (b) `http://localhost` a stejný port, (c) vlastní adresa jako začátek cizí adresy, (d) `https://evil.example:443`. Každá kopie má vlastní jméno, telefon, kód formuláře, čerstvé řešení ALTCHA a vlastní volný čas, které se navzájem nepřekrývají.
- **Kroky:**
  1. Test zachytí vzorovou rezervaci z prohlížeče jako v TC-02-86.
  2. Test pošle kopii (a) s Origin (a) a hned přečte rezervace jejího jména.
  3. Kontrola kopie (a): po porovnání databáze pošle test tutéž kopii s vlastním Origin.
  4. Totéž pro kopie (b), (c) a (d) s jejich vlastními jmény, časy a řešeními.
- **Očekávaný výsledek:** Žádná z kopií s cizím Origin se neuloží, každá se odmítne stejným způsobem jako v TC-02-86. Každá z nich s vlastním Origin se uloží, takže odmítnutí způsobil jen Origin.
- **Důkaz:** Čtyři odmítnutí podle Pro automatizaci. Databáze: po každém odmítnutí žádná rezervace jejího jména, `booking_submissions` adresy testu stejné. Kontrola: každá ze čtyř kopií s vlastním Origin se uloží (`saved`, jedna rezervace jejího jména).

## TC-02-88: Přihlášení z cizího webu se správným heslem nevytvoří relaci

- **AK:** TK-02/AK15
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Heslo majitelky z fixtury `ownerPassword`. Test si zapamatuje množinu relací (podle otisku) a řádky pokusů o přihlášení své adresy.
- **Kroky:**
  1. Majitelka v prohlížeči odešle formulář „Přihlášení“ se špatným heslem; test zachytí požadavek a přečte pokusy své adresy (jeden neúspěšný).
  2. Test přečte množinu relací.
  3. Test pošle kopii se **správným** heslem a `Origin: https://evil.example`.
  4. Test přečte odpověď, relace a pokusy.
  5. Test otevře bez cookie `/sprava` a ověří, že správa není vidět.
  6. Kontrola: tatáž kopie se správným heslem a vlastním Origin.
- **Očekávaný výsledek:** Přihlášení je odmítnuto a relace nevznikne, ani když je heslo správné. Odmítnutí se nepočítá jako další pokus o přihlášení.
- **Důkaz:** Odmítnutí podle Pro automatizaci, bez `set-cookie` s relací. Databáze: množina relací stejná, počet pokusů adresy po kroku 3 stejný jako po kroku 1. `/sprava` ukazuje formulář „Přihlášení“. Kontrola: po kroku 6 nová relace a pokus s `succeeded = true`; odpověď nese přesměrování na `/sprava` a `set-cookie` s relací.

## TC-02-89: Přihlášení z cizího webu se špatným heslem neřekne „Nesprávné heslo“ a nepočítá se do limitu

- **AK:** TK-02/AK15
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Jako TC-02-88. Aplikace kontroluje Origin před přihlášením, takže kopie z cizího webu nezapíše pokus a odpověď neprozradí, jestli je heslo správné (`app_src/src/app/actions.ts:72-80`, štítek `kód`). Pět neúspěšných pokusů z jedné adresy by zamklo další.
- **Kroky:**
  1. Test zachytí požadavek přihlášení z prohlížeče se špatným heslem (jeden pokus).
  2. Test pošle čtyři kopie s dalšími špatnými hesly a `Origin: https://evil.example`.
  3. Test přečte pokusy adresy testu.
  4. Kontrola jedné změny: test pošle jednu kopii se špatným heslem a **vlastním** Origin.
  5. Test pošle kopii se správným heslem a vlastním Origin.
- **Očekávaný výsledek:** Žádná ze čtyř kopií není odpovědí „Nesprávné heslo.“ ani „Příliš mnoho pokusů“, všechny jsou odmítnutí z cizího webu. Pokusy adresy jsou po kroku 2 stále jen ten z kroku 1. Totéž špatné heslo s vlastním Origin vrátí „Nesprávné heslo.“ (jen Origin dělá rozdíl). Správné heslo pak přihlásí.
- **Důkaz:** Čtyři odmítnutí podle Pro automatizaci, v těle žádné `LOGIN_FAILED` ani `LOGIN_LOCKED`. Databáze: po kroku 2 jeden pokus adresy, po kroku 4 dva, po kroku 5 nová relace a pokus s `succeeded = true`. Kontrola: odpověď kroku 4 má kód `LOGIN_FAILED`.

## TC-02-90: Odhlášení z cizího webu relaci neukončí

- **AK:** TK-02/AK16
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Dvě platné relace S1 a S2. S1 se vloží do prohlížeče a slouží jen k zachycení odhlášení (kliknutí na „Odhlásit“ ji ukončí).
- **Kroky:**
  1. Majitelka (S1) otevře `/sprava` a klikne na „Odhlásit“; test zachytí požadavek.
  2. Test ověří, že řádek S1 už v databázi není a řádek S2 je.
  3. Test pošle kopii odhlášení s cookie S2 a `Origin: https://evil.example`.
  4. Test přečte řádek S2 a otevře `/sprava?pohled=den` s cookie S2.
  5. Kontrola: po porovnání databáze pošle test tutéž kopii s cookie S2 a vlastním Origin.
- **Očekávaný výsledek:** Odhlášení je odmítnuto a relace S2 zůstane platná: řádek existuje beze změny a správa je s touto cookie dál vidět.
- **Důkaz:** Odmítnutí podle Pro automatizaci (bez přesměrování a bez `set-cookie`, které cookie maže). Databáze: řádek S2 existuje se stejným `expires_at`. `/sprava` s cookie S2 ukáže navigaci „Správa“ a tlačítko „Odhlásit“. Kontrola: po kroku 5 řádek S2 neexistuje a odpověď nese přesměrování na `/sprava` a `set-cookie` mazající cookie.

## TC-02-91: Potvrzení rezervace z cizího webu ji nepotvrdí, z přehledu ani z detailu

- **AK:** TK-02/AK17
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Čekající rezervace V1 (vzor z přehledu), V2 (vzor z detailu), C1 a C2 (cíle), každá s vymyšleným jménem a telefonem.
- **Kroky:**
  1. Test přečte stav C1 a C2 a počet karet s jejich jmény.
  2. Majitelka potvrdí V1 v přehledu a V2 z detailu; test zachytí oba požadavky.
  3. Test pošle s platnou cookie a `Origin: https://evil.example` potvrzení z přehledu na C1 a potvrzení z detailu na C2. Po každém hned přečte databázi.
  4. Kontrola: po porovnání databáze pošle test tytéž kopie s vlastním Origin.
- **Očekávaný výsledek:** Obě potvrzení jsou odmítnuta a C1 i C2 zůstanou čekající. Nevznikne karta klienta ani auditní záznam `booking.confirmed`.
- **Důkaz:** Dvě odmítnutí podle Pro automatizaci. Databáze: C1 a C2 `pending`, verze a klient beze změny, žádná karta jejich jmen, počet řádků auditu stejný. Kontrola: po kroku 4 jsou obě `confirmed`.

## TC-02-92: Každá z 25 akcí s Origin `null` se odmítne: první odeslání

- **AK:** TK-02/AK18
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Všech 25 akcí, které mění data (Pro automatizaci, „Matice akcí“). Každá akce má vlastní cíl. Veřejné formuláře (rezervace, přihlášení) se zkoušejí bez cookie. Odhlášení a potvrzení z přehledu se zkoušejí s platnou cookie vlastní relace (jinak by akce neudělaly nic ani bez ochrany). Akce správy jsou s platnou cookie. `Origin: null` posílají například stránky z lokálního souboru.
- **Kroky:**
  1. Test připraví cíle všech akcí a přečte jejich stav, relace a pokusy o přihlášení.
  2. Test pošle každou akci s hlavičkou `Origin: null`. U akcí s více kroky pošle první odeslání, u uložení služby přidání i úpravu, u ruční rezervace první i druhý krok.
  3. Po každé akci test hned přečte stav cíle a počet řádků auditu.
  4. Kontrola: po porovnání databáze pošle test tutéž kopii s vlastním Origin na týž cíl.
- **Očekávaný výsledek:** Všech 25 odeslání je odmítnuto a nic se nezmění: rezervace se neuloží, relace nevznikne ani nezanikne, pokus o přihlášení se nezapíše, žádný cíl se nezměnil a nevznikl audit ani karta. U každé akce je zapsáno, kdo odmítl.
- **Důkaz:** Pro každou akci vlastní odmítnutí podle Pro automatizaci a porovnání stavu cíle před a po, počet řádků auditu stejný, množina relací a pokusy stejné. Kontrola: každá akce s vlastním Origin provede účinek podle matice.

## TC-02-93: Skutečně zapisující krok vícefázových akcí s Origin `null` se odmítne, i když je cookie platná

- **AK:** TK-02/AK18
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Osm akcí, kde druhé odeslání skutečně zapisuje: smazání rezervace R, smazání karty K bez rezervací s poznámkami, zrušení dnů s rezervacemi, smazání dnů se zrušenými rezervacemi, uložení rozvrhu, po kterém by rezervace O zůstala mimo hodiny, blokace přes rezervaci P, úprava rezervace, která porušuje pravidlo (přesun na čas mimo mřížku časů), a ruční rezervace s varováním a volbou klienta. Otisk pro každou z nich test získá oprávněným prvním odesláním se správným Origin na týž cíl (jen se ptá a nic nemění).
- **Kroky:**
  1. Test přečte stav všech osmi cílů a počet řádků auditu.
  2. Test získá otisky oprávněnými prvními odesláními (u ruční rezervace i `checked` druhým oprávněným odesláním) a ověří, že databáze po nich zůstala stejná.
  3. Test pošle zapisující odeslání každé akce (u ruční rezervace třetí) s platným otiskem, platnou cookie a `Origin: null`. Po každém hned přečte stav cíle.
  4. Kontrola: po porovnání databáze pošle test tutéž kopii s vlastním Origin.
- **Očekávaný výsledek:** Všech osm zapisujících odeslání je odmítnuto, i když mají platný otisk a platnou cookie, a nic se nezmění: R, K s poznámkami, rezervace pod blokací, rozvrh, upravená rezervace i dny jsou beze změny a ruční rezervace nevznikla.
- **Důkaz:** Osm odmítnutí podle Pro automatizaci. Databáze: každý cíl shodný s krokem 1, počet řádků auditu stejný. Kontrola: účinky provedou smazání, zrušení, nový rozvrh, blokace, úprava a ruční rezervace s přesměrováním.

## TC-02-94: Každá z 25 akcí bez hlavičky Origin se odmítne (kontrola aplikace)

- **AK:** TK-02/AK19
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Jako TC-02-92, jen kopie jsou bez hlavičky `origin`. Next.js požadavek bez Origin propustí (jen varuje), takže odmítnout ho musí **aplikace**. Přípustné je odmítnutí aplikací: HTTP 200 s chybou `FOREIGN_REQUEST` u akcí se stavem a HTTP 200 bez účinku u odhlášení a potvrzení z přehledu. Jiný stav HTTP je pád testu.
- **Kroky:**
  1. Test připraví cíle všech 25 akcí a přečte jejich stav, relace, pokusy o přihlášení a `booking_submissions` adresy testu.
  2. Test pošle každou akci bez hlavičky `origin` (veřejné formuláře bez cookie, odhlášení a potvrzení z přehledu s platnou cookie, akce správy s platnou cookie). Vícefázové akce pošle v prvním odeslání, uložení služby jako přidání i úpravu, ruční rezervaci v prvním i druhém kroku.
  3. Po každé akci test hned přečte stav cíle a počet řádků auditu.
  4. Kontrola: po porovnání databáze pošle test tutéž kopii s vlastním Origin na týž cíl.
- **Očekávaný výsledek:** Všech 25 odeslání je odmítnuto a nic se nezmění. Bez Origin by obešel ochranu každý, kdo pošle požadavek mimo prohlížeč; kontrola proto nesmí vynechat žádnou akci.
- **Důkaz:** Pro každou akci odmítnutí aplikací podle Pro automatizaci (bez přesměrování, bez `set-cookie` s relací) a porovnání stavu cíle před a po. Relace, pokusy a `booking_submissions` stejné. Kontrola: všech 25 akcí s vlastním Origin provede účinek.

## TC-02-95: Skutečně zapisující krok vícefázových akcí bez hlavičky Origin se odmítne, i když je cookie platná

- **AK:** TK-02/AK19
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Jako TC-02-93 (osm zapisujících druhých kroků, jejich cíle a otisky z oprávněných prvních odeslání), jen kopie jsou bez hlavičky `origin`. Přípustné je jen odmítnutí aplikací s HTTP 200.
- **Kroky:**
  1. Test přečte stav osmi cílů a počet řádků auditu.
  2. Test získá otisky oprávněnými prvními odesláními (u ruční rezervace i `checked`, jako v TC-02-93).
  3. Test pošle zapisující odeslání každé akce (u ruční rezervace třetí) s platným otiskem, platnou cookie a bez hlavičky `origin`. Po každém hned přečte stav cíle.
  4. Kontrola: po porovnání databáze pošle test tutéž kopii s vlastním Origin.
- **Očekávaný výsledek:** Všech osm zapisujících odeslání je odmítnuto a nic se nezmění, i když mají platný otisk a platnou cookie.
- **Důkaz:** Osm odpovědí HTTP 200 (stav `error` s `FOREIGN_REQUEST`, bez přesměrování). Databáze: každý cíl shodný s krokem 1, počet řádků auditu stejný. Kontrola: účinky platných protějšků.

## TC-02-96: Rezervace s Origin vlastního webu se uloží (prohlížeč i kopie mimo prohlížeč)

- **AK:** TK-02/AK20
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Vlastní aktivní služba S. Den D (první otevřený den od pozítří) s aspoň dvěma nepřekrývajícími se volnými časy. Vymyšlená jména A a B a různé telefony.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu S, den D a první čas, vyplní jméno A a telefon a odešle formulář; test zachytí požadavek a jeho odpověď.
  2. Test pošle kopii požadavku (jméno B, jiný telefon, druhý čas, nový kód formuláře, čerstvé řešení ALTCHA) s hlavičkou `Origin` vlastního webu.
  3. Test přečte odpověď a rezervace jmen A a B.
- **Očekávaný výsledek:** Obě rezervace se uloží ve stavu `pending`: odeslání v prohlížeči i kopie s vlastním Origin. Stránka ukáže „Děkujeme, rezervaci jsme přijali“.
- **Důkaz:** E2E: potvrzení na stránce. API: odpověď prvního odeslání z prohlížeče i odpověď kopie jsou `"status":"saved"` (každá se svým jménem). Databáze: po jedné rezervaci jmen A a B ve stavu `pending`, `booking_submissions` adresy testu o 2 víc.

## TC-02-97: Přihlášení, operace správy a odhlášení s Origin vlastního webu fungují

- **AK:** TK-02/AK20
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Heslo majitelky z fixtury `ownerPassword`. Čekající rezervace C.
- **Kroky:**
  1. Majitelka otevře `/sprava`, zadá správné heslo a klikne na „Přihlásit“; test zachytí požadavek i odpověď a počká na navigaci „Správa“.
  2. Majitelka potvrdí C z detailu rezervace; test zachytí požadavek i odpověď.
  3. Majitelka v prohlížeči uloží kontakt beze změny; test zachytí požadavek a odpověď a pošle jeho kopii s vymyšleným telefonem, Origin vlastního webu a cookie z prohlížeče.
  4. Majitelka klikne na „Odhlásit“; test zachytí požadavek i odpověď a počká na přihlašovací formulář.
- **Očekávaný výsledek:** Přihlášení uspěje, potvrzení se provede, kontakt se uloží a odhlášení relaci ukončí.
- **Důkaz:** E2E: navigace „Správa“ po přihlášení, formulář „Přihlášení“ po odhlášení. Odpovědi: přihlášení a odhlášení nesou přesměrování na `/sprava`, potvrzení z detailu a obě uložení kontaktu (vzorové i kopie) jsou `"status":"saved"`. Databáze: nová relace po kroku 1 a žádná po kroku 4 (podle otisku), C `confirmed` s řádkem auditu `booking.confirmed`, kontakt s vymyšleným telefonem (původní se po testu vrátí).

## TC-02-98: Každá z 25 akcí se správným Origin provede svůj účinek

- **AK:** TK-02/AK20
- **Typ:** pozitivní
- **Vrstva:** API, databáze
- **Předpoklady:** Všech 25 akcí, každá s vlastním cílem a platnou relací (pro odhlášení zvláštní). Origin je původ adresy. Tento test case je kontrolní případ „ochrana nebrání běžnému použití“ pro všechny akce; kontrolní větve ostatních test casů se opírají o stejné očekávání.
- **Kroky:**
  1. Test připraví cíle všech akcí a přečte jejich stav a počty řádků auditu (u nových služeb, blokací a ruční rezervace počet `service.created`, `block.created`, `booking.created`).
  2. Test pošle každou akci se správným Origin. Akce s více kroky pošle ve všech krocích (první odeslání, pak s otiskem z odpovědi; ruční rezervaci s varováním a volbou klienta třikrát; uložení služby jako přidání i úpravu). Přesměrování nenásleduje.
  3. Po každé akci test přečte stav cíle a audit. ID nové služby a blokace najde dotazem podle jedinečného názvu, resp. dne a času.
- **Očekávaný výsledek:** Každá akce provede účinek: `saved`, `confirm` u prvních odeslání mazání a hromadných operací, přesměrování u přihlášení, odhlášení, ruční rezervace a smazání rezervace a klienta, HTTP 200 bez stavu a s překresleným přehledem u potvrzení z přehledu.
- **Důkaz:** Pro každou akci vlastní odpověď podle matice a změněný stav cíle (nová, změněná nebo smazaná řádka, relace vznikla nebo zanikla) a řádek auditu tam, kde ho akce zapisuje (přihlášení a odhlášení audit nezapisují).

## TC-02-99: Cizí Origin u všech 25 akcí: kdo odmítl a rozdíl proti platné kopii

- **AK:** TK-02/AK14, TK-02/AK15, TK-02/AK16, TK-02/AK17
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Jako TC-02-98, jen s `Origin: https://evil.example`. Doplňuje TC-02-86, 88, 90 a 91, které jmenují jen rezervaci, přihlášení, odhlášení a potvrzení: AK14 až AK17 vycházejí z Z-3/AK1 („odeslání, která mění data“), takže matice pokrývá všechny akce. U cizího Origin může odmítnout už Next.js a aplikace se nespustí.
- **Kroky:**
  1. Test připraví cíle akcí a přečte jejich stav.
  2. Test pošle každou akci s cizím Origin (vícefázové ve všech krocích, uložení služby jako přidání i úpravu) a platnou cookie u akcí správy, odhlášení a potvrzení z přehledu. Po každém požadavku hned přečte stav cíle a počet řádků auditu, zapíše stav HTTP, tělo a hlavičky a vrstvu, která odmítla.
  3. Kontrola: po porovnání databáze každé akce pošle test tutéž kopii s vlastním Origin na týž cíl.
- **Očekávaný výsledek:** Všech 25 odeslání je odmítnuto, nic se nezmění a žádná odpověď neobsahuje data z databáze. Odmítnutí Next.js (HTTP 500) se uzná jen proti kontrole téže akce.
- **Důkaz:** Pro každou akci odmítnutí podle Pro automatizaci, zapsaná vrstva a stav cíle před a po shodný. Relace, pokusy a `booking_submissions` stejné, počet řádků auditu stejný. Kontrola: platná kopie provedla účinek podle matice.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Číslování.** TK-02 používá čísla od 61, protože kontrola test casů přijímá jen tvar `TC-nn-nn` a TK-02 tak sdílí číslo s US-02 (stejně jako TK-04). Tato dávka má `TC-02-81` až `TC-02-99`, první dávka TK-02 (`docs/test-cases/TK-02-opravneni-spravy.md`) `TC-02-61` až `TC-02-80`.
- **Navázání na první dávku.** Požadavek mimo prohlížeč, zachycení požadavku z prohlížeče, vložená relace majitelky (`testOwner`, cookie v hlavičce), vzorový a cílový záznam, kontrolní větev, pomocníci, které sada zatím nemá, a rozlišitelná data jsou popsané v oddílu Pro automatizaci první dávky a platí i tady. Tady cookie **platná je** (kromě odeslání z veřejných formulářů), takže jediná příčina odmítnutí je hlavička Origin. Odmítnutí kvůli přihlášení ověřuje první dávka.
- **Formuláře správy a zachycení odpovědi (`docs/decisions.md`, 2026-12-12, `useActionState`).** Hláška z minulého odeslání zůstává ve stránce, dokud nedojde nová odpověď. U každého odeslání z prohlížeče (vzorová zachycení, přihlášení, odhlášení, potvrzení, uložení kontaktu v TC-02-96 a 97) test nejdřív zachytí odpověď serverové akce (vzor `submitAndWaitForReply` v `pages/booking-page.ts`) a teprve po ní čte hlášku a databázi. Každé odeslání má vlastní odpověď serveru: stav HTTP a výsledek akce, včetně vzorového.
- **Jak aplikace Origin kontroluje (kód).** Každá serverová akce, která mění data, volá nejdřív `isFromThisSite()` (`app_src/src/app/request-guard.ts:8-18`): vezme hlavičku `origin` a adresu webu z `x-forwarded-host`, jinak `host`; odmítne chybějící Origin, `null`, chybějící adresu a Origin, který nejde přečíst; jinak porovná `new URL(origin).host` s adresou webu (hostitel a port, **schéma se nesrovnává**). Volají ho `createBookingAction` (`app_src/src/app/actions.ts:39`), `loginAction` (:72), `logoutAction` (:92), `confirmAction` (:100) a každá akce správy přes `run` (`admin-actions.ts:75`), tedy všech 25 akcí (4 veřejné a 21 akcí správy).
- **Jak Next.js Origin kontroluje (ověřeno čtením nainstalovaného Next.js 16.4.5, `app_src/node_modules/next/dist/server/app-render/action-handler.js:425-483`; za běhu neověřeno).** Aplikace nemá `serverActions.allowedOrigins` (`app_src/next.config.ts`). Chybějící Origin framework **propustí** (jen varování, :436-441). Cizí Origin i `null` (porovnává se `'null'` s adresou webu) framework odmítne: akci nespustí, odpoví **HTTP 500** a vykreslení stránky přeskočí (`skipPageRendering`, :442-479). Text chyby („Invalid Server Actions request.“) se v produkčním sestavení v odpovědi maskuje, proto se podle něj nepozná.
- **Odmítnutí, tři podoby (štítek `kód`, AK určuje jen „odmítne“).** (A) akce se stavem (rezervace, přihlášení, akce správy), odmítnutá **aplikací**: HTTP 200, `"status":"error"` a `"code":"FOREIGN_REQUEST"` (`refusedMarkers('FOREIGN_REQUEST')` v `support/replay.ts`; text „Formulář se nepodařilo ověřit. Načtěte prosím stránku znovu.“, `app_src/src/texts/cs.ts:386, 449`). (B) odmítnutí **frameworkem**: **právě HTTP 500**, bez stavu `saved` a `confirm` a bez dat z databáze v těle. Jiný stav 4xx nebo 5xx (např. 502, 404, 400) podobu B nesplňuje a je pád testu, protože framework jiný stav nevrací. Uznání podoby B navíc vyžaduje, aby **tatáž kopie s vlastním Origin** (stejné `next-action`, pole, cookie a cíl) vrátila HTTP 200 a očekávanou odpověď akce (kontrolní větev); jinak je 500 porucha serveru, ne ochrana. (C) akce bez stavu (`logoutAction`, `confirmAction`) odmítnutá **aplikací**: HTTP 200 bez účinku, **bez** přesměrování (`logoutAction` by po úspěchu vrátila `redirect("/sprava")`, v odpovědi `x-action-redirect`), bez `set-cookie`, které maže cookie, a u `confirmAction` bez překresleného přehledu (platná kopie ho nese, protože volá `revalidatePath`). Pro **cizí** Origin a `null` je přípustná A nebo B (u akcí bez stavu B nebo C); pro **chybějící** Origin jen A nebo C (stav HTTP 200), protože framework ho propouští. Odpověď se `"status":"saved"`, `"status":"confirm"` nebo `"code"` jiným než `FOREIGN_REQUEST` je u odmítnutí pád. Test do výsledku zapíše vrstvu: „framework“ (HTTP 500) nebo „aplikace“ (A, C). Kontrolu **aplikace** (`isFromThisSite`) dokazují jen test casy s chybějícím Origin (TC-02-94 a 95).
- **Důkaz odmítnutí.** Dvě věci dohromady: odpověď podle bodu výš a databáze beze změny. Databáze se čte **těsně před odmítaným odesláním a těsně po něm**, teprve potom se provádí kontrolní větev (oprávněný zápis by jinak zkreslil odečet). Porovnává se (1) celý řádek cíle (rezervace: `status`, `version`, `client_id`, `service_id`, `service_name`, `service_duration_minutes`, `service_price_czk`, `location`, `customer_name`, `customer_phone`, `customer_address`, `note`, `cancelled_by`, `source`, `form_token`, `starts_at`, `ends_at`, `created_at`; služba, karta a poznámka všechna pole a `version`; rozvrh, pravidla a kontakt všechny řádky), (2) **celkový počet řádků `audit_log`** (běží jeden worker, `playwright.config.ts:66`; zachytí se i řádek pod jiným ID, např. `client.created`) a u jedinečného `entity_id` nula řádků, (3) množina relací podle otisku (`token_hash`), (4) rezervace podle jména a kódu formuláře (`form_token`; `bookings` nemá adresu), pokusy o přihlášení a `booking_submissions` podle adresy testu v `x-forwarded-for`. U poznámek je `entity_id` ID **karty** (`clients/api.ts:131, 160, 184`). Test ověřuje i to, že odmítnutá kopie nevrátila data cíle (jména, telefony, `fingerprint`, `noteCount`).
- **Kontrolní větev (tatáž kopie jen s vlastním Origin).** Po porovnání databáze s odmítnutou kopií test pošle **tutéž** kopii (stejná pole, stejný otisk, stejné řešení ALTCHA a kód formuláře, stejná cookie, stejný cíl), liší se jen Origin. Protože odmítnutí nic nezměnilo, otisk i verze zůstávají platné. U vícefázových akcí otisk získá oprávněné první odeslání na týž cíl (jen se ptá). Zápis smí cíl změnit: cíl každé akce je vlastní a po porovnání už nic nečte. U sdílených záznamů (rozvrh, pravidla, kontakt) test po kontrole původní hodnoty vrátí. Kontrola ověřuje, že kopie umí provést účinek (viz „Odpovědi akcí, které nevrací `saved`“), takže odmítnutí způsobil Origin. **`BLOKOVÁNO` je jen chybějící prostředek** (cookie se nepoužila, zachycení nemá očekávaná pole, vzorová odpověď nemá čekaný tvar). Odpověď kontrolní větve s kódem `UNEXPECTED`, s jiným kódem nebo stavem, než se čeká, nebo jiným stavem HTTP než 200 je **pád testu** (chyba aplikace nebo kopie), ne `BLOKOVÁNO`.
- **Kontrolní uložení rozvrhu (TC-02-82, 92, 94, 98, 99).** Platný protějšek `saveScheduleAction` je `saved` jen tehdy, když žádná nezrušená, ještě neskončená rezervace v celé databázi (i vlastní) neleží mimo nově posílané hodiny (`app_src/src/modules/bookings/api.ts:561`); jinak aplikace odpoví `needs_confirmation`. Test to před kontrolou ověří dotazem; jinak `BLOKOVÁNO: rezervace mimo nové hodiny rozvrhu`, ne pád (`docs/test-cases/US-15-pracovni-doba.md`, AK33).
- **Matice akcí, které mění data (25), jejich fáze a platný protějšek.** **Veřejné (4):** `createBookingAction`, `loginAction`, `logoutAction`, `confirmAction`. **Správa (21):** `saveServiceAction`, `setServiceActiveAction`, `deleteServiceAction`, `saveScheduleAction`, `saveRulesAction`, `saveContactAction`, `confirmFromDetailAction`, `cancelBookingAction`, `updateBookingAction`, `createManualBookingAction`, `addBlockAction`, `removeBlockAction`, `deleteBookingAction`, `cancelRangeAction`, `deleteRangeAction`, `assignClientAction`, `updateClientAction`, `addNoteAction`, `updateNoteAction`, `deleteNoteAction`, `deleteClientAction`. **Důkaz se eviduje po kombinaci akce, fáze a podmínky:** `saveServiceAction` jsou dvě větve (prázdné `serviceId` = přidání, vyplněné = úprava), obě se zkoušejí; vícefázové akce (smazání rezervace a klienta, hromadné zrušení a smazání dnů, uložení rozvrhu a blokace přes rezervace, úprava rezervace s porušeným pravidlem, ruční rezervace) se zkoušejí **v každé fázi**: první odeslání (ptá se), u ruční rezervace i druhé (volba klienta) a odeslání s otiskem, které skutečně zapisuje (u ruční rezervace třetí). **Cookie podle akce:** `createBookingAction` a `loginAction` jsou bez cookie majitelky; **`logoutAction` a `confirmAction` se zkoušejí s platnou cookie vlastní relace** (bez ní by neudělaly nic ani bez ochrany: odhlášení bez relace nemá co smazat, potvrzení bez přihlášení modul odmítne), pro odhlášení každá kopie s vlastní relací, aby kontrola nepřišla o relaci; akce správy s platnou cookie. Platný protějšek: `"status":"saved"` u služeb, rozvrhu, pravidel, kontaktu, potvrzení z detailu, zrušení, úpravy, blokací, přiřazení klienta, karty a poznámek; **hlavička přesměrování** u přihlášení (nová relace a `set-cookie`), odhlášení (smazaná relace), ruční rezervace (`/sprava/rezervace/<id>`, nová řádka), smazání rezervace (`/sprava`, řádka smazána) a smazání klienta (`/sprava/klienti`, karta smazána); HTTP 200 s překresleným přehledem u `confirmAction` (rezervace `confirmed`, audit `booking.confirmed`); `"status":"saved"` s uloženou rezervací u `createBookingAction`; `"status":"confirm"` u **prvního** odeslání smazání rezervace a klienta, hromadného zrušení a smazání dnů. Akce s přesměrováním vrací HTTP 200 s hlavičkou `x-action-redirect` (`<cesta>;<typ>`, porovnává se část před středníkem; 303 jen bez JavaScriptu; ověřeno v Next.js 16.4.5, `action-handler.js:860-865, 267`).
- **Hodnoty Origin.** „Vlastní“ je původ adresy, na kterou test posílá požadavek (`new URL(url).origin`, např. `http://127.0.0.1:<port>`, port z `playwright.config.ts:15`; hlavička `host` je u požadavku mimo prohlížeč stejná adresa). „Cizí“ je `https://evil.example` (z AK14), další cizí podoby jsou v TC-02-83 a TC-02-87. „null“ je řetězec `null`. „Chybějící“ je požadavek bez hlavičky `origin`; sada na to potřebuje `withoutHeader('origin')` (dnes `CapturedSubmission.of` hlavičku `origin` vyžaduje a `send` hlavičky nemění). Neověřeno: že `APIRequestContext` Playwrightu k požadavku sám žádné `Origin` nepřidá; kdyby přidal, je výsledek u TC-02-94 a 95 `BLOKOVÁNO` (test by neposlal to, co tvrdí).
- **Veřejné formuláře (rezervace, přihlášení).** Rezervace: kopie s novým `formToken` a čerstvým řešením ALTCHA spočítaným v Node (`support/altcha.ts`, `docs/decisions.md`, „ALTCHA v testech“), novým jedinečným jménem, telefonem a jiným volným časem; aplikace při odmítnutí Origin vrací dřív, než řešení spotřebuje (`actions.ts:39` je před `createBooking`), takže tatáž kopie s vlastním Origin pak projde. Přihlášení: kopie s polem `password` nahrazeným heslem z fixtury `ownerPassword` (`docs/test-cases/US-08-prihlaseni-majitelky.md`); zachycení vzniká jedním odesláním špatného hesla v prohlížeči (jeden neúspěšný pokus z adresy testu, pod limitem 5). Obě kopie jdou s adresou testu v `x-forwarded-for`.
- **Ozvěna vlastního vstupu a zakázané klíče.** Při odmítnutí akce správy vracejí odeslané hodnoty zpět (`admin-actions.ts:61-84`); test v odpovědi hledá jen hodnoty z databáze, které sám neposlal, a zakázané klíče nejvyšší úrovně `fingerprint`, `noteCount`, `affected`, `kept`, `violations`, `done`, `clients` (jen jako klíče, ne podřetězec: ozvěna pole `confirm` v `values` nese otisk s klíčem `"violations"`, `api.ts:287`). Pomocníci kopie (izolovaný klient bez uložených cookie, změna a odebrání hlaviček `origin` a `cookie`, zachycení hlaviček odpovědi, odeslání bez následování přesměrování, ověření typu a polí vzorové kopie, katalog akcí) jsou popsaní v první dávce, „Co sada zatím nemá“, body (f) až (h).
- **Co se nepočítá.** Schéma Origin (`https://127.0.0.1:<port>` místo `http://`) aplikace ani Next.js neodmítnou, protože porovnávají jen hostitele a port (`request-guard.ts:14`). Na stejném hostiteli a portu nemůže zároveň poslouchat jiný web, takže nejde o „Origin cizího webu“ z AK14. Sada takový případ netestuje; nález nízké závažnosti v hlášení analytika.
- **Úklid a izolace.** Relace, rezervace, služby, karty a blokace vytvořené testem se po něm smažou, i když padne. Relace vzniklé přihlášením v kontrolní větvi test najde porovnáním množiny `token_hash` před a po. Adresa v `x-forwarded-for` je jedinečná pro každý test (`support/fixtures.ts`); vlastní řádky `login_attempts` testu se po něm smažou (celkový limit 20 neúspěšných pokusů za 15 minut je společný všem adresám, `app_src/src/modules/auth/domain/login-limit.ts:3-7`). Globální nastavení se po každé kontrolní větvi vrátí a hromadné operace a blokace mají vlastní dny.
- **Sdílený stav, otisky a ruční rezervace.** První dávka, Společné, „Sdílený stav“ a „Ozvěna“: otisk je svázaný s cílem (`api.ts:287, 441-455, 507-515, 563, 749, 789, 835`); ruční rezervace s varováním a volbou klienta má tři odeslání (zapisující je třetí, `api.ts:457-466`); kopie úpravy rezervace nese současná pole cíle kromě měněného.

### TC-02-81

- Akce: `saveServiceAction` (`app_src/src/app/sprava/admin-actions.ts:98-103`, prázdné `serviceId` = přidání), `setServiceActiveAction` (:105-109), `deleteServiceAction` (:111-113). AK10 odkazuje na operace z AK6. Vzorové zachycení pěti operací na vzorových službách. Služba N nemá ID: porovnává se počet řádků `service.created` těsně před a po každém požadavku.

### TC-02-82

- Akce: `saveScheduleAction` (`admin-actions.ts:119-137`), `saveRulesAction` (:139-149), `saveContactAction` (:151-153). Test čte a po testu vrací `weekly_schedule`, `booking_rules` a `contact` (`testSettings`, `testContact`). Počet řádků auditu `schedule.updated`, `rules.updated`, `contact.updated` se čte těsně před a po každé odmítnuté kopii; kontrolní zápisy přijdou až po porovnání.

### TC-02-83

- Porovnává se hostitel včetně portu (`new URL(origin).host`, `request-guard.ts:14`; Next.js stejně, `action-handler.js:426-446`). Hodnoty: (a) `http://127.0.0.1:<port + 1>`, (b) `http://localhost:<port>`, (c) `http://127.0.0.1.evil.example:<port>`, (d) `http://evil.example`. Přípustná podoba A nebo B (B jako HTTP 500, viz Společné).

### TC-02-84

- Akce: `updateClientAction` (`admin-actions.ts:320-332`), `addNoteAction` (:334-340), `updateNoteAction` (:342-353), `deleteNoteAction` (:355-361), `assignClientAction` (:309-315) a potvrzení s výběrem karty (`confirmFromDetailAction` :159-165 a `confirmAction`, pole `client`). Smazání klienta řeší TC-02-85 (všechny operace kartotéky M-6 jsou tedy v TC-02-84 a 85).
- Přehled a detail jsou dvě potvrzení: z přehledu odmítne `confirmAction` (podoba B nebo C), z detailu `confirmFromDetailAction` (A nebo B).
- `entity_id` poznámek je ID karty. Hledané hodnoty: jméno, telefon, adresa K1 a texty P1 a P2.
- **Čtení kartotéky s cizím Origin se netestuje.** AK12 mluví o operacích, které se „pošlou“; kontext story (Z-3/AK1) vztahuje ochranu Origin na formuláře, které mění data. Stránky (`GET`) `isFromThisSite` nevolají a žádnou kontrolu Origin nemají; čtení bez přihlášení řeší TC-02-77 v první dávce.

### TC-02-85

- Akce: `deleteClientAction` (`admin-actions.ts:366-378`). První odeslání bez `confirm` nic nemaže, ale vrací počet poznámek a otisk (`clients/api.ts:207-208`); odeslání s otiskem karty a jejích poznámek v jejich verzích kartu i poznámky smaže. Otisk test přečte z odpovědi prvního odeslání s vlastním Origin a platnou cookie na K2 (jen se ptá); nepředvídá se. Musí být neprázdný, jinak `BLOKOVÁNO`.

### TC-02-86

- Akce: `createBookingAction` (`actions.ts:31-67`). Druhý čas nabídky původního dne by po uložení V ležel uvnitř V a kopie by narazila na `SLOT_TAKEN` (`bookings/domain/availability.ts:117-124`); test proto vybere čas z nabídky po uložení V, jinak `BLOKOVÁNO`. Kopie nese pole `name`, `phone`, `time`, `formToken`, `altcha` vyměněná za hodnoty C.
- Rezervace C před uložením neexistuje, takže její `entity_id` není znám: audit se hledá v okně kolem odeslání: počet řádků `booking.created` s `occurred_at` od okamžiku těsně před krokem 3 (čas databáze `now()` přečtený před odesláním) je 0.

### TC-02-87

- Čtyři hodnoty Origin (a) až (d); každá kopie má vlastní čas, který zůstává volný po V i po ostatních kopiích. Kontrola každé kopie je **tatáž** kopie (stejné jméno, čas, token, řešení) s vlastním Origin, takže platnost se dokládá pro každou kopii zvlášť, ne jen pro (a). Nenajde-li test pět takových časů ve dni D, použije další otevřené dny, jinak `BLOKOVÁNO`.

### TC-02-88

- Kód: `loginAction` při odmítnutí Origin vrací dřív, než zapíše pokus (`actions.ts:72-75`). Kontrola: odpověď nese hlavičku přesměrování na `/sprava` a `set-cookie` s `__Host-session` (ne `saved`, přihlášení po úspěchu volá `redirect`, :81-88).

### TC-02-89

- Kód: `texts.errors.LOGIN_FAILED` (`cs.ts:447`), štítek `kód`. Pokusy se čtou podle adresy testu. Z adresy testu vzniknou nejvýš tři pokusy (vzor, špatné heslo s vlastním Origin, správné heslo), tedy pod limitem pěti neúspěšných.

### TC-02-90

- Akce: `logoutAction` (`actions.ts:91-97`, bez stavu, podoba B nebo C). Kód: s cizím Origin se akce vrátí před smazáním relace (:92).
- S1 se vloží do prohlížeče a po odhlášení z ní zbyde jen zachycený požadavek; kopie nese cookie S2.

### TC-02-91

- Potvrzení z přehledu (`confirmAction`, `actions.ts:99-110`, podoba B nebo C) a z detailu (`confirmFromDetailAction`, `admin-actions.ts:159-165`, podoba A nebo B). Kopie z detailu nese `version`.

### TC-02-92

- Kód: aplikace `null` odmítá výslovně (`request-guard.ts:12`); Next.js ho odmítne také (HTTP 500, viz Společné), takže u `null` je podoba B očekávaná a podoba A/C jen záložní. Zapsaná vrstva dokazuje, kdo rozhodl.
- Cookie podle akce: viz „Matice akcí“; odhlášení a potvrzení z přehledu s platnou cookie vlastní relace.

### TC-02-93

- Otisk (`confirm`) pro každou akci získá test z odpovědi **oprávněného prvního odeslání** se správným Origin; chybí-li, `BLOKOVÁNO`. U ruční rezervace jsou oprávněná odeslání dvě (první vrátí otisk varování, druhé s `confirm` vrátí `clients.checked`) a odmítá se třetí (`api.ts:457-466`).
- **Úprava rezervace.** Změna jen jména se zapíše hned a první odeslání žádný otisk nevrátí (`moved` je nepravdivé při stejném čase, délce a místě, `api.ts:340-365, 398-404`). Pro tuto akci se proto volí přesun rezervace na **čas mimo mřížku časů** (otevřený den, jinak volný čas, posunutý o 5 minut): pravidlo `NOT_ON_GRID` se dá potvrdit (`availability.ts:98`), takže oprávněné první odeslání vrátí `"status":"confirm"` s otiskem a databáze po něm zůstane stejná (ověřuje se). Kdyby první odeslání rezervaci rovnou změnilo, je výsledek `BLOKOVÁNO` (příprava je špatná).
- Uložení rozvrhu: nový rozvrh nechá rezervaci O mimo hodiny (druhé odeslání s `confirm`); globální rozvrh se po porovnání vrací. Blokace přes rezervaci P: druhé odeslání s `confirm`.
- Hromadné zrušení a smazání dnů mají každé vlastní den; množina dotčených ID z odpovědi prvního odeslání musí obsahovat jen rezervace testu, jinak `BLOKOVÁNO` (`bookings/db/repository.ts:27-58`).

### TC-02-94

- Matice 25 akcí jako v TC-02-92, jen bez hlavičky `origin` (`withoutHeader`). Kód: Next.js požadavek bez Origin propustí (`action-handler.js:436-441`), takže odmítne aplikace (`request-guard.ts:12`, `actions.ts:39, 72, 92, 100`, `admin-actions.ts:75`); test case dokazuje kontrolu aplikace. Přípustná je jen podoba A nebo C s HTTP 200; jiný stav HTTP je pád.
- U `confirmAction` s odmítnutím aplikací vrací odpověď HTTP 200 bez překresleného přehledu a bez účinku (`actions.ts:100`: návrat před `revalidatePath`). Kontrola s vlastním Origin vrací HTTP 200 s překresleným přehledem a rezervace je `confirmed`.

### TC-02-95

- Osm zapisujících druhých kroků jako v TC-02-93, jen bez hlavičky `origin`; příprava (otisky, změna rezervace s `NOT_ON_GRID`) stejná. Přípustné jen A nebo C.

### TC-02-96

- Kopie „B“ bere čas, který je volný po uložení „A“ (jako v TC-02-86). Zachycení vzniká z prohlížeče se skutečným widgetem ALTCHA. Adresa v `x-forwarded-for`. `data-testid="confirmation"` na stránce potvrzení.

### TC-02-97

- Přihlášení s heslem z `ownerPassword`. Kopie uložení kontaktu: vzorové uložení je výslovně zachycené (`saveContactAction`) a kopie nese cookie z prohlížeče a Origin původu adresy. Odpověď přihlášení a odhlášení nese hlavičku přesměrování (ne stav `saved`).

### TC-02-98

- Kopie všech 25 akcí se správným Origin, ve všech fázích podle matice; u akcí s přesměrováním se přesměrování nenásleduje. Odpověď `saved` ID nové služby a blokace nenese, proto se ID hledá v databázi.

### TC-02-99

- Doplňuje TC-02-86, 88, 90 a 91. Zápis vrstvy: „framework“ (HTTP 500, v těle není `"code":"FOREIGN_REQUEST"`) nebo „aplikace“ (A: HTTP 200 a `FOREIGN_REQUEST`; C: HTTP 200 bez účinku). Kontrola se dělá po porovnání databáze každé akce na tomtéž cíli (u akcí s přesměrováním HTTP 200 s `x-action-redirect`).
