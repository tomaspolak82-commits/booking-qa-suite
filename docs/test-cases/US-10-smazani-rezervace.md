# Test casy: Smazání rezervace majitelkou

Story: US-10

## Rozsah

- US-10/AK11
- US-10/AK12
- US-10/AK13
- US-10/AK14
- US-10/AK15

## Odloženo

- US-10/AK1: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK2: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK3: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK4: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK5: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK6: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK7: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK8: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK9: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK10: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (souběh potvrzení, zrušení, úpravy a smazání; smazání je tam jedna ze čtyř operací)
- US-10/AK16: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`

## Otázky pro zadavatele

Žádné.

## TC-10-21: Smazání čekající rezervace po potvrzení otázky ji odstraní, uvolní čas a zapíše audit

- **AK:** US-10/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D je první otevřený den od pozítří. Služba „A“ trvá 60 minut. Na den D je čekající rezervace R „u nás“ od 10:00 do 11:00 s jedinečným jménem, telefonem a poznámkou. Klient je v druhém okně prohlížeče.
- **Kroky:**
  1. Klient otevře nabídku pro den D, službu „A“ a místo „U nás“. Test si zapíše seznam časů „základ“ (před zápisem R).
  2. Test zapíše rezervaci R. Klient nabídku obnoví. Test si zapíše seznam „před“.
  3. Majitelka otevře detail R a klikne na „Smazat rezervaci“. Ukáže se upozornění a tlačítko „Smazat natrvalo“.
  4. Test se podívá do databáze (rezervace ještě je).
  5. Majitelka klikne na „Smazat natrvalo“. Stránka se přepne na přehled správy.
  6. Test se podívá do databáze.
  7. Majitelka otevře přehled dne D a potom znovu detail R podle adresy.
  8. Klient nabídku obnoví. Test si zapíše seznam „po“.
  9. Majitelka otevře auditní log filtrovaný na rezervaci R.
- **Očekávaný výsledek:** Po potvrzení otázky rezervace zmizí natrvalo, její čas se znovu nabízí a zapíše se záznam o smazání s datem a časem bez osobních údajů. Přehled R neukazuje a její detail se otevře jako „Stránka nenalezena“. Auditní log ukazuje záznam „Rezervace smazána“ s datem a časem začátku (10:00 dne D).
- **Důkaz:** Databáze po kroku 4: R existuje a není žádný záznam o smazání. Po kroku 6: řádek R není a je právě jeden záznam o smazání od majitelky (stav, místo „u nás“, název služby a začátek rezervace, nic dalšího). Text záznamu neobsahuje jméno, telefon ani poznámku. Pohled majitelky: přehled bez R, detail „Stránka nenalezena“, v auditu řádek „Rezervace smazána“ s označením „smazaná rezervace“ místo jména a s datem a časem 10:00. Pohled klienta: seznam „před“ je „základ“ bez 9:30, 10:00 a 10:30, seznam „po“ se rovná „základu“.

## TC-10-22: Smazání potvrzené rezervace u klienta doma a zrušené rezervace

- **AK:** US-10/AK11
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D jsou dvě rezervace: P potvrzená u klienta doma (adresa 5 až 200 znaků) od 10:00 do 11:00 a Z zrušená majitelkou „u nás“ od 13:00 do 14:00. Doplňuje TC-10-21 o jiný stav, jiné místo a o rezervaci, jejíž čas už je volný: smazání se řídí jen verzí, ne stavem.
- **Kroky:**
  1. Klient otevře nabídku pro den D a službu „A“. Test si zapíše seznamy „základ“ pro místo „U nás“ i „U vás doma“ (před zápisem P a Z).
  2. Test zapíše P a Z. Klient nabídky obnoví. Test si zapíše seznamy „před“ pro obě místa.
  3. Majitelka otevře detail P, klikne na „Smazat rezervaci“ a potom na „Smazat natrvalo“. Stránka se přepne na přehled správy.
  4. Klient nabídky obnoví. Test si zapíše seznamy „po P“.
  5. Majitelka otevře detail Z, klikne na „Smazat rezervaci“ a potom na „Smazat natrvalo“.
  6. Test se podívá do databáze. Klient nabídky obnoví. Test si zapíše seznamy „po Z“.
- **Očekávaný výsledek:** Obě rezervace zmizí a u každé je záznam o smazání s jejím stavem, místem a časem, bez osobních údajů. Čas P se znovu nabízí. Čas Z se nabízel už před smazáním (zrušená čas neobsazuje) a nabízí se dál.
- **Důkaz:** Databáze: ani P, ani Z v tabulce rezervací; u každé právě jeden záznam o smazání: u P stav „potvrzená“, místo „u klienta doma“, začátek P; u Z stav „zrušená“, místo „u nás“, začátek Z. Adresa, jméno ani telefon v záznamech nejsou. Pohled klienta: seznam „před“ neobsahuje 10:00 (obsazuje P) a obsahuje 13:00 stejně jako „základ“; „po P“ se rovná „základu“; „po Z“ se rovná „po P“.

## TC-10-23: První odeslání smazání nic nesmaže a potvrzení se nepamatuje

- **AK:** US-10/AK11
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je čekající rezervace R „u nás“ od 10:00 do 11:00. Smazání má vyžadovat potvrzení otázky.
- **Kroky:**
  1. Test se podívá do databáze (rezervace R a její záznamy v auditu).
  2. Majitelka otevře detail R a klikne na „Smazat rezervaci“. Ukáže se upozornění „Rezervace zmizí natrvalo a nepůjde obnovit. V auditu zůstane jen datum a čas.“ a tlačítko „Smazat natrvalo“.
  3. Test se podívá do databáze. Klient otevře nabídku pro den D.
  4. Majitelka otevře přehled dne D a vrátí se na detail R.
  5. Detail ukazuje „Smazat rezervaci“. Tlačítko „Smazat natrvalo“ tam není.
- **Očekávaný výsledek:** Samotná volba „Smazat rezervaci“ rezervaci nesmaže. Potvrzení se po opuštění stránky nepamatuje, majitelka musí otázku potvrdit znovu.
- **Důkaz:** Databáze po kroku 3 i po kroku 5: R existuje, verze i údaje beze změny, žádný záznam o smazání. Pohled klienta: nabídka 10:00 neobsahuje. Pohled majitelky: tlačítko „Smazat rezervaci“ je, „Smazat natrvalo“ není.

## TC-10-24: Požadavek na smazání bez platného otisku potvrzení rezervaci nesmaže

- **AK:** US-10/AK11
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D jsou dvě čekající rezervace R a S v jiných časech. Požadavky vzniknou kliknutím v prohlížeči, test je zachytí a jejich odeslání z prohlížeče zruší.
- **Kroky:**
  1. Majitelka otevře detail R, klikne na „Smazat rezervaci“ a potom na „Smazat natrvalo“. Test zachytí první i druhý požadavek R.
  2. Majitelka otevře detail S, klikne na „Smazat rezervaci“ a potom na „Smazat natrvalo“. Test zachytí druhý požadavek S.
  3. Test pošle znovu první požadavek R (bez potvrzení).
  4. Test pošle druhý požadavek R bez pole s otiskem potvrzení.
  5. Test pošle druhý požadavek R s otiskem `x`.
  6. Test pošle druhý požadavek R s otiskem převzatým z požadavku S (otisk cizí rezervace).
  7. Po každém z kroků 3 až 6 se test podívá do databáze.
  8. Test pošle znovu první požadavek R, přečte z odpovědi čerstvý otisk a pošle druhý požadavek R s tímto otiskem.
  9. Test se podívá do databáze.
- **Očekávaný výsledek:** Žádný požadavek bez platného otisku rezervaci nesmaže, server znovu žádá o potvrzení. Požadavek s platným otiskem ji smaže, takže ostatní pole byla v pořádku a rozhodl otisk.
- **Důkaz:** Odpovědi na kroky 3 až 6: stav 200, výsledek žádá o potvrzení s otiskem pro R, bez kódu chyby (u kroku 6 to není otisk S). Databáze po každém z kroků 3 až 6: R existuje, verze 1, žádný záznam o smazání. Po kroku 8: odpověď na druhý požadavek má stav 200, přesměrování na `/sprava` a žádnou chybu; R není, právě jeden záznam o smazání. Rezervace S zůstala.

## TC-10-25: Při selhání zápisu auditu se rezervace nesmaže a po odstranění příčiny se smaže

- **AK:** US-10/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je čekající rezervace R „u nás“ od 10:00 do 11:00. Test si připraví, aby zápis auditního záznamu o smazání R selhal.
- **Kroky:**
  1. Test zapne selhání auditu pro R a poznamená si řádek R a její záznamy v auditu.
  2. Majitelka otevře detail R a klikne na „Smazat rezervaci“. Ukáže se tlačítko „Smazat natrvalo“.
  3. Majitelka klikne na „Smazat natrvalo“.
  4. Test si přečte hlášku formuláře, řádek R a záznamy auditu. Klient obnoví nabídku dne D.
  5. Test selhání auditu vypne.
  6. Majitelka obnoví detail R, klikne na „Smazat rezervaci“ a potom na „Smazat natrvalo“. Stránka se přepne na přehled správy.
  7. Test se podívá do databáze.
- **Očekávaný výsledek:** Když zápis auditu selže, rezervace zůstane a nesmaže se. Řádek, jeho stav i verze se nezmění a čas se klientům dál nenabízí. Majitelka dostane hlášku „Něco se pokazilo. Zkuste to prosím znovu.“ Po odstranění příčiny se tatáž rezervace smaže.
- **Důkaz:** Po kroku 3: odpověď serveru má kód `UNEXPECTED`, formulář ukáže hlášku „Něco se pokazilo. Zkuste to prosím znovu.“ a stránka zůstane na detailu R. Po kroku 4: R i její záznamy jsou stejné jako před akcí (čekající, verze 1, žádný záznam o smazání), nabídka klienta 10:00 neobsahuje. Po kroku 7: R není, právě jeden záznam o smazání.

## TC-10-26: Potvrzení smazání po úpravě rezervace ve druhé záložce rezervaci nesmaže a zeptá se znovu

- **AK:** US-10/AK13
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená a má dvě záložky A a B. Na den D je čekající rezervace R s poznámkou „QA poznamka puvodni“.
- **Kroky:**
  1. Majitelka otevře detail R v záložce A, klikne na „Smazat rezervaci“ a počká na upozornění a tlačítko „Smazat natrvalo“.
  2. Majitelka v záložce B změní poznámku na „QA poznamka nova“ a klikne na „Uložit změny“. V detailu se ukáže nová poznámka.
  3. Test se podívá do databáze.
  4. V záložce A majitelka klikne na „Smazat natrvalo“ (zastaralé potvrzení).
  5. Test si přečte hlášku formuláře a podívá se do databáze. Podívá se, jaké tlačítko záložka A teď nabízí.
  6. Majitelka v záložce A klikne na „Smazat rezervaci“ a potom na „Smazat natrvalo“. Stránka se přepne na přehled správy.
  7. Test se podívá do databáze.
- **Očekávaný výsledek:** Zastaralé potvrzení rezervaci nesmaže: rezervace zůstane i s úpravou z druhé záložky a nevznikne záznam o smazání. Záložka A ukáže, že se rezervace mezitím změnila, a už nenabízí „Smazat natrvalo“. Majitelka musí otázku potvrdit znovu, a až tehdy se rezervace smaže.
- **Důkaz:** Po kroku 3: poznámka „QA poznamka nova“, verze 2, jediný záznam o úpravě. Po kroku 4: odpověď serveru má kód `STALE` a formulář ukáže hlášku „Rezervace se mezitím změnila a nic jsem neuložil. Níže je její aktuální stav, zkontrolujte ho a zkuste to znovu.“ Po kroku 5: stejný stav jako po kroku 3, žádný záznam o smazání; záložka A nabízí „Smazat rezervaci“, „Smazat natrvalo“ ne. Po kroku 7: R není, právě jeden záznam o smazání.

## TC-10-27: Potvrzení smazání s otiskem staré verze nesmaže, ani když se v požadavku dopíše aktuální číslo verze

- **AK:** US-10/AK13
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D je čekající rezervace R (verze 1). Požadavek druhého kroku smazání vznikne kliknutím v prohlížeči a jeho odeslání se zruší. Změnu rezervace ve druhé záložce nahradí příprava: test zvýší číslo verze rezervace R na 2 přímo v databázi.
- **Kroky:**
  1. Majitelka otevře detail R, klikne na „Smazat rezervaci“ a potom na „Smazat natrvalo“. Test požadavek zachytí (verze 1 a otisk pro verzi 1) a jeho odeslání zruší.
  2. Test zvýší číslo verze R na 2 a podívá se do databáze.
  3. Test pošle zachycený požadavek beze změny.
  4. Test pošle kopii zachyceného požadavku s číslem verze změněným na 2 (otisk zůstane ze staré verze).
  5. Po každém z kroků 3 a 4 se test podívá do databáze.
  6. Majitelka obnoví detail R, klikne na „Smazat rezervaci“ a potom na „Smazat natrvalo“. Stránka se přepne na přehled správy.
  7. Test se podívá do databáze.
- **Očekávaný výsledek:** Zastaralé potvrzení rezervaci nesmaže, ani když v něm někdo dopíše aktuální číslo verze: nová kontrola je nutná. Po normálním dvojím odeslání z aktuální stránky se rezervace smaže.
- **Důkaz:** Krok 3: odpověď stavu 200 s kódem `STALE`. Krok 4: odpověď stavu 200, která znovu žádá o potvrzení a nese otisk pro verzi 2 (ne starý otisk). Po obou krocích: R existuje, verze 2, žádný záznam o smazání. Po kroku 7: R není, právě jeden záznam o smazání.

## TC-10-28: Smazání se zastaralým potvrzením po potvrzení, zrušení nebo smazání ve druhé záložce

- **AK:** US-10/AK13
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená a má dvě záložky A a B. Test má tři kola. V každém je nová čekající rezervace R. V záložce A je po prvním kliknutí na „Smazat rezervaci“ upozornění a tlačítko „Smazat natrvalo“. Ve druhé záložce B se v 1. kole rezervace potvrdí, ve 2. kole zruší („Ruším já“) a ve 3. kole smaže. Smazání nezávisí na stavu rezervace, jen na verzi.
- **Kroky:**
  1. Test připraví rezervaci R. V záložce A majitelka klikne na „Smazat rezervaci“ a počká na tlačítko „Smazat natrvalo“.
  2. V záložce B majitelka provede změnu daného kola. Test počká, až se změna ukáže (stav „potvrzená“, „zrušená“, nebo přepnutí na přehled správy po smazání).
  3. Test se podívá do databáze.
  4. V záložce A majitelka klikne na „Smazat natrvalo“.
  5. Test si přečte odpověď a hlášku formuláře a podívá se do databáze.
  6. Test uklidí a zopakuje kroky 1 až 5 pro další kolo.
- **Očekávaný výsledek:** Zastaralé potvrzení smazání nesmaže rezervaci, která se mezitím změnila: potvrzenou ani zrušenou nechá být. Pokud ji ve druhé záložce smazala majitelka, druhé smazání nic neudělá a nezapíše další záznam.
- **Důkaz:** V 1. a 2. kole: odpověď s kódem `STALE` a hláška ve formuláři; R existuje, v 1. kole je potvrzená a verze 2 s jediným záznamem o potvrzení, ve 2. kole zrušená majitelkou a verze 2 s jediným záznamem o zrušení. Ve 3. kole: odpověď s kódem `BOOKING_NOT_FOUND`, R není a je právě jeden záznam o smazání.

## TC-10-29: Auditní log po smazání ukazuje u záznamů smazané rezervace „smazaná rezervace“ a nikoli jméno

- **AK:** US-10/AK14
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D jsou dvě čekající rezervace s jedinečnými jmény v jiných časech: R (bude smazána) a L (zůstane živá).
- **Kroky:**
  1. Majitelka upraví poznámku u R a u L a zruší R.
  2. Majitelka otevře auditní log filtrovaný na rezervaci R. Test si zapíše řádky: u každého je jméno klienta R jako odkaz na detail.
  3. Majitelka otevře auditní log filtrovaný na rezervaci L. Test si zapíše řádky.
  4. Majitelka smaže R (dvě kliknutí) a stránka se přepne na přehled správy.
  5. Majitelka otevře auditní log filtrovaný na rezervaci R. Test hned prohledá celý text této stránky na jméno, telefon a poznámku R.
  6. Majitelka otevře auditní log filtrovaný na rezervaci L.
- **Očekávaný výsledek:** U všech záznamů smazané rezervace (úprava, zrušení, smazání) je místo jména napsáno „smazaná rezervace“ a žádný nemá odkaz na detail. Jméno, telefon ani poznámka R na stránce nejsou. U živé rezervace L zůstává jméno jako odkaz.
- **Důkaz:** Krok 2: dva řádky (úprava, zrušení), každý se jménem R jako odkaz. Krok 5: tři řádky (úprava, zrušení, smazání), každý s textem „smazaná rezervace“ ve sloupci „Co“ a bez odkazu na detail; jméno, telefon ani poznámka R se na stránce nevyskytují. Krok 6: řádek úpravy L se jménem L jako odkaz. Databáze: u R tři záznamy auditu (úprava, zrušení, smazání) a řádek R neexistuje.

## TC-10-30: Znovu odeslaný původní formulář po smazání rezervace se zamítne kontrolou ALTCHA

- **AK:** US-10/AK15
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Aktivní služba „A“, jedinečné jméno, telefon a poznámka klienta. Klient odešle formulář v prohlížeči se skutečnou kontrolou ALTCHA „u nás“ na 10:00 dne D. Majitelka rezervaci smaže ve druhém okně.
- **Kroky:**
  1. Test si zapíše počet uložených rezervací počítaných pro adresu klienta (p0).
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu „A“ a den D, klikne na „Zobrazit volné časy“, vybere 10:00, vyplní jméno a telefon a odešle formulář. Test odeslaný požadavek zachytí a počká na potvrzení.
  3. Test se podívá do databáze (řádek rezervace podle jména, počítadlo p1).
  4. Majitelka otevře detail rezervace, klikne na „Smazat rezervaci“, potom na „Smazat natrvalo“ a počká na přepnutí na přehled správy.
  5. Test se podívá do databáze: řádky podle jména a telefonu, počet záznamů o vytvoření rezervace, počítadlo adresy (p2).
  6. Test pošle zachycený požadavek znovu beze změny.
  7. Test pošle kopii zachyceného požadavku bez řešení ALTCHA.
  8. Po každém z kroků 6 a 7 se test podívá do databáze.
- **Očekávaný výsledek:** Znovu odeslaný původní formulář se po smazání bere jako nové odeslání se všemi kontrolami včetně ALTCHA: nevrátí smazanou rezervaci a nic neuloží. Už použité řešení se odmítne, chybějící řešení také. Smazání rezervace neubere nic z počítadla adresy.
- **Důkaz:** Krok 6: odpověď stavu 200 s chybou `BOT_CHECK_USED`, bez uložení a bez shrnutí rezervace. Krok 7: chyba `BOT_CHECK_FAILED`. Databáze: p1 je o 1 větší než p0, p2 se rovná p1; po krocích 5, 6 a 7 v tabulce rezervací žádný řádek s jedinečným jménem ani telefonem a počet záznamů o vytvoření rezervace i počítadlo adresy se nezměnily.

## TC-10-31: Znovu odeslaný původní formulář po smazání s novým platným řešením projde všemi kontrolami jako nová rezervace

- **AK:** US-10/AK15
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Jako v TC-10-30. Test navíc potřebuje dvě nová platná řešení kontroly ALTCHA a cizí rezervaci X na tentýž čas 10:00 dne D. Ukazuje, že po smazání platí všechny kontroly (i obsazený čas) a že se vrátí nová rezervace, ne smazaná.
- **Kroky:**
  1. Test si zapíše počet uložených rezervací počítaných pro adresu klienta (p0).
  2. Klient odešle formulář „u nás“ na 10:00 dne D v prohlížeči. Test požadavek zachytí a počká na potvrzení.
  3. Test si přečte řádek rezervace (staré `id`) a počítadlo (p1).
  4. Majitelka rezervaci smaže (dvě kliknutí) a počká na přepnutí na přehled správy. Test si zapíše počítadlo (p2).
  5. Test zapíše cizí rezervaci X na 10:00 dne D a přejmenuje službu „A“ v databázi (služba zůstane tatáž, změní se jen název).
  6. Test pošle kopii zachyceného požadavku s novým platným řešením (stejný `formToken`).
  7. Test se podívá do databáze (řádky podle jména a telefonu, počítadlo).
  8. Test cizí rezervaci X smaže.
  9. Test pošle kopii zachyceného požadavku s dalším novým platným řešením (stejný `formToken`).
  10. Test se podívá do databáze.
- **Očekávaný výsledek:** Po smazání se opakované odeslání bere jako nové. S obsazeným časem se odmítne a po uvolnění času se uloží jako nová rezervace s novým `id`. Smazaná rezervace se nevrátí.
- **Důkaz:** Krok 6: stav 200 s chybou `SLOT_TAKEN`. Po kroku 7: v tabulce rezervací žádný řádek klienta a počítadlo se rovná p2. Krok 9: stav `saved` a shrnutí s jménem, telefonem a **novým** názvem služby (ne starým). Po kroku 10: právě jeden řádek s jedinečným jménem a právě jeden s telefonem, jeho `id` je jiné než staré; právě jeden nový záznam o vytvoření rezervace s novým `id` (staré `id` má záznam o vytvoření a o smazání); začátek 10:00 dne D, čekající; počítadlo je p2 + 1.

## TC-10-34: Po smazání se stejný formulář odmítne i při vypnuté službě, chybějícím jménu a dosaženém limitu adresy

- **AK:** US-10/AK15
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Jako v TC-10-30: formulář odeslaný v prohlížeči, zachycený požadavek, rezervace smazaná majitelkou. Test navíc potřebuje čtyři nová platná řešení kontroly ALTCHA. Ukazuje, že po smazání se nepřeskočí ani ostatní kontroly veřejného odeslání. Jejich podrobné zkoušení (hranice, uzávěrka, limit na telefon) patří US-05, US-02 a US-06.
- **Kroky:**
  1. Klient odešle formulář „u nás“ na 10:00 dne D v prohlížeči. Test požadavek zachytí a počká na potvrzení.
  2. Majitelka rezervaci smaže (dvě kliknutí).
  3. Test vypne službu „A“ v databázi, pošle kopii zachyceného požadavku s novým platným řešením a podívá se do databáze.
  4. Test službu „A“ znovu zapne, pošle kopii s prázdným jménem a novým platným řešením a podívá se do databáze.
  5. Test doplní do počítadla adresy klienta řádky tak, aby jich bylo 10 za poslední hodinu, pošle kopii s novým platným řešením a podívá se do databáze.
  6. Test doplněné řádky smaže, pošle kopii se všemi údaji platnými a s novým platným řešením a podívá se do databáze.
- **Očekávaný výsledek:** Kopie z kroků 3 až 5 se odmítnou a nic neuloží. Kopie z kroku 6, ve které je všechno platné, se uloží jako nová rezervace. Odmítnutí tedy způsobila právě jen ta jedna vlastnost kopie.
- **Důkaz:** Odpovědi stavu 200: krok 3 chyba `SERVICE_NOT_FOUND`, krok 4 chyba `INVALID_INPUT`, krok 5 chyba `IP_LIMIT`, krok 6 stav `saved`. Databáze po krocích 3 až 5: v tabulce rezervací žádný řádek s jedinečným jménem ani telefonem, počet záznamů o vytvoření rezervace beze změny. Po kroku 6: právě jeden řádek klienta s novým `id`, čekající.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují. Dávka přebírá beze změny oddíl „Pro automatizaci, Společné“ z `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (přihlášená majitelka podle US-08, data a den D, hodiny serveru na dnešek 12:00 kromě AK15, ovládací prvky a lokátory, formuláře správy čtou odpověď před hláškou, čtení odpovědi akce, zachycení a opakování požadavku, důkaz databází, obsazený čas, úklid, odpověď, která není očekávaná, selhání zápisu auditu, pomocníci pro buildera). Tady jsou jen doplňky a odchylky.

