# Test casy: Pracovní doba, zavřené dny a soukromí v nabídce

Story: US-02

## Rozsah

- US-02/AK9
- US-02/AK10
- US-02/AK11
- US-02/AK12
- US-02/AK13
- US-02/AK14
- US-02/AK15
- US-02/AK16

## Odloženo

- US-02/AK1: dávka 1 `US-02-nabidka-a-obsazenost.md` (nabídka volných časů a obsazenost rezervacemi a blokacemi), píše se souběžně jiným analytikem
- US-02/AK2: dávka 1 `US-02-nabidka-a-obsazenost.md` (nabídka volných časů a obsazenost rezervacemi a blokacemi), píše se souběžně jiným analytikem
- US-02/AK3: dávka 1 `US-02-nabidka-a-obsazenost.md` (nabídka volných časů a obsazenost rezervacemi a blokacemi), píše se souběžně jiným analytikem
- US-02/AK4: dávka 1 `US-02-nabidka-a-obsazenost.md` (nabídka volných časů a obsazenost rezervacemi a blokacemi), píše se souběžně jiným analytikem
- US-02/AK5: dávka 1 `US-02-nabidka-a-obsazenost.md` (nabídka volných časů a obsazenost rezervacemi a blokacemi), píše se souběžně jiným analytikem
- US-02/AK6: dávka 1 `US-02-nabidka-a-obsazenost.md` (nabídka volných časů a obsazenost rezervacemi a blokacemi), píše se souběžně jiným analytikem
- US-02/AK7: dávka 1 `US-02-nabidka-a-obsazenost.md` (nabídka volných časů a obsazenost rezervacemi a blokacemi), píše se souběžně jiným analytikem
- US-02/AK8: dávka 1 `US-02-nabidka-a-obsazenost.md` (nabídka volných časů a obsazenost rezervacemi a blokacemi), píše se souběžně jiným analytikem

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich.

