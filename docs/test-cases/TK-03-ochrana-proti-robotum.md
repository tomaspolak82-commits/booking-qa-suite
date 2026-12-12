# Test casy: Ochrana proti robotům

Story: TK-03

## Rozsah

- TK-03/AK1
- TK-03/AK2
- TK-03/AK3
- TK-03/AK4
- TK-03/AK5
- TK-03/AK6
- TK-03/AK7
- TK-03/AK8
- TK-03/AK9
- TK-03/AK10
- TK-03/AK11
- TK-03/AK12
- TK-03/AK13

## Odloženo

Žádné. Všech 13 kritérií je v Rozsahu. Co dávka `docs/test-cases/US-05-odolnost-odeslani.md` už ověřuje, tady neopakuji. Že se ověření vyřeší samo a formulář ukazuje „Ověřujeme…“, ověřují TC-05-29 až TC-05-31; TC-03-73 se na to nevrací, kontroluje jen to, co tam není: žádná hádanka, obrázek k vybrání ani rámeček. Že se tentýž formulář odeslaný znovu vrátí jako uložená rezervace i s použitým nebo prošlým ověřením, ověřují TC-05-34 a TC-05-35; v nich je i krátká kontrola, že nový formulář s použitým nebo prošlým ověřením se odmítne, ale TC-03-63, TC-03-64, TC-03-66 a TC-03-67 kontrolují odmítnutí důkladně a z jiných stran. Opakované odeslání téhož formuláře i souběžné (TC-05-36, TC-05-37) sem nepatří; tady se zkouší jen různé formuláře se stejným ověřením. Limit rezervací na jeden telefon je ve story US-06; v TC-03-70 se použije jen jako jedna z příčin odmítnutí, která se do limitu adresy nepočítá.

## Otázky pro zadavatele

Žádné.

## TC-03-61: Odeslání bez ověření proti robotům server odmítne

- **AK:** TK-03/AK1
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Připravená služba. Otevřený den od pozítří. Klient s vlastním jménem a telefonem. Všechno ostatní ve formuláři je platné.
- **Kroky:**
  1. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test odeslání zachytí a zastaví, než dojde na server.
  3. Test pošle serveru stejný formulář, ale bez pole s ověřením proti robotům.
  4. Test se podívá do databáze na rezervace s tímto jménem a telefonem.
  5. Test pošle serveru stejný formulář s prázdným polem ověření.
  6. Test se podívá do databáze znovu.
  7. Test pošle serveru stejný formulář s platným ověřením.
  8. Test se podívá do databáze znovu.
- **Očekávaný výsledek:** Server odmítne formulář bez ověření i s prázdným ověřením a rezervace se neuloží. Že chybělo jen ověření, ukáže krok 7: stejný formulář s platným ověřením se uloží.
- **Důkaz:** Odpověď serveru v krocích 3 a 5: odmítnutí kvůli ověření. Databáze: po krocích 4 a 6 žádná rezervace s tímto jménem ani telefonem a žádný nový záznam o uložení z adresy klienta. Po kroku 8 právě jedna rezervace.

## TC-03-62: Pozměněné ověření proti robotům server odmítne

- **AK:** TK-03/AK2
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-03-61.
- **Kroky:**
  1. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test odeslání zachytí a zastaví, než dojde na server.
  3. Test si vyžádá platné ověření.
  4. Test pošle formulář s ověřením, ve kterém změnil podpis.
  5. Test pošle formulář s ověřením, ve kterém změnil výsledek výpočtu.
  6. Test pošle formulář s ověřením, ve kterém změnil zadání výpočtu (snížil jeho obtížnost).
  7. Test se podívá do databáze na rezervace s tímto jménem a telefonem.
  8. Test pošle formulář s původním, nezměněným ověřením.
  9. Test se podívá do databáze znovu.
- **Očekávaný výsledek:** Server odmítne všechna tři pozměněná ověření a rezervace se neuloží. Nezměněné ověření pak formulář uloží, takže důvodem odmítnutí byla vždy jen změna.
- **Důkaz:** Odpověď serveru v krocích 4 až 6: odmítnutí kvůli ověření. Databáze: po kroku 7 žádná rezervace s tímto jménem ani telefonem, po kroku 9 právě jedna.

## TC-03-63: Ověření s prošlou platností server odmítne, ještě platné projde

- **AK:** TK-03/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-03-61. Test řídí čas serveru. Ověření platí 10 minut.
- **Kroky:**
  1. Test nastaví čas serveru na dnešek 10:00.
  2. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  3. Klient vybere první čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test odeslání zachytí a zastaví, než dojde na server.
  4. Test si vyžádá dvě platná ověření, A a B.
  5. Test posune čas serveru na 10:09.
  6. Test pošle formulář s ověřením A.
  7. Test se podívá do databáze na rezervaci s tímto jménem.
  8. Test posune čas serveru na 10:11.
  9. Test pošle druhý formulář (jiný čas, jiný telefon, jiné jméno) s ověřením B a s jiným číslem formuláře.
  10. Test se podívá do databáze na rezervaci s druhým jménem.
  11. Test si vyžádá nové ověření a pošle s ním druhý formulář znovu.
  12. Test se podívá do databáze znovu.