### Společné

- **Jak se maže.** Detail rezervace má formulář „Smazat rezervaci“ (`app_src/src/app/sprava/rezervace/[id]/detail-forms.tsx:124-146`). První odeslání (tlačítko „Smazat rezervaci“) nic nesmaže: server vrátí upozornění s otiskem operace (`api.ts:749-750`) a formulář ukáže větu „Rezervace zmizí natrvalo a nepůjde obnovit. V auditu zůstane jen datum a čas.“ (`role="alert"`) a tlačítko „Smazat natrvalo“. Teprve druhé odeslání s tímto otiskem rezervaci smaže a majitelku přesměruje na `/sprava` (`admin-actions.ts:264-277`). Mazat jde rezervaci v jakémkoli stavu (`api.ts:728`, štítek `kód`: spec M-11 říká „smaže rezervaci“ a běžný konec rezervace je zrušení). Texty se berou z `data/` (zdroj `app_src/src/texts/cs.ts:128-132`, štítek `kód`).
- **Odpověď akce a hláška.** Platí pravidlo o `useActionState` (`docs/decisions.md`, 2026-12-12): test před každým kliknutím začne čekat na odpověď právě toho odeslání (požadavek POST s hlavičkou `next-action`), přečte její stav HTTP a výsledek akce a hlášku i databázi čte až po ní; platí i pro přípravné kroky a první krok smazání (výsledek `"status":"confirm"` a pole `fingerprint`). Odpověď úspěšného smazání je HTTP 200 s hlavičkou `x-action-redirect` ve tvaru `<cesta>;<typ>`, jejíž část před středníkem je `/sprava` (příponu test nekontroluje; ověřeno v nainstalovaném Next.js, `app_src/node_modules/next/dist/server/app-render/action-handler.js:860-865, 267`). U skutečného kliknutí test ověří odpověď akce i cílovou adresu `/sprava` a smazání dokládá databází. U odmítnutí formulář „Smazat rezervaci“ po akci na stránce zůstane (nezávisí na stavu rezervace, `detail-section.tsx:138`), proto se tam hláška `role="alert"` (např. `STALE`) ověřuje i v DOM; kód chyby se čte z výsledku akce (`"code":"STALE"`, `"code":"BOOKING_NOT_FOUND"`). Když rezervace v druhé záložce zmizela, stránka se po akci vykreslí jako „Stránka nenalezena“ a hlášku v DOM nezobrazí (`detail-section.tsx:18-21`).
- **Záznam o smazání.** Server zapíše `booking.deleted` s `actor = 'owner'`, `entity_id` = `id` smazané rezervace, `before` s klíči `status`, `startsAt` (okamžik ve formátu ISO), `location`, `serviceName` a `after` = null (`api.ts:754-760`, štítek `kód`: spec M-11/AK1 žádá „datum a čas, bez osobních údajů“, ostatní klíče jsou z kódu). Databáze dovolí v záznamu rezervace jen známé klíče s textovými hodnotami a odmítne jméno, telefon, adresu a poznámku (`app_src/src/modules/audit/db/schema.ts:10-27, 59-66`); obsah záznamů bez osobních údajů jako vlastnost patří do TK-06, tady se jen ověří, že záznam o smazání jedinečné jméno, telefon, adresu ani poznámku testu neobsahuje.
- **Selhání zápisu auditu při smazání.** Pravidlo se musí zapsat podle `entity_id`, ne podle začátku jména klienta: spouštěč kontroluje jméno v tabulce `bookings` (`scripts/lib/test-db.mjs:253-278`), ale smazaná rezervace v té chvíli, v téže transakci, už neexistuje, takže pravidlo podle jména by nezabralo. Pomocník `TestAuditFailure.arm` umí zatím jen jméno (viz „Pro buildera“ v první dávce).
- **Nabídka klienta.** Seznam časů se čte pro den D, službu „A“ a místo „U nás“ (`pages/booking-offer.ts`). Čas rezervace R (10:00 až 11:00, „u nás“, den D, služba 60 minut, mřížka 30 minut, pauza u nás 0) obsazuje začátky 9:30, 10:00 a 10:30 (`availability.ts:69-70, 111-124`), dokud R je čekající nebo potvrzená; po smazání se nabízí. Zrušená rezervace čas neobsazuje (`repository.ts:16-21`). Seznam „základ“ se čte před zápisem R, aby „před“ a „po“ šly porovnat s čistým stavem.
- **Každé odeslání vlastní odpovědí.** Platí i pro přípravné kroky a první krok smazání. Úklid při pádu běží podle všech vlastních `id` (u AK15 původního i nového), jmen, telefonů a vlastní adresy z `x-forwarded-for`. Kódy chyb, čísla verzí a tvar záznamů auditu jsou z kódu (štítek `kód`).
- **ALTCHA (jen AK15).** Test pracuje jako v `docs/test-cases/US-05-odolnost-odeslani.md` (Společné zásady, zachycený požadavek a druhé platné řešení): první odeslání proběhne v prohlížeči se skutečným widgetem, požadavek se zachytí; další platná řešení spočítá test v Node. U AK15 se hodiny serveru nenastavují (odchylka od zásady o hodinách serveru na dnešek 12:00): výzvu ALTCHA vystavuje server s vypršením podle svých hodin (`protection/api.ts:34`, spike v `docs/decisions.md`, Řízení času aplikace) a widget v prohlížeči, který běží na skutečném čase, spouští časovač vypršení podle `expiresAt`. Posunuté hodiny serveru by proto mohly výzvu před odesláním prohlásit za prošlou. Den D na hodinách serveru nezávisí, takže test běží na skutečném čase. Výzva platí 10 minut (`app_src/src/modules/protection/domain/rules.ts:5`). Prošlá výzva se odmítne jako `BOT_CHECK_FAILED` ještě před kontrolou použití (`protection/api.ts:57`), takže by opakování po 10 minutách nedalo `BOT_CHECK_USED`. Test proto pošle opakování do 5 minut od vystavení původní výzvy (čas měří od odeslání prvního formuláře); když by to nestihl, je to `BLOKOVÁNO: příprava trvala příliš dlouho`, ne chyba aplikace. Nová řešení získává těsně před každým použitím.
- **Počítadlo adresy (jen AK15).** Tabulka `booking_submissions` (sloupce `client_key`, `saved_at`) počítá uložené rezervace adresy za poslední hodinu, limit 10 (`protection/domain/rules.ts:8-9`, spec R-18/AK3). Smazání rezervace řádky počítadla nemění (`deleteRow` na ně nesahá, štítek `kód`: spec mlčí, jestli se smazaná rezervace dál počítá). Test proto čte počítadlo vlastní adresy před prvním odesláním, po uložení a po smazání (`TestAudit.submissionsFor`). Hodnoty se porovnávají jako rozdíl, ne jako absolutní číslo (tabulku jiné testy neuklízejí).
- **Úklid ALTCHA.** Řádky `altcha_used_challenges` s `challenge_id` použitých výzev maže aplikace sama po vypršení výzvy (`protection/db/schema.ts:4-5`, další uložení volá `forgetOld`) a jsou jedinečné, takže cizí testy neovlivní; sada je neuklízí. Řádky počítadla adresy, které test doplnil v TC-10-34, smaže po testu vlastník databáze (podle vlastní adresy z `x-forwarded-for`).

