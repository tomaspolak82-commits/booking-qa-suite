# Test casy: Výpis auditního logu a obsah záznamů

Story: US-18

## Rozsah

- US-18/AK1
- US-18/AK2
- US-18/AK3
- US-18/AK4
- US-18/AK5
- US-18/AK6
- US-18/AK7
- US-18/AK8

## Odloženo

- US-18/AK9: pokryté v dávce `docs/test-cases/US-18-strankovani-a-filtry.md`
- US-18/AK10: pokryté v dávce `docs/test-cases/US-18-strankovani-a-filtry.md`
- US-18/AK11: pokryté v dávce `docs/test-cases/US-18-strankovani-a-filtry.md`
- US-18/AK12: pokryté v dávce `docs/test-cases/US-18-strankovani-a-filtry.md`
- US-18/AK13: pokryté v dávce `docs/test-cases/US-18-strankovani-a-filtry.md`
- US-18/AK14: pokryté v dávce `docs/test-cases/US-18-strankovani-a-filtry.md`
- US-18/AK15: pokryté v dávce `docs/test-cases/US-18-strankovani-a-filtry.md`
- US-18/AK16: pokryté v dávce `docs/test-cases/US-18-strankovani-a-filtry.md`
- US-18/AK17: pokryté v dávce `docs/test-cases/US-18-strankovani-a-filtry.md`
- US-18/AK18: pokryté v dávce `docs/test-cases/US-18-strankovani-a-filtry.md`
- US-18/AK19: pokryté v dávce `docs/test-cases/US-18-strankovani-a-filtry.md`
- US-18/AK20: pokryté v dávce `docs/test-cases/US-18-strankovani-a-filtry.md`

Co se do auditu zapisuje a kdy (stejná transakce, jen změněné hodnoty, žádné osobní údaje, práva k tabulce) patří do TK-06. Tady se ověřuje jen to, co majitelka ve výpisu vidí.

## Otázky pro zadavatele

Žádné.

## TC-18-01: Výpis ukazuje kdy, kdo, co a změnu a nejnovější záznam je nahoře

- **AK:** US-18/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje rezervace R. Test k ní zapsal tři záznamy: před 3 minutami „nová rezervace“ od klienta, před 2 minutami „rezervace potvrzena“ od majitelky a před 1 minutou „změněna pravidla rezervací“ od majitelky. Každý záznam se pozná podle jedinečné hodnoty (jméno klienta z R u prvních dvou, jedinečný text ve změně u třetího). Ve výpisu mohou být i záznamy jiných testů, i z posledních minut.
- **Kroky:**
  1. Majitelka otevře stránku Audit z nabídky správy.
  2. Test na první stránce výpisu najde své tři řádky a přečte je.
- **Očekávaný výsledek:** Výpis má sloupce Kdy, Kdo, Co a Změna. Všechny tři řádky z testu jsou na první stránce. Jejich vzájemné pořadí je od nejnovějšího: změna pravidel, potvrzení, nová rezervace (mezi nimi mohou být řádky jiných testů, na tom nezáleží). U každého řádku je čas, kdo změnu udělal (klient, nebo majitelka) a co se stalo. U změny pravidel je vidět hodnota před a po, u nové rezervace jen její údaje (po) a u potvrzení změna stavu.
- **Důkaz:** Pohled majitelky: nalezené tři řádky na první stránce, jejich vzájemné pořadí a obsah. Databáze: tři zapsané řádky se zadanými časy a aktéry.

## TC-18-02: Každý typ záznamu je ve výpisu česky, ne kódem

- **AK:** US-18/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Test zapsal po jednom záznamu od každého z 22 typů (rezervace, klienti, poznámky, služby, pracovní doba, pravidla, kontakt, blokace). Všechny patří k jedné společné věci s jedinečným ID.
- **Kroky:**
  1. Majitelka otevře stránku Audit.
  2. Majitelka do pole „ID rezervace“ napíše společné ID a klikne na „Zobrazit“.
  3. Majitelka si přečte sloupec Co u všech 22 řádků.
  4. Majitelka otevře nabídku „Typ záznamu“.
