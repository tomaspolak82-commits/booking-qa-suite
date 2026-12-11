# Test casy: Přehled rezervací a lišta čekajících

Story: US-09

## Rozsah

- US-09/AK1
- US-09/AK2
- US-09/AK3
- US-09/AK4
- US-09/AK5
- US-09/AK6
- US-09/AK7
- US-09/AK8
- US-09/AK9
- US-09/AK10
- US-09/AK11
- US-09/AK12

## Odloženo

Žádné. Všech 12 AK story je v Rozsahu. Mimo dávku podle story: samotné potvrzení, zrušení a smazání včetně souběhu (US-10), výběr klienta z kartotéky při potvrzení (US-16), zápis a úprava majitelkou (US-12), operace bez přihlášení (TK-02), šířka 360 px a přístupnost (TK-07). Přihlášení majitelky jako takové patří do US-08; tady je jen příprava.

## Otázky pro zadavatele

Žádné.

Výklad AK12 (hlavní relace 2026-12-11, noční běh; dřív otázka Q1, není to otázka pro zadavatele): AK12 má štítek `kód` (`api.ts:573`) a specifikace M-2/AK3 o neplatných parametrech mlčí, proto rozhoduje kód (`docs/decisions.md`, „Kde spec mlčí, rozhoduje kód“): zobrazení a datum se nahrazují každé zvlášť. Původní rozbor: AK12 říká, že při „neznámém zobrazení nebo neplatném datu“ se ukáže týdenní přehled dnešního týdne. Kód to dělá jen částečně (`app_src/src/modules/bookings/api.ts:573-585`, `app_src/src/app/sprava/admin-section.tsx:46`): zobrazení se bere z `pohled` (jen hodnota `den` dá denní pohled, cokoli jiného týdenní) a datum se bere z `den` zvlášť, neplatné nebo chybějící datum znamená dnešek. Kód a AK se proto liší ve dvou kombinacích: (a) `pohled=den` a neplatné datum: kód ukáže denní přehled dneška, AK doslova týdenní přehled; (b) neznámé zobrazení (např. `pohled=mesic`) a platné datum (např. `den=2028-02-29`): kód ukáže týden toho data, AK doslova týden dneška. Ostatní kombinace (neznámé zobrazení bez data, neplatné datum bez `pohled` nebo s `pohled=tyden`) se kódem i AK shodují. Platí kód: zobrazení i datum jsou dvě samostatné hodnoty v adrese, zadaná platná hodnota se respektuje a jen neplatná se nahradí dneškem nebo týdnem. Podle toho je napsaný TC-09-29.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich.