### TC-10-21

- Rezervace R s poznámkou jako jedinečným textem (aby šlo hledat osobní údaje). Krok 1 měří „základ“ před zápisem R; krok 2 „před“ s existující R. Seznam „před“ je „základ“ bez 9:30, 10:00 a 10:30.
- Odpovědi: první krok smazání HTTP 200 s `"status":"confirm"` a otiskem; druhý krok HTTP 200 s `x-action-redirect` `/sprava` a bez `"status":"error"`; potom cílová adresa prohlížeče je `/sprava`.
- Databáze po kroku 6: `booking.deleted` s `actor = 'owner'`, `before` `status = 'pending'`, `location = 'studio'`, název služby a `startsAt` rovný začátku R (porovnání okamžiků), `after` = null. Auditní log (krok 9, `/sprava/audit?rezervace=<id>`): řádek „Rezervace smazána“ s označením „smazaná rezervace“, začátek 10:00 a datum dne D v podobě, v jaké je UI zobrazuje (`audit-text.ts:24-26`, `formatDateTime` z `app_src/src/app/format.ts`, štítek `kód`).

### TC-10-22

- Rezervace P je u klienta doma s adresou, Z je zrušená („u nás“, `cancelled_by = 'owner'`). Odpovědi prvního kroku smazání (HTTP 200, `"status":"confirm"`) i druhého kroku (HTTP 200, bez kódu chyby, `x-action-redirect` začíná `/sprava`) test čte u P i u Z.
- Kontroly: „před“ pro obě místa neobsahuje žádný z časů obsazených P (pro „u klienta doma“ s pauzou na přesun pět začátků 9:00, 9:30, 10:00, 10:30, 11:00; viz TC-10-06 v první dávce); 13:00 je v „základu“ i v „před“ (Z čas neobsazuje). „Po P“ se rovná „základu“, „po Z“ se rovná „po P“.

