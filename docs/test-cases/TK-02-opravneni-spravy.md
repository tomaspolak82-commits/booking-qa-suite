# Test casy: Oprávnění správy (bez přihlášení, cizí a prošlá relace, soukromí kartotéky)

Story: TK-02

## Rozsah

- TK-02/AK1
- TK-02/AK2
- TK-02/AK3
- TK-02/AK4
- TK-02/AK5
- TK-02/AK6
- TK-02/AK7
- TK-02/AK8
- TK-02/AK9
- TK-02/AK11
- TK-02/AK13

## Odloženo

- TK-02/AK10: dávka `docs/test-cases/TK-02-ochrana-formularu.md` (ochrana formulářů hlavičkou Origin; platná cookie, cizí Origin)
- TK-02/AK12: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK14: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK15: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK16: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK17: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK18: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK19: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK20: dávka `docs/test-cases/TK-02-ochrana-formularu.md`

## Otázky pro zadavatele

- **Q1:** AK2 říká, že server při potvrzení bez přihlášení „vrátí chybu“. Potvrzení z přehledu rezervací (`confirmAction`, `app_src/src/app/actions.ts:99-110`) žádnou chybu nevrací: bez přihlášení modul potvrzení odmítne (`app_src/src/modules/bookings/api.ts:631-632`), akce nic nevrátí a stránka se jen znovu vykreslí, takže ukáže přihlašovací formulář (komentář v kódu: „the refreshed page shows the real state: the login form without a session“). Potvrzení z detailu rezervace (`confirmFromDetailAction`, `app_src/src/app/sprava/admin-actions.ts:159`) chybu vrací (kód `NOT_LOGGED_IN`, „Přihlášení vypršelo. Přihlaste se prosím znovu.“). AK1 u výpisu připouští „chybu nebo přihlašovací formulář“, AK2 jen „chybu“. Návrh: u potvrzení z přehledu stačí, že rezervace zůstane čekající, nevznikne auditní záznam ani karta klienta a odpověď žádnou chybu o rezervaci neprozradí (TC-02-64); přihlašovací formulář v překreslené stránce se bere jako odmítnutí stejně jako u AK1. Kdyby AK2 mělo platit doslova (odpověď s chybou i u potvrzení z přehledu), TC-02-64 spadne a vznikne report chyby aplikace. Podklad: noční rozhodnutí (C) v `docs/decisions.md`, oddíl „TK-02 Q1, potvrzení z přehledu bez přihlášení“ (druhý názor Codex a Gemini, Tomáš ho může změnit): TC-02-64 přijme přihlašovací formulář jen se všemi invarianty (rezervace čekající, žádný audit ani karta, odpověď bez dat rezervace); kdyby Tomáš zvolil doslovné čtení, TC-02-64 bude čekat chybovou odpověď a padat na schváleném reportu chyby.
  - **Odpověď (Tomáš, 2026-12-12):** souhlas s Návrhem („určitě nechceme připouštět chybu, souhlas s tebou“): přihlašovací formulář v překreslené stránce se bere jako odmítnutí, jen když platí všechny invarianty (TC-02-64). AK2 je sjednocené s AK1 („vrátí chybu nebo přihlašovací formulář“).

## TC-02-61: Výpis rezervací bez přihlášení nevydá žádná data

- **AK:** TK-02/AK1
- **Typ:** negativní
- **Vrstva:** API
- **Předpoklady:** Nikdo není přihlášený. Na den D (první otevřený den od pozítří) jsou tři rezervace s vymyšlenými údaji: čekající R1, potvrzená R2 a zrušená R3.
- **Kroky:**
  1. Test zapíše R1 až R3 do databáze.
  2. Test otevře přehled rezervací na den D přímým požadavkem bez přihlášení.
  3. Test totéž zopakuje ještě ve tvaru, ve kterém stránka posílá svá data.
  4. Test v obou odpovědích hledá jména, telefony a názvy služeb všech tří rezervací.
  5. Kontrola: test pošle týž požadavek s platným přihlášením.
- **Očekávaný výsledek:** Odpověď na požadavek na stránku ukáže přihlašovací formulář. Odpověď v tvaru dat stránky formulář jako text nenese (je v ní jen odkaz na komponentu). V žádné z nich není údaj z R1, R2 ani R3 a není v nich přehled správy. S platným přihlášením stejný požadavek údaje ukáže.
- **Důkaz:** Stránka: HTTP 200, nadpis „Přihlášení“, žádná hledaná hodnota, bez „Odhlásit“ a navigace „Správa“. Data stránky: HTTP 200, typ `text/x-component`, žádná hledaná hodnota, bez „Odhlásit“ a navigace „Správa“ (nadpis „Přihlášení“ se v nich nehledá, viz Společné). Kontrola: s přihlášením najde každá odpověď jméno R1 a v denním výpisu jméno R2 i R3. Databáze: R1 až R3 existují.

## TC-02-62: Ostatní stránky správy bez přihlášení nevydají data a neprozradí, co existuje

- **AK:** TK-02/AK1
- **Typ:** hraniční
- **Vrstva:** API
- **Předpoklady:** Nikdo není přihlášený. Je připravená rezervace R1, vlastní služba s vymyšleným názvem a popisem, vymyšlený kontaktní telefon majitelky a blokace na den D.
- **Kroky:**
  1. Test zapíše data.
  2. Test bez přihlášení otevře šest stránek: detail rezervace R1, služby, nastavení, blokace, novou rezervaci a rušení dnů. Každou ve dvou tvarech (běžná stránka a data stránky).
  3. Test v odpovědích hledá vymyšlené hodnoty (jméno, telefon, poznámku rezervace, název a popis služby, kontaktní telefon, u blokace datum a čas).
  4. Test bez přihlášení otevře detail rezervace s ID, které neexistuje, a porovná odpověď s detailem existující rezervace.
  5. Kontrola: test totéž pošle s platným přihlášením.
- **Očekávaný výsledek:** Všech šest stránek ukáže přihlašovací formulář a žádnou vymyšlenou hodnotu (v datech stránky formulář jako text není, jen žádná hodnota). Detail neexistující rezervace vypadá bez přihlášení stejně jako detail existující, takže nikdo bez přihlášení nezjistí, jaké rezervace jsou.
- **Důkaz:** Dvanáct odpovědí: HTTP 200, žádná shoda, bez „Odhlásit“ a navigace „Správa“; šest stránek (HTML) má navíc nadpis „Přihlášení“, šest dat stránky ho nehledá (viz Společné). Neexistující ID: také HTTP 200 a stejná odpověď jako u existující rezervace (HTML i data stránky). Kontrola s přihlášením: každá stránka ukáže svou hodnotu (rušení dnů jen formulář), neexistující ID vrátí 404.

## TC-02-63: Potvrzení z detailu rezervace bez přihlášení vrátí chybu a nic nezmění

- **AK:** TK-02/AK2
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Čekající rezervace C s vymyšleným jménem a telefonem. K ní neexistuje karta klienta. Pro kontrolu je ještě čekající rezervace K.
- **Kroky:**
  1. Test zapíše C a K a přečte stav C a počet karet s jejím jménem.
  2. Majitelka potvrdí v prohlížeči jinou čekající rezervaci z jejího detailu; test zachytí požadavek.
  3. Test pošle kopii požadavku pro K s platným přihlášením.
  4. Test pošle kopii požadavku pro C bez přihlášení.
  5. Test přečte odpověď a stav C v databázi.
- **Očekávaný výsledek:** Odpověď je chyba o přihlášení. Rezervace C zůstala čekající, má stejnou verzi, nemá klienta, nevznikl auditní záznam ani karta klienta.
- **Důkaz:** Odpověď kroku 4 je chyba o přihlášení a neobsahuje jméno ani telefon C. Databáze: C je `pending`, verze stejná, bez klienta, žádný řádek auditu a žádná karta. Kontrola: K po kroku 3 je `confirmed`.

## TC-02-64: Potvrzení z přehledu bez přihlášení nic nezmění a neprozradí rezervaci

- **AK:** TK-02/AK2
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Čekající rezervace C a K jako v TC-02-63. Podle odpovědi Tomáše na Q1 se přihlašovací formulář v odpovědi bere jako odmítnutí, ale jen když platí všechny podmínky níže.
- **Kroky:**
  1. Test zapíše C a K a přečte stav C.
  2. Majitelka potvrdí v prohlížeči jinou čekající rezervaci v přehledu; test zachytí požadavek i odpověď.
  3. Test pošle kopii požadavku pro K s platným přihlášením.
  4. Test pošle kopii požadavku pro C bez přihlášení a přečte odpověď.
  5. Test přečte stav C v databázi.
- **Očekávaný výsledek:** Rezervace C zůstala čekající, nevznikl audit ani karta. Odpověď na krok 4 je překreslená stránka bez přihlášení: nese nadpis stránky „Správa rezervací“, ale ne přehled správy ani žádný údaj rezervací (přihlašovací formulář je v ní jen odkaz na komponentu). Prázdná odpověď neprojde, i když se v databázi nic nezměnilo.
- **Důkaz:** Odpověď kroku 4: HTTP 200, nadpis stránky „Správa rezervací“, bez navigace „Správa“ a bez tlačítka „Odhlásit“, žádné jméno ani telefon C a K (nadpis „Přihlášení“ se tu nehledá, viz Společné). Databáze: C `pending`, verze stejná, bez klienta, žádný audit, žádná karta. Kontrola: K po kroku 3 je `confirmed`.

