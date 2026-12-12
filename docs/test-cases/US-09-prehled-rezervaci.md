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
- **Data a úklid.** Test si připraví vlastní službu (`testServices.create`, jedinečný název) a vlastní rezervace přímo v databázi (`testBookings.insertOccupying`: libovolný den, čas, stav a místo, i v minulosti; databáze minulost nekontroluje, jen překryv dvou nezrušených rezervací a `ends_at > starts_at`, `app_src/migrations/0000_init.sql:24`, `0005_booking-location-and-overlap-guard.sql:6-7`). Každá rezervace má jedinečné jméno klienta (`uniqueName`) a jedinečný telefon (`uniquePhone`) a je zapsána k úklidu dřív, než se vloží. Blokace vkládá `testBlocks.insert` a `testBlocks.insertWholeDay` (úklid i při pádu). Časy a dny se popisují relativně: „D0“ je dnešek v Praze podle hodin serveru, „D(+n)“ je n dní po něm, „PO“ je pondělí týdne D0. Pevné kalendářní dny mají jen test casy, jejichž AK je výslovně vyžaduje (AK10, TC-09-15, TC-09-17, TC-09-28, TC-09-29), protože kalendář (přestupný den, přelom roku, přechody času) na dnešku nezávisí. Rezervace jednoho testu se nepřekrývají (jiné dny nebo jiné časy); kdyby vložení narazilo na překryv s cizí rezervací, je výsledek `BLOKOVÁNO: cizí rezervace v čase testu`, ne pád.
- **Cizí data.** Přehled a hlavně lišta ukazují i rezervace jiných testů a běhů. Test proto ověřuje jen řádky, které sám připravil (vyhledá je podle jedinečného jména), a nepočítá absolutní počty. Cizí řádky lišty test neřadí ani nepočítá a nemaže je. Lišta se ověřuje jen přes vlastní řádky: jejich přítomnost, vzájemné pořadí, nepřítomnost vlastních rezervací, které v liště být nemají, tlačítka „Potvrdit“ a to, že lišta leží před navigací přehledu a prvním dnem v DOM i na obrazovce (pořadí uzlů v dokumentu a svislá poloha vykreslených prvků: horní okraj lišty je výš než horní okraj navigace i prvního dne; samotné pořadí uzlů by CSS mohlo obrátit). Výjimky z „žádných absolutních počtů“: (1) den nebo týden, o kterém test tvrdí, že je prázdný, test nejdřív v databázi ověří (žádná rezervace ani blokace se nedotýká tohoto času); (2) test casy, které tvrdí, že lišta čekajících je prázdná (TC-09-05, TC-09-06), ověří v databázi nulu čekajících rezervací (jinak `BLOKOVÁNO: cizí čekající rezervace`). **Základní den D0 a volný interval.** Aby cizí data nevyřadila pokrytí, test nepoužívá skutečný dnešek, ale nastaví hodiny serveru na pondělí VD 12:00 pražského času: VD je první pondělí od skutečného dneška + 150 dní (hledá po týdnech dál, nejvýš do + 700 dní), pro které databáze neobsahuje žádnou rezervaci ani blokaci, která se dotýká dnů VD-35 až VD+42; nenajde-li se takové VD, je výsledek `BLOKOVÁNO: žádný volný týden pro test`. „D0“ v test casech níže znamená VD, pokud test case neříká jinak (např. TC-09-09, D0 = VD+2), „PO“ je pondělí týdne D0. Prázdný týden pro TC-09-13 má vlastní pravidlo přímo v tom test casu. Pevné kalendářní dny: TC-09-21, 22 a 23 (AK10) volný interval vybrat nemůžou, proto test v databázi ověří, že se týdnů, které čte (v každém test casu jsou uvedené), nic cizího nedotýká, jinak `BLOKOVÁNO: cizí data v týdnu`. TC-09-15, 17, 28 a 29 čtou jen nadpisy dnů, na které cizí rezervace nemají vliv (a nic nevkládají), proto databázi nekontrolují a cizí data je neblokují.
- **Čas.** Test casy, které používají „dnes“, výchozí zobrazení nebo „Dnes“, nastaví hodiny serveru fixturou `serverClock` na D0 12:00 pražského času (`pragueInstant`; hodiny se po testu vrátí). Hodiny serveru ovlivňují jen „dnes“ v přehledu (`ownerOverview` bere `new Date()` z Node, `app_src/src/modules/bookings/api.ts:580`), nikoli databázi: přihlášení (`now()` v SQL) a vše, co čte databáze, jde dál podle skutečného času. Proto je D0 (aspoň 150 dní po skutečném dnešku) podle `now()` v databázi budoucnost, a D(-n) pro n do 120 také. Kde záleží na tom, že čas rezervace proběhl i podle databáze (AK11), použije test „R(-n)“ = skutečný dnešek v Praze minus n dní (nezávisle na hodinách serveru) a před načtením v databázi ověří `ends_at < now()` (jinak pád přípravy). Přechody času: na jaře 2026-03-29 v 2:00 se skočí na 3:00, na podzim 2026-10-25 v 3:00 se vrací na 2:00 (zdroj: AK10).
- **Načtení a odeslání se dokládají vlastní odpovědí, navigace odkazy má výjimku.** Před každým přímým načtením adresy (`page.goto`) test začne čekat na odpověď dokumentu `GET /sprava` s očekávanými parametry, přečte její stav HTTP (vždy 200; jiný stav nebo chybová stránka je pád testu, ne `BLOKOVÁNO`) a teprve potom ověřuje stránku. **Navigace odkazy přehledu** („Předchozí/Další týden“, „Předchozí/Další den“, „Dnes“, „Den“, „Týden“; komponenta `Link`, `admin-section.tsx:83-99`) výjimka: klientská navigace Next.js se může obsloužit z cache prohlížeče nebo z prefetche a pak žádná nová odpověď serveru nepřijde (prefetch je jen v produkci a u dynamické trasy se přeskočí nebo je částečný, Context7, Next.js 16.4.5, `Link` `prefetch`, 2026-12-11; zda se tu navigace z cache opravdu obslouží, neověřeno), proto odpověď na kliknutí test nečeká. Důkazem navigace je cílová adresa (`pohled`, `den` v adrese odkazu a v adrese stránky po kliknutí) a obsah stránky po ní (počet a nadpisy dnů, řádky); starý stav další krok nedokazuje, test před dalším krokem ověří změnu proti předchozímu. Kde je potřeba odpověď serveru (HTTP 200 a obsah vykreslený serverem), test otevře adresu odkazu (`href` přečtený z odkazu a ověřený proti očekávané adrese) plným načtením (`page.goto`) a vyhodnotí odpověď jako výše. V krocích níže „ověří navigaci“ znamená právě tohle: adresa a obsah po kliknutí, pak plné načtení téže adresy s odpovědí 200 a stejným obsahem. Plné načtení se dělá v druhé záložce téže přihlášené relace, nebo až po celé posloupnosti kliknutí; v záložce, ve které se klikalo, se mezi kliknutími stránka znovu nenačítá, aby sled kliknutí zůstal klientskou navigací (zastaralý odkaz až na druhém nebo třetím kroku by jinak zůstal skrytý). U tlačítka „Potvrdit“ platí původní pravidlo: je to odpověď serverové akce (POST s hlavičkou `Next-Action`, `confirmAction`, `app_src/src/app/actions.ts:99-110`), po níž aplikace stránku znovu vykreslí (`revalidatePath`). Starý stav stránky další akci nedokazuje: před každým dalším krokem test ověří změnu proti předchozímu (jiný nadpis dne, jiná adresa, zmizelý řádek). Po každém přepnutí zobrazení nebo posunu test ověří počet sekcí `overview-day` (7 v týdnu, 1 ve dni) a jejich nadpisy, ne jen jeden den.
- **Lokátory (jen názvy pro buildera, v testu je nepíšu).** Kontejnery podle `data-testid`: `overview-day` (zúžit přístupným názvem dne, tj. textem nadpisu dne), `booking-row`, `block-row`, `pending-row`, `booking-status` (jediné `data-testid` v přehledu, `admin-section.tsx:73, 108, 115, 120`, `booking-status.tsx:13`). Lišta je sekce s názvem „Čeká na potvrzení“ (`admin-section.tsx:65`). Tlačítko „Potvrdit“ nemá `data-testid`: přístupný název je „Potvrdit: <jméno klienta>“ (`aria-label`, `admin-section.tsx:25`); stejná rezervace může mít tlačítko v liště i ve dni, proto se hledá uvnitř lišty. Řádek se najde podle jedinečného jména klienta. Nadpis dne je v pražském českém tvaru „pondělí 7. 12. 2026“ (`app_src/src/app/format.ts:12, 19-21`; mezery můžou být nezlomitelné, test porovnává podle `\s`); očekávaný text si test sestaví z kalendářního dne, který zvolil (pomocník `czechDayLabel`: název dne v týdnu + `czechDatePattern`), ne z přehledu. Barvu stavu čte test jako dvojici (účinné pozadí, barva písma) prvku `booking-status`: účinné pozadí je vypočtené `background-color` prvku, a je-li průhledné (alfa 0), první nadřazený prvek s neprůhledným pozadím; průhledné pozadí se jako odlišení nepočítá. Stavy jsou odlišené barvou, když jsou tři dvojice (čeká, potvrzená, zrušená) navzájem různé: AK5 nepředepisuje, zda se liší pozadí, nebo písmo, a štítek stavu v aplikaci má pozadí `bg-*` (`booking-status.tsx:5-9`). V každé dvojici se navíc barva písma liší od účinného pozadí (písmo v barvě svého pozadí by text nezobrazilo čitelně; práh kontrastu specifikace nepředepisuje, test ho nevymýšlí). Pomocník na barvu se ověří na dvou ručně sestavených stránkách: různobarevné písmo na společném pozadí projde, písmo v barvě vlastního pozadí selže. Štítek stavu musí být viditelný (`toBeVisible`) a mít neprázdný text.
- **Pomocníci, které sada zatím nemá (jen pojmenování pro buildera).** Page object přehledu správy (lišta, řádky lišty a dnů, navigace přehledu, stav a vypočtená barva stavu, nadpisy dnů); `czechDayLabel(day)` v `support/dates.ts` (název dne v týdnu a datum) a funkce pro pondělí týdne daného dne; výběr volného týdne VD a kontrola prázdného intervalu v databázi (rezervace i blokace); pozice lišty v DOM a na obrazovce vůči navigaci přehledu; skutečný dnešek R(-n) a kontrola `ends_at < now()`; úklid vlastních rezervací dřív než karet klientů; čtení `status`, `version` a řádků `audit_log` podle `entity_id` (všech akcí, ne jen `booking.created`; `testAudit.bookingCreatedFor` počítá jen vytvoření); úklid karty klienta, kterou potvrzení založí (podle jedinečného jména, tabulka `clients`); zachycení odpovědi serverové akce a odpovědi plného načtení; účinná barva pozadí podle bodu Lokátory.

