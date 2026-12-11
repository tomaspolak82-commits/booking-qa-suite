# Test casy: Rezervace klientem: formulář a kontroly údajů

Story: US-05

## Rozsah

- US-05/AK1
- US-05/AK3
- US-05/AK5
- US-05/AK6
- US-05/AK7
- US-05/AK8
- US-05/AK9
- US-05/AK10
- US-05/AK12
- US-05/AK13
- US-05/AK14
- US-05/AK20
- US-05/AK21

## Odloženo

- US-05/AK2: pokryté v dávce `docs/test-cases/US-05-rezervace-u-nas.md` (fáze 3)
- US-05/AK11: pokryté v dávce `docs/test-cases/US-05-rezervace-u-nas.md` (fáze 3)
- US-05/AK15: pokryté v dávce `docs/test-cases/US-05-rezervace-u-nas.md` (fáze 3)
- US-05/AK4: dávka 2 fáze 5 `US-05-odolnost-odeslani.md` (ALTCHA, opakované odeslání, výpadky, stránka bez JavaScriptu)
- US-05/AK16: dávka 2 fáze 5 `US-05-odolnost-odeslani.md` (výpadek a selhání zápisu auditu)
- US-05/AK17: dávka 2 fáze 5 `US-05-odolnost-odeslani.md` (spotřebované nebo prošlé ALTCHA)
- US-05/AK18: dávka 2 fáze 5 `US-05-odolnost-odeslani.md` (dvojklik a opakované odeslání)
- US-05/AK19: dávka 2 fáze 5 `US-05-odolnost-odeslani.md` (opakované odeslání po úpravě služby)
- US-05/AK22: dávka 2 fáze 5 `US-05-odolnost-odeslani.md` (stav tlačítka při ověření ALTCHA)
- US-05/AK23: dávka 2 fáze 5 `US-05-odolnost-odeslani.md` (stránka bez JavaScriptu)

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich.