- **Očekávaný výsledek:** Po 9 minutách je ověření ještě platné a rezervace se uloží. Po 11 minutách je prošlé a server ho odmítne. Že důvodem je jen prošlé ověření, ukáže krok 11: stejný formulář s novým ověřením se uloží.
- **Důkaz:** Odpověď serveru v kroku 9: odmítnutí kvůli ověření. Databáze: po kroku 7 právě jedna rezervace s prvním jménem, po kroku 10 žádná s druhým, po kroku 12 právě jedna s druhým.

## TC-03-64: Ověření, které už posloužilo odmítnutému odeslání, nejde použít znovu

- **AK:** TK-03/AK4
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-03-61. Na čas T1 je v databázi uložená rezervace jiného klienta, takže T1 je obsazený. Čas T2 je volný.
- **Kroky:**
  1. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  2. Klient vybere volný čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test odeslání zachytí a zastaví, než dojde na server.
  3. Test si vyžádá dvě platná ověření, A a B.
  4. Test pošle formulář na obsazený čas T1 s ověřením A.
  5. Test pošle formulář na volný čas T2 s ověřením A a s jiným číslem formuláře.
  6. Test se podívá do databáze na rezervace s tímto jménem.
  7. Test pošle formulář na čas T2 s ověřením B.
  8. Test se podívá do databáze znovu.
- **Očekávaný výsledek:** Krok 4 se odmítne, protože čas je obsazený. Tím je ověření A použité, i když se nic neuložilo. Krok 5 se proto odmítne kvůli ověření, ačkoli je čas T2 volný. Krok 7 s novým ověřením uloží rezervaci.
- **Důkaz:** Odpovědi serveru: v kroku 4 odmítnutí kvůli obsazenému času, v kroku 5 odmítnutí kvůli použitému ověření. Databáze: po kroku 6 žádná rezervace s tímto jménem, po kroku 8 právě jedna na čase T2.

## TC-03-65: Dvě odeslání s týmž ověřením najednou uloží jedinou rezervaci

- **AK:** TK-03/AK5
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-03-61. Dva různé formuláře, každý s jiným číslem formuláře, jiným jménem, telefonem a časem. Obě odeslání dostanou stejné ověření. Žádný jiný důvod odmítnutí tedy není.
- **Kroky:**
  1. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test odeslání zachytí a zastaví, než dojde na server.
  3. Test si vyžádá jedno platné ověření.
  4. Test z formuláře připraví dvě odeslání, K1 a K2, obě s tímto ověřením.
  5. Test zablokuje na serveru zápisy rezervací, aby obě odeslání musela čekat.
  6. Test pošle obě odeslání najednou.
  7. Test počká, až na odblokování čekají obě.
  8. Test zápisy odblokuje a přečte obě odpovědi.
  9. Test se podívá do databáze na rezervace s oběma jmény.
- **Očekávaný výsledek:** Uloží se právě jedna rezervace a druhé odeslání se odmítne. Která z nich uspěje, test nepředpokládá.
- **Důkaz:** Odpovědi serveru: jedna ukazuje uloženou rezervaci, druhá odmítnutí kvůli použitému ověření. Databáze: právě jedna rezervace z obou jmen, shodná s odpovědí, která uložení ohlásila.

## TC-03-66: Stejné ověření zapsané jinak server také odmítne

- **AK:** TK-03/AK6
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-03-61. Každé odeslání má vlastní jméno, telefon, čas a číslo formuláře, takže jediný důvod odmítnutí může být použité ověření.
- **Kroky:**
  1. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test odeslání zachytí a zastaví, než dojde na server.
  3. Test si vyžádá jedno platné ověření.
  4. Test pošle formulář s tímto ověřením.
  5. Test pošle další formulář se stejným ověřením, ale pole ve formuláři jsou v jiném pořadí.
  6. Test pošle další formulář se stejným ověřením zapsaným jinak: stejný obsah, jiné pořadí údajů a jiné mezery.
  7. Test pošle další formulář se stejným ověřením zapsaným ještě jinak: jiný způsob kódování textu.
  8. Test se podívá do databáze na rezervace ze všech čtyř formulářů.
- **Očekávaný výsledek:** Uloží se jen první rezervace. Všechna tři další odeslání se odmítnou, i když je ověření zapsané jinak.
- **Důkaz:** Odpovědi serveru v krocích 5 až 7: odmítnutí kvůli použitému ověření. Databáze: právě jedna rezervace ze čtyř jmen, a to z kroku 4.

