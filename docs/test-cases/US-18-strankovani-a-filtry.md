# Test casy: Stránkování, filtry a historie v auditním logu

Story: US-18

## Rozsah

- US-18/AK9
- US-18/AK10
- US-18/AK11
- US-18/AK12
- US-18/AK13
- US-18/AK14
- US-18/AK15
- US-18/AK16
- US-18/AK17
- US-18/AK18
- US-18/AK19
- US-18/AK20

## Odloženo

- US-18/AK1: pokryté v dávce `docs/test-cases/US-18-vypis-a-obsah-zaznamu.md`
- US-18/AK2: pokryté v dávce `docs/test-cases/US-18-vypis-a-obsah-zaznamu.md`
- US-18/AK3: pokryté v dávce `docs/test-cases/US-18-vypis-a-obsah-zaznamu.md`
- US-18/AK4: pokryté v dávce `docs/test-cases/US-18-vypis-a-obsah-zaznamu.md`
- US-18/AK5: pokryté v dávce `docs/test-cases/US-18-vypis-a-obsah-zaznamu.md`
- US-18/AK6: pokryté v dávce `docs/test-cases/US-18-vypis-a-obsah-zaznamu.md`
- US-18/AK7: pokryté v dávce `docs/test-cases/US-18-vypis-a-obsah-zaznamu.md`
- US-18/AK8: pokryté v dávce `docs/test-cases/US-18-vypis-a-obsah-zaznamu.md`

Co se do auditu zapisuje a kdy, index tabulky a to, že dotaz nenačte víc než 51 řádků, patří do TK-06. Tady se ověřuje jen to, co majitelka vidí: hranice 50 a 51 záznamů, filtry a stránkování. Smazání klienta a smazání rezervace řeší US-17 a US-10, tady se používá jen jejich důsledek ve výpisu.

## Otázky pro zadavatele

Žádné.

## TC-18-51: Přesně 50 záznamů je na jedné stránce a starší záznamy se nenabízejí

- **AK:** US-18/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. K jedné věci s jedinečným ID existuje právě 50 záznamů. Každý má jiný čas a jiné číslo v textu změny.
- **Kroky:**
  1. Majitelka otevře stránku Audit.
  2. Majitelka do pole „ID rezervace“ napíše to ID a klikne na „Zobrazit“.
- **Očekávaný výsledek:** Výpis ukazuje všech 50 záznamů, nejnovější nahoře. Odkaz „Starší záznamy“ se nenabízí. Je vidět „Strana 1“.
- **Důkaz:** Pohled majitelky: 50 řádků a žádný odkaz na starší záznamy. Databáze: pro to ID je zapsáno právě 50 řádků.

## TC-18-52: Při 51 záznamech jich první stránka ukáže 50 a druhá ten nejstarší

- **AK:** US-18/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. K jedné věci s jedinečným ID existuje právě 51 záznamů. Každý má jiný čas a jiné číslo v textu změny.
- **Kroky:**
  1. Majitelka otevře stránku Audit.
  2. Majitelka do pole „ID rezervace“ napíše to ID a klikne na „Zobrazit“.
  3. Majitelka klikne na „Starší záznamy“.
- **Očekávaný výsledek:** První stránka ukazuje 50 nejnovějších záznamů a nabízí „Starší záznamy“. Druhá stránka ukazuje 1 záznam, a to nejstarší ze všech 51. Na druhé stránce je „Strana 2“ a odkaz „Novější záznamy“, ale ne „Starší záznamy“.
- **Důkaz:** Pohled majitelky: počet a čísla záznamů na obou stránkách. Databáze: zapsáno právě 51 řádků a jejich časy.

## TC-18-53: Filtr podle období ukáže jen záznamy z vybraných dní