- **Zásah do formuláře.** Formulář má pro prohlížeč vlastní omezení: `required` na jméně, telefonu a adrese, `maxlength` 100 u jména, 200 u adresy a 500 u poznámky, `minlength` 5 u adresy. Prohlížeč by tak odeslání s prázdným nebo příliš dlouhým údajem zastavil dřív, než by došlo na server, a 101. znak jména by se vůbec nedal napsat. AK ale mluví o tom, co aplikace přijme, proto test u odmítaných hodnot před odesláním v prohlížeči vypne kontrolu formuláře (přidá `novalidate`) a odstraní omezení `maxlength` a `minlength`. Stejný zásah jako v TC-05-03: mění se jen stránka v prohlížeči testu, ne aplikace. Test tam, kde to uvádím, ověří, že požadavek odeslání skutečně odešel a nesl zkoušenou hodnotu; bez toho test nic nedokazuje a výsledek je `BLOKOVÁNO`.
- **Co dokazuje odmítnutí.** Odmítnutí dokazují dvě věci dohromady: hláška o chybě ve formuláři (prvek s rolí `alert`, který se vykreslí z odpovědi serveru) a databáze, ve které není žádná rezervace s jedinečným jménem klienta z tohoto běhu. Samotná hláška nestačí (mohla by mít jinou příčinu), samotná databáze také ne (rezervace mohla chybět z jiného důvodu). Proto každá hranice odmítnutí má v tomtéž test casu protějšek, který projde a uloží se (např. 4 znaky neprojdou, 5 projdou): ostatní pole jsou tedy platná a příčinou odmítnutí je zkoušená hodnota.
- **Odmítnutí musí přijít od aplikace, ne až z databáze.** Specifikace říká „Délky hlídá aplikace i databáze“ (R-09/AK1). Když aplikace kontrolu vynechá, databáze zápis stejně odmítne a klient uvidí obecnou hlášku o neočekávané chybě; samotný `alert` by tyto dvě situace nerozlišil (zjištěno při psaní testů 2026-12-11, mutant AK21). Proto u každé odmítnuté hodnoty v TC-05-14, TC-05-15, TC-05-17, TC-05-18, TC-05-19, TC-05-21, TC-05-23 a TC-05-26 test ověří i text hlášky kontroly údajů: u telefonu výzvu k zápisu 9 číslic (`INVALID_PHONE`; databáze má vlastní kontrolu tvaru telefonu `bookings_phone_format`, review 2026-12-11), u adresy výzvu k doplnění adresy (`INVALID_ADDRESS`), u jména a poznámky výzvu ke kontrole vyplněných polí (`INVALID_INPUT`); texty jsou v `app_src/src/texts/cs.ts` (štítek `kód`: specifikace znění nepředepisuje). Text se bere z `data/`, ne psaný v testu.
- **Co dokazuje přijetí.** Přijetí dokazuje řádek v databázi s uloženou hodnotou (u délek i počet znaků uloženého textu), ne hláška „Děkujeme, rezervaci jsme přijali“.
- **Odmítnutí neodčerpá ALTCHA.** Kontrola údajů v aplikaci běží dřív než ověření ALTCHA, takže odmítnutou hodnotu jde na téže stránce opravit a odeslat znovu bez nové stránky; po každém odeslání ALTCHA proběhne sama. Rezervace, která projde, zabere čas dne: další běh v téže stránce proto vždy znovu načte nabídku (nový výběr místa, služby, dne) a vezme první nabízený čas.
- **Data.** Každý běh má jedinečné jméno klienta (u délkových hranic jedinečný začátek doplněný stejným znakem na přesnou délku, bez mezer na okrajích) a jedinečný telefon. Jméno se zaregistruje k úklidu před odesláním. Rezervace, které projdou, se mezi běhy uklidí (telefon má limit dvou budoucích rezervací, TC-05-09 dělá totéž). Dny jsou relativní: první otevřený den od pozítří. Klient posílá vlastní adresu v hlavičce `x-forwarded-for`.
- **Hodnoty z `data/`.** Délkové hodnoty (adresa 4/5/200/201 znaků, jméno 100/101, poznámka 500/501) se skládají v `data/` z jednoho opakovaného znaku, ne psané natvrdo v testech.

## TC-05-10: Formulář u „U vás doma“ má čtyři pole a rezervace se uloží s adresou a poznámkou

- **AK:** US-05/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** aktivní služba připravená testem s jedinečným jménem; první den od pozítří, který je podle rozvrhu otevřený; jedinečné jméno a telefon klienta; adresa o 5 až 200 znacích z `data/` (např. „Zkušební ulice 12, Praha“); poznámka „Budou dvě osoby“.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí místo „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test zkontroluje, že formulář rezervace obsahuje pole „Jméno a příjmení“, „Telefon“, „Adresa, kam máme přijet“ a „Poznámka (nepovinná)“.
  3. Klient vybere první nabízený čas a vyplní všechna čtyři pole.
  4. Klikne na „Odeslat rezervaci“ a počká na výsledek odeslání.
  5. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
- **Očekávaný výsledek:** Formulář má všechna čtyři pole (AK1). Rezervace se uloží ve stavu `pending` s místem `client_home`, s adresou a poznámkou přesně tak, jak je klient napsal.
- **Důkaz:** na stránce jsou pole s popisky „Jméno a příjmení“, „Telefon“, „Adresa, kam máme přijet“, „Poznámka (nepovinná)“; řádek v tabulce `bookings`: `location = 'client_home'`, `customer_address` = zadaná adresa, `note` = „Budou dvě osoby“, `status = 'pending'`; počet řádků s tímto jménem = 1

## TC-05-11: Po odmítnutí pro neplatný telefon formulář zachová všechny čtyři hodnoty