## TC-03-67: Použité ověření nejde použít pro jiný čas a jiný telefon

- **AK:** TK-03/AK4, TK-03/AK7
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-03-61. Dva různé formuláře: první na čas T1 s telefonem P1, druhý na jiný volný čas T2 s jiným telefonem P2 a jiným číslem formuláře. Druhý formulář se neposílá dvakrát.
- **Kroky:**
  1. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test odeslání zachytí a zastaví, než dojde na server.
  3. Test si vyžádá jedno platné ověření.
  4. Test pošle první formulář (T1, P1) s tímto ověřením.
  5. Test pošle druhý formulář (T2, P2) se stejným ověřením.
  6. Test se podívá do databáze na rezervace s oběma jmény a telefony.
  7. Test si vyžádá nové ověření a pošle s ním druhý formulář znovu.
  8. Test se podívá do databáze znovu.
- **Očekávaný výsledek:** První rezervace se uloží. Druhé odeslání se odmítne, i když čas i telefon jsou jiné. Že důvodem je jen použité ověření, ukáže krok 7: stejný druhý formulář s novým ověřením se uloží.
- **Důkaz:** Odpovědi serveru: krok 4 uložení, krok 5 odmítnutí kvůli použitému ověření, krok 7 uložení. Databáze: po kroku 6 jen rezervace z prvního formuláře a žádná s telefonem P2, po kroku 8 obě.

## TC-03-68: Jedenáctá rezervace z jedné adresy za hodinu se odmítne a ukáže telefon majitelky

- **AK:** TK-03/AK8
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Připravená služba. Otevřený den od pozítří s dost volnými časy. Majitelka má nastavený vlastní kontaktní telefon. Klient má jednu IP adresu pro všechno, co v testu dělá. Jedenáct různých jmen, telefonů a časů. Každé odeslání má vlastní ověření.
- **Kroky:**
  1. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test odeslání zachytí a zastaví, než dojde na server.
  3. Test pošle deset formulářů jeden po druhém, každý s jiným jménem, telefonem, časem a vlastním ověřením.
  4. Test se podívá do databáze na rezervace z deseti jmen a na záznamy o uložení z adresy klienta.
  5. Klient znovu otevře úvodní stránku, vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  6. Klient vybere volný čas, vyplní jedenácté jméno a telefon a klikne na „Odeslat rezervaci“.
  7. Test přečte chybovou hlášku na stránce.
  8. Test se podívá do databáze na rezervaci s jedenáctým jménem a na záznamy o uložení z adresy klienta.
- **Očekávaný výsledek:** Prvních deset rezervací se uloží. Jedenácté odeslání se odmítne a rezervace se neuloží. Klient uvidí hlášku o limitu rezervací z jednoho připojení a v téže hlášce větu „Pokud si nevíte rady, zavolejte nám“ s telefonem majitelky.
- **Důkaz:** Databáze: po kroku 4 deset rezervací a deset záznamů o uložení z adresy klienta, po kroku 8 žádná rezervace s jedenáctým jménem a stále deset záznamů. Pohled klienta: chybová hláška o příliš mnoha rezervacích a odkaz na zavolání, jehož text je telefon majitelky z databáze.

## TC-03-69: Po hodině od první uložené rezervace odeslání z adresy zase projde

- **AK:** TK-03/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-03-68, ale bez majitelčina telefonu. Dvanáct různých jmen, telefonů a časů. Test řídí čas serveru.
- **Kroky:**
  1. Test nastaví čas serveru na dnešek 10:00.
  2. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  3. Klient vybere první čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test odeslání zachytí a zastaví, než dojde na server.
  4. Test pošle první formulář (první rezervace v 10:00).
  5. Test nastaví čas serveru na 10:30.
  6. Test pošle dalších devět formulářů jeden po druhém.
  7. Test nastaví čas serveru na 10:59.
  8. Test pošle jedenáctý formulář.
  9. Test nastaví čas serveru na 11:01.
  10. Test pošle jedenáctý formulář znovu s novým ověřením.
  11. Test pošle dvanáctý formulář.
  12. Test se podívá do databáze na rezervace ze všech dvanácti jmen.
- **Očekávaný výsledek:** V 10:59 je od první rezervace méně než hodina, a proto se jedenácté odeslání odmítne. V 11:01 je první rezervace starší než hodina a už se nepočítá, takže jedenácté odeslání projde. Dvanácté odeslání se pak zase odmítne, protože v poslední hodině je uloženo deset rezervací.
- **Důkaz:** Odpovědi serveru: krok 8 odmítnutí kvůli limitu, krok 10 uložení, krok 11 odmítnutí kvůli limitu. Databáze: v kroku 12 jedenáct uložených rezervací (deset z kroků 4 a 6, jedenáctá z kroku 10). Rezervace s jménem z kroku 11 tam není. Odmítnutý pokus z kroku 8 nezanechal nic, jedenácté jméno je v databázi jednou.