- **Co je přehled.** Stránka `/sprava` po přihlášení (`app_src/src/app/sprava/admin-section.tsx`): nahoře lišta čekajících (sekce s přístupným názvem „Čeká na potvrzení“), pod ní navigace „Přehled“ s odkazy „Předchozí týden“ / „Předchozí den“, „Dnes“, „Další týden“ / „Další den“ a „Den“ (v týdenním pohledu) nebo „Týden“ (v denním pohledu), pod ní jeden `overview-day` na každý zobrazený den. Zobrazení a den jsou v adrese `?pohled=den|tyden&den=RRRR-MM-DD` (`admin-section.tsx:42-46, 86-99`); bez parametrů je to týden dneška. Texty jsou v `app_src/src/texts/cs.ts:68-80, 424-428`: stav „čeká na potvrzení“ / „potvrzená“ / „zrušená“, „Žádná rezervace nečeká na potvrzení.“, „Žádné rezervace ani blokace.“, „Blokováno“, „celý den“ (štítek `kód`: specifikace znění nepředepisuje, kromě věty z AK3). Texty bere test z `data/`, ne psané v testu.
- **Přihlášení (příprava, ne předmět testu).** Každý test se přihlásí správným heslem z fixtury `ownerPassword` přes formulář a ověří, že je správa vidět (navigace „Správa“ a tlačítko „Odhlásit“), přesně podle Společných zásad dávky `docs/test-cases/US-08-prihlaseni-majitelky.md` (fixtura `testOwner`, úklid `sessions` a `login_attempts` při pádu i po něm). Žádný test této dávky nezkouší přihlášení samo ani přístup bez přihlášení (US-08, TK-02).
- **Data a úklid.** Test si připraví vlastní službu (`testServices.create`, jedinečný název) a vlastní rezervace přímo v databázi (`testBookings.insertOccupying`: libovolný den, čas, stav a místo, i v minulosti; databáze minulost nekontroluje, jen překryv dvou nezrušených rezervací a `ends_at > starts_at`, `app_src/migrations/0000_init.sql:24`, `0005_booking-location-and-overlap-guard.sql:6-7`). Každá rezervace má jedinečné jméno klienta (`uniqueName`) a jedinečný telefon (`uniquePhone`) a je zapsána k úklidu dřív, než se vloží. Blokace vkládá `testBlocks.insert` a `testBlocks.insertWholeDay` (úklid i při pádu). Časy a dny se popisují relativně: „D0“ je dnešek v Praze podle hodin serveru, „D(+n)“ je n dní po něm, „PO“ je pondělí týdne D0. Pevné kalendářní dny mají jen test casy, jejichž AK je výslovně vyžaduje (AK10, TC-09-15, TC-09-17, TC-09-28), protože kalendář (přestupný den, přelom roku, přechody času) na dnešku nezávisí. Rezervace jednoho testu se nepřekrývají (jiné dny nebo jiné časy); kdyby vložení narazilo na překryv s cizí rezervací, je výsledek `BLOKOVÁNO: cizí rezervace v čase testu`, ne pád.
- **Cizí data.** Přehled a hlavně lišta ukazují i rezervace jiných testů a běhů. Test proto ověřuje jen řádky, které sám připravil (vyhledá je podle jedinečného jména), a nepočítá absolutní počty. Výjimky: (1) lišta je celá ověřitelná proti databázi: počet řádků `pending-row` se rovná počtu řádků `bookings` se stavem `pending` v databázi v okamžiku načtení a jejich pořadí odpovídá pořadí podle `starts_at`, pak `id` (databáze je tu nezávislá věštba, ne aplikace); (2) den (nebo týden), o kterém test tvrdí, že je prázdný, test nejdřív v databázi ověří (žádná rezervace ani blokace se nedotýká tohoto času), jinak je výsledek `BLOKOVÁNO: cizí data v prázdném dni`; (3) test casy, které tvrdí, že lišta čekajících je prázdná (TC-09-05, TC-09-06), ověří v databázi, že neexistuje žádná čekající rezervace, jinak `BLOKOVÁNO: cizí čekající rezervace`. Cizí řádky test nemaže.
- **Čas.** Test casy, které používají „dnes“, výchozí zobrazení nebo „Dnes“, nastaví hodiny serveru fixturou `serverClock` na D0 12:00 pražského času (`pragueInstant`; hodiny se po testu vrátí). Hodiny serveru ovlivňují jen „dnes“ v přehledu (`ownerOverview` bere `new Date()` z Node, `app_src/src/modules/bookings/api.ts:580`), nikoli databázi. Přechody času: na jaře 2026-03-29 v 2:00 se skočí na 3:00, na podzim 2026-10-25 v 3:00 se vrací na 2:00 (zdroj: AK10).
- **Každé načtení a každé odeslání se dokládá vlastní odpovědí.** Před každým načtením adresy a před každým kliknutím na odkaz nebo tlačítko test začne čekat na odpověď právě této akce, přečte její stav HTTP (vždy 200; jiný stav nebo chybová stránka je pád testu, ne `BLOKOVÁNO`) a teprve potom ověřuje stránku. U přímého načtení (`page.goto`) je to odpověď dokumentu `GET /sprava` s očekávanými parametry. U kliknutí na odkaz přehledu Next.js navigaci řeší v prohlížeči požadavkem na tutéž adresu s parametrem `_rsc`; prefetch odkazů se v produkci děje na pozadí a pro dynamickou trasu se podle dokumentace přeskočí nebo je částečný (Context7, Next.js 16.4.5, `Link` `prefetch`, 2026-12-11), proto test porovnává adresu požadavku s adresou odkazu i hlavičky a prefetch nepočítá. Tvar odpovědi neodvozuji z dokumentace; builder ho určí na první odpovědi, a když navigační požadavek od prefetche nerozliší, použije plné načtení adresy odkazu (`href` přečtený z odkazu a ověřený proti očekávané adrese) a kliknutí ověří adresou po navigaci. U tlačítka „Potvrdit“ je to odpověď serverové akce (POST s hlavičkou `Next-Action`, `confirmAction`, `app_src/src/app/actions.ts:99-110`), po níž aplikace stránku znovu vykreslí (`revalidatePath`). Starý stav stránky další akci nedokazuje: před každým dalším krokem test ověří změnu proti předchozímu (jiný nadpis dne, jiná adresa, zmizelý řádek).
- **Lokátory (jen názvy pro buildera, v testu je nepíšu).** Kontejnery podle `data-testid`: `overview-day` (zúžit přístupným názvem dne, tj. textem nadpisu dne), `booking-row`, `block-row`, `pending-row`, `booking-status` (jediné `data-testid` v přehledu, `admin-section.tsx:73, 108, 115, 120`, `booking-status.tsx:13`). Lišta je sekce s názvem „Čeká na potvrzení“ (`admin-section.tsx:65`). Tlačítko „Potvrdit“ nemá `data-testid`: přístupný název je „Potvrdit: <jméno klienta>“ (`aria-label`, `admin-section.tsx:25`); stejná rezervace může mít tlačítko v liště i ve dni, proto se hledá uvnitř lišty. Řádek se najde podle jedinečného jména klienta. Nadpis dne je v pražském českém tvaru „pondělí 7. 12. 2026“ (`app_src/src/app/format.ts:12, 19-21`; mezery můžou být nezlomitelné, test porovnává podle `\s`); očekávaný text si test sestaví z kalendářního dne, který zvolil (pomocník `czechDayLabel`: název dne v týdnu + `czechDatePattern`), ne z přehledu. Barvu stavu čte test přes vypočtený styl prvku `booking-status` (`background-color`).
- **Pomocníci, které sada zatím nemá (jen pojmenování pro buildera).** Page object přehledu správy (lišta, řádky lišty a dnů, navigace přehledu, stav a vypočtená barva stavu, nadpisy dnů); `czechDayLabel(day)` v `support/dates.ts` (název dne v týdnu a datum) a funkce pro pondělí týdne daného dne; čtení pořadí čekajících rezervací z databáze (`select id, customer_name from bookings where status = 'pending' order by starts_at, id`); čtení `status`, `version` a řádků `audit_log` podle `entity_id` (všech akcí, ne jen `booking.created`; `testAudit.bookingCreatedFor` počítá jen vytvoření); úklid karty klienta, kterou potvrzení založí (podle jedinečného jména, tabulka `clients`); zachycení odpovědi serverové akce a navigační odpovědi podle bodu výše.

## TC-09-01: Lišta ukáže všechny čekající rezervace z různých týdnů, nejstarší termín první, i když se majitelka dívá na jiný týden