- **AK:** US-18/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. K jedné věci s jedinečným ID existují čtyři záznamy, vždy ve 12:00: před čtyřmi dny, před třemi dny, před dvěma dny a včera.
- **Kroky:**
  1. Majitelka otevře stránku Audit a do pole „ID rezervace“ napíše to ID.
  2. Majitelka do polí „Od dne“ i „Do dne“ vyplní den před třemi dny a klikne na „Zobrazit“.
  3. Majitelka smaže pole „Do dne“, do pole „Od dne“ vyplní den před dvěma dny a klikne na „Zobrazit“.
  4. Majitelka smaže pole „Od dne“, do pole „Do dne“ vyplní den před třemi dny a klikne na „Zobrazit“.
- **Očekávaný výsledek:** V kroku 2 je ve výpisu jen záznam z toho jednoho dne. V kroku 3 jsou záznamy ze dne před dvěma dny a včerejška. V kroku 4 jsou záznamy ze dne před čtyřmi a třemi dny. Žádný jiný záznam v žádném kroku není.
- **Důkaz:** Pohled majitelky: řádky po každém kroku. Databáze: čtyři zapsané řádky a jejich dny.

## TC-18-54: Období od–do počítá oba krajní dny celé, od půlnoci do půlnoci pražského času

- **AK:** US-18/AK12
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den A je před deseti dny, den B je o dva dny později. K jedné věci s jedinečným ID existuje pět záznamů v pražském čase: den před A ve 23:59:59, den A v 0:00:00, den po A ve 12:00, den B ve 23:59:59 a den po B v 0:00:00.
- **Kroky:**
  1. Majitelka otevře stránku Audit a do pole „ID rezervace“ napíše to ID.
  2. Majitelka do pole „Od dne“ vyplní den A, do pole „Do dne“ den B a klikne na „Zobrazit“.
- **Očekávaný výsledek:** Ve výpisu jsou tři záznamy: ten z 0:00:00 dne A, ten z poledne dne po A a ten z 23:59:59 dne B. Záznam z 23:59:59 dne před A a záznam z 0:00:00 dne po B ve výpisu nejsou.
- **Důkaz:** Pohled majitelky: tři řádky s časy. Databáze: pět zapsaných řádků s přesnými časy v pražském čase.

## TC-18-55: Filtr podle typu ukáže jen záznamy tohoto typu

- **AK:** US-18/AK13
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Test zapsal před minutou čtyři záznamy jedné služby s jedinečným ID: dva „služba vypnuta“, jeden „služba znovu zapnuta“ a jeden „služba upravena“. Každý se pozná podle jedinečného textu změny.
- **Kroky:**
  1. Majitelka otevře stránku Audit a do pole „ID rezervace“ napíše to ID.
  2. Majitelka v nabídce „Typ záznamu“ vybere „Služba vypnuta“.
  3. Majitelka klikne na „Zobrazit“.
- **Očekávaný výsledek:** Ve výpisu jsou právě dva záznamy a oba mají ve sloupci Co „Služba vypnuta“. Záznamy „znovu zapnuta“ a „upravena“ z testu tam nejsou.
- **Důkaz:** Pohled majitelky: sloupec Co u všech řádků a přítomnost obou vypnutí. Databáze: čtyři zapsané řádky s jejich typy.

## TC-18-56: Odkaz z detailu rezervace ukáže historii jen této rezervace

- **AK:** US-18/AK14
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existují dvě rezervace A a B s jedinečnými jmény klientů. K A test zapsal čtyři záznamy (nová, potvrzena, upravena, zrušena), každý o minutu novější než předchozí, k B jeden záznam (nová).
- **Kroky:**
  1. Majitelka otevře detail rezervace A.
  2. Majitelka klikne na odkaz „Historie rezervace v auditu“.
- **Očekávaný výsledek:** Výpis ukazuje právě čtyři záznamy rezervace A, nejnovější nahoře: zrušena, upravena, potvrzena, nová. Záznam rezervace B tam není.
- **Důkaz:** Pohled majitelky: čtyři řádky se jménem klienta A. Databáze: čtyři řádky pro A a jeden pro B.

## TC-18-57: Záznamy se stejným časem jsou při každém otevření ve stejném pořadí