- **Očekávaný výsledek:** Ve výpisu je 22 řádků. Sloupec Co ukazuje u každého česky srozumitelný text a žádné dva řádky různých typů nemají stejný text. Nikde se neukáže holý kód typu `booking.confirmed`. Mezi texty je „Rezervace potvrzena“ a „Služba vypnuta“. Nabídka „Typ záznamu“ ukazuje jen české názvy.
- **Důkaz:** Pohled majitelky: 22 řádků a jejich texty, nabídka typů. Databáze: 22 zapsaných řádků, každý s jiným typem.

## TC-18-03: Potvrzení rezervace se objeví ve výpisu od majitelky se změnou stavu

- **AK:** US-18/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje čekající rezervace R „u nás“ na první otevřený den od pozítří s jedinečným jménem a telefonem. V kartotéce není nikdo se stejným jménem ani telefonem, takže je v přehledu předvybraný „Nový klient“. Ve výpisu o R zatím nic není.
- **Kroky:**
  1. Majitelka otevře přehled rezervací a ve liště čekajících rezervací u R klikne na „Potvrdit“, aniž by nabídku „Klient“ měnila.
  2. Majitelka otevře detail R.
  3. Majitelka klikne na „Historie rezervace v auditu“.
- **Očekávaný výsledek:** Ve výpisu je jeden nový záznam o R. Ve sloupci Co je „Rezervace potvrzena“, ve sloupci Kdo „majitelka“ a ve sloupci Změna je řádek „stav: čeká na potvrzení → potvrzená“. Ve sloupci Změna může být i další řádek o klientovi (potvrzení založilo novou kartu klienta), ten se nekontroluje.
- **Důkaz:** Pohled majitelky: řádek ve výpisu. Databáze: R je potvrzená, patří nové kartě klienta a je k ní právě jeden zapsaný záznam o potvrzení od majitelky.

## TC-18-04: Změna pracovní doby středy je ve výpisu s dnem a hodnotami před a po

- **AK:** US-18/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Středa je otevřená od 9:00 do 17:00.
- **Kroky:**
  1. Majitelka otevře nastavení pracovní doby.
  2. Majitelka u středy změní začátek na 10:00 a konec na 18:00.
  3. Majitelka uloží rozvrh.
  4. Majitelka otevře stránku Audit.
- **Očekávaný výsledek:** Nejnovější záznam o pracovní době ukazuje den středa a hodnoty 9:00 → 10:00 a 17:00 → 18:00. Přesné znění záznamu se nekontroluje. Žádný jiný den v záznamu není.
- **Důkaz:** Pohled majitelky: nejnovější záznam o pracovní době. Databáze: středa má po uložení 10:00 a 18:00; nový záznam o změně rozvrhu je jen pro středu.

## TC-18-05: Přidání, změna a smazání poznámky se ve výpisu ukáže bez textu poznámky

- **AK:** US-18/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje karta klienta K bez poznámek. Text poznámky je jedinečná věta, kterou si test vymyslí, a změněný text je jiná jedinečná věta.
- **Kroky:**
  1. Majitelka otevře kartu klienta K a přidá poznámku s prvním textem.
  2. Majitelka poznámku upraví na druhý text a uloží ji.
  3. Majitelka poznámku smaže.
  4. Majitelka na kartě klikne na „Historie klienta v auditu“.
- **Očekávaný výsledek:** Ve výpisu jsou tři nové záznamy o poznámce, nejnovější nahoře: smazání, změna, přidání. Každý má srozumitelný český text o poznámce. Ani první, ani druhý text poznámky se ve výpisu nikde neobjeví.
- **Důkaz:** Pohled majitelky: tři řádky a prohledaný text stránky bez obou vět. Databáze: tři zapsané záznamy o poznámce a v žádném z nich není text poznámky.