- **AK:** US-09/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** přihlášená majitelka; hodiny serveru na D0 12:00. Vlastní čekající rezervace s jedinečnými jmény: A v D(-14) 10:00 až 11:00 (minulost), B v D(+7) 10:00 až 11:00, C v D(+7) 15:00 až 16:00 (stejný den jako B, později), D v D(+21) 09:00 až 10:00. Vloží se v pořadí D, B, A, C, aby pořadí vložení nesouhlasilo s pořadím termínů. Dál vlastní potvrzená rezervace E v D(+2) 10:00 až 11:00 a zrušená rezervace F v D(+3) 10:00 až 11:00 (do lišty nepatří). Zobrazený týden je ten, který obsahuje D(+56): žádná z vlastních rezervací v něm není.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=tyden&den=<D(+56)>`; test vyhodnotí odpověď načtení.
  2. Test zjistí řádky lišty (`pending-row`) a v nich vlastní rezervace A, B, C, D, E, F podle jmen.
  3. Test načte z databáze všechny čekající rezervace podle `starts_at`, pak `id`.
  4. Majitelka klikne na „Den“ (denní pohled); test vyhodnotí odpověď a znovu zjistí řádky lišty. Pak majitelka otevře `/sprava?pohled=den&den=<D(+100)>`; test vyhodnotí odpověď a řádky lišty zjistí potřetí.
- **Očekávaný výsledek:** V liště jsou rezervace A, B, C a D, v tomto pořadí (nejstarší termín první; B před C ve stejném dni), každá s tlačítkem „Potvrdit“ (AK1). E a F v liště nejsou. Žádná z nich není v zobrazeném týdnu, takže lišta neukazuje nic jen proto, že je ve dni. Stejnou lištu vidí majitelka i v denním pohledu jiného dne. Počet řádků lišty a jejich pořadí odpovídají čekajícím rezervacím v databázi. Každý vlastní řádek lišty obsahuje termín (den v týdnu, datum a čas začátku), název služby, jméno a telefon klienta (štítek `kód`: obsah řádku z `admin-section.tsx:74`, spec ho nepředepisuje).
- **Důkaz:** pohled majitelky (řádky `pending-row`, jejich pořadí a obsah, tlačítka „Potvrdit: <jméno>“); databáze: seznam čekajících rezervací podle `starts_at` a `id` se shoduje s pořadím a počtem řádků lišty, stavy A až F podle jmen; odpovědi načtení 200

## TC-09-02: Čekající rezervace ze zobrazeného týdne je v liště a zároveň ve dni

- **AK:** US-09/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-09-01 (hodiny D0 12:00). Vlastní čekající rezervace G v PO 10:00 až 11:00 (v zobrazeném týdnu, ať je PO v minulosti nebo dnes) a H v D(+14) 10:00 až 11:00 (mimo zobrazený týden).
- **Kroky:**
  1. Majitelka otevře `/sprava` (výchozí týden); test vyhodnotí odpověď.
  2. Test zjistí rezervace G a H v liště a G ve dni PO.
  3. Majitelka klikne na „Další týden“ dvakrát (na týden D(+14)); test po každém kliknutí vyhodnotí odpověď.
  4. Test zjistí H v liště a ve dni, G v liště.
- **Očekávaný výsledek:** V kroku 2 je G v liště právě jednou a ve dni PO se stavem „čeká na potvrzení“; H je v liště a ve dnech týdne není. V kroku 4 jsou G i H v liště, H je navíc ve svém dni (AK1: lišta nezávisí na zobrazeném týdnu, den ukazuje jen to, co v něm je).
- **Důkaz:** pohled majitelky (řádky `pending-row` a `booking-row`, text stavu); databáze: obě rezervace mají stav `pending`; odpovědi načtení 200

## TC-09-03: Potvrzená ani zrušená rezervace v liště není, ani když je ve stejném týdnu

- **AK:** US-09/AK1
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní rezervace: I čekající v D(+1) 10:00 až 11:00, J potvrzená v D(+1) 11:00 až 12:00, K zrušená v D(+1) 12:00 až 13:00 (zrušená majitelkou).
- **Kroky:**
  1. Majitelka otevře denní pohled `/sprava?pohled=den&den=<D(+1)>`; test vyhodnotí odpověď.
  2. Test zjistí rezervace I, J, K v liště a ve dni.
- **Očekávaný výsledek:** V liště je jen I. Ve dni jsou všechny tři, každá se svým stavem (čeká na potvrzení, potvrzená, zrušená).
- **Důkaz:** pohled majitelky (lišta, den); databáze: stavy `pending`, `confirmed`, `cancelled` podle jmen; odpověď načtení 200

## TC-09-04: Potvrdit v liště: rezervace z lišty zmizí, ostatní zůstanou

- **AK:** US-09/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00; přihlášená majitelka. Vlastní čekající rezervace L v D(+1) 10:00 až 11:00 (test otevře denní pohled D(+1), takže L je v zobrazeném dni) a M v D(+9) 10:00 až 11:00 (mimo zobrazený den). Jméno a telefon L ani M nesdílí žádná karta klienta (jedinečné hodnoty), takže výběr klienta při potvrzení je předvolený na „Nový klient“ (`app_src/src/app/sprava/client-select.tsx:30`; výběr klienta jako takový patří do US-16).
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=den&den=<D(+1)>`; test vyhodnotí odpověď a ověří L v liště, L ve dni a M v liště.
  2. Test začne čekat na odpověď akce a majitelka klikne v liště na „Potvrdit“ u L; test vyhodnotí odpověď (HTTP 200).
  3. Test počká na obnovenou stránku (L zmizí z lišty) a zjistí L a M v liště a L ve dni.
- **Očekávaný výsledek:** L zmizí z lišty (AK2). M v liště zůstane s tlačítkem „Potvrdit“. Ve dni D(+1) je L pořád vidět, teď se stavem „potvrzená“ a bez tlačítka „Potvrdit“.
- **Důkaz:** pohled majitelky (lišta před a po, řádek dne); odpověď akce 200; databáze: L má stav `confirmed`, M stav `pending`; úklid založené karty klienta

## TC-09-05: Bez čekajících rezervací ukáže lišta větu

- **AK:** US-09/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. V databázi není žádná čekající rezervace (test to ověří dotazem, jinak `BLOKOVÁNO: cizí čekající rezervace`). Vlastní potvrzená rezervace N v D0 10:00 až 11:00 a zrušená rezervace O v D0 11:00 až 11:30.
- **Kroky:**
  1. Majitelka otevře `/sprava`; test vyhodnotí odpověď.
  2. Test zjistí lištu čekajících a rezervace N a O ve dni D0.
- **Očekávaný výsledek:** Lišta ukáže text „Žádná rezervace nečeká na potvrzení“ (AK3; v aplikaci s tečkou na konci, `cs.ts:69`). V liště není žádný řádek `pending-row` ani tlačítko „Potvrdit“ a není v ní nadpis „Čeká na potvrzení“ (štítek `kód`: bez čekajících jen věta, `admin-section.tsx:63-66`, poznámka v kódu odkazuje na rozhodnutí Tomáše 2026-11-11). Potvrzená a zrušená rezervace dál jsou ve dni D0, takže se do lišty nepočítají.
- **Důkaz:** pohled majitelky (text lišty, žádný `pending-row`); databáze: žádná rezervace se stavem `pending`, N a O mají stavy `confirmed` a `cancelled`; odpověď načtení 200

## TC-09-06: Po potvrzení poslední čekající rezervace lišta ukáže větu

- **AK:** US-09/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. V databázi není žádná čekající rezervace kromě vlastní P (test to ověří, jinak `BLOKOVÁNO: cizí čekající rezervace`). Vlastní čekající rezervace P v D(+1) 10:00 až 11:00 s jedinečným jménem a telefonem (výběr klienta předvolený na „Nový klient“, jako v TC-09-04).
- **Kroky:**
  1. Majitelka otevře `/sprava`; test vyhodnotí odpověď a ověří P v liště.
  2. Test začne čekat na odpověď akce a majitelka klikne v liště na „Potvrdit“ u P; test vyhodnotí odpověď (HTTP 200).
  3. Test počká na obnovenou stránku a zjistí lištu.
- **Očekávaný výsledek:** Po potvrzení lišta ukáže „Žádná rezervace nečeká na potvrzení“, bez řádku `pending-row`, bez nadpisu „Čeká na potvrzení“ a bez tlačítka „Potvrdit“ (AK2, AK3).
- **Důkaz:** pohled majitelky (lišta před a po); odpověď akce 200; databáze: P má stav `confirmed`, žádná rezervace nemá stav `pending`; úklid založené karty klienta