- **AK:** US-05/AK3
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-10; telefon z neplatné hodnoty `777abc456` (písmena), takže rezervace neprojde kontrolou údajů. Aplikace se nijak neupravuje: neúspěšné uložení vyvolá samotný údaj klienta.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Vybere první nabízený čas a vyplní jméno, telefon `777abc456`, adresu a poznámku.
  3. Klikne na „Odeslat rezervaci“ a počká na výsledek odeslání.
  4. Test přečte hodnoty polí formuláře a vybraný čas.
  5. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
- **Očekávaný výsledek:** Rezervace se neuloží. Formulář ukáže hlášku o chybě a v polích zůstane to, co klient odeslal: jméno, telefon `777abc456` (tak, jak ho napsal, ne upravený), adresa a poznámka; pole nejsou prázdná (AK3).
- **Důkaz:** prvek s rolí `alert` ve formuláři je viditelný a potvrzení (`data-testid="confirmation"`) na stránce není; hodnoty polí jméno, telefon, adresa a poznámka se rovnou odeslaným hodnotám; v tabulce `bookings` není žádný řádek s tímto jménem

## TC-05-12: Po neúspěšném uložení kvůli obsazenému času formulář zachová všechny čtyři hodnoty

- **AK:** US-05/AK3
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-10; všechna pole platná, telefon ve správném tvaru. Test si připraví cizí rezervaci (jiné jedinečné jméno a telefon, stejná služba) přímo v databázi a uklidí ji po sobě. Aplikace se nijak neupravuje: čas se obsadí až po zobrazení formuláře, jako když ho mezitím zarezervuje někdo jiný.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Vybere první nabízený čas a zapamatuje si ho.
  3. Test zapíše do databáze cizí rezervaci na tentýž den a čas u téže služby.
  4. Klient vyplní jméno, platný telefon, adresu a poznámku.
  5. Klikne na „Odeslat rezervaci“ a počká na výsledek odeslání.
  6. Test přečte hodnoty polí formuláře.
  7. Test se podívá do databáze na rezervace podle jména klienta a podle jména cizí rezervace.
- **Očekávaný výsledek:** Rezervace klienta se neuloží (čas je obsazený). Formulář ukáže hlášku o chybě a v polích zůstane to, co klient odeslal: jméno, telefon, adresa i poznámka (AK3). Tato cesta se od TC-05-11 liší tím, že kontrola údajů projde a selže až pravidlo termínu, které běží po ověření ALTCHA.
- **Důkaz:** prvek s rolí `alert` je viditelný, nese hlášku obsazeného času (`SLOT_TAKEN`: čas se překrývá s jinou rezervací, R-07/AK2, `app_src/src/modules/bookings/domain/availability.ts:117`; text v `app_src/src/texts/cs.ts`, štítek `kód`), ne hlášku kontroly údajů, ověření formuláře ani obecné chyby, a potvrzení na stránce není; hodnoty polí se rovnají odeslaným hodnotám; v tabulce `bookings` je jen cizí rezervace (1 řádek), žádný řádek s jménem klienta

## TC-05-13: Telefon ve čtyřech podobách projde u „U vás doma“

- **AK:** US-05/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-10 (adresa platná); jedno jedinečné devítimístné číslo bez předvolby, ze kterého test odvodí čtyři zápisy: `NNNNNNNNN`, `NNN NNN NNN`, `+420NNNNNNNNN`, `+420 NNN NNN NNN`; každý zápis jeden běh téhož testu s vlastním jedinečným jménem klienta, mezi běhy se rezervace uklidí (limit dvou budoucích rezervací na telefon). Doplňuje TC-05-07 až TC-05-09, které zkoušejí totéž u „U nás“.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Vybere první nabízený čas, vyplní jméno, jednu z podob telefonu a platnou adresu a odešle formulář.
  3. Test počká na výsledek odeslání a načte rezervaci z databáze.
  4. Test rezervaci uklidí a zopakuje kroky 1 až 3 s další podobou telefonu.