## TC-09-01: Lišta ukáže všechny čekající rezervace z různých týdnů, nejstarší termín první, i když se majitelka dívá na jiný týden

- **AK:** US-09/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** přihlášená majitelka; hodiny serveru na D0 12:00. Vlastní čekající rezervace s jedinečnými jmény: A v D(-14) 10:00 až 11:00 (minulost podle hodin serveru; podle databáze je to budoucnost, viz Čas), B v D(+7) 10:00 až 11:00, C v D(+7) 15:00 až 16:00 (stejný den jako B, později), D v D(+21) 09:00 až 10:00. Vloží se v pořadí D, C, B, A (pozpátku), aby pořadí vložení nesouhlasilo s pořadím termínů ani uvnitř jednoho dne (C se vloží před B). Dál vlastní potvrzená rezervace E v D(+2) 10:00 až 11:00 a zrušená rezervace F v D(+3) 10:00 až 11:00 (do lišty nepatří). Zobrazený týden je ten, který obsahuje D(+56): žádná z vlastních rezervací v něm není.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=tyden&den=<D(+56)>`; test vyhodnotí odpověď načtení.
  2. Test najde mezi řádky lišty (`pending-row`) vlastní A, B, C, D, E, F podle jmen, zapíše jejich vzájemné pořadí v dokumentu a ověří, že lišta leží před navigací přehledu a před prvním dnem v DOM i na obrazovce (svislá poloha vykreslených prvků).
  3. Majitelka klikne na „Den“ (denní pohled); test ověří navigaci a znovu zjistí vlastní řádky lišty. Pak majitelka otevře `/sprava?pohled=den&den=<D(+100)>`; test vyhodnotí odpověď a vlastní řádky lišty zjistí potřetí.
  4. Test přečte z databáze stavy A až F podle jmen.
- **Očekávaný výsledek:** V liště jsou vlastní rezervace A, B, C a D ve vzájemném pořadí A, B, C, D (nejstarší termín první; B před C ve stejném dni), každá s tlačítkem „Potvrdit“ (AK1); cizí řádky mezi nimi test neřadí ani nepočítá. E a F v liště nejsou. Žádná z nich není v zobrazeném týdnu, takže lišta neukazuje nic jen proto, že je ve dni. Lišta leží nad přehledem (před navigací a dny, v DOM i na obrazovce). Stejné vlastní řádky vidí majitelka i v denním pohledu jiného dne, ve stejném pořadí. Každý vlastní řádek lišty obsahuje termín (den v týdnu, datum a čas začátku), název služby, jméno a telefon klienta (štítek `kód`: obsah řádku z `admin-section.tsx:74`, spec ho nepředepisuje).
- **Důkaz:** pohled majitelky (vlastní řádky `pending-row`, jejich vzájemné pořadí, obsah, tlačítka „Potvrdit: <jméno>“, pozice lišty v DOM a na obrazovce); databáze: stavy A až F podle jmen; odpovědi načtení 200 u přímých načtení, navigace podle zásady Navigace

## TC-09-02: Čekající rezervace ze zobrazeného týdne je v liště a zároveň ve dni

- **AK:** US-09/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-09-01 (hodiny D0 12:00). Vlastní čekající rezervace G v PO 10:00 až 11:00 (v zobrazeném týdnu, ať je PO v minulosti nebo dnes) a H v D(+14) 10:00 až 11:00 (mimo zobrazený týden).
- **Kroky:**
  1. Majitelka otevře `/sprava` (výchozí týden); test vyhodnotí odpověď.
  2. Test zjistí rezervace G a H v liště a G ve dni PO.
  3. Majitelka klikne na „Další týden“ dvakrát (na týden D(+14)); test po každém kliknutí ověří navigaci (adresa, sedm nadpisů dnů).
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
- **Předpoklady:** hodiny D0 12:00; přihlášená majitelka. Vlastní čekající rezervace L v D(+9) 10:00 až 11:00 (test otevře denní pohled D(+9), takže L je v zobrazeném dni) a M v D(+1) 10:00 až 11:00 (mimo zobrazený den). M má dřívější termín, takže je v liště před L (lišta řadí podle začátku, `app_src/src/modules/bookings/db/repository.ts:165-171`, `listPending`): tlačítko „Potvrdit“ u L tak není první v liště a potvrzení kliknuté rezervace nejde zaměnit s potvrzením první rezervace lišty. Jméno a telefon L ani M nesdílí žádná karta klienta (jedinečné hodnoty), takže výběr klienta při potvrzení je předvolený na „Nový klient“ (`app_src/src/app/sprava/client-select.tsx:30`; výběr klienta jako takový patří do US-16).
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=den&den=<D(+9)>`; test vyhodnotí odpověď a ověří, že lišta má z vlastních rezervací M a za ní L a že L je ve dni.
  2. Test začne čekat na odpověď akce a majitelka klikne v liště na „Potvrdit“ u L; test vyhodnotí odpověď (HTTP 200).
  3. Test počká na obnovenou stránku (L zmizí z lišty) a zjistí L a M v liště a L ve dni.