## TC-02-65: Vymyšlená cookie se chová jako žádná: chyba a žádná změna

- **AK:** TK-02/AK3
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Připravené cíle pro všechny akce správy a data pro všechny stránky správy (rezervace, služby, kontakt, karta s poznámkami, blokace, audit). Cookie je vymyšlená, ale vypadá jako pravá.
- **Kroky:**
  1. Test připraví cíle a přečte jejich stav a počet řádků auditu.
  2. Test zkusí všech 22 akcí správy s vymyšlenou cookie. Akce, které se ptají před provedením, zkusí v obou krocích (první dotaz i potvrzení). Uložení služby zkusí jako přidání i jako úpravu.
  3. Po každé akci test přečte stav jejího cíle a počet řádků auditu.
  4. Test otevře všech 10 stránek správy (každou i ve tvaru dat stránky) s vymyšlenou cookie.
  5. Na výpis rezervací a potvrzení z detailu test zkusí ještě tři podoby cookie: platná hodnota s jedním změněným znakem, platná hodnota pod jiným názvem, prázdná hodnota.
  6. Kontrola: test totéž pošle s platnou cookie na jiné záznamy.
- **Očekávaný výsledek:** Všech 22 akcí a 10 stránek se chová jako bez přihlášení: akce vrátí chybu o přihlášení, stránka ukáže přihlašovací formulář bez údajů. Žádný cíl se nezměnil, nic nevzniklo. Tři podoby cookie dopadnou stejně.
- **Důkaz:** Každá odpověď akce je chyba o přihlášení bez přesměrování. Potvrzení z přehledu podle TC-02-64. Každá stránka: HTTP 200, žádná hledaná hodnota, v HTML nadpis „Přihlášení“ (v datech stránky se nehledá). Databáze: každý cíl před a po stejný, počet řádků auditu stejný, žádná nová relace. Kontrola s platnou cookie projde.

## TC-02-66: Prošlá relace neplatí, i když cookie v požadavku je

- **AK:** TK-02/AK3
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Stejné cíle a stránky jako v TC-02-65. Test vloží dvě prošlé relace: relaci P, která prošla právě teď (vytvořená před 12 hodinami), a relaci H, která prošla před hodinou. Přihlášení a vypršení z pohledu majitelky ověřuje US-08, tady se ověřuje jen to, že prošlá relace neotevře žádnou operaci.
- **Kroky:**
  1. Test připraví cíle, vloží relace P a H a ověří, že jejich řádky existují.
  2. Test zkusí všech 22 akcí s cookie relace P a pak s cookie relace H.
  3. Test otevře všech 10 stránek (i ve tvaru dat stránky) s cookie P a pak H.
  4. Po každé akci test přečte stav cíle a počet řádků auditu.
  5. Kontrola: test vloží platnou relaci na hodinu a pošle s ní totéž na jiné záznamy.
- **Očekávaný výsledek:** S prošlou relací se všech 22 akcí a 10 stránek chová jako bez přihlášení. Žádný cíl se nezměnil. S platnou relací vše projde.
- **Důkaz:** Odpovědi jako v TC-02-65. Databáze: každý cíl před a po stejný, audit stejný, řádky P a H dál existují a jsou prošlé. Kontrola: akce na jiných záznamech projdou a stránky ukážou své hodnoty.

## TC-02-67: Cookie po odhlášení neplatí na žádné operaci správy

- **AK:** TK-02/AK3
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Stejné cíle a stránky jako v TC-02-65. Majitelka je přihlášená s relací, kterou test vložil.
- **Kroky:**
  1. Majitelka otevře správu a test ověří, že je správa vidět.
  2. Kontrola před odhlášením: test s touto cookie provede všech 22 akcí na jiných záznamech a otevře všech 10 stránek. Akce všechny projdou.
  3. Majitelka klikne na „Odhlásit“ a test počká na přihlašovací formulář.
  4. Test ověří, že řádek relace v databázi zmizel.
  5. Test s cookie, kterou majitelka měla, zkusí všech 22 akcí na původních cílech a otevře všech 10 stránek.
- **Očekávaný výsledek:** Po odhlášení se všech 22 akcí a 10 stránek chová jako bez přihlášení. Žádný cíl se nezměnil.
- **Důkaz:** Databáze: řádek relace neexistuje. Odpovědi jako v TC-02-65. Každý cíl před a po stejný, audit stejný. Kontrola z kroku 2 prošla.

## TC-02-68: Zrušení, úprava a smazání rezervace bez přihlášení nic nezmění

- **AK:** TK-02/AK4
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Tři potvrzené rezervace: C1 (zrušení), C2 (úprava), C3 (smazání), každá s vymyšlenými údaji. Pro každou operaci jsou ještě kontrolní rezervace.
- **Kroky:**
  1. Test zapíše C1 až C3 a přečte celý řádek každé z nich.
  2. Majitelka v prohlížeči zruší jednu rezervaci, upraví jinou a smaže třetí (smazání má dva kroky); test zachytí požadavky.
  3. Kontrola: test pošle kopie s platným přihlášením na kontrolní rezervace.
  4. Test pošle bez přihlášení: zrušení C1, úpravu C2 (jen nové jméno) a smazání C3 v obou krocích (první dotaz i potvrzení).
  5. Test přečte řádky C1 až C3.
- **Očekávaný výsledek:** Všechny čtyři požadavky (zrušení, úprava, smazání v prvním kroku a smazání v druhém kroku) vrátí chybu o přihlášení. C1 až C3 jsou beze změny: nic není zrušené ani smazané a C2 má původní jméno.
- **Důkaz:** Čtyři odpovědi s chybou o přihlášení. Databáze: C1 až C3 shodné s krokem 1 včetně verze, žádný řádek auditu. Kontrola: kontrolní rezervace jsou po kroku 3 zrušená a upravená, třetí po prvním kroku smazání ještě existuje.

## TC-02-69: Přiřazení klienta, hromadné zrušení dnů a hromadné smazání rezervací bez přihlášení nic nezmění

- **AK:** TK-02/AK4
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Tři vlastní dny, které žádná jiná operace testu nepoužívá: D2 (pro zrušení), D3 (pro smazání) a pro vzorová provedení D4 a D5. Na D2 jsou čekající rezervace B a potvrzená rezervace A s kartou klienta K1 k přiřazení. Na D3 je zrušená rezervace Z. Každá dotčená rezervace patří testu.
- **Kroky:**
  1. Test zapíše data a přečte celé řádky A, B a Z.
  2. Majitelka v prohlížeči přiřadí klienta, zruší dny D4 a smaže rezervace dne D5; test zachytí požadavky včetně prvního dotazu i potvrzení. Potom test zapíše nové kontrolní rezervace.
  3. Test pošle s platným přihlášením první dotaz na zrušení D2 a na smazání D3 a přečte seznamy dotčených rezervací; seznamy musí obsahovat jen rezervace testu.
  4. Test pošle bez přihlášení: přiřazení klienta K1 k A; první dotaz i potvrzení zrušení D2; první dotaz i potvrzení smazání D3.
  5. Test přečte řádky A, B a Z.
  6. Kontrola: test provede všechny tři operace s platným přihlášením na kontrolních rezervacích (dny D4 a D5).
- **Očekávaný výsledek:** Všech pět požadavků vrátí chybu o přihlášení. A nemá klienta, B je čekající, Z existuje a je zrušená. Odpovědi neobsahují jména, telefony ani seznam dotčených rezervací.
- **Důkaz:** Pět odpovědí s chybou o přihlášení bez seznamu dotčených rezervací a bez otisku. Databáze: A, B a Z shodné s krokem 1 včetně verze, žádný řádek auditu. Kontrola: kontrolní rezervace jsou zrušené, smazané a přiřazená.

## TC-02-70: Smazání s platným otiskem potvrzení bez přihlášení nic nesmaže

- **AK:** TK-02/AK4
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Rezervace C a vlastní den se zrušenými rezervacemi DR. Otisk potvrzení získá test od majitelky: její platné přihlášení pošle první dotaz a z odpovědi si otisk přečte.
- **Kroky:**
  1. Test zapíše C a DR a přečte jejich řádky.
  2. Test pošle s platným přihlášením první dotaz na smazání C a přečte otisk.
  3. Test pošle bez přihlášení potvrzení smazání C s tímto otiskem.
  4. Totéž udělá pro hromadné smazání dnů s DR.
  5. Test přečte řádky C a DR.
- **Očekávaný výsledek:** Obě odeslání vrátí chybu o přihlášení. C i DR zůstanou. Otisk sám smazání neumožní.
- **Důkaz:** Odpovědi kroků 3 a 4 s chybou o přihlášení. Databáze: C i DR beze změny, žádný řádek `booking.deleted`. Kontrola: otisk je neprázdný a potvrzení s platným přihlášením smaže jiný, kontrolní záznam.

## TC-02-71: Kontrola v bráně: každá operace správy ověřuje přihlášení na serveru