### TC-10-23

- Odpovědi: první krok smazání HTTP 200 s `"status":"confirm"`. Nabídka klienta po kroku 2 (10:00 neobsahuje) i po kroku 4.

### TC-10-24

- Požadavky: z detailu R první odeslání (bez pole `confirm`) a druhé odeslání („Smazat natrvalo“, s polem `confirm`, jehož otisk server vydal); z detailu S druhé odeslání. Odeslání druhých požadavků se v prohlížeči zruší (`page.route` s `abort`). Kód: server maže jen při přesné shodě otisku (`api.ts:749-750`, `fingerprint` obsahuje operaci, `id` a verzi, štítek `kód`: spec M-11 říká „před smazáním se aplikace zeptá“).
- Kopie jdou přes `context.request`; úspěšná kopie v kroku 8 s `maxRedirects: 0`. U kopií se ověřuje odpověď a databáze, ne adresa stránky (kopie záložku nenaviguje; navigaci po skutečném kliknutí dokládá TC-10-21).
- Odpovědi kroků 3 až 6: HTTP 200, výsledek `"status":"confirm"` s polem `fingerprint` pro `id` R a verzi 1 (kód: `admin-actions.ts:83-87`, `api.ts:749-750`), bez `"status":"error"`; u kroku 6 se `fingerprint` nerovná otisku S. Krok 8: první odpověď nese `"status":"confirm"` s otiskem rovným otisku z druhého požadavku, druhá odpověď je HTTP 200 s `x-action-redirect` s částí před středníkem `/sprava` a bez `"status":"error"`. Databáze po každém kroku 3 až 6: řádek R, `version = 1`, žádný `booking.deleted`. Po kroku 9: R není, právě jeden `booking.deleted`, S existuje bez záznamu o smazání.