- **Očekávaný výsledek:** Ve všech čtyřech bězích formulář telefon přijme a rezervace se uloží (AK5). Uložený telefon je v jednotném tvaru `NNN NNN NNN` (F-6/AK2).
- **Důkaz:** v každém běhu řádek v tabulce `bookings` s tímto jménem (počet = 1), `status = 'pending'`, `customer_phone` ve tvaru `NNN NNN NNN`

## TC-05-14: Telefon s předvolbou 00420, s +421, s nulou na začátku nebo s písmeny neprojde

- **AK:** US-05/AK6
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-10 (místo „U vás doma“, ostatní pole platná); čtyři neplatné telefony: `00420777123456`, `+421777123456`, `077123456`, `777abc456`; platný protějšek je jedinečný telefon ve tvaru `NNN NNN NNN` pro poslední krok. Pole telefonu v prohlížeči nemá vlastní omezení formátu, takže zásah do formuláře není potřeba.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Vybere první nabízený čas a vyplní jméno, platnou adresu a první neplatný telefon.
  3. Klikne na „Odeslat rezervaci“ a počká na výsledek odeslání.
  4. Test ověří hlášku o chybě a že potvrzení na stránce není.
  5. Klient přepíše telefon další neplatnou hodnotou a zopakuje kroky 3 a 4 pro každou ze čtyř hodnot.
  6. Klient přepíše telefon platnou hodnotou a odešle formulář.
  7. Test se podívá do databáze na rezervace podle jedinečného jména klienta.
- **Očekávaný výsledek:** Každá ze čtyř neplatných hodnot odeslání zastaví hláškou o chybě (AK6). Po opravě na platný telefon se rezervace uloží, takže ostatní pole byla platná a příčinou odmítnutí byl telefon.
- **Důkaz:** po každé neplatné hodnotě prvek s rolí `alert` viditelný a potvrzení na stránce není; po posledním kroku v tabulce `bookings` právě 1 řádek s tímto jménem, jeho `customer_phone` je platná hodnota (žádná z neplatných)

## TC-05-15: Telefon s 8 a s 10 číslicemi neprojde

- **AK:** US-05/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-14; neplatné telefony `77712345` (8 číslic) a `7771234567` (10 číslic); protějšek je platné devítimístné číslo.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Vybere první nabízený čas a vyplní jméno, platnou adresu a telefon `77712345`.
  3. Klikne na „Odeslat rezervaci“, počká na výsledek odeslání a ověří hlášku o chybě.
  4. Klient přepíše telefon na `7771234567` a zopakuje krok 3.
  5. Klient přepíše telefon na platné devítimístné číslo a odešle formulář.
  6. Test se podívá do databáze na rezervace podle jedinečného jména klienta.
- **Očekávaný výsledek:** 8 i 10 číslic odeslání zastaví (AK6); 9 číslic projde, takže hranice je přesně devět.
- **Důkaz:** po obou neplatných hodnotách prvek s rolí `alert` viditelný a potvrzení na stránce není; v tabulce `bookings` po posledním kroku právě 1 řádek s tímto jménem

## TC-05-16: Hláška o neplatném telefonu obsahuje kontaktní telefon majitelky

- **AK:** US-05/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-10; test si před během uloží původní kontaktní telefon z tabulky `contact` (řádek `id = 1`), nastaví vlastní platnou hodnotu z `data/` odlišnou od výchozí z migrace (např. `+420 602 111 222`) a po testu původní vrátí, i při pádu (jako TC-05-06). Telefon klienta `777abc456`.
- **Kroky:**
  1. Test zapíše vlastní kontaktní telefon do tabulky `contact`.
  2. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  3. Vybere první nabízený čas a vyplní jméno, telefon `777abc456` a platnou adresu.
  4. Klikne na „Odeslat rezervaci“ a počká na výsledek odeslání.
  5. Test přečte hlášku o chybě.
  6. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