- **AK:** US-18/AK15
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. K jedné věci s jedinečným ID je pět záznamů, které mají přesně stejný čas (jako při hromadném zrušení). Každý má jiné číslo v textu změny.
- **Kroky:**
  1. Majitelka otevře stránku Audit, do pole „ID rezervace“ napíše to ID a klikne na „Zobrazit“. Test si zapíše pořadí pěti čísel.
  2. Majitelka stránku znovu načte. Test si zapíše pořadí.
  3. Majitelka stránku Audit otevře znovu od začátku, vyplní stejný filtr a klikne na „Zobrazit“. Test si zapíše pořadí.
- **Očekávaný výsledek:** Ve všech třech případech je všech pět záznamů a jejich pořadí je stejné. Důkaz stálosti pořadí při listování je TC-18-58.
- **Důkaz:** Pohled majitelky: tři zapsaná pořadí jsou shodná. Databáze: pět řádků se stejným časem.

## TC-18-58: Při listování záznamy se stejným časem žádný nechybí a žádný se neopakuje

- **AK:** US-18/AK16
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. K jedné věci s jedinečným ID je 60 záznamů, které mají přesně stejný čas. Každý má jiné číslo v textu změny.
- **Kroky:**
  1. Majitelka otevře stránku Audit, do pole „ID rezervace“ napíše to ID a klikne na „Zobrazit“. Test si zapíše čísla z první stránky.
  2. Majitelka klikne na „Starší záznamy“. Test si zapíše čísla z druhé stránky.
- **Očekávaný výsledek:** První stránka má 50 záznamů a druhá 10. Dohromady je to všech 60 čísel, každé právě jednou.
- **Důkaz:** Pohled majitelky: čísla z obou stránek bez opakování a bez mezer. Databáze: zapsáno 60 řádků se stejným časem.

## TC-18-59: Historie klienta ukáže jeho kartu, poznámky i smazané a jeho rezervace, nejnovější nahoře

- **AK:** US-18/AK17
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existují dva klienti K a L. Rezervace R1 patří klientovi K, rezervace R2 nikomu a rezervace R3 klientovi L. Test zapsal záznamy: ke kartě K „nový klient“, „poznámka přidána“, „poznámka změněna“ a „poznámka smazána“ (poznámka už neexistuje); k R1 „nová“, „potvrzena“ a „přiřazena klientovi“; k R2 jeden záznam, ke kartě L jeden záznam a k R3 jeden záznam. Všechny mají různé časy.
- **Kroky:**
  1. Majitelka otevře kartu klienta K.
  2. Majitelka klikne na „Historie klienta v auditu“.
- **Očekávaný výsledek:** Ve výpisu je sedm záznamů: čtyři z karty a poznámek klienta K (i ten o smazané poznámce) a tři z rezervace R1. Jsou seřazené od nejnovějšího. Záznamy R2, karty L a R3 tam nejsou.
- **Důkaz:** Pohled majitelky: sedm řádků v pořadí podle času. Databáze: deset zapsaných řádků, z toho sedm patří klientovi K nebo rezervaci R1.

## TC-18-60: Historie klienta má 50 záznamů na stránku

- **AK:** US-18/AK17
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Klient K má rezervaci R. Test zapsal celkem 51 záznamů: 26 ke kartě K (poznámky) a 25 k rezervaci R, vždy s časem o minutu staršího než předchozí. Záznamy se střídají.
- **Kroky:**
  1. Majitelka otevře kartu klienta K a klikne na „Historie klienta v auditu“.
  2. Majitelka klikne na „Starší záznamy“.
- **Očekávaný výsledek:** První stránka ukazuje 50 nejnovějších záznamů v pořadí od nejnovějšího a nabízí „Starší záznamy“. Druhá stránka ukazuje jediný záznam, ten nejstarší.
- **Důkaz:** Pohled majitelky: počet a časy řádků na obou stránkách. Databáze: 51 zapsaných řádků a jejich časy.