## TC-18-06: Změna osobního údaje v rezervaci se ve výpisu ukáže bez hodnot

- **AK:** US-18/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje potvrzená rezervace R „u klienta“ na první otevřený den od pozítří, s jménem, telefonem, adresou a poznámkou. Test si zapamatoval staré hodnoty a vymyslel nové jedinečné hodnoty.
- **Kroky:**
  1. Majitelka otevře detail R a změní jen telefon.
  2. Majitelka klikne na „Uložit změny“.
  3. Majitelka v detailu R změní jméno, adresu a poznámku.
  4. Majitelka klikne na „Uložit změny“.
  5. Majitelka klikne na „Historie rezervace v auditu“.
- **Očekávaný výsledek:** Ve výpisu jsou dva záznamy o úpravě rezervace. Starší jmenuje jen telefon. Novější jmenuje jméno, adresu a poznámku, ale ne telefon. Ve sloupci Změna není žádná stará ani nová hodnota (žádná hodnota jména, telefonu, adresy ani poznámky). Nové ani staré hodnoty telefonu, adresy a poznámky se nikde na stránce výpisu neobjeví (názvy polí ve sloupci Změna tam být mají).
- **Důkaz:** Pohled majitelky: sloupec Změna u obou řádků. Databáze: dva zapsané záznamy o úpravě a v žádném nejsou staré ani nové hodnoty osobních údajů, jen názvy změněných polí.

## TC-18-07: Ve výpisu je u rezervace jméno klienta z té rezervace

- **AK:** US-18/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existují dvě rezervace R1 a R2 s různými jedinečnými jmény klientů. Test zapsal k R1 záznam „nová rezervace“ (před 2 minutami) a k R2 záznam „rezervace potvrzena“ (před 1 minutou). Ve výpisu mohou být i záznamy jiných testů, i z posledních minut.
- **Kroky:**
  1. Majitelka otevře stránku Audit.
  2. Test na první stránce výpisu najde řádek o R1 a řádek o R2 (podle odkazu na detail dané rezervace) a přečte jména v nich.
- **Očekávaný výsledek:** Oba řádky jsou na první stránce. Řádek o R1 ukazuje jméno klienta R1 a řádek o R2 jméno klienta R2. Jména se nezaměnila. Řádek o R2 je výš než řádek o R1 (mezi nimi mohou být řádky jiných testů).
- **Důkaz:** Pohled majitelky: jméno v každém ze dvou řádků a jejich vzájemné pořadí. Databáze: jména v rezervacích R1 a R2.

## TC-18-08: Po smazání rezervace ukazuje výpis místo jména „smazaná rezervace“

- **AK:** US-18/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje rezervace R s jedinečným jménem klienta. Test k ní zapsal záznamy „nová rezervace“ a „rezervace potvrzena“.
- **Kroky:**
  1. Majitelka otevře stránku Audit, do pole „ID rezervace“ napíše ID rezervace R a klikne na „Zobrazit“.
  2. Test smaže rezervaci R.
  3. Majitelka znovu otevře výpis se stejným filtrem.
- **Očekávaný výsledek:** V kroku 1 oba řádky ukazují jméno klienta R. V kroku 3 oba řádky ukazují místo jména „smazaná rezervace“ a jméno klienta se na stránce nikde neobjeví. Záznamy samy ve výpisu zůstaly.
- **Důkaz:** Pohled majitelky: řádky před a po smazání. Databáze: rezervace R neexistuje a oba záznamy jsou pořád zapsané.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují. Věci společné pro obě dávky US-18 jsou jen tady; druhá dávka (`docs/test-cases/US-18-strankovani-a-filtry.md`) na ně odkazuje.

### Společné