### TC-10-25

- Pravidlo selhání auditu pro akci `booking.deleted` a `entity_id` = `id` R (podle odchylky ve Společných zásadách; test ho po sobě smaže i při pádu). Zásah pravidla test doloží nezávisle na aplikaci: v transakci, kterou vždy vrátí zpět, vloží do `audit_log` záznam `booking.deleted` s `entity_id` = `id` R a očekává chybu spouštěče „qa: forced audit_log failure“ (`scripts/lib/test-db.mjs:253-278`).
- Kód: smazání a audit jsou v jedné transakci a chyba se zachytí v akci a vrátí `UNEXPECTED` (`api.ts:752-760`, `admin-actions.ts:77-82`). Důkaz, že pravidlo zabralo při pokusu aplikace, je kontrast: stejný postup s pravidlem skončí `UNEXPECTED` a beze změny, po smazání pravidla projde (viz TC-10-13 v první dávce).
- Odpověď kroku 3 (HTTP 200, `"code":"UNEXPECTED"`) a prvek s rolí `alert` s textem `UNEXPECTED` z `data/`; adresa zůstane detailem R. Snímek „před“ (řádek R všechna pole, záznamy auditu): po pokusu `status = 'pending'`, `version = 1`, žádný `booking.deleted`. Jakákoli změna proti snímku, včetně smazané rezervace, je pád testu (aplikace rollback nedodržela), ne `BLOKOVÁNO`. `BLOKOVÁNO: pravidlo selhání auditu nezabralo` je jen tehdy, když nezávislý důkaz chybu spouštěče nevyvolal. Po kroku 7: řádek R není, právě jeden `booking.deleted`.