- **Očekávaný výsledek:** Hláška o chybě obsahuje kontaktní telefon majitelky z jejího nastavení, tedy hodnotu, kterou test zapsal (AK7). Výchozí telefon z migrace se v hlášce neukáže. Rezervace se neuloží.
- **Důkaz:** v prvku s rolí `alert` odkaz s textem rovným hodnotě z tabulky `contact` (dotaz na `contact.phone` v testu), jehož cíl odpovídá tomuto telefonu bez mezer; text odkazu se nerovná výchozímu telefonu z migrace; v tabulce `bookings` není řádek s tímto jménem

## TC-05-17: Prázdná adresa, adresa jen z mezer a adresa o 3 znacích u „U vás doma“ neprojdou

- **AK:** US-05/AK8
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-10; ostatní pole platná, telefon ve správném tvaru. Adresy: prázdná, 6 mezer, `abc`. Zásah do formuláře podle Společných zásad (jinak by prázdnou adresu zastavil prohlížeč). Platný protějšek je adresa o 5 a více znacích.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test vypne kontrolu formuláře v prohlížeči.
  3. Klient vybere první nabízený čas a vyplní jméno, telefon a poznámku; adresu nechá prázdnou.
  4. Klikne na „Odeslat rezervaci“, test zachytí odeslaný požadavek a počká na výsledek odeslání.
  5. Klient zadá adresu z 6 mezer a zopakuje krok 4.
  6. Klient zadá adresu `abc` a zopakuje krok 4.
  7. Klient zadá platnou adresu a odešle formulář.
  8. Test se podívá do databáze na rezervace podle jedinečného jména klienta.
- **Očekávaný výsledek:** Prázdná adresa, adresa jen z mezer i adresa kratší než 5 znaků odeslání zastaví (AK8). Platná adresa projde, takže ostatní pole byla v pořádku.
- **Důkaz:** u každé ze tří neplatných adres je zachycený požadavek s polem `address` s touto hodnotou, prvek s rolí `alert` je viditelný a potvrzení na stránce není; v tabulce `bookings` po posledním kroku právě 1 řádek s tímto jménem a `customer_address` = platná adresa

## TC-05-18: Adresa o 4 znacích neprojde, o 5 znacích projde

- **AK:** US-05/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-17; adresa o 4 znacích a adresa o 5 znacích z `data/` (např. `Dub1` a `Dub 1`), bez mezer na okrajích.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test vypne kontrolu formuláře v prohlížeči.
  3. Klient vybere první nabízený čas a vyplní jméno, telefon a adresu o 4 znacích.
  4. Klikne na „Odeslat rezervaci“, test zachytí odeslaný požadavek a počká na výsledek odeslání.
  5. Klient přepíše adresu na 5 znaků a odešle formulář.
  6. Test se podívá do databáze na rezervace podle jedinečného jména klienta.
- **Očekávaný výsledek:** Adresa o 4 znacích odeslání zastaví, o 5 znacích projde (AK9).
- **Důkaz:** po 4 znacích zachycený požadavek s polem `address` o délce 4, prvek s rolí `alert` viditelný a potvrzení není; v tabulce `bookings` právě 1 řádek s tímto jménem, `customer_address` = adresa o 5 znacích (délka uloženého textu 5)

## TC-05-19: Adresa o 200 znacích projde, o 201 znacích neprojde

- **AK:** US-05/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-17; adresa o 200 znacích a adresa o 201 znacích z `data/` (jeden opakovaný znak, bez mezer na okrajích). Pořadí je obrácené než u TC-05-18, aby se rezervace, která projde, uložila jen jednou: nejdřív 201, pak 200.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test vypne kontrolu formuláře v prohlížeči a odstraní omezení délky.
  3. Klient vybere první nabízený čas a vyplní jméno, telefon a adresu o 201 znacích.
  4. Klikne na „Odeslat rezervaci“, test zachytí odeslaný požadavek a počká na výsledek odeslání.
  5. Klient přepíše adresu na 200 znaků a odešle formulář.
  6. Test se podívá do databáze na rezervace podle jedinečného jména klienta.