## TC-03-70: Odmítnutá odeslání se do limitu adresy nepočítají

- **AK:** TK-03/AK10
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-03-68, ale bez majitelčina telefonu. Devět uložených rezervací z jedné adresy, mezi nimi dvě se stejným telefonem P (na telefon jsou povolené nejvýš dvě budoucí rezervace). Každé odeslání má vlastní ověření.
- **Kroky:**
  1. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test odeslání zachytí a zastaví, než dojde na server.
  3. Test pošle devět formulářů jeden po druhém, každý s vlastním časem a ověřením. Dva z nich mají telefon P, ostatní každý jiný.
  4. Test pošle formulář na čas, který už je obsazený.
  5. Test pošle formulář s telefonem P na volný čas.
  6. Test pošle formulář s chybným telefonem (3 číslice).
  7. Test se podívá do databáze na rezervace a na záznamy o uložení z adresy klienta.
  8. Test pošle desátý platný formulář na volný čas s novým telefonem.
  9. Test se podívá do databáze znovu.
- **Očekávaný výsledek:** Obsazený čas, telefon nad limitem i chybný telefon se odmítnou a do limitu adresy se nepočítají. Desáté platné odeslání proto projde.
- **Důkaz:** Odpovědi serveru: kroky 4 až 6 tři různá odmítnutí (obsazený čas, limit na telefon, chybný telefon), krok 8 uložení. Databáze: po kroku 7 devět rezervací a devět záznamů o uložení, po kroku 9 deset rezervací a deset záznamů.

## TC-03-71: Patnáct platných odeslání z jedné adresy najednou uloží nejvýš deset rezervací

- **AK:** TK-03/AK11
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-03-68, ale bez majitelčina telefonu. Patnáct různých jmen, telefonů a časů, které se nepřekrývají. Každé odeslání má vlastní ověření. Všech patnáct je platných, jediný důvod odmítnutí tedy může být limit adresy.
- **Kroky:**
  1. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test odeslání zachytí a zastaví, než dojde na server.
  3. Test si vyžádá patnáct platných ověření a připraví patnáct odeslání.
  4. Test zablokuje na serveru zápisy rezervací, aby odeslání musela čekat.
  5. Test pošle všech patnáct odeslání najednou.
  6. Test počká, až na odblokování čekají aspoň dvě.
  7. Test zápisy odblokuje a přečte všech patnáct odpovědí.
  8. Test se podívá do databáze na rezervace z patnácti jmen a na záznamy o uložení z adresy klienta.
- **Očekávaný výsledek:** Uloží se nejvýš deset rezervací. Protože je všech patnáct platných, uloží se právě deset a zbylých pět se odmítne kvůli limitu adresy. Které z nich uspějí, test nepředpokládá.
- **Důkaz:** Odpovědi serveru: deset ukazuje uloženou rezervaci, pět odmítnutí kvůli limitu. Databáze: právě deset rezervací z patnácti jmen, shodných s odpověďmi o uložení, a deset záznamů o uložení z adresy klienta.

## TC-03-72: Z jiné adresy odeslání projde, i když ta první je na limitu

- **AK:** TK-03/AK12
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako TC-03-68, ale bez majitelčina telefonu. Dvanáct různých jmen, telefonů a časů. Adresa A je adresa klienta, adresa B je jiná.
- **Kroky:**
  1. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  2. Klient vybere první čas, vyplní jméno a telefon a klikne na „Odeslat rezervaci“. Test odeslání zachytí a zastaví, než dojde na server.
  3. Test pošle z adresy A deset formulářů jeden po druhém, každý s vlastním jménem, telefonem, časem a ověřením.
  4. Test pošle z adresy A jedenáctý formulář.
  5. Test pošle z adresy B dvanáctý formulář (jiné jméno, telefon a čas, nové ověření).
  6. Test se podívá do databáze na rezervace ze všech dvanácti jmen a na záznamy o uložení z obou adres.
- **Očekávaný výsledek:** Jedenácté odeslání z adresy A se odmítne (kontrola, že limit platí). Dvanácté odeslání z adresy B projde a rezervace se uloží.
- **Důkaz:** Odpovědi serveru: krok 4 odmítnutí kvůli limitu, krok 5 uložení. Databáze: jedenáct uložených rezervací (deset z adresy A, jedna z adresy B), žádná z kroku 4. Záznamy o uložení: deset pro adresu A, jeden pro adresu B.

## TC-03-73: Klient při rezervaci nevidí žádnou hádanku ani „nejsem robot“ a nic nevybírá z obrázků