- **Místa v kódu.** Stránka je `/sprava/audit` (`app_src/src/app/sprava/audit/page.tsx`, `audit-section.tsx`). Texty jsou v `app_src/src/texts/cs.ts:288-375` (oddíl `audit`) a řádek se skládá v `audit-text.ts`. Odkaz „Historie rezervace v auditu“ je v `app_src/src/app/sprava/rezervace/[id]/detail-section.tsx:92`, odkaz „Historie klienta v auditu“ v `app_src/src/app/sprava/klienti/[id]/card-section.tsx:39`. Dotaz, řazení a období jsou v `app_src/src/modules/audit/db/repository.ts:15-37`, strany a kontrola filtru v `modules/audit/api.ts:30-46`, hodnoty filtru v `modules/audit/contracts.ts:41-58`.
- **Lokátory.** Filtr je formulář „Filtr“: pole „Od dne“, „Do dne“, nabídka „Typ záznamu“ (volba „Všechny typy“ + 22 typů), pole „ID rezervace“, tlačítko „Zobrazit“. Řádky výpisu mají `data-testid="audit-row"`. Buňky mají jen atribut `data-label` (Kdy, Kdo, Co, Změna) a jinou stabilní kotvu nemají; builder zvolí podle `docs/strategy.md`, oddíl 6 (řádek podle test-id, buňka podle role `cell` a významové kotvy; sloupec podle záhlaví). Tabulka je v oblasti s názvem „Auditní log“. Stránkování je `nav` s názvem „Strana N“, odkazy „Starší záznamy“ a „Novější záznamy“. Hláška o chybném filtru má roli `alert`. Prázdný výpis ukazuje „Žádné záznamy.“.
- **Texty.** Znění typů záznamů (22 v `texts.audit.actions`) spec nepředepisuje, kromě příkladů z AK („Rezervace potvrzena“, „Služba vypnuta“). Test proto jinde přesné znění typů nekontroluje: ověřuje, že text je neprázdný, není ve tvaru kódu (`\w+\.\w+`) a že dva různé typy nemají stejný text. Texty hlášek a názvů sloupců (štítek `kód`) se berou z `data/` se zdrojem `cs.ts`.
- **Přihlášení.** Majitelka se přihlašuje jako v `docs/test-cases/US-08-prihlaseni-majitelky.md` (fixtura `testOwner`, úklid relace).
- **Zápis záznamů auditu pro test.** Většina test casů si záznamy zapíše sama přímo do tabulky `audit_log` jako vlastník databáze (příprava, ne zkoušené chování; zápis záznamů zkouší TK-06 a US-10, US-12). Pomocník v `support/audit.ts` zatím umí jen počítat; builder přidá zápis řádku s libovolným časem `occurred_at`, typem, aktérem, `entity_id`, `before` a `after`, čtení řádků podle `entity_id` a mazání podle `entity_id`. Databáze přijme jen tvary, které hlídají omezení v `app_src/src/modules/audit/db/schema.ts:10-75`: u typů `booking.*` jen klíče `status`, `serviceId`, `startsAt`, `location`, `source`, `cancelledBy`, `serviceName`, `serviceDurationMinutes`, `servicePriceCzk`, `changedPersonal` (jen v `after`, jen názvy `customerName`, `customerPhone`, `customerAddress`, `note` oddělené čárkou), `clientId` (UUID malými písmeny), vše jako text; u `client.*` a `note.*` jen `noteId` (UUID), `noteDate` (`YYYY-MM-DD`), `changed` (jen v `after`, názvy `name`, `phone`, `address`, `text`), `noteCount` (číslice). U ostatních typů jsou klíče volné (hodnoty text). Spouštěč `qa_fail_audit` nic nedělá, dokud test nevloží pravidlo (`docs/decisions.md`, Vyvolání chyby zápisu auditu).
- **Izolace.** `audit_log` se po testech plošně nečistí a testy nesmí spoléhat na počet řádků celého logu. Každý test zapisuje řádky s jedinečným `entity_id` (u rezervace její `id`, u karty `id` karty, jinak nový UUID malými písmeny) a čte je přes filtr „ID rezervace“ nebo přes odkaz z detailu a karty. Výjimky jsou TC-18-01, TC-18-07 (výpis bez filtru) a TC-18-04 (nejnovější záznam o pracovní době). V TC-18-01 a TC-18-07 jsou časy zápisů „před 1 až 3 minutami“, nikdy v budoucnosti, a řádky jiných testů z posledních minut můžou být novější (celý `audit_log` se mezi testy nemaže, `docs/decisions.md`; řádky jiných testů tam jsou i z posledních minut, např. po testech, které přes aplikaci zapsaly záznamy). Test proto nečeká, že jeho řádky jsou první: najde je na stránce podle jedinečných hodnot (jméno klienta, jedinečný text změny, odkaz na detail rezervace), ověří, že jsou na první stránce, a porovná jen jejich vzájemné pořadí. V TC-18-04 zapisuje řádek aplikace v okamžiku uložení a testy běží po jednom, proto je tam nejnovější; test ho přesto hledá podle typu a dne, ne podle pozice.
- **Čas.** Výpis čte jen uložené časy z databáze, hodiny serveru se nenastavují. Časy řádků se zapisují jako okamžiky a čas na stránce se počítá v pražském čase pravidly pásma Europe/Prague, ne pevným posunem. Stránka ukazuje čas jen na minuty, proto se řádky rozlišují jedinečným textem ve sloupci Změna nebo jménem, ne časem.
- **Úklid.** Po testu se smažou vlastní řádky `audit_log` podle `entity_id` (i ty, které vznikly přes aplikaci). Jinak: nejdřív rezervace, pak karty klientů (cizí klíč `bookings.client_id`), pak služby. Aplikační role v `audit_log` mazat nesmí, vlastník databáze ano. Rozvrh a pravidla vrací `TestSettings.restore`.
- **Čekání.** Po „Zobrazit“ nebo po uložení čekat na řádky výpisu, na „Uloženo.“ (role `status`) nebo na hlášku (`alert`), ne na čas.