- **Očekávaný výsledek:** Adresa o 201 znacích odeslání zastaví, o 200 znacích projde (AK10).
- **Důkaz:** po 201 znacích zachycený požadavek s polem `address` o délce 201, prvek s rolí `alert` viditelný a potvrzení není; v tabulce `bookings` právě 1 řádek s tímto jménem, `customer_address` má 200 znaků a rovná se odeslané adrese

## TC-05-20: Prázdné jméno a prázdná adresa zastaví formulář už v prohlížeči

- **AK:** US-05/AK8, US-05/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-10; bez zásahu do formuláře (takhle to vidí skutečný klient).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test začne počítat požadavky odeslání formuláře (serverová akce).
  3. Klient vybere první nabízený čas, vyplní telefon, adresu a poznámku, jméno nechá prázdné, klikne na „Odeslat rezervaci“.
  4. Test přečte stav pole jména a počet požadavků.
  5. Klient vyplní jméno, adresu vymaže, klikne na „Odeslat rezervaci“.
  6. Test přečte stav pole adresy a počet požadavků.
  7. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
  8. Kontrola počítadla: klient vyplní i adresu a odešle formulář; test počká na výsledek odeslání.
- **Očekávaný výsledek:** Prázdné jméno ani prázdná adresa se neodešlou (AK12, AK8). Klient u pole vidí, že chybí. Na server nic nedorazí. Platné odeslání v posledním kroku se započítá, takže nuly předtím nejsou chybou počítadla.
- **Důkaz:** pole jména (a potom adresy) je podle prohlížeče neplatné (chybí hodnota, pseudotřída `:invalid`); počet požadavků odeslání i událostí `submit` je 0 po obou pokusech; potvrzení na stránce není; v tabulce `bookings` není řádek s tímto jménem po krocích 3 a 5; po kroku 8 je počet požadavků odeslání 1, počet událostí `submit` 1 a v tabulce `bookings` právě 1 řádek s tímto jménem

## TC-05-21: Prázdné jméno a jméno o 101 znacích neprojdou

- **AK:** US-05/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-10; ostatní pole platná. Jméno prázdné a jméno o 101 znacích z `data/` (jedinečný začátek doplněný stejným znakem, bez mezer na okrajích). Zásah do formuláře podle Společných zásad. Platný protějšek je jméno o 100 znacích.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test vypne kontrolu formuláře v prohlížeči a odstraní omezení délky.
  3. Klient vybere první nabízený čas, vyplní telefon, adresu a poznámku; jméno nechá prázdné.
  4. Klikne na „Odeslat rezervaci“, test zachytí odeslaný požadavek a počká na výsledek odeslání.
  5. Klient zadá jméno o 101 znacích a zopakuje krok 4.
  6. Klient zadá jméno o 100 znacích a odešle formulář.
  7. Test se podívá do databáze na rezervace podle jména o 100 znacích a podle jména o 101 znacích.
- **Očekávaný výsledek:** Prázdné jméno i jméno o 101 znacích odeslání zastaví (AK12). Jméno o 100 znacích projde, takže ostatní pole byla v pořádku.
- **Důkaz:** u obou odmítnutých hodnot zachycený požadavek s polem `name` o zkoušené délce (0, 101), prvek s rolí `alert` viditelný a potvrzení není; po každém odmítnutí v tabulce `bookings` žádný řádek s jedinečným telefonem tohoto běhu (tím se pozná i uložené prázdné jméno); na konci právě 1 řádek s tímto telefonem, se jménem o 100 znacích

## TC-05-22: Jméno o 1 a o 100 znacích projde