- **AK:** TK-03/AK13
- **Typ:** pozitivní
- **Vrstva:** E2E, ruční
- **Předpoklady:** Připravená služba. Otevřený den od pozítří.
- **Kroky:**
  1. Klient na úvodní stránce vybere místo „U nás“, službu a den a klikne na „Zobrazit volné časy“.
  2. Test projde formulář rezervace a vypíše všechno, co klient může kliknout nebo vyplnit.
  3. Test zkontroluje, že uvnitř formuláře rezervace není žádný obrázek, rámeček s cizím obsahem ani zaškrtávací pole a že na stránce není žádný obrázek, který by šel kliknout nebo vybrat. Fotografie služby a obrázek v záhlaví do kontroly nepatří.
  4. Test klikne na „Odeslat rezervaci“, odpověď serveru zadrží a znovu vypíše prvky formuláře a stránky. Přibyla jen věta „Ověřujeme…“, žádná hádanka, obrázek ani pole k zaškrtnutí.
  5. Člověk (ruční kontrola) se na formulář podívá, vyplní ho a odešle jedním kliknutím.
- **Očekávaný výsledek:** Ve formuláři je jen výběr času, jméno, telefon, poznámka a tlačítko „Odeslat rezervaci“. Žádná hádanka, žádné obrázky k vybrání a žádné pole „nejsem robot“. Ani během ověření se neobjeví nic, co by klient musel řešit. Člověk při ruční kontrole žádnou takovou věc nepotkal a rezervaci odeslal jedním kliknutím.
- **Důkaz:** Seznam prvků formuláře a stránky z kroků 2 až 4. Zápis ruční kontroly: co člověk viděl a že neměl nic navíc řešit.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Odkud se bere formulář.** Všechny test casy kromě TC-03-73 potřebují šablonu požadavku. Vznikne tak, jak popisují Společné zásady v `docs/test-cases/US-05-odolnost-odeslani.md` („Zachycený požadavek a jeho opakování“): odeslání v prohlížeči se zachytí a zruší (`page.route` s `abort`), takže se nic neuloží a řešení z widgetu zůstane nespotřebované. Kopie se vyrábí v `support/replay.ts` (`CapturedSubmission`), čerstvá řešení v `support/altcha.ts` (`solvedAltcha`). Tvar odpovědi se zkouší jen podřetězci (`savedMarkers`, `refusedMarkers`); před prvním tvrzením test ověří na první odpovědi „uloženo“, že nese `"status":"saved"` a čtyři hodnoty shrnutí, jinak `BLOKOVÁNO`. Odpověď s jiným kódem chyby, než test case uvádí, je pád testu.
- **Co chybí v `support/`.** `CapturedSubmission` umí jen nahradit hodnotu pole a poslat kopii s adresou z `of()`. Pro tuto dávku přibude: odebrání pole (TC-03-61), změna pořadí polí v těle (TC-03-66), poslání s jinou adresou v `x-forwarded-for` (TC-03-72). K `solvedAltcha` přibude rozbalení řešení (base64 → JSON `{ challenge, solution }`) a jeho zpětné složení, aby šlo řešení pozměnit (TC-03-62, TC-03-66). Žádná nová knihovna se nepřidává: `altcha` se čte z `app_src/node_modules` jako dosud (`docs/decisions.md`, ALTCHA v testech). Změny `support/` jsou práce buildera, ne soudců.
- **Jak server rozhoduje (kód, `app_src/src/modules/bookings/api.ts:160-190`, `modules/protection/api.ts`).** Pořadí: (1) tvar údajů (chyby `INVALID_*` přijdou jako první a ověření nespotřebují); (2) podpis, platnost a výpočet ověření, bez databáze (`checkSolution`); (3) zámek zápisů; (4) stejné číslo formuláře už uložené → vrátí se uložená rezervace a ověření se nekontroluje (US-05/AK17); (5) `admitSubmission`: znovu platnost, spotřeba ověření (`markUsed`, klíč je `nonce` výzvy), pak limit adresy; (6) služba, čas, limit na telefon. Důsledky pro testy: každá kopie, která zkouší ověření, musí mít nové číslo formuláře (jinak je to opakování téhož formuláře); každé odeslání, které se dostane do kroku 5, ověření spotřebuje, i když ho pozdější kontrola odmítne (spec R-18/AK3: „každé nové odeslání potřebuje nový výpočet“); limit adresy se kontroluje až po spotřebě ověření.
- **Kódy odmítnutí.** Špatné, chybějící nebo prošlé ověření: `BOT_CHECK_FAILED` (`app_src/src/texts/cs.ts:435`). Už použité: `BOT_CHECK_USED` (436). Limit adresy: `IP_LIMIT` (437). Dále `SLOT_TAKEN`, `PHONE_LIMIT`, `INVALID_PHONE`. Texty hlášek brát z `data/` (zdroj `cs.ts`, štítek `kód`: specifikace znění nepředepisuje).
- **Data.** Služba „U nás“ s délkou 30 minut a pauzou u nás 0 (`useRules`), den D = první otevřený den od pozítří (`firstOpenDayFromDayAfterTomorrow`) s pracovní dobou 08:00 až 20:00 (`setWeekday`), tedy 24 začátků po 30 minutách, které se nepřekrývají. Před zápisem `requireEmptyDays`. Každé odeslání má vlastní jméno (`newClient`, registrace `testBookings.track` před odesláním) a jedinečný telefon (`uniquePhone`). Limit na telefon je ve výchozím stavu 2 (`app_src/migrations/0011_phase5-phone-limit.sql`); test ho čte z tabulky `booking_rules` a při jiné hodnotě je `BLOKOVÁNO`. Časy se přidělují od 08:00 po 30 minutách.
- **Adresa klienta.** Fixtura `extraHTTPHeaders` dává každému testu vlastní `x-forwarded-for`; kopie z Node posílají tutéž (`CapturedSubmission.of`). Server bere první hodnotu (`app_src/src/app/request-guard.ts:22-25`). Druhá adresa pro TC-03-72: `secondClientAddress()` (`support/second-client.ts`).
- **Řízení času.** Jen TC-03-63 a TC-03-69. Hodiny serveru se nastavují absolutně (`serverClock.set(instant)`, čas pak běží dál; fixtura po testu vrátí skutečný čas). Čas se píše v pražském čase (`pragueInstant`). Každé ověření se vyžádá až po nastavení hodin, od kterých se má měřit jeho platnost, protože hodiny působí i na ověření (výzva má `expiresAt` v sekundách, 10 minut od vydání, `domain/rules.ts:5`). Okno limitu adresy je 60 minut od času uložení a řádek starší než okno se nepočítá (`db/repository.ts:18-24`, `gt(savedAt, since)`). Přesná hranice 10:00 u platnosti ověření a 60:00 u okna limitu se vědomě nezkouší, protože ji AK ani specifikace neurčují (`domain/rules.ts:15`, `db/repository.ts:22`); zkouší se 9 a 11 minut, 59 a 61 minut.
- **Souběh (TC-03-65, TC-03-71).** Postup z `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md`, Společné zásady („Vynucení překryvu“, „Důkaz souběhu“, „Limit čekání“, „Úklid při pádu“): test si vezme zámek `pg_advisory_xact_lock(4210001)`, odešle kopie najednou, počká v `pg_locks` na aspoň dvě čekající žádosti (limit 5 s) a zámek uvolní. Aplikace má jen dvě spojení do databáze, takže zbylé požadavky čekají na spojení; souběh je doložen pro dvě transakce, ostatní se řadí za ně. Pořadí vyřízení se nepředpokládá. Všechna řešení se spočítají před odesláním.
- **Úklid a ověřování.** Tabulky `booking_submissions` a `altcha_used_challenges` se po jiných testech neuklízejí; test hledá jen své řádky: záznamy o uložení podle adresy testu (`client_key`), použitá ověření podle `nonce` z rozbalených výzev, auditní řádky podle `entity_id` uložených rezervací. Počty se porovnávají jako rozdíl proti stavu těsně před krokem, ne jako absolutní hodnota. Své řádky test po sobě smaže jako vlastník, jak to dělá TK-04. Rezervace uklidí fixtura `testBookings`.
- **Uložení dokazuje databáze** (tabulka `bookings` podle jedinečných jmen), ne odpověď serveru.