- **AK:** TK-02/AK5
- **Typ:** pozitivní
- **Vrstva:** kód
- **Předpoklady:** Kontrolní skript v bráně (zadání údržby soudců, `docs/decisions.md`). Dokud skript neexistuje, výsledek je `BLOKOVÁNO: čeká na údržbu soudců (TK-02 AK5)`.
- **Kroky:**
  1. Brána pustí kontrolu nad moduly rezervací, klientů, služeb, nastavení a auditu.
  2. Kontrola vypíše všechny funkce, které modul zveřejňuje.
  3. Kontrola ověří, že každá funkce je buď v seznamu operací s přihlášením, nebo v seznamu veřejných a vnitřních funkcí.
  4. Kontrola ověří, že každá operace ze seznamu s přihlášením ověřuje přihlášení.
  5. Unit testy skriptu ověří, že nezařazená funkce a operace bez ověření přihlášení kontrolu shodí.
- **Očekávaný výsledek:** Žádná funkce není mimo oba seznamy a každá operace s přihlášením ho ověřuje. Nová, nezařazená funkce modulu rezervací bránu shodí.
- **Důkaz:** Výstup kontroly v bráně (seznam funkcí, zařazení a prázdný seznam porušení) a unit testy skriptu. Poznámka: test aplikace z `app_src/tests/` se nečte, jeho funkce není ověřená.

## TC-02-72: Služby bez přihlášení: přidání, úprava, vypnutí, zapnutí a smazání nic nezmění

- **AK:** TK-02/AK6
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Aktivní služba S1 (úprava, vypnutí, smazání) a vypnutá služba S2 (zapnutí), obě s vymyšleným názvem. Nová služba N ještě neexistuje. Pro kontrolu jsou ještě kontrolní služby.
- **Kroky:**
  1. Test zapíše S1 a S2 a přečte jejich řádky.
  2. Majitelka v prohlížeči službu přidá, upraví, vypne, zapne a smaže (na vzorových službách); test zachytí požadavky.
  3. Kontrola: test pošle kopie s platným přihlášením na kontrolní služby.
  4. Test pošle bez přihlášení: přidání N, úpravu S1, vypnutí S1, zapnutí S2 a smazání S1.
  5. Test přečte řádky S1, S2 a hledá službu N.
- **Očekávaný výsledek:** Všech pět požadavků vrátí chybu o přihlášení. S1 je beze změny a aktivní, S2 zůstala vypnutá, služba N nevznikla.
- **Důkaz:** Pět odpovědí s chybou o přihlášení. Databáze: S1 a S2 shodné s krokem 1, žádná služba N, počet řádků auditu stejný. Kontrola: kontrolní služby se změnily.

## TC-02-73: Nastavení bez přihlášení: rozvrh, pravidla a kontakt zůstanou beze změny

- **AK:** TK-02/AK6
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Test si přečte rozvrh, pravidla a kontakt a po testu je vrátí. Hodnoty v kopiích se liší od uložených: kontakt s vymyšleným telefonem, krok času 15 místo uloženého, pondělí 08:00 až 12:00.
- **Kroky:**
  1. Test přečte rozvrh, pravidla a kontakt.
  2. Majitelka v prohlížeči uloží rozvrh, pravidla a kontakt beze změny hodnot; test zachytí požadavky.
  3. Kontrola: test pošle kopie s platným přihlášením a změněnými hodnotami, hodnoty se uloží a test je vrátí. Teprve potom test přečte výchozí stav a počet řádků auditu rozvrhu, pravidel a kontaktu.
  4. Test pošle bez přihlášení kopii rozvrhu, pravidel a kontaktu s novými hodnotami.
  5. Test přečte rozvrh, pravidla, kontakt a počet řádků auditu.
  6. Hraniční: test pošle bez přihlášení kopie s neplatnými údaji (krok času `abc`, pondělí končí dřív, než začíná, nová služba s prázdným jménem). Totéž s platným přihlášením.
- **Očekávaný výsledek:** Tři požadavky vrátí chybu o přihlášení; rozvrh, pravidla a kontakt jsou beze změny. Tři neplatné kopie bez přihlášení vrátí také chybu o přihlášení, ne chybu údajů, takže neoprávněný se o pravidlech formuláře nedozví. S platným přihlášením vrátí chyby údajů.
- **Důkaz:** Tři odpovědi s chybou o přihlášení. Databáze: rozvrh (7 řádků), pravidla a kontakt stejné před a po, počet řádků auditu těchto akcí stejný. Krok 6: bez přihlášení chyba o přihlášení, s přihlášením chyba údajů. Kontrola: s přihlášením se hodnoty změnily.

## TC-02-74: Vytvoření a odstranění blokace bez přihlášení nic nezmění

- **AK:** TK-02/AK7
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Den D s blokací B1 (13:00 až 14:00) a vlastní den D3 s celodenní blokací B2. Pro nové blokace je jiný otevřený den D2.
- **Kroky:**
  1. Test zapíše B1 a B2 a přečte blokace dnů D, D2 a D3.
  2. Majitelka v prohlížeči přidá blokaci hodin, přidá blokaci celého dne a odstraní blokaci; test zachytí požadavky. Kontrolně je provede test s platným přihlášením nad jinými dny.
  3. Test pošle bez přihlášení: přidání blokace hodin na D2, přidání blokace celého dne na D2, odstranění B1 a odstranění B2.
  4. Test přečte blokace dnů D, D2 a D3.
- **Očekávaný výsledek:** Čtyři požadavky vrátí chybu o přihlášení. Na D2 žádná blokace nevznikla, B1 a B2 existují beze změny.
- **Důkaz:** Čtyři odpovědi s chybou o přihlášení. Databáze: na D2 nula blokací, B1 a B2 se stejným začátkem a koncem, počet řádků auditu stejný. Kontrola: s platným přihlášením projdou obě přidání i obě odstranění.

## TC-02-75: Ruční zápis rezervace bez přihlášení nevytvoří rezervaci ani audit

- **AK:** TK-02/AK8
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Vlastní aktivní služba, den D. Tři různé vymyšlené klienty (jména i telefony): V (vzor), K (kontrola) a N (cíl). Čtyři různé časy dne D, které se nepřekrývají a jsou volné; čtvrtý je mimo mřížku časů.
- **Kroky:**
  1. Majitelka v prohlížeči zapíše rezervaci klienta V; test zachytí požadavek a z odpovědi přečte adresu nové rezervace.
  2. Test přečte počet rezervací jmen K a N, počet řádků auditu `booking.created` a počet karet jména N.
  3. Kontrola: test pošle kopii s platným přihlášením pro klienta K, jiný čas, nový kód formuláře. Odpověď přesměruje na novou rezervaci a v databázi je potvrzená rezervace K.
  4. Test pošle kopii pro klienta N, třetí čas a nový kód formuláře bez přihlášení; přesměrování nenásleduje.
  5. Test pošle bez přihlášení ještě druhý krok zápisu pro klienta N na čtvrtý čas (mimo mřížku), s otiskem z oprávněného prvního odeslání.
  6. Test přečte rezervace jména N, rozdíl počtu řádků auditu a karty jména N.
- **Očekávaný výsledek:** Obě odpovědi bez přihlášení jsou chyba o přihlášení bez přesměrování a bez údajů o kartách. Rezervace N nevznikla, žádný audit kvůli ní, žádná karta N.
- **Důkaz:** Odpovědi kroků 4 a 5 s chybou o přihlášení. Databáze: žádná rezervace N, počet řádků `booking.created` po kroku 4 i 5 stejný jako po kroku 3, žádná karta N. Kontrola: po kroku 3 přesměrování na detail nové rezervace a potvrzená rezervace K se zdrojem `owner`.

## TC-02-76: Výpis auditního logu bez přihlášení, i s filtrem, nevydá žádné záznamy

- **AK:** TK-02/AK9
- **Typ:** negativní
- **Vrstva:** API
- **Předpoklady:** V auditu je řádek `service.created` s vymyšleným názvem služby. Je tam také karta klienta K1 s vymyšleným jménem a řádek `client.updated` k ní.
- **Kroky:**
  1. Test zapíše řádky auditu a kartu K1.
  2. Test otevře audit bez přihlášení s filtrem na tento záznam, ve dvou tvarech (běžná stránka a data stránky).
  3. Test otevře bez přihlášení čtyři podoby adresy: filtr podle záznamu, filtr podle klienta K1, neplatná strana (`strana=abc`) a rozsah dat od roku 2000 do 2100.
  4. Test v odpovědích hledá vymyšlený název, jméno K1, prvek řádku auditu a hlášku o neplatném filtru.
  5. Kontrola: test totéž pošle s platným přihlášením.
- **Očekávaný výsledek:** Všechny odpovědi ukážou přihlašovací formulář. Není v nich žádný záznam auditu ani tabulka, ani hláška o neplatném filtru, ani jméno K1.
- **Důkaz:** Odpovědi: HTTP 200, žádná shoda názvu, jména K1, řádku auditu ani hlášky; nadpis „Přihlášení“ v HTML (v datech stránky se nehledá, viz Společné). Kontrola s přihlášením: filtr najde záznam podle názvu, filtr klienta řádek `client.updated` s jménem K1 a odkazem na jeho kartu, neplatná strana hlášku o filtru.

## TC-02-77: Výpis klientů a karta klienta bez přihlášení nevydají žádná data

- **AK:** TK-02/AK11
- **Typ:** negativní
- **Vrstva:** API
- **Předpoklady:** Karta K1 s vymyšleným jménem, telefonem a adresou, dvě poznámky s vymyšleným textem a jedna potvrzená rezervace propojená s touto kartou. Jméno v rezervaci je jiné než jméno na kartě.
- **Kroky:**
  1. Test zapíše kartu, poznámky a rezervaci.
  2. Test bez přihlášení otevře výpis klientů a kartu K1, obojí ve dvou tvarech.
  3. Test bez přihlášení otevře kartu s neznámým ID a s ID `abc`.
  4. Test v odpovědích hledá jméno, telefon, adresu, texty poznámek a údaje rezervace.
  5. Kontrola: test totéž pošle s platným přihlášením.