### TC-10-26

- Úprava ve druhé záložce změní poznámku a zvýší verzi (`api.ts:402`). Odpověď kroku 4: HTTP 200 s `"code":"STALE"` a prvek s rolí `alert` s textem `STALE` z `data/` (formulář smazání na stránce zůstane). Před kliknutím v kroku 6 záložka A nabízí „Smazat rezervaci“ a „Smazat natrvalo“ tam není.

### TC-10-27

- Požadavek druhého odeslání má verzi 1 a otisk pro verzi 1; příprava zvýší `version` na 2 přímo v databázi. Kód: smazání kontroluje nejdřív verzi (`api.ts:748`) a potom otisk, který verzi obsahuje (`api.ts:749-750`); test case prověřuje, že otisk není zbytečný a že samotné číslo verze nestačí.
- Odpověď kroku 4: HTTP 200, výsledek akce má `"status":"confirm"` a pole `fingerprint` rovné otisku pro `id` R a verzi 2. Čte se přímo toto pole výsledku, ne podřetězec v celém těle: tělo nese i `values` s odeslaným starým otiskem v poli `confirm` (`admin-actions.ts:62-66, 84`), takže hledání starého otisku v těle by selhalo i na správné aplikaci. Starý otisk (pro verzi 1) se nesmí rovnat poli `fingerprint`.
- Odpověď kroku 3: HTTP 200 s `"code":"STALE"`. Databáze po krocích 3 a 4: R existuje, `version = 2`, žádný `booking.deleted`. Po kroku 7: řádek R není, právě jeden `booking.deleted`.