## TC-09-07: Seznam rezervací ukáže u každé stav textem

- **AK:** US-09/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní rezervace v D0: Q čekající 09:00 až 10:00, R potvrzená 10:00 až 11:00, S zrušená 11:00 až 12:00, každá s jedinečným jménem a telefonem, na místě „u klienta“ s adresou (5 až 200 znaků) nebo „u nás“ podle `location`; Q a R jedna z každého místa, S libovolné.
- **Kroky:**
  1. Majitelka otevře `/sprava` bez parametrů; test vyhodnotí odpověď.
  2. Test zjistí řádky `booking-row` rezervací Q, R, S podle jmen a u každého text prvku `booking-status`.
- **Očekávaný výsledek:** Přehled týdne ukáže rezervace Q, R, S ve dni D0. Stav je u každé napsaný textem: Q „čeká na potvrzení“, R „potvrzená“, S „zrušená“ (AK4). Řádek obsahuje čas od–do, název služby, jméno a telefon klienta a místo „u nás“ / „u klienta“ (štítek `kód` u obsahu řádku: `admin-section.tsx:121-122`, `cs.ts:80`).
- **Důkaz:** pohled majitelky (řádky a text stavu u každé rezervace); databáze: stavy Q, R, S odpovídají; odpověď načtení 200

## TC-09-08: Rezervace mimo zobrazený týden v seznamu dnů není

- **AK:** US-09/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní potvrzená rezervace T v D0 10:00 až 11:00 a potvrzená rezervace U v D(+8) 10:00 až 11:00 (v následujícím týdnu nebo po něm: D(+7) je vždy v dalším týdnu, D(+8) také). Potvrzené rezervace se do lišty nepočítají, takže jediné místo, kde by U mohla být, je seznam dnů.
- **Kroky:**
  1. Majitelka otevře `/sprava`; test vyhodnotí odpověď.
  2. Test hledá T a U na stránce.
- **Očekávaný výsledek:** T je v přehledu, U nikde na stránce není (týden přehledu končí nejpozději D(+6), AK4 ukazuje rezervace zobrazeného období).
- **Důkaz:** pohled majitelky (řádek T, žádný řádek U na stránce); databáze: U existuje a je `confirmed`; odpověď načtení 200

## TC-09-09: Stavy se liší barvou a vždy mají text, v týdenním i denním pohledu

- **AK:** US-09/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní rezervace v D0: V1 čekající 08:00 až 08:30, V2 čekající 08:30 až 09:00 (dvě čekající), W potvrzená 09:00 až 09:30, X zrušená 09:30 až 10:00.
- **Kroky:**
  1. Majitelka otevře `/sprava` (týdenní pohled); test vyhodnotí odpověď.
  2. Test přečte u V1, V2, W, X text a vypočtenou barvu pozadí prvku `booking-status`.
  3. Majitelka klikne na „Den“ (denní pohled; kód vede na pondělí zobrazeného týdne, `admin-section.tsx:98`) a pak na „Dnes“ (denní pohled dneška); test po každém kliknutí vyhodnotí odpověď.
  4. Test znovu přečte text a barvu u V1, V2, W, X.
  5. Majitelka klikne na „Týden“ (zpět na týdenní pohled, `admin-section.tsx:96`); test vyhodnotí odpověď a znovu přečte text a barvu.
- **Očekávaný výsledek:** Ve všech třech zobrazeních má každá rezervace stav napsaný textem (V1 a V2 „čeká na potvrzení“, W „potvrzená“, X „zrušená“) a barva pozadí stavu čeká, potvrzená a zrušená je navzájem různá (tři různé neprázdné hodnoty); V1 a V2 mají stejnou barvu (barva patří stavu, ne řádku) (AK5). Test neověřuje konkrétní odstín: specifikace barvy nepředepisuje.
- **Důkaz:** pohled majitelky (text a vypočtená barva `booking-status` ve třech zobrazeních); databáze: stavy podle jmen; odpovědi načtení 200

## TC-09-10: Týdenní přehled ukáže dny od pondělí do neděle

- **AK:** US-09/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní potvrzené rezervace v PO 09:00 až 10:00 (první den týdne) a v neděli téhož týdne (PO+6) 09:00 až 10:00 (poslední den), jedinečná jména.
- **Kroky:**
  1. Majitelka otevře `/sprava` bez parametrů; test vyhodnotí odpověď.
  2. Test spočítá dny `overview-day` a přečte jejich nadpisy v pořadí na stránce.
  3. Test zjistí, ve kterém dni je rezervace z pondělí a ve kterém z neděle.
- **Očekávaný výsledek:** Je právě sedm dnů v pořadí pondělí, úterý, středa, čtvrtek, pátek, sobota, neděle, od PO do PO+6; každý nadpis má název dne v týdnu a datum (např. „pondělí 7. 12. 2026“), sestavené z kalendáře, ne z přehledu (AK6). Rezervace z pondělí je v prvním dni, rezervace z neděle v posledním. (Počet sedmi sekcí je počet dnů v přehledu, ne počet cizích rezervací.)
- **Důkaz:** pohled majitelky (sedm dnů, jejich nadpisy a pořadí, umístění obou rezervací); odpověď načtení 200

## TC-09-11: Když je dnes neděle, týden končí dneškem; když je dnes pondělí, začíná dneškem

- **AK:** US-09/AK6
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** nejbližší neděle od dneška (N, relativně k D0) a nejbližší pondělí od dneška včetně (M, nejpozději D(+6)); N je rovněž nejbližší neděle od dneška včetně; dvě části testu, každá s vlastním nastavením hodin. Žádná data se nevkládají; test ověřuje jen nadpisy dnů.
- **Kroky:**
  1. Test nastaví hodiny serveru na N 12:00 pražského času. Majitelka otevře `/sprava`; test vyhodnotí odpověď a přečte nadpisy dnů.
  2. Test nastaví hodiny na M 12:00. Majitelka otevře `/sprava`; test vyhodnotí odpověď a přečte nadpisy dnů.
- **Očekávaný výsledek:** V kroku 1 je týden od pondělí N-6 do neděle N (dnešek je poslední den, žádný den po něm). V kroku 2 je týden od pondělí M do neděle M+6 (dnešek je první den) (AK6).
- **Důkaz:** pohled majitelky (nadpisy sedmi dnů v obou částech); odpovědi načtení 200

## TC-09-12: Týden dneška se určuje podle pražské půlnoci, ne podle UTC