- **Očekávaný výsledek:** L zmizí z lišty (AK2). M v liště zůstane s tlačítkem „Potvrdit“. Ve dni D(+9) je L pořád vidět, teď se stavem „potvrzená“ a bez tlačítka „Potvrdit“.
- **Důkaz:** pohled majitelky (lišta před v pořadí M, L a po, řádek dne); odpověď akce 200; databáze: L má stav `confirmed`, M stav `pending`; úklid i při pádu: nejdřív rezervace L a M, potom karta klienta, kterou potvrzení založilo (cizí klíč `bookings.client_id` → `clients`, `ON DELETE NO ACTION`, `app_src/migrations/0017_phase7-clients.sql:38`; karta s rezervací nejde smazat)

## TC-09-05: Bez čekajících rezervací ukáže lišta větu

- **AK:** US-09/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Nula čekajících rezervací v celé databázi: test to ověří dotazem před vložením vlastních dat i po něm, jinak `BLOKOVÁNO: cizí čekající rezervace`. Vlastní potvrzená rezervace N v D0 10:00 až 11:00 a zrušená rezervace O v D0 11:00 až 11:30.
- **Kroky:**
  1. Test ověří v databázi nulu čekajících rezervací, vloží N a O, přečte jejich stavy podle ID (N `confirmed`, O `cancelled`; jiný stav je pád přípravy, ne `BLOKOVÁNO`) a ověří nulu čekajících znovu (nenulový počet po správných stavech vlastních řádků je `BLOKOVÁNO: cizí čekající rezervace`).
  2. Majitelka otevře `/sprava`; test vyhodnotí odpověď.
  3. Test zjistí lištu čekajících a rezervace N a O ve dni D0.
- **Očekávaný výsledek:** Lišta ukáže text „Žádná rezervace nečeká na potvrzení“ (AK3; v aplikaci s tečkou na konci, `cs.ts:69`). V liště není žádný řádek `pending-row` ani tlačítko „Potvrdit“ a není v ní nadpis „Čeká na potvrzení“ (štítek `kód`: bez čekajících jen věta, `admin-section.tsx:63-66`, poznámka v kódu odkazuje na rozhodnutí Tomáše 2026-11-11). Potvrzená a zrušená rezervace dál jsou ve dni D0, takže se do lišty nepočítají.
- **Důkaz:** pohled majitelky (text lišty, žádný `pending-row`); databáze: žádná rezervace se stavem `pending`, N a O mají stavy `confirmed` a `cancelled`; odpověď načtení 200

## TC-09-06: Po potvrzení poslední čekající rezervace lišta ukáže větu

- **AK:** US-09/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Test před vložením P ověří v databázi nulu čekajících rezervací (cizích), po vložení právě jednu (P); jinak `BLOKOVÁNO: cizí čekající rezervace`. Vlastní čekající rezervace P v D(+1) 10:00 až 11:00 s jedinečným jménem a telefonem (výběr klienta předvolený na „Nový klient“, jako v TC-09-04).
- **Kroky:**
  1. Test ověří nulu čekajících, vloží P, přečte její stav podle ID (`pending`; jiný stav je pád přípravy, ne `BLOKOVÁNO`) a ověří, že čeká právě jedna a je to P (jiné ID je `BLOKOVÁNO: cizí čekající rezervace`).
  2. Majitelka otevře `/sprava`; test vyhodnotí odpověď, ověří P v liště a že v liště není věta „Žádná rezervace nečeká na potvrzení“.
  3. Test začne čekat na odpověď akce a majitelka klikne v liště na „Potvrdit“ u P; test vyhodnotí odpověď (HTTP 200).
  4. Test počká na obnovenou stránku a zjistí lištu; v databázi ověří nulu čekajících.
- **Očekávaný výsledek:** Po potvrzení lišta ukáže „Žádná rezervace nečeká na potvrzení“, bez řádku `pending-row`, bez nadpisu „Čeká na potvrzení“ a bez tlačítka „Potvrdit“ (AK2, AK3).
- **Důkaz:** pohled majitelky (lišta před a po); odpověď akce 200; databáze: P má stav `confirmed`, žádná rezervace nemá stav `pending`; úklid i při pádu: nejdřív rezervace P, potom karta klienta, kterou potvrzení založilo (cizí klíč `bookings.client_id`, jako v TC-09-04)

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
- **Předpoklady:** hodiny serveru na D0 = VD+2 (středa, ne pondělí) 12:00, aby se pondělí zobrazeného týdne lišilo od dneška a přepnutí „Den“ vs. „Dnes“ bylo rozlišitelné. Vlastní rezervace v D0: V1 čekající 08:00 až 08:30, V2 čekající 08:30 až 09:00 (dvě čekající), W potvrzená 09:00 až 09:30, X zrušená 09:30 až 10:00.
- **Kroky:**
  1. Majitelka otevře `/sprava` (týdenní pohled); test vyhodnotí odpověď, ověří sedm sekcí a jejich nadpisy.
  2. Test přečte u V1, V2, W, X text, viditelnost štítku a účinnou barvu pozadí prvku `booking-status`.
  3. Majitelka klikne na „Den“ (denní pohled; kód vede na pondělí zobrazeného týdne, `admin-section.tsx:98`, tedy ne na D0); test ověří navigaci, jednu sekci a její nadpis (pondělí, V1 až X tam nejsou). Pak majitelka klikne na „Dnes“ (denní pohled D0); test ověří navigaci, jednu sekci a nadpis D0.
  4. Test znovu přečte text, viditelnost a účinnou barvu u V1, V2, W, X.
  5. Majitelka klikne na „Týden“ (zpět na týdenní pohled, `admin-section.tsx:96`); test ověří navigaci, sedm sekcí a nadpisy a znovu přečte text, viditelnost a barvu.
- **Očekávaný výsledek:** Ve všech třech zobrazeních má každá rezervace viditelný štítek stavu s textem (V1 a V2 „čeká na potvrzení“, W „potvrzená“, X „zrušená“) a účinná barva stavu čeká, potvrzená a zrušená je navzájem různá (tři různé dvojice účinné pozadí a barva písma podle zásady Lokátory; průhledné pozadí se jako odlišení nepočítá) a písmo se v každé dvojici liší od svého pozadí; V1 a V2 mají stejnou dvojici (barva patří stavu, ne řádku) (AK5). Test neověřuje konkrétní odstín: specifikace barvy nepředepisuje.
- **Důkaz:** pohled majitelky (text, viditelnost a účinná barva `booking-status` ve třech zobrazeních, počet a nadpisy sekcí po každém přepnutí); databáze: stavy podle jmen; odpověď načtení 200 (přímé načtení), navigace podle zásady Navigace

## TC-09-10: Týdenní přehled ukáže dny od pondělí do neděle