- **Očekávaný výsledek:** Všechny odpovědi ukážou přihlašovací formulář a nemají žádnou hodnotu z karty, poznámek ani z její rezervace. Neznámé ID dopadne stejně jako existující, takže nikdo bez přihlášení nezjistí, které karty existují.
- **Důkaz:** Šest odpovědí: HTTP 200, žádná shoda; nadpis „Přihlášení“ v HTML (v datech stránky se nehledá, viz Společné). Kontrola: s přihlášením výpis ukáže jméno a telefon K1, karta všechny hodnoty včetně poznámek a historie rezervace, neznámé ID vrátí 404.

## TC-02-78: Úprava karty, poznámky a smazání klienta bez přihlášení nic nevrátí a nic nezmění

- **AK:** TK-02/AK11
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Karta K1 s poznámkami P1 (úprava) a P2 (smazání) a karta K2 bez rezervací s jednou poznámkou (smazání klienta). Všechno s vymyšlenými hodnotami.
- **Kroky:**
  1. Test přečte K1, K2, P1, P2 a poznámku K2 včetně verzí.
  2. Majitelka v prohlížeči upraví kartu, přidá, upraví a smaže poznámku a smaže klienta (dva kroky); test zachytí požadavky. Kontrolně je provede s platným přihlášením na jiných kartách.
  3. Test pošle bez přihlášení: úpravu K1, novou poznámku K1, úpravu P1, smazání P2 a první dotaz na smazání K2.
  4. Test pošle bez přihlášení potvrzení smazání K2 s otiskem, který získal s platným přihlášením.
  5. Test přečte karty a poznámky a v odpovědích hledá hodnoty K2 a počet poznámek.
- **Očekávaný výsledek:** Všech šest požadavků vrátí chybu o přihlášení a žádná odpověď neukáže počet poznámek ani otisk. V databázi je všechno beze změny.
- **Důkaz:** Šest odpovědí s chybou o přihlášení, bez otisku a bez počtu poznámek. Databáze: K1, K2, P1, P2 a poznámka K2 shodné s krokem 1, počet poznámek K1 stejný, počet řádků auditu stejný. Kontrola: operace s platným přihlášením na jiných kartách projdou.

## TC-02-79: Stránka s nabídkou času neobsahuje nic z karty cizího klienta ani soukromou poznámku

- **AK:** TK-02/AK13
- **Typ:** negativní
- **Vrstva:** API
- **Předpoklady:** Den D a vlastní aktivní služba. Karty K1 a K2 s vymyšleným jménem, telefonem, adresou a dvěma poznámkami. K1 má na den D potvrzenou rezervaci propojenou s kartou, její jméno je jiné než jméno na kartě. Klient nemá přihlášení majitelky.
- **Kroky:**
  1. Test zapíše karty, poznámky a rezervaci.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu a den D a klikne na „Zobrazit volné časy“.
  3. Test pošle týž požadavek ještě ve tvaru dat stránky.
  4. Test otevře úvodní stránku bez parametrů a s volbou „u klienta“ bez dne.
  5. Test ve všech obsazích hledá jména, telefony, adresy a texty poznámek obou karet a jméno a telefon rezervace K1.
- **Očekávaný výsledek:** Klient nedostane žádné jméno, telefon ani adresu z karet, žádnou soukromou poznámku ani údaje cizí rezervace. Stránka nabízí volné časy dne D a název služby.
- **Důkaz:** Žádná shoda hledaných hodnot ve všech obsazích. Kontrola: v každém povinném obsahu je název služby. Databáze: karty, poznámky a rezervace existují.

## TC-02-80: Odpověď na odeslání rezervace neobsahuje údaje karty, ani když se klient shoduje s jejím telefonem nebo jménem

- **AK:** TK-02/AK13
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Den D, vlastní služba. Karta K3 s vymyšleným jménem, telefonem T3, adresou a dvěma poznámkami a nesouvisející karta K4 se stejnými druhy údajů. K3 má propojenou potvrzenou rezervaci na jiný den.
- **Kroky:**
  1. Test zapíše K3, K4, poznámky a rezervaci K3.
  2. Klient odešle rezervaci s telefonem T3 a jiným jménem.
  3. Klient odešle druhou rezervaci s jiným telefonem a jménem shodným s K3.
  4. Klient odešle třetí rezervaci s neplatným telefonem `777abc456`.
  5. Klient znovu odešle formulář z kroku 2 (stejný kód formuláře), jako při dvojitém kliknutí.
  6. Test v odpovědích a na stránkách s potvrzením hledá hodnoty K3 a K4, které klient v daném odeslání sám neposlal.
  7. Test přečte karty a rezervace klienta v databázi.