### TC-03-61

- Pole `altcha` se v těle kopie odebere (nová funkce `support/`); pole s prázdnou hodnotou se vyrobí `withFields({ altcha: '' })`. Obojí vede k `BOT_CHECK_FAILED` (`modules/protection/api.ts:40-56`: chybějící hodnota i prázdný řetězec dekódování odmítne).
- Číslo formuláře šablony se nikdy neuložilo, takže ho lze ve všech třech pokusech použít (jinak by se vrátila uložená rezervace). Krok 7 uloží rezervaci s původním číslem formuláře.
- Důkaz „nový záznam o uložení z adresy klienta nepřibyl“: počet řádků `booking_submissions` s adresou testu se před a po nezměnil.

### TC-03-62

- Řešení je base64 JSON `{ challenge: { parameters, signature }, solution: { counter, derivedKey } }` (`modules/protection/contracts.ts`). Tři pozměnění, každé jen jedna věc: (a) poslední znak `signature` změnit na jiný hex znak; (b) `solution.counter` zvýšit o 1 (zůstane platný tvar, výpočet nesouhlasí; knihovna klíč přepočítá a porovná, `altcha/dist/lib` `verifySolution`, ověřeno v dokumentaci přes Context7: kontroluje podpis, platnost a že odvozený klíč odpovídá řešení); (c) `parameters.cost` snížit (např. na 1): podpis kryje všechny parametry, takže nesouhlasí. Všechna tři dávají `BOT_CHECK_FAILED`.
- Pozměněné řešení se nespotřebuje (kontrola podpisu běží před spotřebou), proto krok 8 s původním řešením projde. Kdyby neprošlo, je to nález, ne chyba testu.