- **AK:** US-09/AK6
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** nejbližší pondělí od dneška (M). Pražská půlnoc na pondělí je v UTC ještě neděle (v zimě 23:00, v létě 22:00 UTC předchozího dne), takže hodiny 00:30 pražského času v pondělí mají v UTC datum neděle. Test hodiny serveru nastaví vždy podle pražského času (`pragueInstant`).
- **Kroky:**
  1. Test nastaví hodiny serveru na M-1 (neděle) 23:30 pražského času. Majitelka otevře `/sprava`; test vyhodnotí odpověď a přečte nadpisy dnů.
  2. Test nastaví hodiny na M 00:30 pražského času. Majitelka otevře `/sprava`; test vyhodnotí odpověď a přečte nadpisy dnů.
- **Očekávaný výsledek:** V kroku 1 je dnešek neděle M-1 a týden je od pondělí M-7 do neděle M-1. V kroku 2 je dnešek pondělí M a týden je od M do M+6 (AK6, hranice se počítají v pražském čase podle R-05/AK6 a R-16 ve specifikaci).
- **Důkaz:** pohled majitelky (nadpisy sedmi dnů v obou částech); odpovědi načtení 200

## TC-09-13: Prázdný týden ukáže všech sedm dnů s textem, že je prázdný

- **AK:** US-09/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** týden, který obsahuje D(+400) (od pondělí do neděle). Test v databázi ověří, že se tohoto týdne (od jeho pondělí 00:00 do následujícího pondělí 00:00 v pražském čase) nedotýká žádná rezervace ani blokace, jinak `BLOKOVÁNO: cizí data v prázdném dni`. Žádná data se nevkládají.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=tyden&den=<D(+400)>`; test vyhodnotí odpověď.
  2. Test přečte nadpisy dnů a text v každém dni.
- **Očekávaný výsledek:** Přehled ukáže sedm dnů od pondělí do neděle a v každém větu „Žádné rezervace ani blokace.“ (AK6: dny jsou vidět i prázdné; věta je štítek `kód`, `cs.ts:78`). Žádný řádek `booking-row` ani `block-row` v týdnu není.
- **Důkaz:** pohled majitelky (sedm dnů, věta v každém, žádný řádek); databáze: v týdnu žádná rezervace ani blokace; odpověď načtení 200

## TC-09-14: Předchozí a další týden posunou přehled o týden

- **AK:** US-09/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní potvrzené rezervace (potvrzené, aby se nepletly s lištou) s jedinečnými jmény: Y1 v PO-7 10:00 až 11:00 (minulý týden), Y2 v PO 10:00 až 11:00 (tento týden), Y3 v PO+7 10:00 až 11:00 (příští týden).
- **Kroky:**
  1. Majitelka otevře `/sprava`; test vyhodnotí odpověď a ověří, že je vidět jen Y2 a že týden je PO až PO+6.
  2. Majitelka klikne na „Další týden“; test vyhodnotí odpověď a přečte nadpisy dnů a rezervace.
  3. Majitelka klikne na „Předchozí týden“ dvakrát za sebou, po každém kliknutí test vyhodnotí odpověď a přečte nadpisy a rezervace.
  4. Majitelka klikne na „Dnes“; test vyhodnotí odpověď a přečte nadpisy a rezervace.
- **Očekávaný výsledek:** Po kroku 2 je týden PO+7 až PO+13 a je vidět jen Y3. Po prvním „Předchozí týden“ je to znovu týden PO (Y2), po druhém týden PO-7 až PO-1 (Y1). Každé kliknutí posunulo přehled právě o 7 dní (AK7). Po „Dnes“ je přehled zpět v týdnu dneška (Y2).
- **Důkaz:** pohled majitelky (nadpisy sedmi dnů po každém kroku, řádky rezervací); odpovědi načtení 200; databáze: Y1, Y2, Y3 mají stav `confirmed`

## TC-09-15: Posun o týden přes přelom roku

- **AK:** US-09/AK7
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** pevný kalendářní den: čtvrtek 31. 12. 2026 (týden od pondělí 28. 12. 2026 do neděle 3. 1. 2027). Na dnešku test nezávisí; žádná data se nevkládají.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=tyden&den=2026-12-31`; test vyhodnotí odpověď a přečte nadpisy dnů.
  2. Majitelka klikne na „Další týden“; test vyhodnotí odpověď a přečte nadpisy.
  3. Majitelka klikne na „Předchozí týden“ dvakrát; test po každém kliknutí vyhodnotí odpověď a přečte nadpisy.
- **Očekávaný výsledek:** Krok 1: pondělí 28. 12. 2026 až neděle 3. 1. 2027. Krok 2: pondělí 4. 1. 2027 až neděle 10. 1. 2027. Krok 3: nejdřív znovu 28. 12. 2026 až 3. 1. 2027, potom pondělí 21. 12. 2026 až neděle 27. 12. 2026 (AK7: posun o týden i přes změnu roku).
- **Důkaz:** pohled majitelky (nadpisy sedmi dnů po každém kroku); odpovědi načtení 200

## TC-09-16: Předchozí a další den posunou denní přehled o den

- **AK:** US-09/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní potvrzené rezervace s jedinečnými jmény: Z1 v D(-1) 10:00 až 11:00, Z2 v D0 10:00 až 11:00, Z3 v D(+1) 10:00 až 11:00.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=den`; test vyhodnotí odpověď a ověří jeden den D0 a rezervaci Z2.
  2. Majitelka klikne na „Další den“; test vyhodnotí odpověď a přečte nadpis a rezervace.
  3. Majitelka klikne na „Předchozí den“ dvakrát za sebou; test po každém kliknutí vyhodnotí odpověď a přečte nadpis a rezervace.
  4. Majitelka klikne na „Dnes“; test vyhodnotí odpověď a přečte nadpis a rezervace.
- **Očekávaný výsledek:** Denní přehled má vždy právě jeden `overview-day`. Po kroku 2 je to D(+1) se Z3, po prvním „Předchozí den“ znovu D0 se Z2, po druhém D(-1) se Z1 (každé kliknutí o jeden den, AK8). Po „Dnes“ je to zase D0 se Z2 a denní pohled zůstal.
- **Důkaz:** pohled majitelky (jeden nadpis dne a jeho rezervace po každém kroku); odpovědi načtení 200; databáze: Z1, Z2, Z3 mají stav `confirmed`

## TC-09-17: Posun o den přes konec měsíce, roku, přestupný den a přechody času

- **AK:** US-09/AK8
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** pevné kalendářní dny, na dnešku test nezávisí, žádná data se nevkládají. Názvy dnů v týdnu si test spočítá z kalendáře.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=den&den=2028-03-01`, test vyhodnotí odpověď, klikne na „Předchozí den“ a vyhodnotí odpověď.
  2. Majitelka otevře `/sprava?pohled=den&den=2026-12-31`, test vyhodnotí odpověď, klikne na „Další den“ a vyhodnotí odpověď.
  3. Majitelka otevře `/sprava?pohled=den&den=2026-03-28`, klikne na „Další den“ dvakrát; test po každém načtení a kliknutí vyhodnotí odpověď a přečte nadpis.
  4. Majitelka otevře `/sprava?pohled=den&den=2026-10-24`, klikne na „Další den“ dvakrát; test po každém načtení a kliknutí vyhodnotí odpověď a přečte nadpis.