## TC-18-61: Po přeřazení rezervace na jiného klienta patří celá její historie novému klientovi

- **AK:** US-18/AK18
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existují klienti A a B. Potvrzená rezervace R patří klientovi A. Test zapsal k R záznamy „nová“ a „potvrzena“ (starší než přeřazení), ke kartě A jeden záznam „poznámka přidána“ a ke kartě B jeden záznam „nový klient“.
- **Kroky:**
  1. Majitelka otevře detail rezervace R.
  2. Majitelka u klienta vybere B a uloží.
  3. Majitelka otevře kartu klienta B a klikne na „Historie klienta v auditu“.
  4. Majitelka otevře kartu klienta A a klikne na „Historie klienta v auditu“.
- **Očekávaný výsledek:** V kroku 3 jsou ve výpisu záznamy R „nová“ a „potvrzena“ (z doby před přeřazením), nový záznam „rezervace přiřazena klientovi“ a záznam karty B. V kroku 4 je jen záznam karty A. Žádný záznam rezervace R tam není.
- **Důkaz:** Pohled majitelky: řádky v krocích 3 a 4. Databáze: rezervace R patří klientovi B a přibyl právě jeden záznam o přiřazení.

## TC-18-62: Smazanou rezervaci filtr podle klienta nenajde

- **AK:** US-18/AK19
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Klient K má rezervaci R. Test zapsal k R záznamy „nová“ a „potvrzena“ a ke kartě K jeden záznam „nový klient“.
- **Kroky:**
  1. Majitelka otevře kartu klienta K a klikne na „Historie klienta v auditu“.
  2. Test rezervaci R smaže.
  3. Majitelka znovu otevře historii klienta K.
  4. Majitelka na stránce Audit zruší filtr klienta, do pole „ID rezervace“ napíše ID rezervace R a klikne na „Zobrazit“.
- **Očekávaný výsledek:** V kroku 1 jsou ve výpisu tři záznamy (karta K a dva z R). V kroku 3 je jen záznam karty K a záznamy R tam nejsou. V kroku 4 jsou záznamy R pořád k dispozici a ukazují místo jména „smazaná rezervace“.
- **Důkaz:** Pohled majitelky: řádky v krocích 1, 3 a 4. Databáze: rezervace R neexistuje a její dva záznamy jsou pořád zapsané.

## TC-18-63: Chybný údaj ve filtru ukáže hlášku místo výpisu a stránka nespadne

- **AK:** US-18/AK20
- **Typ:** negativní
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Test zapsal jeden vlastní záznam.
- **Kroky:**
  1. Majitelka otevře stránku Audit s chybným datem „Od“ v adrese (například `od=neni-datum`).
  2. Majitelka otevře stránku Audit s neexistujícím datem „Do“ v adrese (například 31. února).
  3. Majitelka otevře stránku Audit s chybným klientem v adrese (například `klient=neni-klient`).
  4. Majitelka otevře stránku Audit s chybným číslem strany v adrese (například `strana=abc`).
  5. Majitelka otevře stránku Audit s neplatným typem záznamu v adrese (například `typ=neplatny`).
  6. Majitelka otevře stránku Audit bez filtru.
- **Očekávaný výsledek:** V krocích 1 až 5 stránka odpoví normálně (ne chybovou stránkou serveru), ukáže nadpis, filtr a hlášku o chybném filtru. Seznam záznamů ani stránkování se neukáže. V kroku 6 se ukáže nadpis, filtr a tabulka s aspoň jedním řádkem, hláška o chybném filtru tam není. Vlastní záznam na první stránce se neověřuje, cizí záznamy můžou být novější.
- **Důkaz:** Pohled majitelky: hláška, nadpis a filtr v každém kroku, žádná tabulka záznamů; kód odpovědi serveru není chybový.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují. Společné věci (místa v kódu, lokátory, přihlášení, zápis řádků `audit_log` a jejich povolené tvary, izolace, čas, úklid, čekání) jsou v `docs/test-cases/US-18-vypis-a-obsah-zaznamu.md`, oddíl „Pro automatizaci“, „Společné“. Tady je jen to, co je nové.