### TC-18-01

- Rezervace R se zapíše do tabulky `bookings` (`insertOccupying`) s jedinečným jménem, první otevřený den od pozítří (`firstOpenDayFromDayAfterTomorrow`, `requireEmptyDays`). Řádky: `booking.created` (`actor = 'client'`, `after`: `status` pending, `startsAt`, `location` studio, `source` web), `booking.confirmed` (owner, `before.status` pending, `after.status` confirmed), `rules.updated` (owner, `before.cutoffHour` „18“, `after.cutoffHour` jedinečný text, např. `17 QA<token>`; `entity_id` jedinečný text). Časy `now() - 3/2/1 minuty`. Po zápisu se čte `/sprava/audit` bez filtru a hledají se tři řádky podle jedinečné hodnoty (jméno R u prvních dvou, jedinečný text v buňce Změna u třetího). Kontrola pořadí: pozice řádků mezi řádky tabulky musí vycházet změna pravidel < potvrzení < nová rezervace; absolutní pozice („první tři řádky“) se nekontroluje a že všechny tři řádky jsou na první stránce, se ověří tím, že je test na ní našel (nehledá se na další stránce). Zbytkové riziko: když jiný test těsně předtím zapsal v posledních třech minutách víc než 50 řádků (hromadné zápisy v dávce `US-18-strankovani-a-filtry.md`), řádky tohoto testu mohou být až na druhé stránce; takový pád je chyba izolace testu, ne aplikace.
- Kontrola „kdy“: v buňce Kdy je den a čas podle pražského času z vloženého okamžiku (počítá test, ne aplikace).

### TC-18-02