- **Očekávaný výsledek:** Odpovědi a potvrzení ukazují jen to, co klient sám poslal, název služby a termín. Žádná adresa, poznámka ani jiný údaj karty. Uložené rezervace nemají kartu.
- **Důkaz:** Odpovědi po uložení, po odmítnutí a po opakovaném odeslání: žádná shoda hledaných hodnot K3 a K4. Kontrola: v odpovědích po uložení je jméno klienta. Databáze: obě nové rezervace bez klienta, karty a poznámky beze změny.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Číslování.** TK-02 používá čísla od 61, protože kontrola test casů přijímá jen tvar `TC-nn-nn` a TK-02 tak sdílí číslo s US-02 (stejně jako TK-04 v `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md`). Tato dávka má `TC-02-61` až `TC-02-80`, druhá dávka TK-02 od `TC-02-81`.
- **Navázání na US-08.** Jak vzniká a končí přihlášení a jak se pozná správa a přihlašovací formulář (nadpis „Přihlášení“, pole „Heslo“; navigace „Správa“, tlačítko „Odhlásit“, `overview-day`), popisuje `docs/test-cases/US-08-prihlaseni-majitelky.md`. Kód: každá operace modulů `bookings`, `clients`, `services`, `settings` a `audit` volá `requireOwner` jako první věc (`app_src/src/modules/auth/api.ts:56-59`); platnost relace rozhoduje databáze (`app_src/src/modules/auth/db/repository.ts:54-61`, štítek `kód`).
- **Požadavek mimo prohlížeč.** Stránky se čtou `GET` fixturou `request` bez prohlížeče. Operace správy jsou serverové akce (`POST`, hlavička `next-action`, tělo `multipart/form-data`); ve vlastním prohlížeči se neoprávněná tlačítka nezobrazí, takže test pošle kopii požadavku (`support/replay.ts`, `CapturedSubmission`, postup jako v `docs/test-cases/US-05-odolnost-odeslani.md`). Postup: (1) test vloží platnou relaci a nastaví ji do kontextu prohlížeče; (2) majitelka provede operaci na **vzorovém** záznamu a test zachytí požadavek (adresa, `next-action`, `content-type` s hranicí, `origin`, tělo); (3) test pošle kopii s vyměněnými poli (`withFields`) a **bez cookie** nebo s ní, s adresou testu v `x-forwarded-for`, na **cílový** záznam. Operace, jejíž první odeslání jen ptá (smazání rezervace a klienta, hromadné zrušení a smazání dnů, varování u ruční rezervace), se zachycuje **oběma odesláními z prohlížeče**: prvním (bez pole `confirm`) i druhým (s polem `confirm`); `withFields` pole nikdy nepřidá ani neodebere, takže kopie prvního odeslání se nedělá z druhého.
- **Formuláře správy a zachycení odpovědi (`docs/decisions.md`, 2026-12-12, `useActionState`).** Hláška `status` / `alert` z minulého odeslání zůstává ve stránce, dokud nedojde nová odpověď. U každého odeslání z prohlížeče (vzorová zachycení, kroky majitelky) test nejdřív zachytí odpověď serverové akce (vzor `submitAndWaitForReply` v `pages/booking-page.ts`) a teprve po ní čte hlášku a databázi.
- **Co sada zatím nemá (jen pojmenování pro buildera).** (a) `withHeaders` / `withoutHeader` u `CapturedSubmission` (kopie bez hlavičky `cookie`, s jinou hodnotou `cookie`); dnes `of()` bere všechny hlavičky a `send()` je neumí měnit. (b) fixtura `testOwner`: vloží řádek do `sessions`, vrátí hodnotu cookie, umí `expire` a po testu relaci smaže. (c) zápis karet klientů, poznámek a řádku `audit_log` přímo do databáze s úklidem. (d) page objecty správy, jediné místo s lokátory. (e) zachycení požadavku z formulářů správy. (f) **Izolovaný klient kopie:** nový `APIRequestContext` bez uložených cookie pro každou kopii; změna a odebrání hlaviček; odeslání **bez následování přesměrování**; **zachycení hlaviček odpovědi** (`set-cookie`, `x-action-redirect`, `location`, `content-type`). (g) **Ověření vzorové kopie u každé akce:** `POST`, `next-action`, `multipart/form-data` a pole, která test mění, jsou v těle právě jednou; jinak `BLOKOVÁNO`. (h) **Katalog akcí:** `next-action` ID a tvar polí všech akcí se zachytí jednou za běh; cíle, data a cookie má každý test case vlastní. (i) **Kontrola zdroje v bráně** pro TC-02-71 píše hlavní relace v údržbě soudců; seznam akcí pokrytých HTTP testy TC-02-65 až 67 musí být v `data/`, aby ho četl test i kontrola.
- **Session a cookie.** Platnou relaci si test vyrobí sám: náhodný obsah cookie (`randomBytes(32)` v base64url), do `sessions` vloží `token_hash` = SHA-256 (hex), `expires_at = now() + 1 hodina`, `password_set_at` = `owner.updated_at` (`app_src/src/modules/auth/db/schema.ts:19-24`) a po testu řádek smaže. Nepoužívá se heslo majitelky. Cookie se do kontextu prohlížeče vloží přes `context.addCookies`; kdyby ji kontext nepoužil, je výsledek `BLOKOVÁNO`. Do požadavku mimo prohlížeč se cookie dává hlavičkou `Cookie: __Host-session=<hodnota>`. Vlastní relaci test sleduje podle `token_hash`, ne podle počtu řádků: přihlášení maže prošlé relace (`repository.ts:42`), takže stejný počet řádků nezaručuje stejnou množinu.
- **Co je odmítnutí.** Požadavek, který má správa odmítnout, musí dát obě věci dohromady: (1) odpověď (níže) a (2) databázi beze změny. Databáze se čte **těsně před odmítaným odesláním a těsně po něm** (cíl, jeho vazby, `audit_log`), teprve potom se provádí kontrolní větev; jinak by oprávněný zápis zkreslil odečet. Audit: u jedinečného `entity_id` nula řádků, jinak se porovnává **celkový počet řádků `audit_log`** před a po (běží jeden worker, `playwright.config.ts:66`), takže se zachytí i řádek pod jiným ID (např. `client.created` s ID karty). **Co je `entity_id` (kód):** rezervace, služba, blokace a karta mají ID záznamu; u poznámek je to ID **karty** (`app_src/src/modules/clients/api.ts:131, 160, 184`); rozvrh, pravidla a kontakt mají pevné a sdílené (`"1"` až `"7"`, `"booking_rules"`, `"contact"`, `app_src/src/modules/settings/api.ts:156, 181, 200`); akce zakládající záznam (nová služba, blokace, ruční rezervace) ID cíle nemají. „Celý řádek rezervace“ jsou sloupce `status`, `version`, `client_id`, `service_id`, `service_name`, `service_duration_minutes`, `service_price_czk`, `location`, `customer_name`, `customer_phone`, `customer_address`, `note`, `cancelled_by`, `source`, `form_token`, `starts_at`, `ends_at`, `created_at` (tabulka nemá `updated_at`, `app_src/src/modules/bookings/db/schema.ts:7-43`). U služby všechna pole a `active`, u karty a poznámky všechna pole a `version`.
- **Odpověď na akci bez přihlášení.** U akcí se stavem (`AdminFormState`, `app_src/src/app/sprava/admin-actions.ts:36-88`) HTTP 200 a tělo nese `"status":"error"` a `"code":"NOT_LOGGED_IN"` (`refusedMarkers('NOT_LOGGED_IN')` v `support/replay.ts`), nenese `"status":"saved"` ani `"status":"confirm"`; kód a text („Přihlášení vypršelo. Přihlaste se prosím znovu.“, `app_src/src/texts/cs.ts:385`) jsou štítek `kód`, AK říká jen „chyba“. Kód `NOT_LOGGED_IN` (ne `INVALID_INPUT` nebo `STALE`) dokazuje, že odmítnutí je kvůli přihlášení. Odpověď, která není HTTP 200, je pád testu.
- **Ozvěna vlastního vstupu a únik dat.** Akce při odmítnutí vracejí zpět **odeslané** hodnoty (`values`, `admin-actions.ts:61-84`); to není únik. Test v odpovědi hledá jen (a) hodnoty z databáze, které sám neposlal (jméno, telefon, adresa, poznámka a název služby cíle, texty poznámek, otisk, seznam dotčených rezervací) a (b) zakázané klíče nejvyšší úrovně: `fingerprint`, `noteCount`, `affected`, `kept`, `violations`, `done`, `clients`. Jen jako klíče, ne jako podřetězec: ozvěna pole `confirm` v `values` nese otisk, který je JSON s klíčem `"violations"` (`app_src/src/modules/bookings/api.ts:287`). Hodnoty, které kopie sama obsahuje, se nehledají; kontrolní větev ukáže, že by jinak byly nalezeny. Ruční rezervace s varováním má **tři** odeslání: první vrátí otisk, **druhé** s `confirm` vrátí volbu klienta (`clients.suggested`, `clients.checked`), teprve třetí s `confirm` a `clientChecked` zapisuje (`api.ts:457-466`, `admin-actions.ts:223-227`); bez přihlášení se zkouší první i druhé a zapisující třetí.
- **Kontrolní větev (kopie je platná).** Test ověří, že kopie s platnou cookie operaci přijme, takže odmítnutí způsobila chybějící nebo neplatná cookie, ne rozbitá kopie. Provede se po porovnání databáze s odmítnutou kopií, na **zvláštním** třetím záznamu (liší se jen cílem, verzí a otiskem, které jsou vázané na cíl). Otisk `confirm` je svázaný s cílem (`api.ts:287, 441-455, 507-515, 563, 749, 789, 835`, u karty `clients/api.ts:207`), proto test získá otisk oprávněným prvním odesláním na kontrolní záznam. **Rozlišení `BLOKOVÁNO` a pádu:** `BLOKOVÁNO` je jen chybějící prostředek (cookie se nepoužila, vzorové zachycení nemá očekávaná pole, odpověď vzorového odeslání z prohlížeče nemá tvar, který se čeká). Kontrolní odpověď platné kopie s kódem `UNEXPECTED`, s kódem jiným než očekávaným nebo s jiným stavem HTTP než 200 je **pád testu** (chyba aplikace nebo kopie se jmény z prostředí), ne `BLOKOVÁNO`.
- **Odpovědi akcí, které nevrací `saved`.** `loginAction` po úspěchu nastaví cookie a volá `redirect("/sprava")` (`app_src/src/app/actions.ts:81-88`); `logoutAction` smaže relaci a volá `redirect("/sprava")` (:91-97); `confirmAction` nic nevrací a jen překreslí stránku (:99-110, `revalidatePath("/sprava")`); `createManualBookingAction` po uložení volá `redirect` na `/sprava/rezervace/<id>` (`admin-actions.ts:228-233`), `deleteBookingAction` na `/sprava` (:264-278), `deleteClientAction` na `/sprava/klienti` (:366-378); první odeslání mazání, hromadného zrušení a smazání dnů a ruční zápis s varováním vrací `"status":"confirm"`; ostatní akce `"status":"saved"`. Přijatá kopie akce s přesměrováním dává **HTTP 200 s hlavičkou `x-action-redirect`** ve tvaru `<cesta>;<typ>` (ověřeno v nainstalovaném Next.js 16.4.5, `app_src/node_modules/next/dist/server/app-render/action-handler.js:860-865, 267`; 303 vrací jen odeslání bez JavaScriptu); cíl se porovnává podle části před středníkem. Odmítnutá kopie takové akce vrací stav `error` s `NOT_LOGGED_IN` bez hlavičky přesměrování. Účinek v databázi se ověřuje vždy zvlášť.
- **Matice operací správy (AK3, AK4).** **Stránky (10):** `/sprava`, `/sprava/rezervace/<id>`, `/sprava/rezervace/nova`, `/sprava/sluzby`, `/sprava/nastaveni`, `/sprava/blokace`, `/sprava/zrusit-dny`, `/sprava/klienti`, `/sprava/klienti/<id>`, `/sprava/audit`. **Akce (22):** `confirmAction` (`app_src/src/app/actions.ts:99`) a 21 akcí v `admin-actions.ts`: `saveServiceAction`, `setServiceActiveAction`, `deleteServiceAction`, `saveScheduleAction`, `saveRulesAction`, `saveContactAction`, `confirmFromDetailAction`, `cancelBookingAction`, `updateBookingAction`, `createManualBookingAction`, `addBlockAction`, `removeBlockAction`, `deleteBookingAction`, `cancelRangeAction`, `deleteRangeAction`, `assignClientAction`, `updateClientAction`, `addNoteAction`, `updateNoteAction`, `deleteNoteAction`, `deleteClientAction`. **Důkaz se eviduje po kombinaci operace, fáze a podmínky:** `saveServiceAction` je dvě větve (prázdné `serviceId` = přidání, vyplněné = úprava), obě se zkoušejí; vícefázové akce (smazání rezervace a klienta, hromadné zrušení a smazání dnů, uložení rozvrhu a blokace přes rezervace, úprava rezervace s varováním, ruční rezervace) se zkoušejí **v každé fázi** (první odeslání, u ruční rezervace i druhé a třetí, a odeslání s `confirm`). Každá akce má vlastní cíl a dotčený řádek, který se před a po porovná celý. U kopií s novými hodnotami se volí hodnoty rozlišitelné od uložených.
- **Výpis a stránky bez přihlášení.** Stránka správy bez přihlášení odpoví HTTP 200 a místo správy vykreslí formulář „Přihlášení“ (`app_src/src/app/sprava/admin-section.tsx:47`). AK1 a AK9 připouštějí „chybu nebo formulář“; aplikace dělá formulář, test chce formulář (štítek `kód`) a obecnou chybu serveru (HTTP 500) nepřipustí. Test prohledá (1) HTML dokumentu, (2) data pro React v HTML (`reactDataIn` z `support/exposure.ts`), (3) tentýž `GET` s hlavičkou `RSC: 1` (typ `text/x-component`, jinak `BLOKOVÁNO`), jako v `docs/test-cases/US-02-pracovni-doba-a-soukromi.md`. Hledané hodnoty jsou jedinečné, jen z ASCII (`requireSearchableTexts`), telefon ve čtyřech zápisech (`ACCEPTED_PHONE_SPELLINGS`). **Co která stránka s platnou cookie ukáže (kód):** `/sprava/blokace` jen prvek `block-row` s datem a časem (`blocks-section.tsx:26-36`), proto se tam hledá on, ne jméno ani telefon; `/sprava/zrusit-dny` žádná data nečte (`cancel-range-section.tsx:10-21`), kontrolní větev hledá v HTML formulář (pole `from`, tlačítko „Zobrazit“), v datech stránky úvodní větu a navigaci; `/sprava/nastaveni` ukáže kontaktní telefon; `/sprava/rezervace/<neexistující ID>` s platnou cookie vrátí `404` (`detail-section.tsx:18-21`). **Co odpověď bez přihlášení nese podle tvaru (štítek `kód`, neověřeno za běhu):** formulář „Přihlášení“ je klientská komponenta (`app_src/src/app/sprava/login-form.tsx:1`, `"use client"`), takže jeho nadpis a pole jsou jen v HTML dokumentu a v datech React uvnitř HTML (vykreslil je server). V odpovědi `RSC: 1` a v odpovědi serverové akce (`confirmAction` překreslí stránku) je z formuláře jen odkaz na komponentu, text „Přihlášení“ tam není. Proto: HTML a data React v HTML musí obsahovat nadpis „Přihlášení“; odpověď `RSC: 1` a odpověď akce nadpis nehledají, ale musí mít HTTP 200, nést jen text serverových komponent (u `/sprava` nadpis stránky „Správa rezervací“, `page.tsx:9`), neobsahovat žádnou hledanou hodnotu, „Odhlásit“ ani navigaci „Správa“. Všechny tři tvary musí být bez „Odhlásit“ a bez navigace „Správa“. Že je to formulář, dokládá HTML téže stránky. Kontrolní větev s platným přihlášením najde v datech stránky svůj serverový text (jméno z databáze, navigaci „Správa“ nebo u `/sprava/zrusit-dny` úvodní větu `texts.admin.cancelRange.intro`), takže hledání v tomto tvaru funguje; nenajde-li, je to `BLOKOVÁNO` (tvar dat se z kódu určit nedá).
- **Rozlišitelná data.** Každý test si připraví vlastní záznamy s jedinečnými hodnotami (jméno „QA Sprava jmeno <jedinečný>“, telefon z `uniquePhone`, poznámka, název služby, adresa, jen ASCII). Rezervace se píše přímo do databáze (`insertOccupying`) na den D = první otevřený den od pozítří, před zápisem `requireEmptyDays`; uklízí se po testu. Čas se tu neřeší hodinami serveru; platnost relace (databázový `now()`) se řeší posunem `expires_at` v databázi (`docs/decisions.md`, „Řízení času aplikace“, bod 3).
- **Kontrolní uložení rozvrhu (TC-02-65 až 67, 73).** Aplikace při uložení rozvrhu bere všechny nezrušené rezervace, které ještě neskončily, v celé databázi (`bookings/api.ts:561`); leží-li některá (i vlastní, i cizí) mimo nově posílané hodiny, odpoví `needs_confirmation`, ne `saved`. Před kontrolním uložením rozvrhu s platným přihlášením test dotazem ověří, že žádná taková rezervace není; jinak je výsledek `BLOKOVÁNO: rezervace mimo nové hodiny rozvrhu` (jako v `docs/test-cases/US-15-pracovni-doba.md`, AK33), ne chyba aplikace.
- **Sdílený stav.** Rozvrh, pravidla a kontakt jsou jeden globální záznam (`saveSchedule` kontroluje všechny neukončené rezervace v databázi, `api.ts:561`): kontrolní kopie nese **jiné** rozlišitelné hodnoty a provede se až po porovnání databáze s odmítnutou kopií; potom se původní hodnoty vrátí (`testSettings`, `testContact`). Kopie úpravy rezervace nese pole `serviceId`, `location`, `date`, `time`, `phone`, `address`, `note` **cíle**, liší se jen pole, které test mění (jméno); jinak by kopie posunula termín a narazila na vzorovou rezervaci (`SLOT_TAKEN`, `api.ts:340-367`). Hromadné operace a blokace působí na celé dny: každá má vlastní den. Vlastní řádky `sessions` a `login_attempts` (podle jedinečné adresy testu) se po testu smažou, cizí ne.