- **AK:** US-09/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní potvrzené rezervace v PO 09:00 až 10:00 (první den týdne) a v neděli téhož týdne (PO+6) 09:00 až 10:00 (poslední den), jedinečná jména.
- **Kroky:**
  1. Majitelka otevře `/sprava` bez parametrů; test vyhodnotí odpověď.
  2. Test spočítá dny `overview-day` a přečte jejich nadpisy v pořadí na stránce.
  3. Test zjistí, ve kterém dni je rezervace z pondělí a ve kterém z neděle.
  4. Test přečte z databáze stavy obou rezervací podle jmen.
- **Očekávaný výsledek:** Je právě sedm dnů v pořadí pondělí, úterý, středa, čtvrtek, pátek, sobota, neděle, od PO do PO+6; každý nadpis má název dne v týdnu a datum (např. „pondělí 7. 12. 2026“), sestavené z kalendáře, ne z přehledu (AK6). Rezervace z pondělí je v prvním dni, rezervace z neděle v posledním. (Počet sedmi sekcí je počet dnů v přehledu, ne počet cizích rezervací.)
- **Důkaz:** pohled majitelky (sedm dnů, jejich nadpisy a pořadí, umístění obou rezervací); databáze: obě rezervace mají stav `confirmed`; odpověď načtení 200

## TC-09-11: Když je dnes neděle, týden končí dneškem; když je dnes pondělí, začíná dneškem

- **AK:** US-09/AK6
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** nejbližší neděle od skutečného dneška včetně (N) a nejbližší pondělí od skutečného dneška včetně (M, nejpozději za 6 dní); rozhoduje jen nastavení hodin, takže na cizích datech nezáleží; dvě části testu, každá s vlastním nastavením hodin. Žádná data se nevkládají; test ověřuje jen nadpisy dnů.
- **Kroky:**
  1. Test nastaví hodiny serveru na N 12:00 pražského času. Majitelka otevře `/sprava`; test vyhodnotí odpověď a přečte nadpisy dnů.
  2. Test nastaví hodiny na M 12:00. Majitelka otevře `/sprava`; test vyhodnotí odpověď a přečte nadpisy dnů.
- **Očekávaný výsledek:** V kroku 1 je týden od pondělí N-6 do neděle N (dnešek je poslední den, žádný den po něm). V kroku 2 je týden od pondělí M do neděle M+6 (dnešek je první den) (AK6).
- **Důkaz:** pohled majitelky (nadpisy sedmi dnů v obou částech); odpovědi načtení 200

## TC-09-12: Týden dneška se určuje podle pražské půlnoci, ne podle UTC

- **AK:** US-09/AK6
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** nejbližší pondělí od skutečného dneška včetně (M). Pražská půlnoc na pondělí je v UTC ještě neděle (v zimě 23:00, v létě 22:00 UTC předchozího dne), takže hodiny 00:30 pražského času v pondělí mají v UTC datum neděle. Test hodiny serveru nastaví vždy podle pražského času (`pragueInstant`).
- **Kroky:**
  1. Test nastaví hodiny serveru na M-1 (neděle) 23:30 pražského času. Majitelka otevře `/sprava`; test vyhodnotí odpověď a přečte nadpisy dnů.
  2. Test nastaví hodiny na M 00:30 pražského času. Majitelka otevře `/sprava`; test vyhodnotí odpověď a přečte nadpisy dnů.
- **Očekávaný výsledek:** V kroku 1 je dnešek neděle M-1 a týden je od pondělí M-7 do neděle M-1. V kroku 2 je dnešek pondělí M a týden je od M do M+6 (AK6, hranice se počítají v pražském čase podle R-05/AK6 a R-16 ve specifikaci).
- **Důkaz:** pohled majitelky (nadpisy sedmi dnů v obou částech); odpovědi načtení 200

## TC-09-13: Prázdný týden ukáže všech sedm dnů s textem, že je prázdný

- **AK:** US-09/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** prázdný týden PT (pondělí až neděle): první týden od skutečného dneška + 400 dní, hledaný po týdnech dál (nejvýš do + 900 dní), o kterém test v databázi ověří, že se jeho (pondělí 00:00 až následující pondělí 00:00 v pražském čase) nedotýká žádná rezervace ani blokace; nenajde-li se, `BLOKOVÁNO: žádný prázdný týden`. Žádná data se nevkládají.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=tyden&den=<kterýkoli den PT>`; test vyhodnotí odpověď.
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
  2. Majitelka klikne na „Další týden“; test ověří navigaci (adresa, sedm nadpisů dnů, rezervace).
  3. Majitelka klikne na „Předchozí týden“ dvakrát za sebou; po každém kliknutí test ověří navigaci (adresa, všech sedm nadpisů, rezervace).
  4. Majitelka klikne na „Dnes“; test ověří navigaci (adresa, sedm nadpisů, rezervace).
- **Očekávaný výsledek:** Po kroku 2 je týden PO+7 až PO+13 a je vidět jen Y3. Po prvním „Předchozí týden“ je to znovu týden PO (Y2), po druhém týden PO-7 až PO-1 (Y1). Každé kliknutí posunulo přehled právě o 7 dní (AK7). Po „Dnes“ je přehled zpět v týdnu dneška (Y2).
- **Důkaz:** pohled majitelky (nadpisy sedmi dnů po každém kroku, řádky rezervací); odpovědi načtení 200; databáze: Y1, Y2, Y3 mají stav `confirmed`; navigace podle zásady Navigace (adresa, obsah, plné načtení adresy odkazu s odpovědí 200)

## TC-09-15: Posun o týden přes přelom roku

- **AK:** US-09/AK7
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** pevný kalendářní den: čtvrtek 31. 12. 2026 (týden od pondělí 28. 12. 2026 do neděle 3. 1. 2027). Na dnešku test nezávisí; žádná data se nevkládají.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=tyden&den=2026-12-31`; test vyhodnotí odpověď a přečte nadpisy dnů.
  2. Majitelka klikne na „Další týden“; test ověří navigaci a přečte všech sedm nadpisů.
  3. Majitelka klikne na „Předchozí týden“ dvakrát; po každém kliknutí test ověří navigaci a přečte všech sedm nadpisů.
- **Očekávaný výsledek:** Krok 1: pondělí 28. 12. 2026 až neděle 3. 1. 2027. Krok 2: pondělí 4. 1. 2027 až neděle 10. 1. 2027. Krok 3: nejdřív znovu 28. 12. 2026 až 3. 1. 2027, potom pondělí 21. 12. 2026 až neděle 27. 12. 2026 (AK7: posun o týden i přes změnu roku).
- **Důkaz:** pohled majitelky (nadpisy sedmi dnů po každém kroku); odpověď přímého načtení 200, navigace podle zásady Navigace

## TC-09-16: Předchozí a další den posunou denní přehled o den