### TC-10-28

- Kola: 1. potvrzení ve druhé záložce (vznikne karta klienta, kterou test po sobě uklidí; pořadí úklidu je rezervace před kartou), 2. zrušení „Ruším já“, 3. smazání (dvojí odeslání). Odpovědi 1. a 2. kola: `"code":"STALE"` a `alert` s textem `STALE`; 3. kola: `"code":"BOOKING_NOT_FOUND"` (hlášku v DOM test nevyžaduje, stránka se vykreslí jako „Stránka nenalezena“). Databáze: 1. kolo `status = 'confirmed'`, `version = 2`, jediný záznam rezervace `booking.confirmed`; 2. kolo `status = 'cancelled'`, `cancelled_by = 'owner'`, `version = 2`, jediný `booking.cancelled`; 3. kolo řádek R není a je právě jeden `booking.deleted`.

### TC-10-29

- Kód: jméno se k záznamu doplňuje z tabulky `bookings` podle `entity_id` a když řádek není, vypíše se „smazaná rezervace“ (`app_src/src/app/sprava/audit/audit-section.tsx:32-35`, text `app_src/src/texts/cs.ts:328`, štítek `kód`). Čtení auditního logu jako takové patří US-18 a obsah záznamů bez osobních údajů TK-06; tady se ověřuje jen označení smazané rezervace.
- U R i L majitelka upraví poznámku (`booking.updated`), R navíc zruší (`booking.cancelled`) a nakonec smaže (`booking.deleted`). Výpis se filtruje na jednu rezervaci (`?rezervace=<id>`); jméno se doplňuje stejným kódem bez ohledu na filtr, takže neodfiltrovaný výpis jinou cestu kódu nezkouší.
- Text stránky R se hledá hned v kroku 5, ne až po otevření výpisu L. Databáze: u R tři záznamy (`booking.updated`, `booking.cancelled`, `booking.deleted`), řádek R neexistuje.