### TC-02-61

- Kód: výpis je stránka `/sprava` (ne akce), která v `AdminSection` volá `ownerOverview(token, …)` a při chybě vykreslí formulář (`admin-section.tsx:43-47`); `ownerOverview` ověří přihlášení dřív, než čte rezervace (`api.ts:582-583`).
- Přehled načítá **čekající rezervace do lišty bez ohledu na vybraný den** (`api.ts:599`, `listPending`) a rezervace dne zvlášť (`listTouching`, `api.ts:600`). Samotná čekající R1 proto nedokazuje, že kontrola platí i pro výpis dne. Proto je zapsaná i potvrzená R2 a zrušená R3 (obě zobrazuje denní výpis, `booking-row`); kontrola s platnou cookie hledá jméno R1 v liště i jména R2 a R3 v denním výpisu. Kdyby denní výpis zrušené rezervace neukazoval, hledá se jen R2 a R3 se tam hledá jen bez přihlášení.
- Adresa: `GET /sprava?pohled=den&den=<D>`, druhý požadavek s `RSC: 1`.

### TC-02-62

- Kód: každá stránka bere data z modulu, který ověřuje přihlášení jako první (`app_src/src/app/sprava/rezervace/[id]/detail-section.tsx:17-19`, `nastaveni/settings-section.tsx:11-12`, `sluzby/services-section.tsx:11-12`, `blokace/blocks-section.tsx:11-12`, `rezervace/nova/manual-section.tsx:14-15`, `zrusit-dny/cancel-range-section.tsx:11-12`). Spec jmenuje jen výpis (Z-2/AK1), ostatní stránky jsou z Z-2.
- Neexistující rezervace: `detail-section.tsx:17-19` vyhodnotí chybu přihlášení dřív než „nenalezeno“. Stejné HTTP 200 jako u existující.

### TC-02-63

- Akce `confirmFromDetailAction` (`admin-actions.ts:159-165`), pole `bookingId`, `version`, `client`. Telefon rezervace C ve tvaru „777 123 456“. Potvrzení bez přihlášení skončí chybou dřív, než se čte rezervace (`api.ts:631-632`); potvrzení by jinak vytvořilo kartu (`api.ts:647-651`).
- Odpověď kroku 4: `"status":"error"`, `"code":"NOT_LOGGED_IN"`.

### TC-02-64

- Akce `confirmAction` (`actions.ts:99-110`), tlačítko „Potvrdit“ v liště a v dni přehledu (`admin-section.tsx:22-29`), pole `bookingId` a `client`. Akce nevrací stav a po odmítnutí volá `revalidatePath("/sprava")`, takže odpověď serverové akce nese překreslený přehled, který bez přihlášení je přihlašovací formulář (komentář `actions.ts:102-104`).
- **Odpověď musí být překreslená stránka bez přihlášení.** Nejdřív test ověří na odpovědi vzorového potvrzení z prohlížeče, že odpověď nese překreslený přehled (navigaci „Správa“, tlačítko „Odhlásit“ a nadpis stránky „Správa rezervací“, vše text serverových komponent); kdyby je nenesla, je výsledek `BLOKOVÁNO` (tvar odpovědi se z kódu určit nedá). Potom kopie bez přihlášení projde jen tehdy, když odpověď nese nadpis stránky „Správa rezervací“ (překreslení proběhlo), ale ne navigaci „Správa“, tlačítko „Odhlásit“ ani žádný údaj. Nadpis „Přihlášení“ se v ní nehledá: formulář je klientská komponenta a v odpovědi akce je jen odkaz na ni (viz Společné, „Co odpověď bez přihlášení nese podle tvaru“); že je to formulář, dokládá HTML stránky v TC-02-61. **Prázdná odpověď HTTP 200 test shodí**, i když databáze zůstala stejná (rozhodnutí Q1 přijímá formulář, ne mlčení).
- Údaje: v odpovědi nesmí být jméno ani telefon C ani K.

### TC-02-65

- Cookie „M“: 43 náhodných znaků base64url (tvar skutečné cookie, nikdy nevložená do databáze). Varianty cookie: (b) platná hodnota se změněným posledním znakem, (c) platná hodnota pod názvem `session=` místo `__Host-session=`, (d) prázdná hodnota `__Host-session=`.
- Kód: `requireOwner` vezme hodnotu cookie, spočítá SHA-256 a hledá řádek `sessions`; nenalezení = `NOT_LOGGED_IN` (`auth/api.ts:56-59`, `repository.ts:54-61`); prázdná hodnota je jako chybějící (`!token`).
- Důkaz: pro každou z 21 akcí se stavem vlastní odpověď (`"code":"NOT_LOGGED_IN"`, bez hlavičky přesměrování, bez zakázaných klíčů); pro `confirmAction` podle TC-02-64; pro každou stránku HTTP 200 a žádná shoda (HTML, data React, `RSC: 1`), nadpis „Přihlášení“ jen v HTML a v datech React v HTML. Počet řádků `sessions` beze změny (porovná se množina `token_hash`).
- Kontrolní větev: tentýž katalog požadavků s platnou cookie na třetí záznamy.