### Společné pro tuto dávku

- **Hromadný zápis.** Řádky se zapisují jedním příkazem (např. `generate_series`), ne po jednom. Test se tak nezdrží u 50 až 60 řádků.
- **Jedinečné ID a rozlišení řádků.** Řádky o jedné věci mají společný `entity_id` (nový UUID malými písmeny). Typ `contact.updated` (volné klíče, bez podpisu osoby) s `before.phone` a `after.phone` jako jedinečným textem s pořadovým číslem je vhodný pro TC-18-51, 52, 57 a 58; pole „ID rezervace“ filtr podle `entity_id` použije přesně. U věci bez rezervace s tímto ID ukáže aplikace u `booking.*` „(smazaná rezervace)“, u `contact.updated` nic, a to tu nevadí. U řádků s různými časy (po minutě) lze řádek poznat i podle buňky Kdy.
- **Pořadí a stránky.** Stránka má 50 řádků (`AUDIT_PAGE_SIZE`, `modules/audit/contracts.ts:42`), řazení je podle času sestupně a pak podle `id` sestupně (`db/repository.ts:27`). Pořadí při stejném čase test z AK ověřuje jen jako stálé (shodné při každém otevření), konkrétní pořadí ze `id` nepředepisuje. Odkaz „Starší záznamy“ ponese filtr i číslo strany v adrese (`audit-section.tsx:101-106`).
- **Nic dalšího se nemaže.** Úklid je podle `entity_id` vlastních řádků, jak je popsáno ve společném oddílu první dávky.
- **Znění typů v řádcích.** U TC-18-55, 59, 60, 61 a 62 test hledá řádek podle typu. Přesné znění typu se tam používá jen k nalezení řádku, ne jako očekávané chování; bere se z `data/` (zdroj `texts.audit.actions` v `cs.ts`, štítek `kód`) a u příkladů z AK je z AK.

### TC-18-51 a TC-18-52

- AK mluví o logu o 50 a 51 záznamech. Aby test nezávisel na ostatních záznamech v logu (log se po testech plošně nečistí, `support/audit.ts:1-3`), zapisuje test 50 a 51 řádků jedné věci a filtruje podle jejího ID. Stránkování je v kódu stejné bez ohledu na filtr (`api.ts:36-45`); vyprázdnění celého logu by zasáhlo cizí řádky.
- Řádky mají časy po minutě (nejnovější `now() - 1 minuta`). Kontrola pořadí podle čísel v textu změny (nejvyšší číslo nahoře).
- Dotaz načítá o řádek víc, aby poznal další stránku (`api.ts:43-45`); že nikdy nenačte víc než 51, je TK-06.
- TC-18-52 krok 3: odkaz „Starší záznamy“ vede na stránku 2 se stejným filtrem; na ní je navíc „Novější záznamy“ (`audit-section.tsx:187-192`).

### TC-18-53

- Čas řádků je 12:00 pražského času dne D−4 až D−1 (D = dnes v pražském čase); den se počítá v pásmu Europe/Prague, ne v UTC. Pole „Od dne“ a „Do dne“ jsou `type="date"`: `fill` bere `YYYY-MM-DD`. Smazání pole a znovu odeslání formuláře posílá prázdný parametr, který aplikace bere jako „bez omezení“ (`repository.ts:17-18`, `api.ts:36-40`).

### TC-18-54

- Okamžiky se počítají pravidly Europe/Prague pro den, ne pevným posunem. Dny A a B nesmí zahrnovat přechod na letní nebo zimní čas ani den před a po (u 23:59:59 a 0:00:00 by test jinak zkoušel i přechod); když by relativní den takový byl, test den o týden posune a rozhodnutí zapíše do komentáře testu. Test ověřuje: od = půlnoc pražského dne A včetně, do = půlnoc dne po B vyloučená (`db/repository.ts:17-18`; ověřeno v dokumentaci PostgreSQL přes Context7: `AT TIME ZONE` u hodnoty bez pásma ji bere jako čas v daném pásmu). AK má štítek `kód` právě pro to.
- Zápis řádků jako `timestamptz` z přesného řetězce s pražským časem a pásmem (např. `'2026-12-02 23:59:59 Europe/Prague'`), ne z čísla v UTC.