- **AK:** US-09/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní potvrzené rezervace s jedinečnými jmény: Z1 v D(-1) 10:00 až 11:00, Z2 v D0 10:00 až 11:00, Z3 v D(+1) 10:00 až 11:00.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=den`; test vyhodnotí odpověď a ověří jeden den D0 a rezervaci Z2.
  2. Majitelka klikne na „Další den“; test ověří navigaci a přečte nadpis a rezervace.
  3. Majitelka klikne na „Předchozí den“ dvakrát za sebou; po každém kliknutí test ověří navigaci a přečte nadpis a rezervace.
  4. Majitelka klikne na „Dnes“; test ověří navigaci a přečte nadpis a rezervace.
- **Očekávaný výsledek:** Denní přehled má vždy právě jeden `overview-day`. Po kroku 2 je to D(+1) se Z3, po prvním „Předchozí den“ znovu D0 se Z2, po druhém D(-1) se Z1 (každé kliknutí o jeden den, AK8). Po „Dnes“ je to zase D0 se Z2 a denní pohled zůstal.
- **Důkaz:** pohled majitelky (jeden nadpis dne a jeho rezervace po každém kroku); odpověď přímého načtení 200, navigace podle zásady Navigace; databáze: Z1, Z2, Z3 mají stav `confirmed`

## TC-09-17: Posun o den přes konec měsíce, roku, přestupný den a přechody času

- **AK:** US-09/AK8
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** pevné kalendářní dny, na dnešku test nezávisí, žádná data se nevkládají. Názvy dnů v týdnu si test spočítá z kalendáře.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=den&den=2028-03-01`, test vyhodnotí odpověď načtení, majitelka klikne na „Předchozí den“ a test ověří navigaci.
  2. Majitelka otevře `/sprava?pohled=den&den=2026-12-31`, test vyhodnotí odpověď načtení, majitelka klikne na „Další den“ a test ověří navigaci.
  3. Majitelka otevře `/sprava?pohled=den&den=2026-03-28` (test vyhodnotí odpověď načtení), klikne na „Další den“ dvakrát; po každém kliknutí test ověří navigaci a přečte nadpis.
  4. Majitelka otevře `/sprava?pohled=den&den=2026-10-24` (test vyhodnotí odpověď načtení), klikne na „Další den“ dvakrát; po každém kliknutí test ověří navigaci a přečte nadpis.
- **Očekávaný výsledek:** Krok 1: středa 1. 3. 2028, po kliknutí úterý 29. 2. 2028 (přestupný den). Krok 2: čtvrtek 31. 12. 2026, po kliknutí pátek 1. 1. 2027. Krok 3: sobota 28. 3. 2026, neděle 29. 3. 2026, pondělí 30. 3. 2026 (den přechodu na letní čas se neztratí ani nezdvojí). Krok 4: sobota 24. 10. 2026, neděle 25. 10. 2026, pondělí 26. 10. 2026 (den přechodu na zimní čas se neztratí ani nezdvojí). V každém kroku je v přehledu jediný den (AK8).
- **Důkaz:** pohled majitelky (nadpis jediného dne po každém načtení a kliknutí); odpovědi přímých načtení 200, navigace podle zásady Navigace

## TC-09-18: Týden ukáže všechny tři stavy barvou i textem a blokaci

- **AK:** US-09/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní rezervace v zobrazeném týdnu (PO až PO+6) s jedinečnými jmény, každá v jiném dni nebo čase bez překryvu: AA čekající v PO 09:00 až 10:00, AB potvrzená v PO+1 09:00 až 10:00, AC zrušená v PO+2 09:00 až 10:00 a blokace BL v PO+3 od 12:00 do 13:00 (`testBlocks.insert`). Blokace nemá jméno, popisek „Blokováno 12:00–13:00“ je proto jednoznačný jen tehdy, když v týdnu není jiná blokace: volný interval VD-35 až VD+42 to zaručuje (test před vložením ověří v databázi, že se týdne nedotýká žádná jiná blokace, jinak `BLOKOVÁNO: cizí blokace v týdnu`).
- **Kroky:**
  1. Majitelka otevře `/sprava`; test vyhodnotí odpověď a ověří sedm sekcí.
  2. Test přečte u AA, AB, AC den, text, viditelnost štítku a účinnou barvu stavu a projde všech sedm dnů a najde blokaci BL právě v jednom z nich.
- **Očekávaný výsledek:** Přehled týdne ukáže AA, AB i AC, každou ve svém dni, se stavem napsaným textem („čeká na potvrzení“, „potvrzená“, „zrušená“) a třemi navzájem různými účinnými barvami (dvojice pozadí a písma podle zásady Lokátory; AK9). V dni PO+3 je blokace jako řádek `block-row` s textem „Blokováno“ a časem 12:00 až 13:00 (text je štítek `kód`: `admin-section.tsx:116`, `cs.ts:79`); blokace není mezi řádky rezervací a nemá stav rezervace. Blokace není v jiném dni.
- **Důkaz:** pohled majitelky (řádky rezervací se stavem a barvou, řádek blokace v odpovídajícím dni); databáze: stavy AA, AB, AC a řádek blokace s časem; odpověď načtení 200

## TC-09-19: Blokace přes dvě půlnoci je i v prostředním dni, blokace na celý den jen v jednom

- **AK:** US-09/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní blokace: BM od PO+1 22:00 do PO+3 08:00 (pražský čas, přes dvě půlnoci, prostřední den PO+2 je blokovaný celý) a BN na celý den PO+6 (neděle, poslední den týdne; `testBlocks.insertWholeDay`, půlnoc až půlnoc, konec přesně o půlnoci pondělí PO+7). Pomocník, který chybí: `testBlocks.insert` bere jeden `isoDay` a oba časy ve stejném dni (`support/blocks.ts:14`); pro BM je potřeba vložení blokace s koncem v jiném dni (s úklidem jako ostatní). Aplikace sama vícedenní blokaci nevytvoří (`BlockInput` bere jediné datum, `app_src/src/modules/bookings/contracts.ts:97-100`), BM je jen zápis do databáze pro kontrolu vykreslení. Popisky vlastních blokací jsou jednoznačné jen když se týdnů PO až PO+13 nedotýká žádná jiná blokace (volný interval VD-35 až VD+42 to zaručuje, test to před vložením ověří v databázi, jinak `BLOKOVÁNO: cizí blokace v týdnu`).
- **Kroky:**
  1. Majitelka otevře `/sprava`; test vyhodnotí odpověď.
  2. Test projde všech sedm dnů PO až PO+6 a u každého zapíše řádky `block-row` (počet a text).
  3. Majitelka klikne na „Další týden“; test ověří navigaci a přečte řádky `block-row` ve všech sedmi dnech (PO+7 až PO+13), zvlášť v pondělí PO+7.
- **Očekávaný výsledek:** BM je ukázaná ve dnech PO+1, PO+2 i PO+3 a v žádném jiném; v každém z nich má řádek tentýž text „Blokováno 22:00–08:00“ (původní oba konce blokace: vícedenní blokace se na hranice dne neořezává a prostřední den PO+2 není „celý den“; štítek `kód`, specifikace u vícedenní blokace mlčí: `admin-section.tsx:106, 116`, `format.ts:37-42`). BN je ukázaná jen v PO+6 jako „celý den“ (štítek `kód`) a ani v PO+5, ani v pondělí PO+7 není (celodenní blokace končí o půlnoci a do dalšího dne nezasahuje). V příštím týdnu, včetně pondělí PO+7, není žádná z nich. Obě jsou blokace dne v přehledu (AK9).
- **Důkaz:** pohled majitelky (řádky `block-row` po všech čtrnácti dnech); databáze: dvě vlastní blokace s uloženými časy a žádná jiná blokace v intervalu; odpověď načtení 200, navigace podle zásady Navigace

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
- **Předpoklady:** pevné dny podle AK: týden s nedělí 29. 3. 2026 (pondělí 23. 3. až neděle 29. 3.). Přechod: 29. 3. v 2:00 se hodiny posunou na 3:00. Vlastní potvrzené rezervace s jedinečnými jmény, vložené pražským časem (`insertOccupying`): DA sobota 28. 3. 10:00 až 11:00; DF neděle 29. 3. 00:30 až 01:00 (v UTC je to ještě sobota 28. 3. 23:30); DB neděle 29. 3. 01:00 až 01:30; DC neděle 29. 3. 03:30 až 04:00; DD neděle 29. 3. 10:00 až 11:00; DG pondělí 30. 3. 00:00 až 00:30 (v UTC je to ještě neděle 29. 3. 22:00; patří do příštího týdne); DE pondělí 30. 3. 10:00 až 11:00 (v UTC 08:00; příští týden). Dál čekající DH neděle 29. 3. 12:00 až 13:00 (v UTC 10:00; je v liště i ve dni) a potvrzená DI neděle 29. 3. 01:30 až 03:30 (přes přeskočenou hodinu: v UTC 00:30 až 01:30, tedy 60 minut; začátek a konec mají jiný posun od UTC; DI navazuje na DB a DC bez překryvu, `tstzrange` je `[)`, `0005_booking-location-and-overlap-guard.sql:7`). Čas 02:00 až 03:00 se nepoužije, v Praze 29. 3. neexistuje. Na dnešku test nezávisí; týdny 23. 3. až 5. 4. 2026 test v databázi ověří jako volné od cizích dat, jinak `BLOKOVÁNO: cizí data v týdnu`.
- **Kroky:**
  1. Test v databázi přečte uložené časy v UTC.
  2. Majitelka otevře `/sprava?pohled=tyden&den=2026-03-29`; test vyhodnotí odpověď, přečte všech sedm nadpisů dnů a řádky DA až DI (den a čas každého) a řádek DH v liště.
  3. Majitelka klikne na „Další týden“; test ověří navigaci, přečte všech sedm nadpisů (30. 3. až 5. 4.) a řádky DA až DI.
  4. Majitelka klikne na „Předchozí týden“; test ověří navigaci, přečte všech sedm nadpisů a řádky DA až DI (zpět týden 23. 3. až 29. 3.).