- **AK:** US-05/AK12
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-10; ostatní pole platná; jméno o 1 znaku (jednoznakové jméno není jedinečné, proto test rezervaci najde a uklidí podle jedinečného telefonu, ne podle jména; znak z `data/`, např. `Ž`) a jméno o 100 znacích (jedinečný začátek doplněný stejným znakem). Každá hodnota jeden běh, mezi běhy úklid rezervace.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první nabízený čas a vyplní jméno o 1 znaku, jedinečný telefon, platnou adresu.
  3. Odešle formulář a počká na výsledek odeslání.
  4. Test se podívá do databáze na rezervaci podle jedinečného telefonu.
  5. Test rezervaci uklidí a zopakuje kroky 1 až 4 se jménem o 100 znacích.
- **Očekávaný výsledek:** Jméno o 1 znaku i o 100 znacích projde a uloží se celé (AK12).
- **Důkaz:** v obou bězích řádek v tabulce `bookings` (počet = 1), `customer_name` se rovná zadanému jménu a má 1, resp. 100 znaků

## TC-05-23: Poznámka prázdná a o 500 znacích projde, o 501 znacích neprojde

- **AK:** US-05/AK13
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-17; poznámka o 500 a o 501 znacích z `data/` (jeden opakovaný znak, bez mezer na okrajích). Tři běhy téhož testu: prázdná poznámka, 500 znaků, 501 znaků. První dva se uloží (mezi běhy úklid), třetí neprojde. Zásah do formuláře jen u 501 znaků.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první nabízený čas, vyplní jméno, telefon a platnou adresu; poznámku nechá prázdnou, odešle formulář a počká na výsledek.
  3. Test načte rezervaci z databáze a uklidí ji.
  4. Klient zopakuje kroky 1 až 3 s poznámkou o 500 znacích.
  5. Klient otevře novou nabídku, test vypne kontrolu formuláře a odstraní omezení délky; klient vyplní poznámku o 501 znacích, odešle formulář, test zachytí požadavek a počká na výsledek odeslání.
  6. Test se podívá do databáze na rezervaci tohoto běhu.
- **Očekávaný výsledek:** Prázdná poznámka a poznámka o 500 znacích projdou, poznámka o 501 znacích neprojde (AK13).
- **Důkaz:** prázdná poznámka: řádek v tabulce `bookings` s `note is null`; 500 znaků: řádek s `note` o 500 znacích rovnou odeslané poznámce; 501 znaků: zachycený požadavek s polem `note` o 501 znacích, prvek s rolí `alert` viditelný, potvrzení na stránce není, v tabulce `bookings` není řádek s jménem tohoto běhu

## TC-05-24: Úložiště rezervací samo odmítne jméno, adresu a poznámku mimo povolenou délku

- **AK:** US-05/AK14
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** aktivní služba připravená testem; test zapisuje přímo do tabulky `bookings` účtem vlastníka testové databáze (`db`), tedy mimo aplikaci a její kontrolu údajů; každý zápis má všechna ostatní pole platná (stav `pending`, telefon ve tvaru `NNN NNN NNN`, platný čas ve všední den od pozítří, koncový čas o délku služby později, jedinečný `form_token`, místo `client_home`, jedinečné jméno) a navzájem se nepřekrývající časy; všechny zapsané řádky test po sobě smaže.
- **Kroky:**
  1. Test zapíše platnou kontrolní rezervaci a ověří, že zápis projde.
  2. Test zapíše rezervaci se jménem o 100 znacích (projde) a potom o 101 znacích a s prázdným jménem (neprojdou).
  3. Test zapíše rezervaci s adresou o 5 znacích a o 200 znacích (projdou) a potom o 4 znacích a o 201 znacích (neprojdou).
  4. Test zapíše rezervaci s poznámkou o 500 znacích (projde) a potom o 501 znacích a s prázdným řetězcem jako poznámkou (neprojdou).
  5. Test spočítá řádky s jmény z tohoto běhu.