### TC-18-55

- Typ „Služba vypnuta“ je `service.deactivated`, „Služba znovu zapnuta“ je `service.activated`, „Služba upravena“ je `service.updated`. Řádky mají `entity_id` jako jedinečný UUID a `before`/`after` s jedinečným textem (např. `name`), podle kterého je test pozná. Aktér `owner`. Čas `now() - 1 minuta`. Všechny čtyři řádky mají stejné `entity_id`. Test ho zadá do pole „ID rezervace“ a zároveň vybere typ: pole filtruje `entity_id` u jakéhokoli typu záznamu a kombinuje se s typem (`repository.ts:19-20`, podmínky se spojují přes `and`). Výsledek tak nezávisí na cizích řádcích stejného typu z jiných testů. Test najde své dva řádky „vypnuta“ podle jedinečného textu změny; řádky „znovu zapnuta“ a „upravena“ ve výpisu nesmí být.
- Kontrola „všechny řádky mají typ“: sloupec Co každého řádku na stránce začíná textem typu (u řádku s `service.*` následuje název služby v závorce).

### TC-18-56

- Rezervace A a B přes `insertOccupying` (jedinečná jména; A potvrzená, B čekající; první otevřené dny od pozítří, `requireEmptyDays`). Řádky: A: `booking.created` (klient), `booking.confirmed`, `booking.updated`, `booking.cancelled` (owner, `after.status` cancelled, `after.cancelledBy` owner), B: `booking.created`. Časy po minutě.
- Test se k filtru dostane jen odkazem „Historie rezervace v auditu“ z detailu A (ne ručním zadáním ID), jak říká AK. Detail A je `/sprava/rezervace/<id>`. Aby odkaz u A existoval, A nesmí být smazaná.
- Sloupec Co ukazuje jméno klienta A u všech čtyř řádků (odkaz na detail A).

### TC-18-57

- Pět řádků zapsaných jedním příkazem se stejným `occurred_at` (jeden okamžik, `now() - 1 minuta`, uložený do proměnné). Pořadí se čte tak, že se z každého řádku vezme číslo z textu změny. Test porovnává tři přečtená pořadí mezi sebou a že jsou to všech pět čísel; které pořadí to je, test nepředepisuje (AK to neříká). Kontrola „znovu načíst“ je `reload`, třetí je nová navigace s ručně vyplněným filtrem.

### TC-18-58

- 60 řádků jedním příkazem se stejným okamžikem. Kontrola: sjednocení čísel z obou stránek je přesně množina 1 až 60, bez opakování; první stránka 50, druhá 10. Po listování se test nesmí spoléhat na pořadí v rámci stránky.

### TC-18-59

- Karty K a L: řádky v `clients` (jedinečná jména a telefony; úklid až po rezervacích). Rezervace R1 s `client_id` = K, R2 bez klienta a R3 s `client_id` = L (`insertOccupying` zatím `client_id` nenastavuje; builder doplní možnost zapsat ho). Rezervace R1 je potvrzená.
- Řádky karet a poznámek mají `entity_id` = `id` karty (`modules/clients/api.ts:131, 157-162, 184`); u poznámek `before`/`after` jen s `noteId` (UUID), `noteDate` a u změny `changed` = `text`. Smazaná poznámka v tabulce `notes` nikdy nebyla (jen její řádek v auditu).
- Filtr klienta skládá `audit-section.tsx:65-69`: `id` karty a `id` rezervací, které jsou k ní přiřazené teď (`modules/bookings/api.ts:918-927`, všechny stavy). Seřazení podle času sestupně, text typu se hledá podle `data/` (viz výše). Kontrola očekávaných sedmi a nepřítomných tří řádků podle jedinečných jmen (u R1 jméno klienta rezervace, u karty jméno karty v závorce).