- **Očekávaný výsledek:** Krok 1 (příprava, podle pravidel časových pásem): DA 09:00 UTC, DF 23:30 UTC (28. 3.), DB 00:00 UTC, DC 01:30 UTC, DD 08:00 UTC, DG 22:00 UTC (29. 3.), DE 08:00 UTC (30. 3.), DH 10:00 UTC (29. 3.), DI 00:30 až 01:30 UTC (29. 3.) (10:00 v zimě je 09:00 UTC, v létě 08:00 UTC, R-16/AK1). Krok 2: týden pondělí 23. 3. až neděle 29. 3. 2026; DA je v sobotě v 10:00 až 11:00; DF, DB, DI, DC, DD a DH jsou v neděli v 00:30 až 01:00, 01:00 až 01:30, 01:30 až 03:30 (konec se zobrazí podle svého vlastního posunu od UTC, ne podle posunu začátku), 03:30 až 04:00, 10:00 až 11:00 a 12:00 až 13:00, tedy v čase, který klient zvolil (AK10); DF není v sobotě, i když je v UTC 28. 3.; DG a DE v tomto týdnu nejsou. DH je v liště s datem 29. 3. 2026 a časem 12:00 (lišta formátuje čas zvlášť, `formatDateTime`, `format.ts:2-16`, `admin-section.tsx:74`). Krok 3: týden pondělí 30. 3. až neděle 5. 4.; DG je v pondělí 30. 3. v 00:00 až 00:30 a DE v pondělí v 10:00 až 11:00, DA až DD, DH a DI tam nejsou; DG není v neděli 29. 3. Krok 4: stejný obsah jako v kroku 2.
- **Důkaz:** pohled majitelky (nadpisy sedmi dnů v každém týdnu, čas každého řádku a jeho den, nepřítomnost v sousedních dnech a týdnech); databáze: uložené časy v UTC podle kroku 1; odpověď načtení 200, navigace podle zásady Navigace

## TC-09-22: Týden přechodu na zimní čas ukáže časy tak, jak je klient zvolil, a dny nezdvojí

- **AK:** US-09/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** pevné dny podle AK: týden s nedělí 25. 10. 2026 (pondělí 19. 10. až neděle 25. 10.). Přechod: 25. 10. ve 3:00 se hodiny vrátí na 2:00, den má 25 hodin. Vlastní potvrzené rezervace, vložené pražským časem: EA sobota 24. 10. 10:00 až 11:00; EB neděle 25. 10. 01:00 až 01:30 (v UTC je to ještě 24. 10. 23:00); EC neděle 25. 10. 10:00 až 11:00; ED neděle 25. 10. 23:00 až 23:30; EE pondělí 26. 10. 00:30 až 01:00 (v UTC je to ještě 25. 10. 23:30; patří do příštího týdne). Dál čekající EF neděle 25. 10. 12:00 až 13:00 (v UTC 11:00; je v liště i ve dni) a potvrzená EG neděle 25. 10. 01:30 až 03:30 (přes zdvojenou hodinu: v UTC 23:30 dne 24. 10. až 02:30, tedy 180 minut; 01:30 je ještě letní čas, 03:30 už zimní; EG navazuje na EB bez překryvu). Týdny 19. 10. až 1. 11. 2026 test v databázi ověří jako volné od cizích dat, jinak `BLOKOVÁNO: cizí data v týdnu`. Čas 02:00 až 03:00 se nepoužije, v Praze 25. 10. nastane dvakrát.
- **Kroky:**
  1. Test v databázi přečte uložené časy v UTC.
  2. Majitelka otevře `/sprava?pohled=tyden&den=2026-10-25`; test vyhodnotí odpověď a přečte všech sedm nadpisů dnů, řádky EA až EG a řádek EF v liště.
  3. Majitelka otevře denní pohled `/sprava?pohled=den&den=2026-10-25`; test vyhodnotí odpověď a přečte nadpis a řádky.
  4. Majitelka klikne na „Další den“; test ověří navigaci a přečte nadpis a řádky.
- **Očekávaný výsledek:** Krok 1: EA 08:00 UTC, EB 23:00 UTC (24. 10.), EC 09:00 UTC, ED 22:00 UTC, EE 23:30 UTC (25. 10.), EF 11:00 UTC (25. 10.), EG 23:30 UTC (24. 10.) až 02:30 UTC (25. 10.). Krok 2: týden 19. 10. až 25. 10.; EA v sobotě 24. 10. v 10:00 až 11:00, EB, EG, EC, EF, ED v neděli 25. 10. v 01:00 až 01:30, 01:30 až 03:30 (konec se zobrazí podle svého vlastního posunu od UTC), 10:00 až 11:00, 12:00 až 13:00 a 23:00 až 23:30 (EB a EG nejsou v sobotě, i když je v UTC 24. 10.); EE v týdnu není (AK10). EF je v liště s datem 25. 10. 2026 a časem 12:00 (`formatDateTime`). Krok 3: neděle 25. 10. ukáže jen EB, EG, EC, EF, ED. Krok 4: pondělí 26. 10. ukáže EE v 00:30 až 01:00.
- **Důkaz:** pohled majitelky (nadpisy, čas a den každého řádku); databáze: uložené časy v UTC podle kroku 1; odpovědi načtení 200, navigace podle zásady Navigace

## TC-09-23: Blokace na celý den přechodu času se ukáže jednou jako „celý den“