- **Očekávaný výsledek:** Krok 1: středa 1. 3. 2028, po kliknutí úterý 29. 2. 2028 (přestupný den). Krok 2: čtvrtek 31. 12. 2026, po kliknutí pátek 1. 1. 2027. Krok 3: sobota 28. 3. 2026, neděle 29. 3. 2026, pondělí 30. 3. 2026 (den přechodu na letní čas se neztratí ani nezdvojí). Krok 4: sobota 24. 10. 2026, neděle 25. 10. 2026, pondělí 26. 10. 2026 (den přechodu na zimní čas se neztratí ani nezdvojí). V každém kroku je v přehledu jediný den (AK8).
- **Důkaz:** pohled majitelky (nadpis jediného dne po každém načtení a kliknutí); odpovědi načtení 200

## TC-09-18: Týden ukáže všechny tři stavy barvou i textem a blokaci

- **AK:** US-09/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní rezervace v zobrazeném týdnu (PO až PO+6) s jedinečnými jmény, každá v jiném dni nebo čase bez překryvu: AA čekající v PO 09:00 až 10:00, AB potvrzená v PO+1 09:00 až 10:00, AC zrušená v PO+2 09:00 až 10:00 a blokace BL v PO+3 od 12:00 do 13:00 (`testBlocks.insert`).
- **Kroky:**
  1. Majitelka otevře `/sprava`; test vyhodnotí odpověď.
  2. Test přečte u AA, AB, AC den, text a vypočtenou barvu stavu a najde blokaci BL v jejím dni.
- **Očekávaný výsledek:** Přehled týdne ukáže AA, AB i AC, každou ve svém dni, se stavem napsaným textem („čeká na potvrzení“, „potvrzená“, „zrušená“) a třemi navzájem různými barvami (AK9). V dni PO+3 je blokace jako řádek `block-row` s textem „Blokováno“ a časem 12:00 až 13:00 (text je štítek `kód`: `admin-section.tsx:116`, `cs.ts:79`); blokace není mezi řádky rezervací a nemá stav rezervace. Blokace není v jiném dni.
- **Důkaz:** pohled majitelky (řádky rezervací se stavem a barvou, řádek blokace v odpovídajícím dni); databáze: stavy AA, AB, AC a řádek blokace s časem; odpověď načtení 200

## TC-09-19: Blokace přes půlnoc je v obou dnech, blokace na celý den jen v jednom

- **AK:** US-09/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní blokace: BM od PO+1 22:00 do PO+2 08:00 (pražský čas, přes půlnoc) a BN na celý den PO+4 (`testBlocks.insertWholeDay`, půlnoc až půlnoc). Pomocník, který chybí: `testBlocks.insert` bere jeden `isoDay` a oba časy ve stejném dni (`support/blocks.ts:14`), pro BM je potřeba vložení blokace s koncem v jiném dni (s úklidem jako ostatní).
- **Kroky:**
  1. Majitelka otevře `/sprava`; test vyhodnotí odpověď.
  2. Test přečte řádky `block-row` v dnech PO+1, PO+2, PO+3, PO+4 a PO+5.
- **Očekávaný výsledek:** BM je ukázaná v PO+1 i v PO+2, nikde jinde. BN je ukázaná v PO+4 jako „celý den“ a v PO+5 (následující den) ani v PO+3 není (celodenní blokace končí o půlnoci a do dalšího dne nezasahuje). Obě jsou blokace dne v přehledu (AK9). Obsah řádků (časy, „celý den“) je štítek `kód` (`admin-section.tsx:106, 116`, `format.ts:37-43`).
- **Důkaz:** pohled majitelky (řádky `block-row` po dnech); databáze: dvě vlastní blokace s uloženými časy; odpověď načtení 200

## TC-09-20: Zrušená rezervace se ukáže i tehdy, když její čas obsadila jiná rezervace

- **AK:** US-09/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní zrušená rezervace AD v PO+1 10:00 až 11:00 a vlastní potvrzená rezervace AE v PO+1 10:00 až 11:00 (stejný čas; databáze překryv se zrušenou dovolí, `0005_booking-location-and-overlap-guard.sql:7`), jedinečná jména.
- **Kroky:**
  1. Majitelka otevře `/sprava`; test vyhodnotí odpověď.
  2. Test přečte řádky AD a AE v dni PO+1 a v liště.
- **Očekávaný výsledek:** Ve dni PO+1 jsou obě rezervace, AD se stavem „zrušená“ a bez tlačítka „Potvrdit“, AE se stavem „potvrzená“ (AK9: ukáže se i zrušená). Žádná z nich není v liště.
- **Důkaz:** pohled majitelky (oba řádky, stav, lišta); databáze: AD `cancelled`, AE `confirmed`; odpověď načtení 200

## TC-09-21: Týden přechodu na letní čas ukáže časy tak, jak je klient zvolil

- **AK:** US-09/AK10
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** pevné dny podle AK: týden s nedělí 29. 3. 2026 (pondělí 23. 3. až neděle 29. 3.). Přechod: 29. 3. v 2:00 se hodiny posunou na 3:00. Vlastní potvrzené rezervace s jedinečnými jmény, vložené pražským časem (`insertOccupying`): DA sobota 28. 3. 10:00 až 11:00; DB neděle 29. 3. 01:00 až 01:30; DC neděle 29. 3. 03:30 až 04:00; DD neděle 29. 3. 10:00 až 11:00; DE pondělí 30. 3. 10:00 až 11:00 (příští týden). Čas 02:00 až 03:00 se nepoužije, v Praze 29. 3. neexistuje. Na dnešku test nezávisí.
- **Kroky:**
  1. Test v databázi přečte uložené časy v UTC.
  2. Majitelka otevře `/sprava?pohled=tyden&den=2026-03-29`; test vyhodnotí odpověď a přečte nadpisy dnů a řádky DA až DE.
  3. Majitelka klikne na „Další týden“; test vyhodnotí odpověď a přečte rezervace.