### TC-18-60

- 26 řádků `note.updated` karty K (`before`/`after` s `noteId` a `noteDate`; jedinečný `noteId` u každého) a 25 řádků `booking.updated` rezervace R (`after.changedPersonal` = `note`); časy po minutě, střídavě, nejstarší za 51 minut (použij základ „teď zaokrouhlené na minutu“, aby se nezměnilo pořadí během testu). Rozlišení řádků podle buňky Kdy (minuty se neopakují). Karta K, R potvrzená s `client_id` = K.
- Druhá stránka: filtr se zachová (adresa nese `klient` i `strana=2`, `audit-section.tsx:101-106`).

### TC-18-61

- Karty A a B, potvrzená R s `client_id` = A (`insertOccupying` s klientem, viz TC-18-59). Formulář přiřazení klienta je v detailu potvrzené rezervace (`AssignClientForm`, `rezervace/[id]/detail-forms.tsx`; jen u potvrzené, `NOT_CONFIRMED` jinak). Volba klienta B v nabídce a uložení si builder zjistí v page objectu detailu (patří US-10, US-16).
- Řádky R: `booking.created` (klient) a `booking.confirmed` (owner, `after.clientId` = A), starší než přeřazení. Aplikace zapíše `booking.client_assigned` (`entity_id` = R, `before.clientId` = A, `after.clientId` = B; `modules/bookings/api.ts:905-911`); tento řádek se maže v úklidu podle `entity_id` = R.
- Kroky 3 a 4 jdou z karty přes odkaz „Historie klienta v auditu“. Že záznam R zmizel z historie A, ověřit jako nepřítomnost řádků R (jméno klienta rezervace) při současné přítomnosti řádku karty A (důkaz, že filtr funguje).

### TC-18-62

- Rezervace R se smaže přímo v databázi (`delete from bookings`); vazba klienta na R tím zaniká (aplikace skládá filtr z rezervací přiřazených teď). Záznamy R v `audit_log` zůstanou. Smazání přes aplikaci (US-10) vloží i řádek `booking.deleted`; tady se nepoužívá.
- Krok 4: pole „ID rezervace“ se vyplní ručně (AK14 omezení „ne ručním zadáním“ se týká jen TC-18-56). Odkaz „Všichni klienti“ filtr klienta zruší (`audit-section.tsx:135-140`); jinak jde otevřít stránku Audit bez `klient`. Ve výpisu je místo jména „(smazaná rezervace)“.

### TC-18-63

- Chybné údaje nelze zadat přes pole `type="date"` v prohlížeči, proto test otevírá adresy přímo (`goto`): `/sprava/audit?od=neni-datum`, `/sprava/audit?do=2026-02-31`, `/sprava/audit?klient=neni-klient`, `/sprava/audit?strana=abc`, `/sprava/audit?typ=neplatny`. Kontrolu dělá `AuditFilter` (`modules/audit/contracts.ts:45-54`): datum musí být skutečný den (ověřeno v dokumentaci Zod přes Context7: `z.iso.date()` odmítne i neexistující den, např. 31. února), typ musí být jeden z 22 typů záznamů, nebo prázdný (`contracts.ts:48`), klient musí být UUID, strana celé číslo od 1. Místo výpisu se vykreslí `alert` s textem `texts.audit.invalidFilter` (`audit-section.tsx:148-149`; AK má štítek `kód`, znění z `cs.ts`).
- Kontroly: stavový kód odpovědi < 400, není stránka s chybou serveru, nadpis „Auditní log“ a formulář „Filtr“ jsou vidět, `audit-row` je 0, `nav` stránkování není (`result.ok` je nepravda). Krok 6 je kontrolní větev (bez parametrů se výpis ukáže). Přihlášení bez cookie se tu nezkouší (TC-02-76).