- **AK:** US-09/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** pevné dny: neděle 29. 3. 2026 (den má 23 hodin) a neděle 25. 10. 2026 (den má 25 hodin). Vlastní blokace na celý den (`testBlocks.insertWholeDay`, půlnoc až půlnoc v pražském čase) v obou dnech, v každé části testu jedna.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=tyden&den=2026-03-29`; test vyhodnotí odpověď a přečte řádky `block-row` ve všech sedmi dnech; pak klikne na „Další týden“, ověří navigaci a přečte řádky ve všech sedmi dnech (včetně pondělí 30. 3.).
  2. Majitelka otevře `/sprava?pohled=tyden&den=2026-10-25`; test vyhodnotí odpověď a přečte řádky `block-row` ve všech sedmi dnech; pak klikne na „Další týden“, ověří navigaci a přečte řádky ve všech sedmi dnech (včetně pondělí 26. 10.).
- **Očekávaný výsledek:** Blokace je vždy jen v dni přechodu (29. 3., resp. 25. 10.), právě jednou, jako „celý den“; v sousedních dnech ani v následujícím týdnu není (AK9, AK10: den se 23 nebo 25 hodinami je blokovaný celý; text „celý den“ je štítek `kód`, `format.ts:37-43`).
- **Důkaz:** pohled majitelky (řádky `block-row` po dnech); databáze: uložené časy blokace v UTC odpovídají půlnoci až půlnoci v pražském čase; odpovědi přímých načtení 200, navigace podle zásady Navigace

## TC-09-24: Čekající rezervace po proběhlém čase zůstane čekající a v liště, i když čas běží dál

- **AK:** US-09/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** vlastní čekající rezervace s jedinečnými jmény: FA v D0 09:00 až 10:00 (načte se před jejím koncem i po něm), FB v R(-30) 10:00 až 11:00 (čas proběhl i podle databáze: test před načtením ověří `ends_at < now()`, viz Čas; D(-30) by pro databázi byla ještě budoucnost). Hodiny serveru se nastaví třikrát: t1 = D0 09:30 (FA ještě neskončila), t2 = D0 10:30 (FA skončila), t3 = D(+10) 12:00. Hodiny serveru posouvají jen `new Date()` v Node (přehled), ne databázi (`now()` v SQL, přihlášení); tabulky `bookings` a `audit_log` se čtou přímo a hodiny se jich netýkají. Test si před prvním načtením zapíše `status`, `version` a počet řádků `audit_log` s `entity_id` jejich `id` (všech akcí) u FA i FB.
- **Kroky:**
  1. Test nastaví hodiny na t1. Majitelka otevře `/sprava`; test vyhodnotí odpověď a u FA a FB v liště zapíše řádek (termín, služba, jméno, telefon) a přítomnost tlačítka „Potvrdit“; u FA ve dni D0 zapíše text stavu v řádku `booking-row`.
  2. Test nastaví hodiny na t2 a majitelka otevře `/sprava` znovu; test vyhodnotí odpověď a zapíše totéž.
  3. Test nastaví hodiny na t3 a majitelka otevře `/sprava` znovu; test vyhodnotí odpověď a zapíše řádky a tlačítka FA a FB v liště.
  4. Test po každém načtení přečte `status`, `version` a řádky `audit_log` FA a FB v databázi.
- **Očekávaný výsledek:** FA i FB jsou v liště při všech třech načtení se stejným řádkem a tlačítkem „Potvrdit“ (lišta stav textem nevykresluje, ukazuje termín, údaje a tlačítka; AK11). Ve dni D0 je FA v t1 i v t2 se stavem „čeká na potvrzení“. V databázi zůstal po každém načtení stav `pending`, verze se nezměnila a nepřibyl žádný auditní záznam: nic rezervaci samo nezrušilo ani nezměnilo, ani po proběhnutí času (R-17: žádná automatická změna).
- **Důkaz:** pohled majitelky (lišta po třech načteních, text stavu FA v řádku dne); databáze: `status = 'pending'`, stejná `version`, stejný počet řádků `audit_log` podle `entity_id` po každém načtení; odpovědi načtení 200

## TC-09-25: V přehledu minulého dne je neprošlá čekající rezervace dál se stavem „čeká na potvrzení“

- **AK:** US-09/AK11
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní čekající rezervace GA v R(-30) 10:00 až 11:00, vlastní potvrzená rezervace GB v R(-30) 11:00 až 12:00 (kontrola, že minulé rezervace se jinak chovají normálně), jedinečná jména. R(-30) je skutečná minulost i pro databázi: test před načtením ověří `ends_at < now()` u GA (viz Čas; D(-30) by pro databázi byla budoucnost a chybný filtr `ends_at > now()` by test neodhalil, `repository.ts:165-171`).
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=den&den=<R(-30)>`; test vyhodnotí odpověď a přečte řádky GA a GB.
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
- **Očekávaný výsledek:** U `pohled=mesic`, `pohled=`, `pohled=Den` a `pohled=day` se ukáže týdenní přehled dnešního týdne, tj. sedm dnů od PO do PO+6 (AK12), s HA ve dni D0. U `pohled=tyden` totéž (kontrola, že týden je platné zobrazení). U zdvojeného `pohled=den&pohled=den` je zobrazení neplatné (hodnota není jeden text `den`), takže se ukáže týden dneška (štítek `kód`: `admin-section.tsx:46`, kde se porovnává s textem `den`; Next.js u opakovaného klíče předává `searchParams.pohled` jako pole `['den', 'den']`, ověřeno v dokumentaci Next.js přes Context7, `page` `searchParams`: `/shop?a=1&a=2` dává `{ a: ['1', '2'] }`; typ `OverviewQuery` ho popisuje jen jako řetězec, za běhu je to pole, a pole se nerovná textu `den`, takže se zobrazí týden; očekávání je dané předem, ne opsané z první odpovědi).
- **Důkaz:** pohled majitelky (sedm dnů a nadpisy po každé adrese, HA ve dni D0); databáze: HA existuje; odpovědi načtení 200 u všech adres

## TC-09-27: Neplatné datum v adrese ukáže týdenní přehled dnešního týdne

- **AK:** US-09/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní potvrzená rezervace HB v D0 10:00 až 11:00. Adresy bez zadaného zobrazení: `/sprava?den=neplatne`, `/sprava?den=2026-02-30`, `/sprava?den=2026-02-29` (2026 není přestupný rok), `/sprava?den=2026-13-01`, `/sprava?den=2026-12-00`, `/sprava?den=2026-1-5`, `/sprava?den=26-12-01`, `/sprava?den=20261201`, `/sprava?den=2026-12-01T10:00`, `/sprava?den=` a zdvojené `/sprava?den=2026-12-01&den=2026-12-02`; stejné dvě adresy `/sprava?pohled=tyden&den=neplatne` a `/sprava?pohled=tyden&den=2026-02-30`. Neověřeno v dokumentaci Zod (Context7, verze 4.6.7): dokumentace ukazuje odmítnutí `2020-1-1` a `2020-01-32`, ale nepopisuje, zda `2026-02-30` a `2026-02-29` odmítne taky; AK platí bez ohledu na to (neexistující kalendářní den je neplatné datum), takže rozdíl by byl pád testu, ne `BLOKOVÁNO`.
- **Kroky:**
  1. Pro každou adresu zvlášť: majitelka ji otevře; test vyhodnotí odpověď (HTTP 200, ne chybová stránka) a přečte počet a nadpisy dnů a HB.
- **Očekávaný výsledek:** U každé adresy se ukáže týdenní přehled dnešního týdne: sedm dnů od PO do PO+6 a HB ve dni D0 (AK12). Žádná adresa neskončí chybou ani prázdným přehledem. Zdvojené `den` je pole, ne datum (Next.js ho předá jako pole, viz TC-09-26; `z.iso.date()` v `api.ts:573` pole nepřijme a `.catch(undefined)` ho nahradí dneškem), takže je neplatné jako ostatní.
- **Důkaz:** pohled majitelky (sedm dnů a nadpisy po každé adrese, HB ve dni D0); databáze: HB existuje; odpovědi načtení 200 u všech adres

## TC-09-28: Platná zadaná data se přijmou, i když jsou hraniční nebo stará