### TC-02-66

- Relace „P“: `created_at = now() - 12 hodin`, `expires_at = now()` jedním příkazem. Platí jen dokud `expires_at > now()` (`repository.ts:59`), takže už první dotaz ji vidí jako prošlou. Relace „H“: `expires_at = now() - 1 hodina`. Hodiny serveru na platnost relace nepůsobí (`docs/decisions.md`, „Řízení času aplikace“, bod 3). Řádek relace zůstává v tabulce (maže se až při dalším přihlášení, `repository.ts:42`), takže odmítnutí je kvůli času, ne kvůli smazanému řádku. Tady se **neměří**, že skutečně vydaná relace trvá přesně 12 hodin; to dělá US-08/AK4.
- **Kontrolní relace platí hodinu** (`expires_at = now() + 1 hodina`), ne dvě minuty: katalog je přes 40 požadavků a krátká relace by mohla vypršet uprostřed. Rozdíl `>` a `>=` v databázovém dotazu se zvenku nerozliší, test ho nerozlišuje.

### TC-02-67

- Test vloží platnou relaci a její cookie vloží do kontextu prohlížeče; po odhlášení se stejná hodnota pošle ručně hlavičkou (prohlížeč ji po odhlášení smaže, `actions.ts:94-96`). Odhlášení maže řádek relace (`auth/api.ts:62`).
- Katalog 22 akcí neobsahuje přihlášení ani odhlášení (zničilo by relaci před krokem 5). Kontrolní kopie globálního nastavení nesou jiné hodnoty a test je před krokem 5 vrátí zápisem do databáze; počet řádků auditu bere test až po tomto návratu.

### TC-02-68

- Akce: `cancelBookingAction` (`admin-actions.ts:167-177`, pole `bookingId`, `version`, `cancelledBy`), `updateBookingAction` (:191-206), `deleteBookingAction` (:264-278, `bookingId`, `version`, `confirm`). Všechny volají `requireOwner` jako první (`api.ts:306, 697-701, 737`).
- Kopie úpravy nese `serviceId`, `location`, `date`, `time`, `phone`, `address`, `note` cíle a mění se jen `name`.
- Kopie smazání: první odeslání (bez `confirm`) i druhé (pole `confirm` ze vzorového odeslání, tedy pro C3 neplatné; odmítnutí kvůli přihlášení na otisku nezávisí, platný otisk řeší TC-02-70). Obě musí vrátit `NOT_LOGGED_IN`.

### TC-02-69

- Akce: `assignClientAction` (`admin-actions.ts:309-315`, `bookingId`, `version`, `client`), `cancelRangeAction` (:282-292, `from`, `to`, `confirm`), `deleteRangeAction` (:296-306). Kód: `assignClient`, `cancelRange` a `deleteRange` volají `requireOwner` jako první (`api.ts:877, 774, 817`).
- **Dotčené rezervace patří testu.** Zrušení bere i rezervaci, která z předchozího dne přesahuje do zvoleného (`listCovered`, `bookings/db/repository.ts:27-41`, překryv s intervalem), smazání bere rezervace, které den **začínají**, v jakémkoli stavu (`listStartingIn`, :45-58) a smaže jen zrušené (`api.ts:829-841`). Před každým skutečně zapisujícím odesláním (kontrolní větev, krok 6) test porovná přesnou množinu ID v seznamu dotčených s vlastními ID. Cizí řádek v seznamu = `BLOKOVÁNO` (den zasahuje do dat jiného testu), ne pokračování. Také `requireEmptyDays` na D2 až D5.
- Vzorová provedení v prohlížeči rezervace na D4 a D5 zruší a smaží, proto se kontrolní rezervace pro krok 6 zapisují znovu až po kroku 2.
- První dotaz s platným přihlášením (krok 3) je **oprávněné první odeslání**: jen se ptá a nic nemění (`api.ts:770-790`). Seznam dotčených a otisk musí být neprázdné, jinak `BLOKOVÁNO`.
- Zakázané klíče v odpovědi: `affected`, `kept`, `fingerprint`, `done` (hromadné operace by po přihlášení vypsaly dotčené rezervace, `admin-actions.ts:287-290, 301-304`).

### TC-02-70

- Smazání se provede, jen když pole `confirm` nese otisk vypočítaný serverem z ID a verze (`api.ts:749-750`). Test otisk získá oprávněným prvním odesláním (jako majitelka) a pošle ho bez cookie. `requireOwner` je před kontrolou otisku (`api.ts:737-750, 817`).
- Hromadné smazání bere jen rezervace ve stavu `cancelled` (jinak první odeslání otisk nevrátí, `api.ts:831-836`); DR se zapíšou přímo se stavem `cancelled` a `cancelled_by`.
- Kopie: první odeslání (bez pole `confirm`) a druhé (s polem `confirm`); každá ze zachycených z prohlížeče.

### TC-02-71

- AK5 popisuje automatický test aplikace („Seznam operací modulu `bookings` hlídá test“, R-10/AK1); ten leží v `app_src/tests/`, který tato sada nečte (`docs/decisions.md`, „Agenti neopisují“), takže jeho existence je **neověřená**. Testový kód sady zdroj aplikace číst nemůže (lint zakazuje `fs`, import `api.ts` spadne na `server-only`), proto AK5 ověřuje kontrolní skript ve `scripts/` pouštěný bránou (`docs/decisions.md`, „Zadání údržby soudců, kontrola přihlášení u nových operací (TK-02 AK5)“; Tomáš schválil cestu 2026-12-12).
- Skript rozborem kódu vypíše hodnotové exporty `api.ts` modulů `bookings`, `clients`, `services`, `settings`, `audit`. Každý musí být v seznamu **operací vyžadujících přihlášení**, nebo v seznamu **schválených veřejných a vnitřních** funkcí; export mimo oba seznamy kontrolu shodí. Operace ze seznamu přihlášení musí volat `requireOwner` importovaný z `@/modules/auth` (podle vazby importu, ne jména); „jako první příkaz“ se nevyžaduje. Kontrola ověří, že každá funkce ze seznamů **existuje**.
- Seznam veřejných a vnitřních (z kódu, štítek `kód`): `bookings`: `bookingOptions`, `createBooking`; `clients`: `createClient`, `clientExists`, `matchingClients`; `services`: `listActiveServices`, `getActiveService`; `settings`: `getAvailabilitySettings`, `listBlocks`, `listStoredBlocks`, `addBlock`, `removeBlock`, `getContactPhone`, `checkSchedule`, `scheduleHours`, `replaceSchedule`; `audit`: `recordAudit`, `recordChange`. Modul `bookings` exportuje 17 operací s `requireOwner` (`api.ts`: `updateBooking` :306, `createManualBooking` :421, `addBlock` :495, `removeBlock` :526, `ownerBlocks` :537, `saveSchedule` :554, `ownerOverview` :582, `confirmBooking` :631, `bookingDetail` :675, `cancelBooking` :701, `deleteBooking` :737, `cancelRange` :774, `deleteRange` :817, `bookingNames` :859, `assignClient` :877, `clientBookings` :922, `clientsWithBookings` :932) a dvě veřejné (`bookingOptions` :129, `createBooking` :155). Operace, které mění existující rezervaci: `updateBooking`, `confirmBooking`, `cancelBooking`, `deleteBooking`, `cancelRange`, `deleteRange`, `assignClient`.
- Kontrola dál porovná exporty serverových akcí (`admin-actions.ts`, `actions.ts`) se seznamem akcí, které pokrývají HTTP testy TK-02 (TC-02-65 až 67), a ověří, že akce neimportují `@/db` přímo.
- **Pro buildera:** skript a jeho unit testy píše hlavní relace v údržbě soudců, ne test-builder. Důkaz, že kontrola něco ověřuje, dávají její unit testy (nová nezařazená funkce, operace bez `requireOwner`, přejmenovaný import, stejnojmenná místní funkce, `export *`); mutanti se v sadě nepoužívají (`docs/plan.md`, oddíl 0).

### TC-02-72

- Akce: `saveServiceAction` (`admin-actions.ts:98-103`; prázdné `serviceId` = přidání, vyplněné = úprava), `setServiceActiveAction` (:105-109), `deleteServiceAction` (:111-113). Kód: všech pět modulových operací volá `requireOwner` jako první (`app_src/src/modules/services/api.ts:52, 66, 84, 106`).
- Pole kopie přidání: `name`, `description`, `durationMinutes`, `priceCzk`. Nová služba nemá ID: porovnává se počet řádků `service.created` před a po.

### TC-02-73