### TC-10-30

- Klient odešle formulář v prohlížeči se skutečným widgetem, požadavek se zachytí; kopie se posílá podle US-05 (TC-05-34): stejný `formToken` a řešení ALTCHA, které první odeslání spotřebovalo. Kód: opakované odeslání se pozná podle `formToken` jen u rezervace, která existuje (`app_src/src/modules/bookings/api.ts:175-176`); po smazání se bere jako nové odeslání a řešení ALTCHA se zkontroluje a spotřebované se odmítne (`api.ts:163, 179-181`, `protection/api.ts:77`, kód `BOT_CHECK_USED`, štítek `kód`: AK žádá „všechny kontroly včetně ALTCHA“). Kopie bez pole `altcha` skončí `BOT_CHECK_FAILED` (`protection/api.ts:55`).
- Odpověď kroku 6: HTTP 200 s `"status":"error"` a `"code":"BOT_CHECK_USED"`, bez `"status":"saved"` a bez klíče `summary`. Jméno klienta se v těle nehledá: chybová odpověď vrací vyplněné hodnoty formuláře (`values`, včetně jména), aby se formulář nevyprázdnil (`app_src/src/app/actions.ts:20-23, 32-38, 58`). Odpověď kroku 7: `"status":"error"` a `"code":"BOT_CHECK_FAILED"`.
- Počítadlo (`TestAudit.submissionsFor`): p1 = p0 + 1 (uložená rezervace se počítá), p2 = p1 (smazání nic neubere, štítek `kód`); po krocích 6 a 7 se rovná p2. Počet `booking.created` (celkový, jako rozdíl) se nemění. Úklid řešení: viz „Úklid ALTCHA“.

### TC-10-31

- Navazuje na TC-10-30. Nová řešení spočítá test v Node na skutečném čase serveru (US-05, druhé platné řešení; hodiny se u AK15 nenastavují), dvě, vždy těsně před odesláním. Cizí rezervace X zapsaná přímo do databáze na čas 10:00 dne D (příprava, uklidí ji fixtura). Přejmenování služby „A“ v kroku 5 je příprava: služba se hledá a uklízí podle `id`, ne podle názvu. Tato dávka pokrývá jen to, co se mění smazáním: kontrolu `formToken` (po smazání nic nevrací), ALTCHA, obsazený čas a nový záznam i počítadlo; ostatní kontroly viz TC-10-34.
- Krok 6: odpověď HTTP 200 s `"code":"SLOT_TAKEN"` (řešení se i tak spotřebuje, `protection/api.ts:69-72`). Řádky bookings a počítadlo po kroku 6 přečte test ihned (krok 7), ne až na konci. Krok 9: stav `saved`, shrnutí s jménem, telefonem a novým názvem služby (shrnutí neobsahuje `id`, proto odliší nový zápis od starého nový název). Krok 10: právě jeden řádek s jedinečným jménem a jeden s telefonem; jeho `id` je jiné než staré; právě jeden `booking.created` s novým `id` (staré `id` má `booking.created` a `booking.deleted`); `status = 'pending'`, začátek 10:00 dne D; počítadlo po kroku 6 se rovná p2 a po kroku 9 je p2 + 1.

### TC-10-34

- Kopie požadavku s polem změněným v těle (`support/replay.ts`: výměna `altcha`, `name`; vyjmutí pole). Čtyři nová řešení, každé spočítané těsně před použitím a s odlišným identifikátorem výzvy. Kód: neaktivní služba dá `SERVICE_NOT_FOUND` (`services/api.ts:26-29`), prázdné jméno `INVALID_INPUT` (kontrola polí před ALTCHA, `api.ts:160-161`, tedy řešení se u kroku 4 nespotřebuje), limit adresy `IP_LIMIT` (`protection/api.ts:78-79`, `rules.ts:8, 18-20`); štítek `kód` (AK říká jen „všechny kontroly“).
- Krok 5: test zjistí počet řádků počítadla vlastní adresy za poslední hodinu a doplní do 10 (řádky s `client_key` rovným vlastní adrese a `saved_at` v poslední hodině). Po testu je smaže (vlastník databáze). Služba „A“ se po kroku 3 vrací do původního stavu (zapnutá) i při pádu.
- Krok 6 je kontrolní větev: po vrácení všeho do pořádku se stejná kopie uloží, takže odmítnutí v krocích 3 až 5 způsobila vždy jen jedna vlastnost.