- **Očekávaný výsledek:** Krok 1 (příprava, podle pravidel časových pásem): DA 09:00 UTC, DB 00:00 UTC, DC 01:30 UTC, DD 08:00 UTC (10:00 v zimě je 09:00 UTC, v létě 08:00 UTC, R-16/AK1). Krok 2: týden pondělí 23. 3. až neděle 29. 3. 2026; DA je v sobotě v 10:00 až 11:00, DB, DC a DD v neděli v 01:00 až 01:30, 03:30 až 04:00 a 10:00 až 11:00, tedy v čase, který klient zvolil (AK10); DE v tomto týdnu není. Krok 3: DE je v pondělí 30. 3. v 10:00 až 11:00.
- **Důkaz:** pohled majitelky (nadpisy, čas každého řádku a jeho den); databáze: uložené časy v UTC podle kroku 1; odpovědi načtení 200

## TC-09-22: Týden přechodu na zimní čas ukáže časy tak, jak je klient zvolil, a dny nezdvojí

- **AK:** US-09/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** pevné dny podle AK: týden s nedělí 25. 10. 2026 (pondělí 19. 10. až neděle 25. 10.). Přechod: 25. 10. ve 3:00 se hodiny vrátí na 2:00, den má 25 hodin. Vlastní potvrzené rezervace, vložené pražským časem: EA sobota 24. 10. 10:00 až 11:00; EB neděle 25. 10. 01:00 až 01:30 (v UTC je to ještě 24. 10. 23:00); EC neděle 25. 10. 10:00 až 11:00; ED neděle 25. 10. 23:00 až 23:30; EE pondělí 26. 10. 00:30 až 01:00 (v UTC je to ještě 25. 10. 23:30; patří do příštího týdne). Čas 02:00 až 03:00 se nepoužije, v Praze 25. 10. nastane dvakrát.
- **Kroky:**
  1. Test v databázi přečte uložené časy v UTC.
  2. Majitelka otevře `/sprava?pohled=tyden&den=2026-10-25`; test vyhodnotí odpověď a přečte nadpisy dnů a řádky EA až EE.
  3. Majitelka otevře denní pohled `/sprava?pohled=den&den=2026-10-25`; test vyhodnotí odpověď a přečte řádky.
  4. Majitelka otevře `/sprava?pohled=den&den=2026-10-25` a klikne na „Další den“; test vyhodnotí odpověď a přečte řádky.
- **Očekávaný výsledek:** Krok 1: EA 08:00 UTC, EB 23:00 UTC (24. 10.), EC 09:00 UTC, ED 22:00 UTC, EE 23:30 UTC (25. 10.). Krok 2: týden 19. 10. až 25. 10.; EA v sobotě 24. 10. v 10:00 až 11:00, EB, EC, ED v neděli 25. 10. v 01:00 až 01:30, 10:00 až 11:00 a 23:00 až 23:30 (EB není v sobotě, i když je v UTC 24. 10.); EE v týdnu není (AK10). Krok 3: neděle 25. 10. ukáže jen EB, EC, ED. Krok 4: pondělí 26. 10. ukáže EE v 00:30 až 01:00.
- **Důkaz:** pohled majitelky (nadpisy, čas a den každého řádku); databáze: uložené časy v UTC podle kroku 1; odpovědi načtení 200

## TC-09-23: Blokace na celý den přechodu času se ukáže jednou jako „celý den“

- **AK:** US-09/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** pevné dny: neděle 29. 3. 2026 (den má 23 hodin) a neděle 25. 10. 2026 (den má 25 hodin). Vlastní blokace na celý den (`testBlocks.insertWholeDay`, půlnoc až půlnoc v pražském čase) v obou dnech, v každé části testu jedna.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=tyden&den=2026-03-29`; test vyhodnotí odpověď a přečte řádky `block-row` ve všech sedmi dnech.
  2. Majitelka otevře `/sprava?pohled=tyden&den=2026-10-25`; test vyhodnotí odpověď a přečte řádky `block-row` ve všech sedmi dnech.
- **Očekávaný výsledek:** Blokace je vždy jen v dni přechodu (29. 3., resp. 25. 10.), právě jednou, jako „celý den“; v sousedních dnech není (AK9, AK10: den se 23 nebo 25 hodinami je blokovaný celý; text „celý den“ je štítek `kód`, `format.ts:37-43`).
- **Důkaz:** pohled majitelky (řádky `block-row` po dnech); databáze: uložené časy blokace v UTC odpovídají půlnoci až půlnoci v pražském čase; odpovědi načtení 200

## TC-09-24: Čekající rezervace po proběhlém čase zůstane čekající a v liště, i když čas běží dál

- **AK:** US-09/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní čekající rezervace s jedinečnými jmény, jejichž čas už proběhl: FA v D0 09:00 až 10:00 (skončila dnes před hodinami serveru), FB v D(-30) 10:00 až 11:00. Test si zapíše jejich `status` a `version` a počet řádků `audit_log` s `entity_id` jejich `id` (všech akcí).
- **Kroky:**
  1. Majitelka otevře `/sprava`; test vyhodnotí odpověď a ověří FA a FB v liště s tlačítkem „Potvrdit“.
  2. Test posune hodiny serveru na D(+10) 12:00 a majitelka otevře `/sprava` znovu; test vyhodnotí odpověď a ověří FA a FB v liště.
  3. Test přečte stav, verzi a řádky `audit_log` FA a FB v databázi.
- **Očekávaný výsledek:** Obě rezervace jsou v liště před i po posunu času se stavem „čeká na potvrzení“ a tlačítkem „Potvrdit“ (AK11). V databázi zůstal stav `pending`, verze se nezměnila a nepřibyl žádný auditní záznam: nic rezervaci samo nezrušilo ani nezměnilo (R-17: žádná automatická změna).
- **Důkaz:** pohled majitelky (lišta po obou načteních); databáze: `status = 'pending'`, stejná `version`, stejný počet řádků `audit_log` podle `entity_id`; odpovědi načtení 200

## TC-09-25: V přehledu minulého dne je neprošlá čekající rezervace dál se stavem „čeká na potvrzení“

- **AK:** US-09/AK11
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní čekající rezervace GA v D(-30) 10:00 až 11:00, vlastní potvrzená rezervace GB v D(-30) 11:00 až 12:00 (kontrola, že minulé rezervace se jinak chovají normálně), jedinečná jména.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=den&den=<D(-30)>`; test vyhodnotí odpověď a přečte řádky GA a GB.
  2. Test přečte stavy GA a GB v databázi.