- **Den, rozvrh a pravidla.** Den „D“ je pozítří (zítřek se po uzávěrce zavírá, proto se nebere); den „D2“ je týž den v týdnu o sedm dní později (v nejzazším termínu 90 dní). Pracovní dobu dne v týdnu, na který D padne, si test nastaví sám přímo v databázi (tabulka `weekly_schedule`, na výchozí rozvrh se nespoléhá, protože D může být víkend) a po testu vrátí původní řádek, i když test spadne. Stejně test před během ověří a případně nastaví pravidla (tabulka `booking_rules`): krok mřížky 30 minut, pauza u klienta 30, pauza u nás 0, uzávěrka 18:00, nejzazší termín 90 dní; původní hodnoty vrátí. Sada na to zatím nemá pomocné funkce (`support/` umí jen služby, rezervace, kontakt a audit): musí je doplnit test-builder, včetně blokací (tabulka `blocks`) a stavu `confirmed` u rezervace zapsané přímo do databáze. Rozšířit musí i stávající funkce: `occupyDay` (`support/bookings.ts`) dnes vrací jen počet řádků, test o soukromí potřebuje zapsané cizí údaje; `StoredBooking` dnes nese jen začátek, důkazy níže potřebují i konec. Při změně rozvrhu a pravidel běží vždy jeden test (1 worker), takže se testy navzájem nepřepisují.
- **Služby.** Klient vybírá vlastní aktivní službu připravenou testem (jedinečný název, délka podle test casu, výchozí 60 minut). Cizí rezervace v test casech o soukromí patří neaktivní službě s jedinečným názvem (neaktivní služba se v seznamu služeb na stránce neukáže, takže její název na stránce legitimně být nemůže; cizí rezervace si název ukládá sama, `app_src/src/modules/bookings/db/schema.ts`, a tak ho vidí i databáze).
- **Cizí údaje (jednoznačné testovací údaje pro AK9, AK10, AK11).** Každá cizí rezervace nese jedinečné údaje jen z ASCII znaků (kvůli čtení odpovědi serverové akce z prohlížeče, `support/replay.ts`, `asReadFromBrowser`): jméno „QA Cizi jmeno <jedinečný>“, devítimístný jedinečný telefon (hledá se jako `NNNNNNNNN`, `NNN NNN NNN`, `+420NNNNNNNNN` a `+420 NNN NNN NNN`), adresa „QA Cizi adresa <jedinečný>“ (místo `client_home`), poznámka „QA Cizi poznamka <jedinečný>“, název služby „QA Cizi sluzba <jedinečný>“. Cizí blokace nemá žádné textové pole (tabulka `blocks` má jen začátek a konec, `app_src/migrations/0004_settings.sql`), takže u ní „údaje“ znamenají čas.
- **Obsazený čas se nekryje s žádným volným časem dne.** Začátky a konce cizích rezervací a blokací se volí mimo mřížku 30 minut (minuty jiné než 00 a 30), takže se nemůžou rovnat žádnému nabízenému času. Hledají se jako: čas v Praze `HH:MM` (jako samostatný řetězec, ne uvnitř delšího čísla), čas v UTC a plný údaj ISO 8601 (`YYYY-MM-DDTHH:MM`, vždy s datem před časem) a čas v milisekundách i v sekundách od roku 1970. Cizí textové údaje ani časy neobsahují znaky, které HTML nebo JSON přepisuje (`&`, `<`, `>`, `"`, `'`, `\`, znaky mimo ASCII), takže se v HTML, v datech komponent i v odpovědích objeví doslova; test to při přípravě ověří. Test navíc před hledáním ověří, že žádný z těchto časů není mezi časy, které stránka nabízí; jinak je výsledek `BLOKOVÁNO` (podmínka z AK9 není splněna přípravou dat, ne chybou aplikace). Kdyby se krátký čas našel jen ve značení formátu Next.js (např. číslo řádku `11:10` v datech stránky), test vypíše okolí shody a výsledek je `BLOKOVÁNO`, ne tiché propuštění ani falešný pád.
- **Nenabízené časy mřížky (AK9 „ani skrytý“, doplněno 2026-12-11 po review testů).** Obsazený čas se může prozradit i jinak než časem cizí rezervace: aplikace by mohla poslat celou mřížku dne s příznakem obsazenosti (např. `{"time":"11:00","free":false}`) a obsazené časy skrýt až v prohlížeči. V test casech TC-02-41, TC-02-44 a TC-02-45 proto test hledá i každý začátek mřížky dne D, který stránka nenabízí: od začátku pracovní doby po krocích 30 minut až po poslední začátek před koncem pracovní doby (při 9:00–17:00 jsou to 09:00 až 16:30), bez časů, které stránka nabízí. Hledá je ve stejných zápisech jako TC-02-42: `value="HH:MM"`, řetězec `"HH:MM"` a escapovaná podoba `\"HH:MM\"`, v povinných obsazích (1) až (4). Zápisy mají uvozovky, takže čas uvnitř jiného textu (např. číslo řádku ve značení Next.js) se nezapočítá. Kontrolní větev pro tyto zápisy: v TC-02-41 se v témže obsahu najde nabízený čas ve stejném zápisu. V TC-02-44 a TC-02-45 stránka žádný čas nenabízí, tytéž zápisy tam proto kontrolní větev nemají a jejich prohledávač dokazuje TC-02-41 a TC-02-42.
- **Co všechno prohlížeč dostane (AK9).** Test prohledá celý obsah, který prohlížeč od aplikace dostal: (1) HTML dokumentu tak, jak ho server poslal (`response.text()` odpovědi na `page.goto`); (2) data pro React uvnitř tohoto HTML (skripty `self.__next_f.push`, Next.js v nich dodává data komponent, Context7: dokumentace Next.js, „How the App Router delivers a page“); (3) obsah stránky po vykreslení v prohlížeči (`page.content()`); (4) totéž, co dostane prohlížeč při přechodu bez načtení dokumentu: tentýž požadavek `GET` na adresu stránky s hlavičkou `RSC: 1` (odpověď je jen data komponent; aplikace žádné odkazy `Link` nemá, takže ji prohlížeč sám nepožádá, ale server ji vydat umí); (5) tělo každé odpovědi, kterou stránka od aplikace dostala během testu (`page.on('response')`, včetně `/api/altcha`) a odpověď serverové akce při odeslání. Aplikace nabídku časů vkládá do stránky jen jednou cestou (vlastnost `times` formuláře, `app_src/src/app/booking-section.tsx:89-97` a `booking-form.tsx:77-81`), ale test se na to nespoléhá. Povinné obsahy: (1) až (4) v každém test casu o soukromí, (5) odpověď serverové akce jen tam, kde test case odesílá. Test čeká, až je tělo každé povinné odpovědi celé přečtené; odpověď `RSC: 1` musí mít typ `text/x-component`, jinak server data komponent nevydal a výsledek je `BLOKOVÁNO`. Kontrolní větev hledání: tentýž prohledávač musí v každém povinném obsahu zvlášť najít něco, co tam určitě je (nabízený čas, název vlastní služby klienta, u odpovědi akce jméno klienta); jinak je výsledek `BLOKOVÁNO` a test nic nedokazuje. Ostatní odpovědi (např. `/api/altcha`) se prohledají taky, ale kontrolní větev nemají.
- **Odeslání mimo prohlížeč.** Tam, kde test case posílá hodnotu, kterou formulář nenabídne (čas mimo nabídku, jiný den), nechá test první odeslání proběhnout v prohlížeči (skutečný widget ALTCHA) na běžný otevřený den, zachytí požadavek serverové akce (`pages/booking-page.ts`, `support/replay.ts`) a pošle jeho kopii s vyměněnými poli `date`, `time` a `formToken` (nový, jedinečný) a `altcha` (čerstvé řešení spočítané v Node knihovnou `altcha` ve stejné verzi jako aplikace, `docs/decisions.md`, ALTCHA v testech; použité řešení se spotřebuje a nový formulář s ním by skončil jinou chybou). Odpověď je text ve formátu Next.js, test v ní hledá jen podřetězce: odmítnutí = stav `error` a přesný kód chyby (`refusedMarkers`), uložení = stav `saved` a hodnoty shrnutí (`savedMarkers`). Tvar odpovědi test ověří na odpovědi prvního odeslání z prohlížeče (uložení, `savedMarkers`, jako v dávce 2 US-05); když ji nepřečte, je výsledek `BLOKOVÁNO`. U kopie s nepovolenou hodnotou je pádem testu (ne `BLOKOVÁNO`) odpověď se stavem `saved` i odpověď s jiným kódem chyby: obojí znamená, že aplikace pravidlo nedodržela nebo odmítla z jiného důvodu. `BLOKOVÁNO` je jen odpověď, která není HTTP 200 nebo nenese ani stav `saved`, ani stav `error`. Kopie nese jméno a telefon klienta ze zachyceného požadavku; databáze se kontroluje po každé kopii zvlášť. Kopie se posílá s tou samou adresou v hlavičce `x-forwarded-for` jako původní odeslání.
- **Co dokazuje odmítnutí a uložení.** Odmítnutí dokazují dvě věci dohromady: odpověď s kódem chyby (nebo hláška s rolí `alert` ve formuláři) a databáze, ve které není žádná rezervace s jedinečným jménem klienta z tohoto běhu (tabulka `bookings` nemá kontrolu pracovní doby, takže když aplikace pravidlo vynechá, rezervace se uloží a řádek v databázi to ukáže). Uložení dokazuje řádek v databázi (začátek a konec v pražském čase), ne zelená hláška.
- **Texty hlášek.** Text věty „V tento den není volný termín.“ a hlášek chyb (`SLOT_TAKEN`, `OUTSIDE_HOURS`, `DAY_CLOSED`) se bere z `data/` (zdroj `app_src/src/texts/cs.ts:25, 440, 443, 444`, štítek `kód`: u chyb specifikace znění nepředepisuje; AK10 a R-12 předepisují větu „V tento den není volný termín“, tečka na konci je z kódu). Kódy chyb v odpovědi (`SLOT_TAKEN`, `OUTSIDE_HOURS`, `DAY_CLOSED`, `INVALID_PHONE`) mají štítek `kód` (`app_src/src/modules/bookings/domain/availability.ts:81-136`, `app_src/src/modules/bookings/api.ts:160-190`): AK říká jen „neprojde“, přesný kód zajistí, že odmítnutí z jiné příčiny (rozbitá kopie požadavku, ALTCHA) test nepropustí.
- **Klient a úklid.** Každý běh má jedinečné jméno a telefon klienta, jméno se zaregistruje k úklidu před odesláním, rezervace, které projdou, se po testu uklidí. Klient posílá vlastní adresu v hlavičce `x-forwarded-for`. Místo, pokud test case neříká jinak, je „U nás“.

## TC-02-41: Stránka s nabídkou času neobsahuje nic z cizích rezervací a blokace, obsazený čas není ani skrytý

- **AK:** US-02/AK9
- **Typ:** negativní
- **Vrstva:** E2E, API
- **Předpoklady:** den D, rozvrh dne 9:00–17:00, služba klienta 60 minut a pravidla podle Společných zásad. Cizí údaje (Společné zásady) v databázi na den D: čekající rezervace „u klienta doma“ 11:10–12:20 (neaktivní služba délky 70 minut; z ní plyne délka rezervace), potvrzená rezervace „u nás“ 13:25–14:35 (druhá sada cizích údajů, stav `confirmed`) a blokace 15:25–15:55. Podle pravidel zbydou volné časy 09:00, 09:30 a 16:00 (orientačně; test je přečte ze stránky a ověří podmínku nekrytí podle Společných zásad). Obsazené časy `11:10`, `12:20`, `13:25`, `14:35`, `15:25`, `15:55` jsou mimo mřížku, takže se nekryjí s žádným volným časem dne.
- **Kroky:**
  1. Test se podívá do databáze: cizí rezervace a blokace jsou uložené.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a klikne na „Zobrazit volné časy“; test při tom zachytí odpověď na načtení dokumentu a všechny odpovědi aplikace.
  3. Test přečte nabízené časy a ověří podmínku nekrytí a kontrolní větev hledání (Společné zásady).
  4. Test pošle tentýž požadavek na adresu stránky s hlavičkou `RSC: 1` a přečte odpověď.
  5. Test prohledá všechny obsahy z bodů (1) až (5) Společných zásad na jméno, telefon (všechny čtyři zápisy), adresu, poznámku, název služby a všechny časy cizích rezervací a blokace.
  6. Test prohledá povinné obsahy (1) až (4) na nenabízené časy mřížky dne D (Společné zásady, „Nenabízené časy mřížky“).
- **Očekávaný výsledek:** Stránka nabízí jen volné časy (09:00, 09:30, 16:00). V žádném obsahu, který prohlížeč dostal (HTML, data komponent v HTML, vykreslená stránka, odpověď `RSC: 1`, ostatní odpovědi), není jméno, telefon, adresa, poznámka ani název služby cizí rezervace ani žádný čas cizí rezervace či blokace, ani skrytý. Nenabízený čas mřížky není ani v datech stránky (AK9).
- **Důkaz:** nabídka na stránce = jen volné časy; v pěti prohledaných obsazích 0 shod pro každou hodnotu (jméno, čtyři zápisy telefonu, adresa, poznámka, název služby, šest časů ve všech zápisech); v povinných obsazích (1) až (4) 0 shod nenabízených časů mřížky ve třech zápisech; kontrolní větev: v témže obsahu se najde nabízený čas (i v zápisech `value="HH:MM"`, `"HH:MM"` nebo `\"HH:MM\"`) a název služby klienta; databáze: cizí řádky `bookings` a `blocks` existují (údaje opravdu byly k dispozici)

## TC-02-42: Stránka otevřená bez zvoleného místa neobsahuje ani volné časy, ani údaje z cizích rezervací

- **AK:** US-02/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, API
- **Předpoklady:** jako TC-02-41 (stejné cizí údaje, rozvrh a pravidla). Kód: bez zvoleného místa aplikace nabídku časů spočítá, ale do stránky ji nevloží („its times are not used and never leave the server“, `app_src/src/app/booking-section.tsx:25-31`); test to ověří, ne předpokládá. Formulář místo vybrat nejde odeslat bez volby (pole `misto` je `required`), takže se stránka otevře adresou s parametry `sluzba` a `den`, bez parametru `misto`, jako odkaz.
- **Kroky:**
  1. Klient otevře adresu úvodní stránky s parametrem `sluzba` (jeho služba) a `den` (D) a bez `misto`; test zachytí dokument a všechny odpovědi.
  2. Test pošle tentýž požadavek s hlavičkou `RSC: 1` a přečte odpověď.
  3. Test prohledá všechny obsahy podle Společných zásad na cizí údaje a časy z TC-02-41 a dále na volné časy, které by se nabízely po zvolení místa („U nás“): `value="09:00"`, `value="09:30"`, `value="16:00"` a řetězce `"09:00"`, `"09:30"`, `"16:00"` v datech komponent, v HTML dokumentu i v escapované podobě `\"09:00\"`, `\"09:30\"`, `\"16:00\"` (data komponent jsou v HTML uvnitř řetězců `self.__next_f.push`).
- **Očekávaný výsledek:** Stránka ukáže výzvu k výběru místa a žádný formulář ani čas. V žádném obsahu nejsou cizí údaje ani časy, a ani nabídka časů, kterou server pro nezvolené místo spočítal a nepoužil (AK9: „včetně skrytých dat“).
- **Důkaz:** na stránce je věta o výběru místa (`app_src/src/texts/cs.ts:28`, štítek `kód`) a není pole Čas ani tlačítko „Odeslat rezervaci“; 0 shod všech hodnot v obsazích; kontrolní větev: v obsahu se najde název služby klienta a text výzvy

## TC-02-43: Odpověď na odeslání, uložené i odmítnuté, neobsahuje údaje cizí rezervace ani blokace

- **AK:** US-02/AK9
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** jako TC-02-41 (cizí údaje, rozvrh, pravidla, den D). Odpověď serverové akce obsahuje i hodnoty, které klient sám odeslal (jméno, telefon, čas; `app_src/src/app/actions.ts:16-18, 58`, komentář „Only the client's own values“); to jsou údaje klienta, ne cizí, proto test v tomto test casu žádný cizí čas neposílá a hledá jen cizí hodnoty. Čtení odpovědi z prohlížeče: `answerTextOf` a `asReadFromBrowser` (`support/replay.ts`).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, klikne na „Zobrazit volné časy“ a vybere první nabízený čas.
  2. Klient vyplní své jméno a neplatný telefon `777abc456` a klikne na „Odeslat rezervaci“; test přečte odpověď serverové akce (odmítnutí kontrolou telefonu).
  3. Klient opraví telefon na platný jedinečný a odešle formulář znovu; test přečte odpověď (uložení).
  4. Test prohledá obě odpovědi na všechny cizí údaje a časy (jako TC-02-41).
  5. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
- **Očekávaný výsledek:** Odpověď na odeslání s chybou nenese žádný cizí údaj ani čas. Odpověď po uložení ukáže jen údaje této rezervace (služba klienta, termín, jeho jméno a telefon) a také žádný cizí údaj (AK9).
- **Důkaz:** odpověď po kroku 2 nese stav `error` a kód `INVALID_PHONE`, po kroku 3 stav `saved`, jméno a telefon klienta; v obou 0 shod cizích hodnot; kontrolní větev: v odpovědi po uložení je jméno klienta; v tabulce `bookings` právě 1 řádek s jménem klienta, `status = 'pending'`

## TC-02-44: Den zaplněný rezervacemi ukáže jen větu bez důvodu a bez údajů

- **AK:** US-02/AK10
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** den D, rozvrh 9:00–17:00, služba klienta 60 minut. Test zapíše osm čekajících rezervací „u klienta doma“ od 9:00 po 17:00 bez mezer (`occupyDay` v `support/bookings.ts`, rozšířená podle Společných zásad), každou s vlastní sadou cizích údajů (jméno, telefon, adresa, poznámka, název neaktivní služby). Hledané hodnoty: všechny tyto údaje ve všech zápisech podle Společných zásad.
- **Kroky:**
  1. Test se podívá do databáze: pro den D je osm rezervací s připravenými údaji.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a klikne na „Zobrazit volné časy“; test zachytí dokument a všechny odpovědi.
  3. Test přečte část stránky s rezervací pod výběrem místa, služby a dne.
  4. Test pošle tentýž požadavek na adresu stránky s hlavičkou `RSC: 1` a přečte odpověď.
  5. Test prohledá povinné obsahy (1) až (4) a ostatní odpovědi podle Společných zásad na všechny cizí údaje.
  6. Test prohledá povinné obsahy (1) až (4) na všechny časy mřížky dne D, 09:00 až 16:30 (Společné zásady, „Nenabízené časy mřížky“; stránka nenabízí žádný).
- **Očekávaný výsledek:** Stránka ukáže větu „V tento den není volný termín.“ a nic dalšího: žádnou volbu času, žádný formulář, žádné tlačítko „Odeslat rezervaci“, žádný důvod (např. „obsazeno“, „zavřeno“) ani údaje cizích rezervací. Obsazené časy mřížky nejsou ani v datech stránky (AK10, AK9).
- **Důkaz:** věta je na stránce právě jednou a je jediným obsahem za výběrem dne (odstavec `p`); na stránce není radio „Čas“, pole „Jméno a příjmení“ ani tlačítko „Odeslat rezervaci“; text za výběrem dne se rovná přesně větě, žádný jiný text nezmiňuje obsazenost; 0 shod všech cizích údajů ve všech obsazích; 0 shod časů mřížky ve třech zápisech v povinných obsazích; kontrolní větev: v každém povinném obsahu se najde název služby klienta; databáze: 8 rezervací na den D (příprava platí)

## TC-02-45: Den zaplněný blokací a rezervacemi ukáže stejnou větu a nic navíc

- **AK:** US-02/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** den D, rozvrh 9:00–17:00, služba klienta 60 minut. Blokace 08:55–13:05, k ní tři čekající rezervace „u nás“ 13:05–14:05, 14:05–15:05 a 15:05–16:05 (jedinečné údaje podle Společných zásad; neaktivní služba délky 60 minut). Po 16:05 se do 17:00 žádná služba nevejde na začátek z mřížky (16:30 + 60 minut končí po zavírací době), takže volný čas není žádný. Hledané hodnoty: jména, telefony, adresy, poznámky a název neaktivní služby cizích rezervací a časy `08:55`, `13:05`, `14:05`, `15:05`, `16:05` ve všech zápisech podle Společných zásad.
- **Kroky:**
  1. Test se podívá do databáze: blokace a tři rezervace s připravenými údaji jsou uložené.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a klikne na „Zobrazit volné časy“; test zachytí dokument a všechny odpovědi.
  3. Test přečte část stránky pod výběrem dne.
  4. Test pošle tentýž požadavek na adresu stránky s hlavičkou `RSC: 1` a přečte odpověď.
  5. Test prohledá povinné obsahy (1) až (4) a ostatní odpovědi podle Společných zásad na všechny hledané hodnoty.
  6. Test prohledá povinné obsahy (1) až (4) na všechny časy mřížky dne D, 09:00 až 16:30 (Společné zásady, „Nenabízené časy mřížky“; stránka nenabízí žádný).
- **Očekávaný výsledek:** Stránka ukáže jen větu „V tento den není volný termín.“, stejnou jako v TC-02-44; obsazení blokací a rezervací dohromady se nijak neprozradí, ani časy mřížky v datech stránky (AK10, AK9).
- **Důkaz:** text za výběrem dne se rovná přesně větě a není tam žádná volba času ani formulář; 0 shod hledaných hodnot ve všech obsazích; 0 shod časů mřížky ve třech zápisech v povinných obsazích; kontrolní větev: v každém povinném obsahu se najde název služby klienta; databáze: blokace a tři rezervace na den D (příprava platí)

## TC-02-46: Čas obsazený mezitím čekající rezervací: hláška nenese údaje cizí rezervace

- **AK:** US-02/AK11
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D, rozvrh 9:00–17:00, služba klienta 60 minut, pravidla podle Společných zásad. Čas T = první nabízený čas (09:00). Čas se obsadí až po zobrazení formuláře, jako když ho mezitím zarezervuje někdo jiný (jako TC-05-12): čekající rezervace „u klienta doma“ s cizími údaji od T, 70 minut (neaktivní služba délky 70 minut), takže končí v 10:10 mimo mřížku. Čas T klient sám odeslal a odpověď ho vrací zpět (`actions.ts:16-18`), proto ho test mezi hledanými hodnotami nemá; hledá jméno, telefon, adresu, poznámku, název služby a konec `10:10` ve všech zápisech.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, klikne na „Zobrazit volné časy“ a vybere T.
  2. Test zapíše do databáze cizí čekající rezervaci od T.
  3. Klient vyplní své jméno a platný telefon a klikne na „Odeslat rezervaci“; test přečte odpověď serverové akce a hlášku s rolí `alert`.
  4. Test prohledá hlášku, celou stránku a odpověď na cizí údaje (hodnoty výše).
  5. Test se podívá do databáze na rezervace podle jména klienta a podle jména cizí rezervace.
- **Očekávaný výsledek:** Odeslání se odmítne hláškou, že čas už není volný (`SLOT_TAKEN`), a hláška ani zbytek stránky a odpovědi neobsahují žádné údaje cizí rezervace (AK11).
- **Důkaz:** `alert` je viditelný a jeho text je hláška `SLOT_TAKEN` z `data/` následovaná výzvou k telefonu majitelky; odpověď nese stav `error` a kód `SLOT_TAKEN`; 0 shod cizích hodnot v hlášce, na stránce i v odpovědi; v tabulce `bookings` je jen cizí rezervace, žádný řádek s jménem klienta

## TC-02-47: Čas obsazený mezitím blokací: hláška nenese údaje blokace

- **AK:** US-02/AK11
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-02-46, jen místo cizí rezervace test po zobrazení formuláře zapíše blokaci od 10 minut před T do 25 minut po T (08:50–09:25, oba časy mimo mřížku). Hledané hodnoty: `08:50`, `09:25` ve všech zápisech podle Společných zásad. Aby bylo jisté, že hláška nepochází z jiné příčiny, test u klienta ověří, že platný formulář s tímtéž časem a bez blokace projde (krok 6 až 7).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, klikne na „Zobrazit volné časy“ a vybere T.
  2. Test zapíše blokaci do databáze.
  3. Klient vyplní své jméno a platný telefon a odešle formulář; test přečte odpověď a hlášku `alert`.
  4. Test prohledá hlášku, stránku a odpověď na časy blokace.
  5. Test se podívá do databáze na rezervace podle jména klienta.
  6. Test blokaci smaže. Klient stránku načte znovu, zvolí stejné místo, službu, den D a čas T, vyplní stejné jméno a telefon a odešle nový formulář (řešení ALTCHA z kroku 3 se odmítnutím spotřebovalo: `admitSubmission` běží před kontrolou času, `app_src/src/modules/bookings/api.ts:178-190`, R-18/AK3; nový formulář dostane nové řešení).
  7. Test se podívá do databáze na rezervace podle jména klienta.
- **Očekávaný výsledek:** S blokací se odeslání odmítne hláškou, že čas není volný (`SLOT_TAKEN`), bez jakéhokoli údaje o blokaci. Po jejím smazání tatáž rezervace projde, takže příčinou odmítnutí byla blokace (AK11).
- **Důkaz:** po kroku 3 `alert` s textem `SLOT_TAKEN`, odpověď se stavem `error` a kódem `SLOT_TAKEN`, 0 shod časů blokace; po kroku 5 žádný řádek s jménem klienta; po kroku 7 právě 1 řádek s jménem klienta, `status = 'pending'`

## TC-02-48: Den zavřený mezitím: hláška nenese údaje cizí rezervace

- **AK:** US-02/AK11
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-02-46; na den D je kromě toho v databázi cizí čekající rezervace „u klienta doma“ 11:10–12:20 s cizími údaji (neaktivní služba délky 70 minut). Nedostupný čas tu vznikne tím, že se den po zobrazení formuláře zavře (stejný zásah do rozvrhu jako v TC-02-54: příznak „Zavřeno“ u dne v týdnu D, časy zůstanou uložené). Hledané hodnoty: cizí jméno, telefon, adresa, poznámka, název služby, `11:10`, `12:20`.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, klikne na „Zobrazit volné časy“ a vybere první nabízený čas.
  2. Test zavře den D v databázi (příznak „Zavřeno“).
  3. Klient vyplní své jméno a platný telefon a odešle formulář; test přečte odpověď a hlášku `alert`.
  4. Test prohledá hlášku, stránku a odpověď na cizí údaje.
  5. Test se podívá do databáze na rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání na nedostupný čas se odmítne hláškou, že v ten den nepracujeme (`DAY_CLOSED`), a v hlášce ani na stránce nejsou žádné údaje cizí rezervace (AK11).
- **Důkaz:** `alert` s textem `DAY_CLOSED` z `data/`; odpověď se stavem `error` a kódem `DAY_CLOSED`; 0 shod cizích hodnot; v tabulce `bookings` žádný řádek s jménem klienta

## TC-02-49: Služba 60 minut a pracovní doba 9:00–17:00: nabídne se 16:00, nenabídne se 16:30

- **AK:** US-02/AK12
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** den D, rozvrh 9:00–17:00, mřížka 30 minut, na den D žádné rezervace ani blokace. Dvě aktivní služby připravené testem: A 60 minut a B 90 minut (ověřuje, že hranice závisí na délce služby, ne na pevném čase).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte nabízené časy.
  3. Klient zvolí službu B (tentýž den a místo) a klikne na „Zobrazit volné časy“.
  4. Test přečte nabízené časy.
- **Očekávaný výsledek:** U služby A je poslední nabízený čas 16:00 (končí přesně v 17:00) a 16:30 se nenabízí (skončila by v 17:30). U služby B je poslední nabízený čas 15:30 a 16:00 se nenabízí (AK12).
- **Důkaz:** nabídka služby A obsahuje `16:00` a neobsahuje `16:30`, žádný čas po 16:00; nabídka služby B obsahuje `15:30` a neobsahuje `16:00` ani `16:30`

## TC-02-50: Odeslání začátku 16:00 projde a 16:30 server odmítne

- **AK:** US-02/AK12
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** jako TC-02-49, služba A (60 minut). Uložení a odmítnutí se zkouší na dvou dnech, aby cizí rezervace z jedné části neovlivnila druhou: 16:00 na dni D, 16:30 na dni D2 (týž den v týdnu, týž rozvrh, žádné rezervace). Odeslání mimo prohlížeč podle Společných zásad. Pořadí kontrol (`app_src/src/modules/bookings/domain/availability.ts:81-109`): u 16:30 je první porušené pravidlo „mimo pracovní dobu“ (`OUTSIDE_HOURS`).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D, klikne na „Zobrazit volné časy“, vybere 16:00, vyplní jméno a telefon a odešle formulář; test zachytí požadavek.
  2. Test se podívá do databáze na rezervaci podle jména klienta.
  3. Test pošle kopii požadavku s dnem D2, časem 16:30, novým `formToken` a novým řešením ALTCHA a přečte odpověď.
  4. Test se podívá do databáze na rezervace podle jména klienta a podle jedinečného telefonu.
- **Očekávaný výsledek:** Začátek 16:00 projde a rezervace se uloží od 16:00 do 17:00. Začátek 16:30 server odmítne s kódem „mimo pracovní dobu“ a nic se neuloží (AK12). Odmítnutí přichází z aplikace; databáze pracovní dobu nehlídá.
- **Důkaz:** po kroku 2 právě 1 řádek v `bookings` s tímto jménem, `status = 'pending'`, začátek 16:00 a konec 17:00 v pražském čase na dni D; po kroku 3 odpověď se stavem `error` a kódem `OUTSIDE_HOURS`; po kroku 4 stále právě 1 řádek (ten z kroku 2) a žádný řádek na den D2

## TC-02-51: Pracovní doba začíná v 9:00: v nabídce je 09:00 a nic dřívějšího

- **AK:** US-02/AK13
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** den D, rozvrh 9:00–17:00, mřížka 30 minut, služba 60 minut, na den D žádné rezervace ani blokace.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte nabízené časy.
- **Očekávaný výsledek:** První nabízený čas je přesně 09:00 (začátek pracovní doby) a žádný nabízený čas není dřívější (AK13).
- **Důkaz:** nabídka obsahuje `09:00` jako první a nejmenší čas; žádný nabízený čas není menší než 09:00

## TC-02-52: Odeslání začátku 9:00 projde, 8:30 server odmítne

- **AK:** US-02/AK13
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** jako TC-02-51. 9:00 se zkouší na dni D, čas před začátkem na dni D2 (týž den v týdnu, týž rozvrh, žádné rezervace). 8:30 je o jeden krok mřížky dřív a porušuje jen pravidlo „mimo pracovní dobu“ (`availability.ts:96-98`; čas mimo mřížku by mohla odmítnout i mřížka, proto se nezkouší). Odeslání mimo prohlížeč podle Společných zásad; kopie nese jméno a telefon klienta ze zachyceného požadavku.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D, klikne na „Zobrazit volné časy“, vybere 09:00, vyplní jméno a telefon a odešle formulář; test zachytí požadavek.
  2. Test se podívá do databáze na rezervaci podle jména klienta.
  3. Test pošle kopii požadavku s dnem D2, časem 08:30, novým `formToken` a novým řešením ALTCHA a přečte odpověď.
  4. Test se podívá do databáze na rezervace podle jména klienta a podle jedinečného telefonu.
- **Očekávaný výsledek:** Začátek přesně v 9:00 projde a rezervace se uloží od 09:00. Čas před začátkem pracovní doby (08:30) server odmítne a nic se neuloží (AK13).
- **Důkaz:** po kroku 2 právě 1 řádek v `bookings`, začátek 09:00 na dni D, `status = 'pending'`; po kroku 3 odpověď se stavem `error` a kódem `OUTSIDE_HOURS`; po kroku 4 stále právě 1 řádek (z kroku 2), žádný na den D2

## TC-02-53: Zavřený den nenabídne žádný čas, ani když má uložené pracovní hodiny

- **AK:** US-02/AK14
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** den D; dnu v týdnu D test nastaví příznak „Zavřeno“ a ponechá mu uložené hodiny 9:00–17:00 (kód i migrace dovolují zavřený den s uloženými hodinami, `app_src/src/modules/settings/domain/schedule.ts:25-30`, `api.ts:43-47`; zavřenost rozhoduje příznak, ne hodiny). Služba klienta 60 minut, žádné rezervace ani blokace.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte část stránky pod výběrem dne.
  3. Test změní den D na otevřený (příznak „Zavřeno“ se zruší, hodiny zůstanou) a klient stránku načte znovu stejným výběrem.
  4. Test přečte nabízené časy.
- **Očekávaný výsledek:** Zavřený den nenabídne žádný čas, i když má uložené hodiny (AK14). Po otevření téhož dne se nabídne 09:00 až 16:00, takže příčinou prázdné nabídky byl příznak „Zavřeno“, ne něco jiného.
- **Důkaz:** po kroku 2 text za výběrem dne je věta „V tento den není volný termín.“ a žádná volba času; po kroku 4 nabídka obsahuje `09:00` a `16:00`

## TC-02-54: Odeslání na zavřený den server odmítne

- **AK:** US-02/AK14
- **Typ:** negativní
- **Vrstva:** API, E2E, databáze
- **Předpoklady:** den D zavřený jako v TC-02-53; běžný otevřený den O (jiný den v týdnu než D, rozvrh 9:00–17:00, služba 60 minut) pro zachycený požadavek. Odeslání mimo prohlížeč podle Společných zásad. První porušené pravidlo je „zavřený den“ (`availability.ts:90`).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den O, klikne na „Zobrazit volné časy“, vybere 09:00, vyplní jméno a telefon a odešle formulář; test zachytí požadavek.
  2. Test pošle kopii požadavku s dnem D, časem 09:00 (čas, který by byl na otevřeném dni v pořádku), novým `formToken` a novým řešením ALTCHA a přečte odpověď.
  3. Test se podívá do databáze na rezervace podle jména klienta a podle jedinečného telefonu.
- **Očekávaný výsledek:** Odeslání na zavřený den server odmítne s kódem „v tento den nepracujeme“ a nic se na den D neuloží (AK14: nenabídne se a neprojde).
- **Důkaz:** odpověď se stavem `error` a kódem `DAY_CLOSED`; v `bookings` právě 1 řádek (z kroku 1, na den O) a žádný na den D

## TC-02-55: Služba delší než pracovní doba dne nenabídne žádný čas a server ji odmítne

- **AK:** US-02/AK15
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** den D s krátkou pracovní dobou 9:00–10:00 (60 minut); aktivní služba klienta C 90 minut; běžný otevřený den O (jiný den v týdnu než D, rozvrh 9:00–17:00) pro zachycený požadavek. Odeslání mimo prohlížeč podle Společných zásad. Žádné rezervace ani blokace na D.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu C a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte část stránky pod výběrem dne.
  3. Klient zvolí službu C a den O, klikne na „Zobrazit volné časy“, vybere 09:00, vyplní jméno a telefon a odešle formulář; test zachytí požadavek.
  4. Test pošle kopii požadavku s dnem D, časem 09:00, novým `formToken` a novým řešením ALTCHA a přečte odpověď.
  5. Test se podívá do databáze na rezervace podle jména klienta a podle jedinečného telefonu.
- **Očekávaný výsledek:** Pro den D se nenabídne žádný čas (služba 90 minut se do 60 minut nevejde) a stránka ukáže jen větu „V tento den není volný termín.“. Server odmítne i ruční odeslání na 09:00 kódem „mimo pracovní dobu“ a nic se na den D neuloží (AK15).
- **Důkaz:** po kroku 2 text za výběrem dne je věta a žádná volba času; po kroku 4 odpověď se stavem `error` a kódem `OUTSIDE_HOURS`; po kroku 5 právě 1 řádek (z kroku 3, na den O) a žádný na den D

## TC-02-56: Služba stejně dlouhá jako pracovní doba se nabídne přesně jednou

- **AK:** US-02/AK15
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** den D a D2 s pracovní dobou 9:00–10:00 (týž den v týdnu, týž rozvrh), služba klienta 60 minut, žádné rezervace ani blokace. Odeslání mimo prohlížeč podle Společných zásad. Doplňuje TC-02-55: hranice, kdy se služba ještě vejde.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte nabízené časy.
  3. Klient vybere 09:00, vyplní jméno a telefon a odešle formulář; test zachytí požadavek.
  4. Test se podívá do databáze na rezervaci podle jména klienta.
  5. Test pošle kopii požadavku s dnem D2, časem 09:30, novým `formToken` a novým řešením ALTCHA a přečte odpověď.
  6. Test se podívá do databáze na rezervace na den D2.
- **Očekávaný výsledek:** Služba, která vyplní celou pracovní dobu, se nabídne jen v 09:00 a rezervace se uloží od 09:00 do 10:00. Začátek 09:30 by skončil v 10:30, proto ho server odmítne (AK15: delší než pracovní doba se nenabídne; stejně dlouhá ano).
- **Důkaz:** nabídka obsahuje právě jeden čas, `09:00`; v `bookings` právě 1 řádek s tímto jménem, začátek 09:00 a konec 10:00 na dni D, `status = 'pending'`; odpověď po kroku 5 se stavem `error` a kódem `OUTSIDE_HOURS`; na den D2 žádný řádek

## TC-02-57: Den s celodenní blokací nenabídne žádný čas a server ho odmítne

- **AK:** US-02/AK15
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** den D, rozvrh 9:00–17:00, služba klienta 60 minut. Celodenní blokace dne D zapsaná přímo do databáze (od půlnoci dne D do půlnoci dne D+1 v pražském čase, jako ji ukládá aplikace, `app_src/src/modules/bookings/domain/prague-time.ts:61-67`); žádné rezervace. Běžný otevřený den O (jiný den v týdnu než D, rozvrh 9:00–17:00) pro zachycený požadavek. Odeslání mimo prohlížeč podle Společných zásad.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte část stránky pod výběrem dne.
  3. Klient zvolí den O, klikne na „Zobrazit volné časy“, vybere 09:00, vyplní jméno a telefon a odešle formulář; test zachytí požadavek.
  4. Test pošle kopii požadavku s dnem D, časem 09:00, novým `formToken` a novým řešením ALTCHA a přečte odpověď.
  5. Test se podívá do databáze na rezervace podle jména klienta a podle jedinečného telefonu.
- **Očekávaný výsledek:** Den s celodenní blokací nenabídne žádný čas a ukáže jen větu „V tento den není volný termín.“. Server odmítne i ruční odeslání na 09:00 a nic se na den D neuloží (AK15).
- **Důkaz:** po kroku 2 text za výběrem dne je věta a žádná volba času; po kroku 4 odpověď se stavem `error` a kódem `SLOT_TAKEN`; po kroku 5 právě 1 řádek (z kroku 3, na den O) a žádný na den D

## TC-02-58: Zavřený den jde zvolit a stránka ukáže jen větu

- **AK:** US-02/AK16
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** den D zavřený jako v TC-02-53 (příznak „Zavřeno“); služba klienta 60 minut. Očekávání je z kódu (štítek `kód`): seznam dnů obsahuje všechny dny od zítřka do nejzazšího termínu, tedy i zavřené (`app_src/src/modules/bookings/domain/availability.ts:47-50`), a formulář bez volného času ukáže jen větu (`app_src/src/app/booking-form.tsx:53`).
- **Kroky:**
  1. Klient otevře úvodní stránku a zvolí „U nás“ a svou službu.
  2. Test ověří, že ve výběru „Den“ je den D mezi možnostmi.
  3. Klient zvolí den D a klikne na „Zobrazit volné časy“.
  4. Test přečte vybraný den a část stránky pod výběrem dne.
- **Očekávaný výsledek:** Zavřený den jde ve výběru zvolit (AK16) a po zvolení stránka ukáže jen větu „V tento den není volný termín.“, bez formuláře a bez důvodu.
- **Důkaz:** volba dne D je v seznamu „Den“ a po odeslání výběru je vybraná; text za výběrem dne se rovná přesně větě; není tam volba času, pole „Jméno a příjmení“ ani tlačítko „Odeslat rezervaci“

## TC-02-59: Zítřek po uzávěrce jde zvolit a stránka ukáže jen větu

- **AK:** US-02/AK16
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** hodiny serveru (fixtura `serverClock`, `docs/decisions.md`, Řízení času aplikace) se nastavují na dnešek v pražském čase: 17:00 (před uzávěrkou 18:00) a 19:00 (po ní); přesná minuta uzávěrky (17:59, 18:00) patří do US-03. Rozvrh dne v týdnu zítřka test nastaví na 9:00–17:00 (zítřek může být víkend), služba klienta 60 minut, žádné rezervace. Očekávání je z kódu (štítek `kód`): zítřek je vždy první den v seznamu a po uzávěrce nemá volný čas (`availability.ts:47-50, 53-58`, `booking-form.tsx:53`). Hodiny se po testu vrátí.
- **Kroky:**
  1. Test nastaví hodiny serveru na dnešek 17:00 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a zítřek a klikne na „Zobrazit volné časy“; test přečte nabízené časy.
  3. Test nastaví hodiny serveru na dnešek 19:00 pražského času.
  4. Klient stránku načte znovu, zvolí „U nás“ a svou službu; test ověří, že ve výběru „Den“ je zítřek první možností.
  5. Klient zvolí zítřek a klikne na „Zobrazit volné časy“; test přečte vybraný den a část stránky pod výběrem dne.
- **Očekávaný výsledek:** Před uzávěrkou zítřek nabízí čas. Po uzávěrce jde týž zítřek pořád zvolit a stránka ukáže jen větu „V tento den není volný termín.“ (AK16); jediný rozdíl mezi oběma stavy je čas serveru, takže prázdný zítřek způsobila uzávěrka.
- **Důkaz:** po kroku 2 nabídka obsahuje `09:00`; po kroku 4 zítřek je první volba seznamu; po kroku 5 je zítřek vybraný a text za výběrem dne se rovná přesně větě, žádná volba času ani formulář