- Řádky pro všech 22 typů z `AUDIT_ACTIONS` (`modules/audit/contracts.ts:5-29`), vše s týmž `entity_id` (nový UUID malými písmeny, aby prošly kontroly `booking.*`; bez rezervace s tímto ID aplikace ukáže „(smazaná rezervace)“ a u `client.*`, `note.*` „(smazaný klient)“, to se tu nekontroluje). Aktér `owner`, u `booking.created` klient. Obsah `before` a `after` stačí minimální (např. `booking.*`: `status`; `service.*`: `name`; `schedule.updated`: `closed`; `client.deleted`: `noteCount` „0“).
- Počet 22 je jedna stránka (limit 50). Nabídka „Typ záznamu“ se čte z DOM (`option`); porovnání s `AUDIT_ACTIONS` se nedělá, jen že žádná volba není ve tvaru kódu.
- Že každý typ má text, hlídá už překladač aplikace (`ACTION_TEXTS`, `audit-text.ts:8`); tento test ověřuje, co majitelka skutečně vidí.

### TC-18-03

- R je čekající, „u nás“, zapsaná přes `insertOccupying` s jedinečným jménem a telefonem (`uniquePhone()`), bez shody v kartotéce. Nabídka klienta v přehledu má proto předvybraný „Nový klient“ (`client-select.tsx:30`) a potvrzení z přehledu kartu založí: `confirmBooking` vloží kartu (`createClient`, `modules/bookings/api.ts:648-651`) a zapíše `booking.confirmed` s `after` `{"status":"confirmed","clientId":"<id karty>"}` (`api.ts:659-665`). Karta (podle jedinečného telefonu), její řádek `client.created` (`entity_id` = id karty) a řádek `booking.confirmed` se po testu uklidí vždy.
- Potvrdit se klikne ve liště čekajících rezervací (nezávisí na zobrazeném týdnu), řádek podle jedinečného jména; v denním pohledu je totéž tlačítko se stejným názvem podruhé.
- Kontrola řádku: jeden řádek s textem „Rezervace potvrzena“ (příklad z AK), v buňce Kdo „majitelka“. Buňka Změna **obsahuje** řádek „stav: čeká na potvrzení → potvrzená“ (znění stavů je podle AK3; popisky `stav` a šipka jsou z `cs.ts`, štítek `kód`); nekontroluje se, že je to jediný řádek, protože `after.clientId` přidá řádek „klient: <jméno nové karty>“ (`audit-text.ts:54-72`, popisek `clientId` = „klient“ v `cs.ts:357`).

### TC-18-04

- Středa: `setWeekday(<libovolná středa>, { closed: false, opensAt: '09:00', closesAt: '17:00' })` v přípravě; úklid `TestSettings.restore`. Stránka nastavení je `/sprava/nastaveni` (`app_src/src/app/sprava/nastaveni/page.tsx`); celý týden se ukládá jedním tlačítkem a zapíše se jen změněný den (`modules/settings/api.ts:146-160`, `recordChange`). Pole a tlačítko si builder zjistí v page objectu nastavení (patří US-15).
- Řádek hledat jako nejnovější řádek typu „Změněna pracovní doba“: výpis bez filtru, nebo s nabídkou „Typ záznamu“ = „Změněna pracovní doba“. Den je v `entity_id` (`"3"` = středa); aplikace ho ukáže jako název dne v závorce.
- Hodnoty se hledají tolerantně (např. `0?9:00`, `10:00`, `17:00`, `18:00`) vedle šipky `→`; spec znění nepředepisuje (AK má štítek `kód`: `audit-text.ts:54-74`).
- Úklid auditu: `entity_id` `'3'` není jedinečný, proto test před uložením zapamatuje největší `id` v `audit_log` a po testu smaže jen řádky `schedule.updated` s `entity_id = '3'` a vyšším `id`. Plošně se nic nemaže.

### TC-18-05