### TC-03-63

- Čas: krok 1 nastaví 10:00 dnešního pražského dne, krok 5 10:09, krok 8 10:11. Ověření A a B se vyžádají po kroku 1 (platí do 10:10, výzva má `expiresAt` zaokrouhlené dolů na sekundy). Krok 9 musí odmítnout `BOT_CHECK_FAILED`. Prošlost kontroluje knihovna, aplikace (`expiryAcceptable`) i znovu pod zámkem (`protection/api.ts:76`); test nerozlišuje, která z nich zasáhla.
- Den D se spočítá ze skutečného dneška před nastavením hodin. Hodiny na 10:00 až 10:11 neovlivní uzávěrku dne D.
- Doplňuje TC-05-35 (tam je prošlé ověření jen kontrola příčiny); tady jsou obě strany hranice (9 min projde, 11 min ne).

### TC-03-64

- Cizí rezervace na čas T1: `testBookings.insertOccupying` (jedinečné jméno a telefon). Krok 4 dá `SLOT_TAKEN`, krok 5 `BOT_CHECK_USED`.
- Opírá se o to, že `markUsed` běží dřív než kontrola času (`modules/bookings/api.ts:180-189`) a transakce odmítnuté odeslání potvrdí (`protection/api.ts:69-72`), a o spec R-18/AK3.
- Základní případ „ověření použité pro uloženou rezervaci“ je v TC-05-34 (krok 6); kryje ho i TC-03-67 (AK4 i AK7), protože `markUsed` v `admitSubmission` (`modules/bookings/api.ts:180`) běží před kontrolou času.

### TC-03-65

- K1 a K2 mají různý čas a telefon, aby je nemohlo odmítnout nic jiného než použité ověření. Odpověď druhého: `BOT_CHECK_USED`. Není to TC-05-37 (tam je stejné číslo formuláře a různá ověření).
- Pro obě kopie se zkontroluje, že mají stejnou hodnotu pole `altcha` a různé `formToken`.

### TC-03-66

- Čtyři odeslání: původní tvar (uloženo), a tři varianty téhož ověření: (a) pole `altcha` v těle jako první pole (změna pořadí, nová funkce `support/`); (b) JSON znovu zapsaný s obrácenými klíči a s odsazením, base64 jako dřív; (c) base64 s abecedou bezpečnou pro adresu (`-` a `_`) a bez zarovnávacích `=`. Aplikace dekóduje `Buffer.from(payload, 'base64')`, který tyto zápisy přijímá (z kódu `protection/api.ts:40-47`; dokumentace Node o URL-safe abecedě neověřena přes Context7, ověří první běh).
- Před odesláním test rozbalí každou variantu stejně jako server a ověří, že je to týž objekt jako původní řešení. Každá varianta má vlastní číslo formuláře, čas a telefon. Očekává se `BOT_CHECK_USED` (ne `BOT_CHECK_FAILED`; to by znamenalo, že varianta se nerozbalila a test nic nedokazuje, takže pád s jasnou zprávou).
- Použité ověření pozná server podle `nonce` výzvy (`protection/api.ts:65`, `db/repository.ts:9-16`), ne podle zápisu.

### TC-03-67

- Druhý formulář (T2, P2) má jiné číslo formuláře a jiné jméno. Krok 5 dá `BOT_CHECK_USED`. Krok 7 používá tutéž kopii s novým ověřením a ověřuje, že čas T2 a telefon P2 jsou volné a platné.
- AK výslovně vylučuje opakování téhož formuláře (stejné číslo formuláře), to se tu nedělá.

### TC-03-68

- Deset odeslání jde po jednom (`await`), ne souběžně. Jedenácté jde z prohlížeče (widget vyřeší ověření sám) ve stejném kontextu, tedy se stejnou adresou. Čas jedenáctého se vybere z nabídky po kroku 5, jako první z nabízených (časů deseti uložených v ní už není). Telefony dodá `uniquePhone`, časy pevný seznam od 08:00 po 30 minutách.
- Majitelčin telefon: fixtura `testContact` zapíše vlastní hodnotu z `data/`, odlišnou od výchozí z migrace, a po testu ji vrátí. Hláška je prvek s rolí `alert` s textem `texts.errors.IP_LIMIT` (`cs.ts:437`) a s větou `errorContact` („Pokud si nevíte rady, zavolejte nám“, `cs.ts:40`) a odkazem, jehož text je telefon z tabulky `contact` a cíl `tel:` s telefonem bez mezer (`booking-form.tsx:21,61-65`). Telefon není v odpovědi serveru, jen ve stránce (proto vrstva E2E).
- Hranice: deset uložených projde (limit je „nejvýš 10“, `domain/rules.ts:8-20`: `savedInWindow >= 10` odmítne), jedenáctá ne.
- Důkaz o záznamech o uložení: počet řádků `booking_submissions` s adresou testu (deset před jedenáctým odesláním i po něm).