- **AK:** US-09/AK12
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** pevné kalendářní dny, na dnešku test nezávisí; hodiny serveru se nastaví na pevný den středu 16. 6. 2027 12:00 pražského času (ne na VD: VD může padnout do týdne 28. 2. 2028 a pak by nešlo poznat, že aplikace zadané datum nahradila dneškem). Dnešek je tak mimo týdny všech tří kroků. Žádná data se nevkládají.
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=tyden&den=2028-02-29` (přestupný den, úterý); test vyhodnotí odpověď a přečte nadpisy dnů.
  2. Majitelka otevře `/sprava?pohled=tyden&den=2000-01-01` (sobota, přelom let a tisíciletí); test vyhodnotí odpověď a přečte nadpisy.
  3. Majitelka otevře `/sprava?pohled=den&den=2028-02-29`; test vyhodnotí odpověď a přečte nadpis.
- **Očekávaný výsledek:** Krok 1: pondělí 28. 2. 2028 až neděle 5. 3. 2028. Krok 2: pondělí 27. 12. 1999 až neděle 2. 1. 2000. Krok 3: jeden den, úterý 29. 2. 2028. Zadané platné datum se nenahradí dneškem (AK12 nahrazuje jen neplatné).
- **Důkaz:** pohled majitelky (nadpisy dnů); odpovědi načtení 200

## TC-09-29: Kombinace platné hodnoty a neplatné hodnoty respektuje platnou (podle kódu)

- **AK:** US-09/AK12
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** hodiny serveru na pevný den středu 16. 6. 2027 12:00 pražského času (D0 tohoto test casu, mimo týden 28. 2. 2028; týden dneška je pondělí 14. 6. až neděle 20. 6. 2027). Žádná data se nevkládají. Očekávání tohoto test casu vychází z výkladu AK12 výše (chování kódu, `app_src/src/modules/bookings/api.ts:573-585`, štítek `kód`).
- **Kroky:**
  1. Majitelka otevře `/sprava?pohled=den&den=neplatne`; test vyhodnotí odpověď a přečte nadpisy dnů.
  2. Majitelka otevře `/sprava?pohled=den&den=2026-02-30`; test vyhodnotí odpověď a přečte nadpisy.
  3. Majitelka otevře `/sprava?pohled=mesic&den=2028-02-29`; test vyhodnotí odpověď a přečte nadpisy.
  4. Majitelka otevře `/sprava?pohled=mesic&den=neplatne` (obě hodnoty neplatné zároveň); test vyhodnotí odpověď a přečte nadpisy.
- **Očekávaný výsledek:** Kroky 1 a 2: platné zobrazení „den“ se zachová, neplatné datum se nahradí dneškem, takže je to denní přehled dneška (jeden den D0, středa 16. 6. 2027). Krok 3: neznámé zobrazení se nahradí týdnem, platné datum se zachová, takže je to týden od pondělí 28. 2. 2028 do neděle 5. 3. 2028. Krok 4: týden dneška, pondělí 14. 6. až neděle 20. 6. 2027 (tady se doslovné znění AK12 a kód shodují).
- **Důkaz:** pohled majitelky (počet a nadpisy dnů po každé adrese); odpovědi načtení 200

## TC-09-30: Rezervace v jednom dni jsou seřazené podle začátku, ne podle pořadí vložení

- **AK:** US-09/AK4
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny serveru na D0 = VD+2 (středa) 12:00 jako v TC-09-09 (v pondělí by po „Den“ a „Dnes“ zůstal na stránce týž den a přechod by nešel rozlišit). Vlastní rezervace v D0 s jedinečnými jmény, vložené v jiném pořadí, než v jakém začínají: JA čekající 14:00 až 15:00, JB potvrzená 08:00 až 09:00, JC zrušená 11:00 až 12:00, JD potvrzená 09:30 až 10:30, JE zrušená 08:00 až 09:00 (stejný začátek jako JB; překryv se zrušenou databáze dovolí). Řazení podle začátku (pak podle `id`) je štítek `kód` (`app_src/src/modules/bookings/db/repository.ts:156-162`), specifikace pořadí v dni nepředepisuje.
- **Kroky:**
  1. Majitelka otevře `/sprava`; test vyhodnotí odpověď a přečte pořadí řádků `booking-row` ve dni D0 (vlastní JA až JE podle jmen).
  2. Majitelka klikne na „Den“ (denní pohled pondělí zobrazeného týdne, ne D0; test ověří navigaci, jednu sekci a nadpis pondělí, JA až JE tam nejsou) a pak na „Dnes“ (denní pohled D0); test po druhém kliknutí ověří navigaci a přečte pořadí vlastních řádků ve dni.
  3. Test přečte z databáze `id` a začátky JB a JE a jejich pořadí podle `id` (dotazem `order by id` nad těmito dvěma řádky, ne porovnáním textů v Node).
- **Očekávaný výsledek:** V týdenním i denním pohledu jsou vlastní řádky ve dni D0 v pořadí podle začátku: JB a JE (oba 08:00; vedle sebe, v pořadí podle `id` z kroku 3), JD (09:30), JC (11:00), JA (14:00); cizí řádky test do pořadí nezapočítává. Dny jsou v týdnu seřazené od pondělí do neděle.
- **Důkaz:** pohled majitelky (pořadí vlastních řádků v obou pohledech); databáze: začátky JA až JE a pořadí `id` u JB a JE; odpověď načtení 200, navigace podle zásady Navigace

## TC-09-31: Blokace z předchozího týdne a blokace nad rezervací se ukážou spolu s rezervací ve stejném dni

- **AK:** US-09/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny D0 12:00. Vlastní blokace BP od PO-1 (neděle předchozího týdne) 22:00 do PO 08:00 (začíná v jiném týdnu, než se dívá přehled; vložení s koncem v jiném dni jako v TC-09-19) a vlastní blokace BS v PO+1 09:00 až 12:00. Vlastní potvrzené rezervace BQ v PO 09:00 až 10:00 (stejný den jako konec BP, bez překryvu) a BR v PO+1 10:00 až 11:00 (uvnitř BS). Databáze blokaci a rezervaci nepropojuje (tabulka `blocks` má jen kontrolu `ends_at > starts_at`, `app_src/src/modules/settings/db/schema.ts:78`, rezervace hlídá jen překryv rezervací). Popisky blokací jsou jednoznačné jen když se týdnů PO-7 až PO+6 nedotýká žádná jiná blokace (volný interval VD-35 až VD+42 to zaručuje, test to před vložením ověří v databázi, jinak `BLOKOVÁNO: cizí blokace v týdnu`).
- **Kroky:**
  1. Majitelka otevře `/sprava`; test vyhodnotí odpověď, ověří sedm sekcí a přečte řádky `block-row` a `booking-row` ve dnech PO a PO+1.
  2. Majitelka klikne na „Předchozí týden“; test ověří navigaci (adresa, sedm nadpisů dnů) a přečte řádky `block-row` ve všech sedmi dnech.
  3. Test přečte z databáze uložené časy BP a BS v UTC a stavy BQ a BR.
- **Očekávaný výsledek:** Ve dni PO je řádek blokace „Blokováno 22:00–08:00“ (blokace začala v předchozím týdnu, do zobrazeného týdne zasahuje; text je štítek `kód`: původní oba konce, `admin-section.tsx:106, 116`) a zároveň řádek rezervace BQ; blokace rezervaci ve stejném dni nevytlačí a rezervace nevytlačí blokaci. Ve dni PO+1 je řádek „Blokováno 09:00–12:00“ i řádek rezervace BR. V minulém týdnu je „Blokováno 22:00–08:00“ jen v neděli PO-1, v žádném jiném dni (AK9: ukáže se rezervace i blokace).
- **Důkaz:** pohled majitelky (řádky `block-row` a `booking-row` ve dnech PO a PO+1, řádky blokace po dnech minulého týdne); databáze: uložené časy BP a BS, BQ a BR `confirmed`; odpověď načtení 200, navigace podle zásady Navigace