- Karta K: řádek v `clients` (jedinečné jméno a telefon; pomocník `support/clients.ts` je jen pro jména, builder přidá zápis a smazání karty). Úklid: nejdřív poznámky karty (`notes`), pak karta; řádky `audit_log` s `entity_id` = `id` karty smaže test.
- Poznámky: formuláře na kartě (`NewNoteForm`, `NoteForms` v `klienti/[id]/card-forms.tsx`). Řádky `note.created`, `note.updated` a `note.deleted` mají `entity_id` = id karty (`modules/clients/api.ts:131, 157-162, 184`), proto je výpis po kliknutí na „Historie klienta v auditu“ ukáže. Zahrnuje i `client.created`, pokud by ho vytvořila aplikace; tady karta vzniká v databázi, takže ho není.
- Hledání textu: celá stránka výpisu a čtení `before` a `after` všech tří řádků v databázi (jen `noteId`, `noteDate`, `changed`).
- Typ řádků se v testu poznává podle pořadí a podle slova „poznámk“ (bez ohledu na velikost písmen) v buňce Co; přesné znění spec nepředepisuje.

### TC-18-06

- R je potvrzená, `location = client_home` s adresou 5 až 200 znaků, `insertOccupying` s jedinečným jménem a telefonem; staré a nové hodnoty jsou jedinečné řetězce (jméno, telefon `NNN NNN NNN`, adresa, poznámka). Změna jen jména, telefonu, adresy nebo poznámky pravidla času nekontroluje a uloží se rovnou (`modules/bookings/api.ts:346`), takže není potřeba nastavovat hodiny serveru ani rozvrh; den i čas se neměnit.
- Formulář „Upravit rezervaci“ a „Uložit změny“ jako v `docs/test-cases/US-12-uprava-existujici-rezervace.md`. Po každém uložení čekat na „Uloženo.“.
- Výpis otevřít odkazem „Historie rezervace v auditu“ z detailu. Záznam nese `after.changedPersonal` (`customerPhone`, resp. `customerName,customerAddress,note`). Řádek ve výpisu ukazuje „Změněno (hodnoty se neukládají): telefon“ (`audit-text.ts:60-63`; text je z `cs.ts`, štítek `kód`; AK požaduje jen, že pole je jmenováno bez hodnot).
- Pozor: sloupec Co ukazuje aktuální jméno klienta z rezervace (AK7, `audit-section.tsx:32-41`). Kontrola „žádná hodnota ve výpisu“ proto platí pro sloupec Změna u jména; telefon, adresa a poznámka se nesmí objevit nikde na stránce. Staré a nové jméno se v buňce Změna nehledá jako podřetězec jména v buňce Co.
- Databáze: `audit_log` podle `entity_id` = id R, akce `booking.updated`, dva řádky, `before` je `{}` a `after.changedPersonal` obsahuje jen názvy; žádná hodnota z kroků v `before` ani `after`.

### TC-18-07

- Dvě rezervace R1 a R2 přes `insertOccupying` (různé dny od pozítří, `requireEmptyDays`), řádky `booking.created` (R1, klient) a `booking.confirmed` (R2, owner) se zápisem před 2 a 1 minutou. Test čte `/sprava/audit` bez filtru a řádky hledá podle odkazu na detail dané rezervace (`a[href="/sprava/rezervace/<id>"]` v buňce Co), ne podle pozice: řádky jiných testů z posledních minut můžou být novější. Ověří, že oba řádky jsou na první stránce a že řádek R2 je výš než řádek R1. Zbytkové riziko jako u TC-18-01 (víc než 50 cizích řádků z posledních minut).
- Jméno u řádku je odkaz na detail rezervace (`audit-section.tsx:35-39`); test čte text odkazu v buňce Co a porovná ho se jménem v rezervaci R1, resp. R2.

### TC-18-08

- Rezervace R se smaže přímo v databázi (`delete from bookings where id = ...`); vazba z auditu na rezervaci je jen `entity_id`, záznamy zůstávají (`audit-section.tsx:33-34`). Smazání přes aplikaci (US-10) vloží i záznam `booking.deleted`; tady se nepoužívá.
- „Smazaná rezervace“ je text z `cs.ts` (`texts.audit.deletedBooking`), AK ho dává přímo v uvozovkách. Kontrola nepřítomnosti jména: celý text stránky po kroku 3 neobsahuje jedinečné jméno klienta.