- **Očekávaný výsledek:** Úložiště samo odmítne jméno mimo 1 až 100 znaků, adresu u místa „U vás doma“ mimo 5 až 200 znaků a poznámku mimo 1 až 500 znaků (AK14). Hodnoty na hranici (100, 5, 200, 500 znaků) přijme, takže odmítnutí způsobila jen délka.
- **Důkaz:** každý odmítnutý zápis skončí chybou databáze porušení kontroly (SQLSTATE `23514`, `check_violation`); v tabulce `bookings` jsou po kroku 5 právě řádky, které prošly (kontrolní, jméno o 100, adresa o 5 a o 200, poznámka o 500 znaků), a žádný z odmítnutých

## TC-05-25: Telefon s jiným rozestupem a s mezerami kolem čísla projde

- **AK:** US-05/AK20
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-10 (místo „U vás doma“, platná adresa); jedno jedinečné devítimístné číslo `NNNNNNNNN`, ze kterého test odvodí tři zápisy: `NNN NNNNNN`, `NNNNNN NNN` a ` NNNNNNNNN ` (mezera před a za číslem); každý zápis jeden běh s vlastním jménem klienta, mezi běhy úklid. Chování bez opory ve specifikaci je dané kódem (`app_src/src/modules/bookings/contracts.ts:8`).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Vybere první nabízený čas, vyplní jméno, jednu z podob telefonu a platnou adresu a odešle formulář.
  3. Test počká na výsledek odeslání a načte rezervaci z databáze.
  4. Test rezervaci uklidí a zopakuje kroky 1 až 3 s další podobou telefonu.
- **Očekávaný výsledek:** Ve všech třech bězích formulář telefon přijme a rezervace se uloží (AK20). Uložený telefon je v jednotném tvaru `NNN NNN NNN` bez mezer kolem.
- **Důkaz:** v každém běhu řádek v tabulce `bookings` s tímto jménem (počet = 1), `status = 'pending'`, `customer_phone` ve tvaru `NNN NNN NNN`

## TC-05-26: Jméno jen z mezer neprojde

- **AK:** US-05/AK21
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-10; ostatní pole platná; jméno z 5 mezer. Pole jména má pro prohlížeč jen `required`, a 5 mezer není prázdná hodnota, takže prohlížeč formulář pustí a zásah do formuláře není potřeba. Kód: `app_src/src/modules/bookings/contracts.ts:19`. Platný protějšek je jedinečné jméno.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test začne zachytávat požadavek odeslání formuláře.
  3. Klient vybere první nabízený čas a vyplní jméno z 5 mezer, jedinečný telefon a platnou adresu.
  4. Klikne na „Odeslat rezervaci“, test zachytí odeslaný požadavek a počká na výsledek odeslání.
  5. Klient přepíše jméno na jedinečné jméno a odešle formulář.
  6. Test se podívá do databáze na rezervace podle jedinečného telefonu.
- **Očekávaný výsledek:** Jméno jen z mezer odeslání zastaví (AK21). Po opravě na platné jméno se rezervace uloží.
- **Důkaz:** zachycený požadavek s polem `name` z 5 mezer, prvek s rolí `alert` viditelný a potvrzení na stránce není; v tabulce `bookings` po posledním kroku právě 1 řádek s tímto telefonem a jedinečným jménem

## TC-05-27: Poznámka jen z mezer se uloží jako žádná poznámka

- **AK:** US-05/AK21
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-10; ostatní pole platná; poznámka z 5 mezer. Chování je dané kódem (`app_src/src/modules/bookings/contracts.ts:22`, `app_src/src/modules/bookings/api.ts:266`).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U vás doma (přijedeme za vámi)“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první nabízený čas, vyplní jméno, telefon a platnou adresu a do poznámky napíše 5 mezer.
  3. Klikne na „Odeslat rezervaci“ a počká na výsledek odeslání.
  4. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
- **Očekávaný výsledek:** Rezervace se uloží a poznámka se neuloží (AK21).
- **Důkaz:** řádek v tabulce `bookings` s tímto jménem (počet = 1), `status = 'pending'`, `note is null`