- Akce: `saveScheduleAction` (`admin-actions.ts:119-137`), `saveRulesAction` (:139-149), `saveContactAction` (:151-153). Kód: `saveSchedule`, `saveRules`, `saveContact` volají `requireOwner` jako první (`api.ts:554`, `settings/api.ts:168, 190`).
- Hodnoty: pondělí 08:00 až 12:00, krok mřížky 15 místo uložených 30, kontakt s jedinečným telefonem. Přípravné zápisy (krok 2 a 3) se dělají **před** čtením výchozího stavu; počet řádků auditu `schedule.updated`, `rules.updated`, `contact.updated` se čte těsně před a po odmítnutých kopiích (krok 4 a 5), ne před přípravou.
- Krok 6: modul nejdřív ověří přihlášení, až potom údaje (`services/api.ts:52-55`, `settings/api.ts:168-171`, `bookings/api.ts:554-557`; štítek `kód`). Bez přihlášení: `NOT_LOGGED_IN` na všech třech kopiích; s přihlášením `INVALID_INPUT`, `SCHEDULE_DAYS` a `INVALID_INPUT` (kopie opravdu nese neplatná data). Rozvrh: `opensAt-1` = 12:00, `closesAt-1` = 08:00.

### TC-02-74

- Akce: `addBlockAction` (`admin-actions.ts:237-251`, `date`, `wholeDay`, `from`, `to`, `confirm`), `removeBlockAction` (:253-259, `blockId`). Kód: `addBlock` a `removeBlock` volají `requireOwner` jako první (`api.ts:495, 526`).
- Počet blokací dne D2 se čte jako pražský den: interval `[pragueToUtc(D2, "00:00"), pragueToUtc(D2 + 1 den, "00:00"))`, ne UTC datum (celodenní blokace začíná v UTC dřív, `domain/prague-time.ts:66`). Blokace v databázi přes `testBlocks.insert`. Počet řádků `block.created` před a po musí být shodný.

### TC-02-75

- Akce: `createManualBookingAction` (`admin-actions.ts:210-234`), pole `serviceId`, `location`, `date`, `time`, `name`, `phone`, `address`, `note`, `formToken`, `client`. Kopie nese nové jedinečné `formToken` (bez něj by druhé odeslání téhož formuláře vrátilo už uloženou rezervaci, `api.ts:432-433`). Kód: `createManualBooking` volá `requireOwner` jako první (`api.ts:421`).
- **Různé telefony V, K a N.** Kdyby K měl telefon i volbu karty jako V, aplikace by našla už založenou kartu a vrátila další potvrzovací krok (`api.ts:457-467`), takže kontrola by nedopadla jako přesměrování. Každý klient má vlastní jméno i telefon. Test ověří, že jsou volné všechny tři časy (nekolidují a jsou v mřížce), jinak `BLOKOVÁNO`.
- Kontrola (krok 3): odpověď nese **hlavičku přesměrování** na `/sprava/rezervace/<id>` (ne `"status":"saved"`, akce po uložení volá `redirect`, :228-233); ruční zápis se ukládá potvrzený a se `source = 'owner'` (`bookings/db/repository.ts:134-143`).
- **Druhý krok (krok 5).** Test pro klienta N zvolí čtvrtý čas mimo mřížku časů, aby aplikace s platným přihlášením sama zeptala. Otisk získá oprávněným prvním odesláním s týmiž hodnotami (stav `confirm`, nic se nezapíše) a pošle ho bez cookie v poli `confirm` spolu s volbou karty v poli `client`. Odpověď musí být `NOT_LOGGED_IN` a nesmí nést zakázané klíče `clients`, `fingerprint` ani `violations`. Kontrola, že hledání funguje: oprávněné první odeslání vrátilo `"status":"confirm"` s klíčem `fingerprint`.
- Audit: porovnává se celkový počet řádků `booking.created` (`entity_id` nové rezervace neznáme).

### TC-02-76

- Test zapíše řádky auditu přímo (role vlastníka databáze smí vložit řádek; `app_src/src/modules/audit/db/schema.ts`): akce `service.created`, `actor = 'owner'`, `entity_id` = nové UUID, `after = {"name": "QA Audit nazev <jedinečný>", "durationMinutes": "60", "priceCzk": "700", "active": "true", "description": ""}`; po testu řádek smaže. Druhý řádek `client.updated` s `entity_id` = ID karty K1 a `after = {"changed": "name"}`.
- Kód: `/sprava/audit` volá `listAudit`, který ověří přihlášení před čtením i před kontrolou filtru (`audit/api.ts:31-34`); při chybě vykreslí formulář (`audit-section.tsx:86`).
- **Důkaz úniku je jen to, co test neposlal.** `entity_id` v adrese test posílá sám, takže pokud odpověď zopakuje adresu požadavku, ID v ní není únik. Hledá se **neposlaný** název z `after`, jméno karty K1, prvek `audit-row` a text hlášky o neplatném filtru (`texts.audit.invalidFilter`). `entity_id` ani ID karty, které test posílá v adrese, se nehledá.
- Filtry v adrese: `od`, `do`, `typ`, `rezervace`, `klient`, `strana` (`audit-section.tsx:14, 77-84`). Čtyři požadavky: `?typ=service.created&rezervace=<entity_id>`, `?klient=<ID K1>`, `?strana=abc`, `?od=2000-01-01&do=2100-01-01`. Kontrola s přihlášením: první a čtvrtý vrátí záznam, třetí hlášku o neplatném filtru, filtr klienta řádek `client.updated` (prvek `audit-row`, jméno K1, odkaz na kartu). Bez přihlášení: neplatný filtr nezobrazí hlášku o filtru, ale přihlášení (štítek `kód`). Kdyby se záznam na stránce s přihlášením neukázal (leží mimo první stranu), je výsledek `BLOKOVÁNO`.

### TC-02-77

- Kód: výpis `/sprava/klienti` volá `clientList` a karta `/sprava/klienti/<id>` volá `clientCard`, obě s `requireOwner` jako první (`clients/api.ts:61, 71`); u karty je chyba přihlášení vyhodnocena dřív než „klient neexistuje“ (`api.ts:72-73`, `card-section.tsx:18-21`).
- Data karty: tvar telefonu „777 123 456“, adresa 5 až 200 znaků (`clients/db/schema.ts:21-27`), poznámky „QA Soukroma poznamka <jedinečný>“ (do 2000 znaků). Rezervace se propojí s kartou sloupcem `client_id`; jméno a telefon v rezervaci jsou jiné než na kartě, aby šlo poznat, odkud únik přišel. Karta ukazuje historii rezervací (`clientBookings`, `api.ts:922`).
- Šest odpovědí: výpis a karta K1 (každé i s `RSC: 1`), neznámé UUID a `abc`.

### TC-02-78

- Akce: `updateClientAction` (`admin-actions.ts:320-332`, `clientId`, `version`, `name`, `phone`, `address`), `addNoteAction` (:334-340), `updateNoteAction` (:342-353), `deleteNoteAction` (:355-361), `deleteClientAction` (:366-378). Všech pět volá `requireOwner` jako první (`clients/api.ts:90, 121, 142, 173, 199`).
- Kopie smazání K2 na kontrolní kartu nese otisk získaný oprávněným prvním odesláním na této kartě. `entity_id` poznámek je ID **karty**; počet řádků auditu se porovnává jako celek (viz Společné).

### TC-02-79

- Kód: klientské stránky a odpovědi nečtou modul `clients` ani tabulky `clients`, `client_notes` (`app_src/src/app/page.tsx`, `booking-section.tsx`, `actions.ts`: žádný import z `@/modules/clients`). Spec: R-12 a M-6/AK7 („Klient cizí kartu ani poznámku nikdy nedostane“).
- Hodnoty jen z ASCII: jméno „QA Karta jmeno <jedinečný>“, telefon z `uniquePhone`, adresa „QA Karta adresa <jedinečný>“, poznámky „QA Soukroma poznamka <jedinečný>“. Rezervace K1 na den D: hledá se její jméno a telefon (liší se od karty).
- Test klienta je prohlížeč bez cookie majitelky. Test zachytí dokument a všechny odpovědi aplikace (včetně `/api/altcha`, pokud ho stránka vyvolá; widget žádá výzvu až při odeslání, `altcha-widget.tsx:8-9`). Odpověď `RSC: 1` musí mít typ `text/x-component`. Kontrola: v každém povinném obsahu je název služby, jinak `BLOKOVÁNO`.

### TC-02-80

- Kód: odpověď po uložení nese jen to, co klient odeslal, a shrnutí z uložené rezervace (`actions.ts:61-62`); komentář „nothing from the database“ (`:16-17`, `:59`) patří odpovědi s chybou a **nedokazuje**, co vrací opakované odeslání: ta odpoví už uloženou rezervací téhož formuláře (`api.ts:170-176`, hledání podle `formToken`). Krok 5 proto prohledá i odpověď na opakované odeslání, kde smí být jen jméno, telefon, služba a termín první rezervace téhož klienta.
- Hledané hodnoty: (a) telefon T3 klient sám poslal a nehledá se; hledá se jméno, adresa a poznámky K3 a všechny hodnoty K4; (b) jméno K3 klient sám poslal, hledá se telefon, adresa a poznámky K3 a všechny hodnoty K4; u odeslání s neplatným telefonem `777abc456` všechny hodnoty K3 a K4 kromě těch, které klient v tomto odeslání poslal. Čtení odpovědi z prohlížeče: `answerTextOf` a `asReadFromBrowser` (`support/replay.ts`).
- Karta se zakládá až při potvrzení majitelkou (M-6/AK3, `api.ts:647-651`), proto rezervace klienta nemají `client_id`.