- **Očekávaný výsledek:** GA je v denním přehledu minulého dne se stavem „čeká na potvrzení“ (nebyla zrušena), GB se stavem „potvrzená“ (AK11). GA je přitom i v liště čekajících, GB není.
- **Důkaz:** pohled majitelky (řádky dne, lišta); databáze: GA `pending`, GB `confirmed`; odpověď načtení 200

## TC-09-26: Neznámé zobrazení v adrese ukáže týdenní přehled dnešního týdne

- **AK:** US-09/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní potvrzená rezervace HA v D0 10:00 až 11:00 (v týdnu dneška, aby bylo vidět, že přehled je opravdu dnešní). Adresy: `/sprava?pohled=mesic`, `/sprava?pohled=` (prázdná hodnota), `/sprava?pohled=Den` (velké písmeno), `/sprava?pohled=day` (anglicky), `/sprava?pohled=den&pohled=den` (zdvojený parametr) a jako kontrola platné zobrazení `/sprava?pohled=tyden`.
- **Kroky:**
  1. Pro každou adresu zvlášť: majitelka ji otevře; test vyhodnotí odpověď (HTTP 200, ne chybová stránka) a přečte počet a nadpisy dnů a HA.
- **Očekávaný výsledek:** U `pohled=mesic`, `pohled=`, `pohled=Den` a `pohled=day` se ukáže týdenní přehled dnešního týdne, tj. sedm dnů od PO do PO+6 (AK12), s HA ve dni D0. U `pohled=tyden` totéž (kontrola, že týden je platné zobrazení). U zdvojeného `pohled=den&pohled=den` je zobrazení neplatné (hodnota není jeden text `den`), takže se ukáže týden dneška (štítek `kód`: `admin-section.tsx:46`, kde se porovnává s textem `den`; Next.js u opakovaného parametru předává pole, neověřeno během, builder určí na první odpovědi).
- **Důkaz:** pohled majitelky (sedm dnů a nadpisy po každé adrese, HA ve dni D0); databáze: HA existuje; odpovědi načtení 200 u všech adres

## TC-09-27: Neplatné datum v adrese ukáže týdenní přehled dnešního týdne

- **AK:** US-09/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní potvrzená rezervace HB v D0 10:00 až 11:00. Adresy bez zadaného zobrazení: `/sprava?den=neplatne`, `/sprava?den=2026-02-30`, `/sprava?den=2026-02-29` (2026 není přestupný rok), `/sprava?den=2026-13-01`, `/sprava?den=2026-12-00`, `/sprava?den=2026-1-5`, `/sprava?den=26-12-01`, `/sprava?den=20261201`, `/sprava?den=2026-12-01T10:00`, `/sprava?den=` a zdvojené `/sprava?den=2026-12-01&den=2026-12-02`; stejné dvě adresy `/sprava?pohled=tyden&den=neplatne` a `/sprava?pohled=tyden&den=2026-02-30`. Neověřeno v dokumentaci Zod (Context7, verze 4.6.7): dokumentace ukazuje odmítnutí `2020-1-1` a `2020-01-32`, ale nepopisuje, zda `2026-02-30` a `2026-02-29` odmítne taky; AK platí bez ohledu na to (neexistující kalendářní den je neplatné datum), takže rozdíl by byl pád testu, ne `BLOKOVÁNO`.
- **Kroky:**
  1. Pro každou adresu zvlášť: majitelka ji otevře; test vyhodnotí odpověď (HTTP 200, ne chybová stránka) a přečte počet a nadpisy dnů a HB.
- **Očekávaný výsledek:** U každé adresy se ukáže týdenní přehled dnešního týdne: sedm dnů od PO do PO+6 a HB ve dni D0 (AK12). Žádná adresa neskončí chybou ani prázdným přehledem.
- **Důkaz:** pohled majitelky (sedm dnů a nadpisy po každé adrese, HB ve dni D0); databáze: HB existuje; odpovědi načtení 200 u všech adres

## TC-09-28: Platná zadaná data se přijmou, i když jsou hraniční nebo stará

- **AK:** US-09/AK12
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** pevné kalendářní dny, na dnešku test nezávisí; hodiny serveru se nastaví na D0 12:00, aby bylo vidět, že dnešek se nepoužije. Žádná data se nevkládají.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=tyden&den=2028-02-29` (přestupný den, úterý); test vyhodnotí odpověď a přečte nadpisy dnů.
  2. Majitelka otevře `/sprava?pohled=tyden&den=2000-01-01` (sobota, přelom let a tisíciletí); test vyhodnotí odpověď a přečte nadpisy.
  3. Majitelka otevře `/sprava?pohled=den&den=2028-02-29`; test vyhodnotí odpověď a přečte nadpis.
- **Očekávaný výsledek:** Krok 1: pondělí 28. 2. 2028 až neděle 5. 3. 2028. Krok 2: pondělí 27. 12. 1999 až neděle 2. 1. 2000. Krok 3: jeden den, úterý 29. 2. 2028. Zadané platné datum se nenahradí dneškem (AK12 nahrazuje jen neplatné).
- **Důkaz:** pohled majitelky (nadpisy dnů); odpovědi načtení 200

## TC-09-29: Kombinace platné hodnoty a neplatné hodnoty respektuje platnou (podle návrhu k Q1)

- **AK:** US-09/AK12
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** hodiny D0 12:00. Žádná data se nevkládají. Očekávání tohoto test casu vychází z návrhu k Q1 (chování kódu, `app_src/src/modules/bookings/api.ts:573-585`, štítek `kód`); po odpovědi Tomáše se případně změní.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=den&den=neplatne`; test vyhodnotí odpověď a přečte nadpisy dnů.
  2. Majitelka otevře `/sprava?pohled=den&den=2026-02-30`; test vyhodnotí odpověď a přečte nadpisy.
  3. Majitelka otevře `/sprava?pohled=mesic&den=2028-02-29`; test vyhodnotí odpověď a přečte nadpisy.
- **Očekávaný výsledek:** Kroky 1 a 2: platné zobrazení „den“ se zachová, neplatné datum se nahradí dneškem, takže je to denní přehled dneška (jeden den D0). Krok 3: neznámé zobrazení se nahradí týdnem, platné datum se zachová, takže je to týden od pondělí 28. 2. 2028 do neděle 5. 3. 2028.
- **Důkaz:** pohled majitelky (počet a nadpisy dnů po každé adrese); odpovědi načtení 200