### TC-03-69

- Časová osa (pražský čas dnešního dne): 10:00 první odeslání, 10:30 dalších devět, 10:59 jedenácté (`IP_LIMIT`), 11:01 jedenácté s novým ověřením (uloženo), 11:01 dvanácté (`IP_LIMIT`). Ověření se vždy vyžádá až po nastavení příslušného času (viz Společné, Řízení času). Šablona se zachytí v kroku 3, tedy už při hodinách nastavených v kroku 1.
- Doplňující důkaz, že hodiny opravdu zafungovaly: `saved_at` řádků `booking_submissions` adresy testu je u prvního 10:00 a u dalších devíti 10:30 (v rámci vteřin a minut, které uběhly), a po kroku 10 už řádek z 10:00 v tabulce není (`forgetOld`, `protection/api.ts:84-87`).
- Dvanáctá se odmítne, protože v poslední hodině je uloženo deset (devět z 10:30 a jedenáctá z 11:01); to platí podle R-18/AK3.

### TC-03-70

- Příprava: 9 rezervací, z toho dvě s telefonem P (limit 2 budoucí rezervace na telefon). Krok 4: kopie s časem jedné z uložených (`SLOT_TAKEN`). Krok 5: kopie s telefonem P na volný čas (`PHONE_LIMIT`). Krok 6: kopie s telefonem `123` (`INVALID_PHONE`; odmítne se ještě před spotřebou ověření). Každá kopie má nové číslo formuláře a čerstvé ověření.
- Po krocích 4 až 6: v databázi stále 9 rezervací a 9 řádků `booking_submissions` pro adresu testu. Krok 8 uloží desátou (nový telefon, volný čas).
- Zdroj pravidla: odmítnutá odeslání se nezapisují (`recordSubmission` jen po uložení, `modules/bookings/api.ts:198-201`), počítají se jen uložené (`countSavedSince`).

### TC-03-71

- Patnáct kopií, každá s vlastním jménem, telefonem, časem (nepřekrývající se), číslem formuláře a ověřením. Postup souběhu podle Společných. Odpovědi: deset `saved` (shrnutí odpovídá vlastnímu požadavku), pět `error` s `IP_LIMIT`; jiný kód je pád. Tvrdí se „nejvýš 10“ (AK) a jako zpřesnění „právě 10“, protože všech 15 je platných.
- Při 15 požadavcích a dvou spojeních čekají na zámku nejvýš dvě transakce a ostatní na spojení (limit čekání 10 s); souběh je tedy doložený pro dvě z nich, jak je popsáno v TK-04 (TC-04-69).
- Databáze: deset řádků z patnácti jmen, jejichž jména a telefony se shodují s odpověďmi `saved`; deset řádků `booking_submissions` pro adresu testu.

### TC-03-72

- Krok 4: jedenáctá kopie z adresy A (`IP_LIMIT`). Krok 5: dvanáctá kopie s adresou B (`secondClientAddress()`, nová funkce `support/` pro poslání s jinou adresou), novým číslem formuláře, jménem, telefonem, časem a čerstvým ověřením. Rezervace z kroku 5 se uloží.
- Záznamy o uložení: deset řádků `booking_submissions` pro A, jeden pro B; po testu se oba smažou.

### TC-03-73

- E2E: ve formuláři `getByRole('form', { name: … })` (`booking-form.tsx:60`) výčet interaktivních prvků a vstupů: přepínače času, jméno, telefon, poznámka, tlačítko „Odeslat rezervaci“ (u místa „U vás doma“ i adresa; tady se zkouší „U nás“). Uvnitř formuláře žádný `img`, `svg`, `canvas`, `iframe`, žádné zaškrtávací pole ani vstup, který není ve výčtu. Na stránce mimo formulář jsou obrázky legitimně (záhlaví `page.tsx:15`, fotografie služby `booking-section.tsx:39`); nesmí mezi nimi být nic klikatelného ani vybíratelného. Krok 4 (po kliknutí, se zadrženou odpovědí jako TC-05-30) výčet zopakuje. Doplňuje TC-05-29 (ta zkoumá jen zaškrtávací pole a odeslání jedním kliknutím), s ním se neopakuje.
- Widget je prvek `altcha-widget` s `display="invisible"` (`altcha-widget.tsx:25`); co přesně vykreslí ve stránce, kód neukazuje. Výčet prvků tedy ověří při prvním běhu, a když widget přidá viditelný prvek, je to nález proti AK13, ne chyba testu.
- Ruční část: člověk formulář vyplní a odešle jednou; zápis jeho kontroly se uloží k výsledkům běhu. Kroky 2 až 4 jsou automatizovaný E2E test; ruční je jen krok 5.
