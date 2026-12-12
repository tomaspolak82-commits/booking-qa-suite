# Test casy: Přiřazení rezervace ke klientovi

Story: US-16

## Rozsah

- US-16/AK1
- US-16/AK2
- US-16/AK3
- US-16/AK4
- US-16/AK5
- US-16/AK6
- US-16/AK7
- US-16/AK8
- US-16/AK9
- US-16/AK10
- US-16/AK11
- US-16/AK12
- US-16/AK13
- US-16/AK14

## Odloženo

Žádné. Všech 14 kritérií story je v Rozsahu. Co story vyjmenovává jako „Mimo rozsah“ (seznam klientů, karta a poznámky: US-17; samotné potvrzení a souběh potvrzení, zrušení a úpravy: US-10; ruční zápis a jeho kontroly: US-12; oprávnění: TK-02), řeší jiné dávky. Žádné kritérium US-16 jiná dávka nepokrývá.

## Otázky pro zadavatele

Žádné.

## TC-16-01: Nabídka klientů má „Nový klient“, nahoře shodu a pod ní ostatní podle abecedy

- **AK:** US-16/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Čeká jedna rezervace R (jméno N, telefon P). V kartotéce je klient A se stejným telefonem P a jiným jménem a klient B se stejným jménem N a jiným telefonem. Dál jsou tam čtyři klienti bez shody s příjmeními Cibulka, Čermák, Hrubý a Chalupa.
- **Kroky:**
  1. Majitelka otevře přehled rezervací.
  2. Majitelka otevře nabídku „Klient“ u rezervace R v liště „Čeká na potvrzení“.
  3. Majitelka si přečte všechny volby nabídky.
  4. Majitelka otevře detail rezervace R.
  5. Majitelka otevře nabídku „Klient“ v detailu.
  6. Majitelka si přečte všechny volby nabídky.
- **Očekávaný výsledek:** V obou nabídkách je volba „Nový klient“. Klienti A a B jsou nahoře, ve skupině „Stejný telefon nebo jméno“. Pod nimi je skupina „Ostatní klienti“ a v ní čtyři klienti ve správné české abecedě: Cibulka, Čermák, Hrubý, Chalupa. A a B v ostatních nejsou.
- **Důkaz:** Pohled majitelky: volby obou nabídek, jejich skupiny a pořadí.

## TC-16-02: Shoda jména platí i bez ohledu na velikost písmen a diakritiku

- **AK:** US-16/AK1, US-16/AK3
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Čeká rezervace R se jménem „Nováková“ a jedinečným dodatkem. V kartotéce je klient M se stejným jménem psaným malými písmeny a bez háčků a čárek („novakova“ a stejný dodatek) a s jiným telefonem. Dál je tam klient Z se jménem „Novakova“ a stejným dodatkem, ke kterému je připsán ještě jeden znak, a s jiným telefonem. Klient T má telefon rezervace R, ale poslední číslici jinou.
- **Kroky:**
  1. Majitelka otevře detail rezervace R.
  2. Majitelka otevře nabídku „Klient“.
  3. Majitelka si přečte skupiny a volby.
- **Očekávaný výsledek:** Klient M je ve skupině „Stejný telefon nebo jméno“. Klienti Z a T jsou ve skupině „Ostatní klienti“. Žádná volba není předvybraná, majitelka musí vybrat.
- **Důkaz:** Pohled majitelky: skupiny a volby nabídky.

## TC-16-03: Když shoda není, je předvybraný „Nový klient“ a potvrzení založí kartu

- **AK:** US-16/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Čekají dvě rezervace: R1 u nás a R2 u klienta doma (s adresou). Obě mají jedinečné jméno a telefon. V kartotéce není nikdo se stejným jménem ani telefonem. Jsou tam jiní klienti.
- **Kroky:**
  1. Majitelka otevře přehled rezervací a podívá se na nabídku „Klient“ u R1 v liště.
  2. Majitelka klikne u R1 na „Potvrdit“, aniž by nabídku měnila.
  3. Majitelka otevře detail R2 a podívá se na nabídku „Klient“.
  4. Majitelka klikne v detailu na „Potvrdit“, aniž by nabídku měnila.
- **Očekávaný výsledek:** V krocích 1 a 3 je vybraná volba „Nový klient“. Obě rezervace jsou potvrzené. Každá má novou kartu klienta se jménem, telefonem a u R2 i adresou z rezervace. Detail ukazuje u obou klienta se jménem a telefonem.
- **Důkaz:** Databáze: u obou rezervací stav potvrzená a `client_id` ukazuje na novou kartu s údaji rezervace; karty jsou dvě, každá jedna. Zápis auditu o potvrzení nese číslo karty. Pohled majitelky: klient v detailu.

## TC-16-04: Když shoda je, nic není vybráno a potvrdit jde až po výběru klienta

- **AK:** US-16/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Čeká rezervace R (jméno N, telefon P). V kartotéce je klient M se stejným telefonem P a jiným jménem.
- **Kroky:**
  1. Majitelka otevře přehled rezervací a podívá se na nabídku „Klient“ u R v liště.
  2. Majitelka klikne na „Potvrdit“, aniž by klienta vybrala.
  3. Majitelka v nabídce vybere klienta M.
  4. Majitelka klikne na „Potvrdit“.
- **Očekávaný výsledek:** V kroku 1 není vybrán nikdo, nabídka ukazuje výzvu „Vyberte klienta“. Po kroku 2 se rezervace nepotvrdí a zůstane čekající. Po kroku 4 je rezervace potvrzená a patří klientovi M. Nová karta nevznikne.
- **Důkaz:** Databáze: po kroku 2 stav čekající a rezervace bez klienta; po kroku 4 stav potvrzená, `client_id` je klient M, žádná nová karta, karta M beze změny. Zápis auditu o potvrzení nese číslo klienta M.

## TC-16-05: Potvrzení bez výběru klienta, nebo s neexistujícím klientem, server odmítne

- **AK:** US-16/AK3
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Čeká rezervace R (jméno N, telefon P). V kartotéce je klient M se stejným telefonem P.
- **Kroky:**
  1. Majitelka otevře detail rezervace R.
  2. Test vypne kontrolu prohlížeče u formuláře potvrzení.
  3. Majitelka klikne na „Potvrdit“, aniž by klienta vybrala.
  4. Test pošle stejné potvrzení s číslem klienta, který neexistuje.
  5. Majitelka znovu otevře detail rezervace R, v nabídce vybere klienta M a klikne na „Potvrdit“.
- **Očekávaný výsledek:** Po kroku 3 se ukáže hláška „Vyberte prosím klienta z nabídky.“ a nic se neuloží. Po kroku 4 server potvrzení odmítne stejnou hláškou „Vyberte prosím klienta z nabídky.“ a rezervace zůstane čekající, bez klienta, bez nové karty. Po kroku 5 je rezervace potvrzená a patří klientovi M, nová karta nevznikne.
- **Důkaz:** Databáze: po krocích 3 a 4 stav čekající, verze beze změny, `client_id` prázdné, žádná nová karta, žádný záznam auditu o potvrzení; po kroku 5 stav potvrzená, `client_id` klienta M, žádná nová karta, karta M beze změny, zápis auditu o potvrzení nese číslo klienta M. Odpověď serveru: odmítnutí s kódem `CLIENT_NOT_FOUND`. Pohled majitelky: hláška u kroku 3, v detailu klient M po kroku 5.

## TC-16-06: Když selže zápis auditu, neuloží se ani potvrzení, ani nová karta

- **AK:** US-16/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Čeká rezervace R. V kartotéce není nikdo se stejným jménem ani telefonem, takže je předvybraný „Nový klient“. Zápis auditu o potvrzení R je připravený k selhání.
- **Kroky:**
  1. Majitelka otevře detail rezervace R.
  2. Majitelka klikne na „Potvrdit“.
  3. Test odstraní příčinu selhání.
  4. Majitelka klikne na „Potvrdit“ ještě jednou.
- **Očekávaný výsledek:** Po kroku 2 se ukáže hláška „Něco se pokazilo. Zkuste to prosím znovu.“ a rezervace zůstane čekající. Nevznikne žádná karta klienta a žádný záznam auditu. Po kroku 4 se potvrzení povede, vznikne jedna karta a rezervace jí patří.
- **Důkaz:** Databáze: po kroku 2 stav čekající, verze beze změny, `client_id` prázdné, žádná karta s údaji R, počet záznamů auditu o vzniku karty stejný jako před krokem 2, žádný záznam o potvrzení R; po kroku 4 stav potvrzená, jedna karta, jeden záznam o potvrzení a jeden o vzniku karty.

## TC-16-07: Opakované potvrzení s jinou volbou nezaloží druhou kartu a nic nezmění

- **AK:** US-16/AK5
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Čeká rezervace R. V kartotéce není nikdo se stejným jménem ani telefonem. Je tam jiný klient E. Majitelka má otevřené tři záložky: přehled rezervací (lišta), detail R a ještě jeden detail R. Všechny ukazují R jako čekající.
- **Kroky:**
  1. Majitelka v prvním detailu klikne na „Potvrdit“ s volbou „Nový klient“.
  2. Majitelka ve druhém detailu vybere klienta E a klikne na „Potvrdit“.
  3. Majitelka v záložce s přehledem klikne u R na „Potvrdit“ s volbou „Nový klient“.
- **Očekávaný výsledek:** Po kroku 1 je R potvrzená a má novou kartu. Krok 2 se odmítne hláškou, že rezervace už nečeká na potvrzení. Krok 3 se také neprojeví. Rezervace zůstane u nové karty, klient E ji nedostane a druhá karta nevznikne.
- **Důkaz:** Databáze: po kroku 1 jedna karta s údaji R, `client_id` ukazuje na ni, verze 2, jeden záznam auditu o potvrzení; po krocích 2 a 3 totéž beze změny, klient E nemá žádnou rezervaci. Pohled majitelky: hláška u kroku 2.

## TC-16-08: Souběžné potvrzení téže rezervace nezaloží druhou kartu

- **AK:** US-16/AK5
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Dvě kola. V každém kole je nová čekající rezervace R bez shody v kartotéce a otevřené dvě záložky s jejím detailem. V kartotéce je klient E.
- **Kroky:**
  1. V prvním kole majitelka v obou záložkách nechá „Nový klient“ a obě potvrzení odešle současně.
  2. Test přečte stav rezervace a karet.
  3. V druhém kole majitelka v první záložce nechá „Nový klient“, v druhé vybere klienta E a obě potvrzení odešle současně.
  4. Test přečte stav rezervace a karet.
- **Očekávaný výsledek:** V každém kole se potvrdí právě jedno potvrzení, druhé se odmítne s hláškou, že rezervace už nečeká. V prvním kole vznikne právě jedna karta. Ve druhém kole platí buď „Nový klient“ a vznikne jedna karta, nebo klient E a žádná karta nevznikne. Rezervace nikdy nepatří dvěma klientům.
- **Důkaz:** Databáze po každém kole: stav potvrzená, verze 2, `client_id` odpovídá vítězné volbě, počet nových karet je 1 nebo 0 podle vítěze, právě jeden záznam auditu o potvrzení.

## TC-16-09: Klient se stejným telefonem se k rezervaci nepřiřadí sám

- **AK:** US-16/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. V kartotéce je klient C s telefonem P (uloženým ve tvaru „777 123 456“). Klient (návštěvník webu) odešle v druhém okně rezervaci s jiným jménem a týmž telefonem P, ale zapsaným jinak („+420 777 123 456“).
- **Kroky:**
  1. Klient odešle rezervaci s telefonem P zapsaným jinak než u karty C.
  2. Majitelka otevře přehled rezervací a najde novou rezervaci v liště.
  3. Majitelka se podívá na nabídku „Klient“ u této rezervace.
  4. Majitelka klikne na „Potvrdit“, aniž by klienta vybrala.
- **Očekávaný výsledek:** Rezervace je čekající a nepatří žádnému klientovi. V nabídce je klient C mezi shodami (telefon se pozná i při jiném zápisu), ale není vybraný. Po kroku 4 se rezervace nepotvrdí, zůstane bez klienta. Klient C nemá žádnou rezervaci.
- **Důkaz:** Databáze: po kroku 1 a po kroku 4 řádek rezervace s prázdným `client_id` a stavem čekající; klient C beze změny a bez rezervace.

## TC-16-10: Úprava karty klienta nezmění jméno, telefon a adresu v rezervaci

- **AK:** US-16/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Klient C má potvrzenou rezervaci R u klienta doma s jeho jménem, telefonem a adresou. Karta C má stejné údaje.
- **Kroky:**
  1. Majitelka otevře detail rezervace R a přečte jméno, telefon a adresu.
  2. Majitelka přes odkaz „Karta klienta“ otevře kartu C.
  3. Majitelka změní na kartě jméno, telefon a adresu na nové hodnoty.
  4. Majitelka klikne na „Uložit kontakty“.
  5. Majitelka znovu otevře detail rezervace R.
  6. Majitelka otevře přehled dne rezervace R.
- **Očekávaný výsledek:** Karta má nové hodnoty. Detail i přehled ukazují u R pořád původní jméno, telefon a adresu. Rezervace pořád patří klientovi C.
- **Důkaz:** Databáze: karta C má nové jméno, telefon a adresu; rezervace R má původní jméno, telefon a adresu a pořád `client_id` klienta C. Pohled majitelky: detail a přehled s původními údaji.

## TC-16-11: Při ručním zápisu jde vybrat klienta z kartotéky

- **AK:** US-16/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. V kartotéce je klient E, který nemá se zapisovanou rezervací shodu v jménu ani telefonu. Den D je první otevřený den od pozítří.
- **Kroky:**
  1. Majitelka otevře formulář „Zapsat rezervaci“.
  2. Majitelka se podívá na nabídku „Klient“.
  3. Majitelka vyplní službu, místo „u nás“, den D, čas 10:00, jedinečné jméno a jedinečný telefon.
  4. Majitelka v nabídce „Klient“ vybere klienta E.
  5. Majitelka klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** V kroku 2 je vybraný „Nový klient“ a klient E je mezi volbami. Rezervace se uloží jako potvrzená a patří klientovi E. Nová karta nevznikne.
- **Důkaz:** Databáze: řádek rezervace s `client_id` klienta E, žádná karta se jménem a telefonem rezervace, karta E beze změny; zápis auditu o vzniku rezervace nese číslo klienta E. Pohled majitelky: detail rezervace s klientem E.

## TC-16-12: Ruční zápis se shodou v kartotéce se neuloží, dokud majitelka klienta nevybere

- **AK:** US-16/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. V kartotéce je klient M se stejným telefonem P, jaký bude mít zapisovaná rezervace, a jiným jménem. Den D je první otevřený den od pozítří.
- **Kroky:**
  1. Majitelka otevře formulář „Zapsat rezervaci“.
  2. Majitelka vyplní službu, místo „u nás“, den D, čas 10:00, jedinečné jméno a telefon P.
  3. Majitelka klikne na „Zapsat rezervaci“, aniž by nabídku „Klient“ měnila.
  4. Majitelka se podívá na formulář a nabídku „Klient“.
  5. Majitelka v nabídce vybere klienta M a klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Po kroku 3 se rezervace neuloží. Formulář zůstane s vyplněnými hodnotami a ukáže výzvu „V kartotéce je klient se stejným telefonem nebo jménem. Vyberte, ke komu rezervace patří.“ V kroku 4 je klient M mezi shodami a nikdo není vybraný. Po kroku 5 se rezervace uloží jako potvrzená a patří klientovi M. Nová karta nevznikne.
- **Důkaz:** Databáze: po kroku 3 žádný řádek rezervace s tímto jménem a žádná nová karta; po kroku 5 řádek rezervace s `client_id` klienta M, žádná nová karta. Pohled majitelky: výzva a vyplněný formulář po kroku 3.

## TC-16-13: Po nabídce shody stačí vědomě zvolit „Nový klient“ a rezervace se uloží

- **AK:** US-16/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. V kartotéce je klient M se stejným jménem, jaké bude mít zapisovaná rezervace, a jiným telefonem. Den D je první otevřený den od pozítří.
- **Kroky:**
  1. Majitelka vyplní formulář „Zapsat rezervaci“ a klikne na „Zapsat rezervaci“.
  2. Majitelka v nabídce „Klient“ vybere „Nový klient“.
  3. Majitelka klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** Po kroku 1 se rezervace neuloží a formulář nabídne shodu. Po kroku 3 se rezervace uloží jako potvrzená s novou kartou. Klient M ji nedostane.
- **Důkaz:** Databáze: po kroku 1 žádný řádek rezervace; po kroku 3 řádek rezervace s `client_id` nové karty s údaji rezervace, karta M beze změny a bez rezervace.

## TC-16-14: Ruční zápis se shodou nejde dokončit bez volby ani obejít

- **AK:** US-16/AK9
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Jako v TC-16-12. Test má kopii platného odeslání formuláře ručního zápisu, které se v prohlížeči neodeslalo.
- **Kroky:**
  1. Test pošle kopii s volbou „Nový klient“ a bez potvrzení nabídky shody.
  2. Test pošle kopii s volbou „Nový klient“ a se špatným potvrzením nabídky shody.
  3. Test pošle kopii s prázdnou volbou klienta.
  4. Test pošle kopii s volbou klienta, který neexistuje.
- **Očekávaný výsledek:** Kroky 1 a 2 server nepřijme a znovu nabídne shodu. Kroky 3 a 4 server odmítne s výzvou k výběru klienta. Rezervace se v žádném kroku neuloží.
- **Důkaz:** Odpověď serveru u každého kroku. Databáze po každém kroku: žádný řádek rezervace s tímto jménem, žádná nová karta.

## TC-16-15: V detailu potvrzené rezervace jde klienta přiřadit, změnit a změna se zapíše do auditu

- **AK:** US-16/AK10
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Potvrzená rezervace R bez klienta. V kartotéce jsou klienti E a F bez shody s R.
- **Kroky:**
  1. Majitelka otevře detail rezervace R a přečte údaj o klientovi.
  2. Majitelka v nabídce „Klient“ vybere klienta E a klikne na „Uložit klienta“.
  3. Majitelka v nabídce vybere klienta F a klikne na „Uložit klienta“.
  4. Majitelka klikne na „Uložit klienta“ ještě jednou, bez změny výběru.
  5. Majitelka otevře historii rezervace v auditu.
- **Očekávaný výsledek:** V kroku 1 detail ukazuje „zatím nepřiřazen“. Po kroku 2 patří rezervace klientovi E a ukáže se „Uloženo.“. Po kroku 3 patří klientovi F. Po kroku 4 se také ukáže „Uloženo.“, ale nic se nezmění: ani klient, ani verze, ani audit. Historie rezervace v auditu ukáže dva záznamy „Rezervace přiřazena klientovi“, první z „nikdo“ na E, druhý z E na F. Čísla verzí se zvedla jen při krocích 2 a 3.
- **Důkaz:** Databáze: po kroku 2 `client_id` klienta E, po kroku 3 klienta F, po kroku 4 beze změny verze; dva záznamy auditu o přiřazení klienta, první bez původního klienta a s novým E, druhý s původním E a novým F; karty E a F beze změny. Pohled majitelky: údaj o klientovi v detailu a historie v auditu.

## TC-16-16: Volba „Nový klient“ v detailu potvrzené rezervace založí kartu z údajů rezervace

- **AK:** US-16/AK10
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Potvrzená rezervace R bez klienta (jedinečné jméno, telefon, adresa u klienta doma). V kartotéce nikdo se stejným jménem ani telefonem není.
- **Kroky:**
  1. Majitelka otevře detail rezervace R.
  2. Majitelka se podívá na nabídku „Klient“ v detailu.
  3. Majitelka klikne na „Uložit klienta“, aniž by nabídku měnila.
- **Očekávaný výsledek:** V kroku 2 je vybraný „Nový klient“. Po kroku 3 vznikne nová karta se jménem, telefonem a adresou z rezervace a rezervace jí patří. Detail ukazuje nového klienta a změna je v auditu.
- **Důkaz:** Databáze: nová karta s údaji rezervace, `client_id` rezervace ukazuje na ni; záznam auditu o přiřazení klienta bez původního klienta a s novou kartou.

## TC-16-17: V detailu čekající rezervace nejde klienta přiřadit ani změnit

- **AK:** US-16/AK11
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Čekající rezervace R. Klient E v kartotéce. Test má kopii odeslání formuláře „Uložit klienta“ z jiné, potvrzené rezervace, které se v prohlížeči neodeslalo.
- **Kroky:**
  1. Majitelka otevře detail rezervace R.
  2. Majitelka se podívá, jestli je v detailu tlačítko „Uložit klienta“.
  3. Test pošle kopii odeslání s číslem rezervace R a klientem E.
- **Očekávaný výsledek:** V detailu čekající rezervace je klient jen součástí potvrzení (nabídka a tlačítko „Potvrdit“). Tlačítko „Uložit klienta“ tam není. Server požadavek odmítne s hláškou, že klienta jde změnit jen u potvrzené rezervace. Rezervace zůstane čekající a bez klienta.
- **Důkaz:** Odpověď serveru: odmítnutí. Databáze: stav čekající, verze beze změny, `client_id` prázdné, žádný záznam auditu o přiřazení klienta. Pohled majitelky: v detailu není tlačítko „Uložit klienta“.

## TC-16-18: V detailu zrušené rezervace nejde klienta přiřadit ani změnit

- **AK:** US-16/AK12
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Zrušená rezervace R, která patří klientovi C. Klient E v kartotéce. Test má kopii odeslání formuláře „Uložit klienta“ z jiné, potvrzené rezervace, které se v prohlížeči neodeslalo.
- **Kroky:**
  1. Majitelka otevře detail rezervace R.
  2. Majitelka se podívá, jestli je v detailu tlačítko „Uložit klienta“.
  3. Test pošle kopii odeslání s číslem rezervace R a klientem E.
- **Očekávaný výsledek:** V detailu je klient C vidět, ale tlačítko „Uložit klienta“ tam není. Server požadavek odmítne s hláškou, že klienta jde změnit jen u potvrzené rezervace. Rezervace zůstane zrušená a pořád patří klientovi C.
- **Důkaz:** Odpověď serveru: odmítnutí. Databáze: stav zrušená, verze beze změny, `client_id` klienta C, žádný záznam auditu o přiřazení klienta. Pohled majitelky: v detailu není tlačítko „Uložit klienta“.

## TC-16-19: Změna klienta ze zastaralého formuláře se neuloží a stránka ukáže aktuální stav

- **AK:** US-16/AK13
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Potvrzená rezervace R, která patří klientovi C0. V kartotéce je klient C1.
- **Kroky:**
  1. Majitelka otevře detail rezervace R v první záložce.
  2. Majitelka otevře detail R ve druhé záložce a změní poznámku rezervace. Klikne na „Uložit změny“.
  3. Majitelka se vrátí do první záložky, vybere klienta C1 a klikne na „Uložit klienta“.
  4. Majitelka se podívá na první záložku.
  5. Majitelka v první záložce znovu vybere klienta C1 a klikne na „Uložit klienta“.
- **Očekávaný výsledek:** Po kroku 3 se změna neuloží a ukáže se hláška, že se rezervace mezitím změnila a nic se neuložilo. V kroku 4 stránka ukazuje aktuální stav: novou poznámku a pořád klienta C0. Po kroku 5 se změna už uloží, takže odmítnutí způsobila jen zastaralost.
- **Důkaz:** Databáze: po kroku 2 verze o 1 vyšší a nová poznámka; po kroku 3 `client_id` klienta C0, verze beze změny, žádný záznam auditu o přiřazení klienta; po kroku 5 `client_id` klienta C1 a jeden záznam auditu. Pohled majitelky: hláška viditelná ve stránce po jejím překreslení a aktuální stav po kroku 3.

## TC-16-20: Dvě souběžné změny klienta téže rezervace: platí právě jedna

- **AK:** US-16/AK14
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. Dvě kola. V každém kole je potvrzená rezervace R bez klienta, otevřené dvě záložky s jejím detailem a v kartotéce klienti E a F.
- **Kroky:**
  1. V prvním kole majitelka v první záložce vybere klienta E, ve druhé klienta F a obě uložení odešle současně.
  2. Test přečte rezervaci a záznamy auditu.
  3. Ve druhém kole je pořadí odeslání obrácené, jinak je postup stejný.
  4. Test přečte rezervaci a záznamy auditu.
- **Očekávaný výsledek:** V každém kole se uloží právě jedna změna a druhá se odmítne s hláškou, že se rezervace mezitím změnila. Rezervace patří právě jednomu z klientů E a F, a to tomu, jehož změna prošla. Audit má právě jeden záznam o přiřazení.
- **Důkaz:** Databáze po každém kole: `client_id` je E nebo F, verze o 1 vyšší, právě jeden záznam auditu o přiřazení klienta a jeho nový klient odpovídá `client_id`. Odpověď serveru: jedna úspěšná, jedna odmítnutá.

## TC-16-21: Ruční zápis „u klienta doma“ s výchozí volbou „Nový klient“ založí kartu i s adresou

- **AK:** US-16/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. V kartotéce není nikdo se stejným jménem ani telefonem jako zapisovaná rezervace (jiní klienti tam jsou). Den D je první otevřený den od pozítří.
- **Kroky:**
  1. Majitelka otevře formulář „Zapsat rezervaci“.
  2. Majitelka vyplní službu, místo „u klienta“ (doma), adresu, den D, čas 10:00, jedinečné jméno a jedinečný telefon.
  3. Majitelka se podívá na nabídku „Klient“ a nechá ji, jak je.
  4. Majitelka klikne na „Zapsat rezervaci“.
- **Očekávaný výsledek:** V kroku 3 je vybraný „Nový klient“. Rezervace se uloží jako potvrzená a patří nové kartě klienta. Karta má jméno, telefon a adresu z rezervace. Žádný jiný klient rezervaci nedostane.
- **Důkaz:** Databáze: řádek rezervace s `client_id` nové karty, karta má jméno, telefon a adresu rezervace, karta je jen jedna (podle jedinečného telefonu); zápis auditu o vzniku rezervace nese číslo nové karty. Pohled majitelky: detail rezervace s novým klientem.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují. Dávka navazuje na `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (Společné zásady: přihlášená majitelka, odpověď serveru a hlášky, zachycení a opakování požadavku, souběh podle TK-04, co dokazuje uložení, úklid, tvary auditu) a na `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md` (formulář ručního zápisu, data, čas) a jejich zásady nepřekrývá. Jen se na ně odkazuje.

### Společné

- **Místa v kódu.** Nabídka klienta: `app_src/src/app/sprava/client-select.tsx`. Lišta a přehled: `app/sprava/admin-section.tsx:20-30, 73-76, 123` s akcí `confirmAction` (`app/actions.ts:99-110`). Detail: `app/sprava/rezervace/[id]/detail-forms.tsx:22-49` (potvrzení) a `150-187` (přiřazení), `detail-section.tsx:80-118`. Ruční zápis: `rezervace/nova/manual-form.tsx`. Logika: `modules/bookings/api.ts` (`confirmBooking` 625-668, `createManualBooking` 416-485, `assignClient` 873-914), shoda klientů `modules/clients/db/repository.ts:24-39, 55-62`, karta klienta `modules/clients/api.ts:86-113`.
- **Lokátory.** V liště se řádek hledá podle `data-testid="pending-row"` a jedinečného jména; tentýž řádek je i v přehledu dne (`booking-row`), proto vždy zúžit na řádek. Nabídka klienta je pole výběru s přístupným názvem `Klient: <jméno z rezervace>` (`aria-label`, v detailu čekající i potvrzené rezervace, v liště, ne ve formuláři ručního zápisu: tam se jmenuje podle popisku „Klient“). Skupiny mají popisky „Stejný telefon nebo jméno“ a „Ostatní klienti“ (`optgroup`), volba „Nový klient“ má v liště i v detailu popisek `Nový klient: <jméno>` (v ručním zápisu jen „Nový klient“), volby klientů mají popisek `<jméno> · <telefon>` v atributu `label`, ne v obsahu volby. Builder musí hned u prvního testu ověřit, že Playwright takovou volbu najde podle role a názvu; kdyby ne, je to nález, ne důvod číst jména jinak. Tlačítka: „Potvrdit“ s přístupným názvem `Potvrdit: <jméno>`, „Uložit klienta“ (formulář s přístupným názvem „Uložit klienta“), „Uložit kontakty“ na kartě, „Zapsat rezervaci“. Údaj o klientovi v detailu je `data-testid="booking-client"` (text `<jméno> · <telefon>` nebo „zatím nepřiřazen“), odkaz „Karta klienta“. Hláška úspěchu u přiřazení je prvek s rolí `status` („Uloženo.“), chyby prvek s rolí `alert`.
- **Texty.** Berou se z `data/` (zdroj `app_src/src/texts/cs.ts:83-94, 377-397`, štítek `kód`: specifikace znění nepředepisuje): „Vyberte klienta“, „Stejný telefon nebo jméno“, „Ostatní klienti“, „zatím nepřiřazen“, `CLIENT_NOT_FOUND` („Vyberte prosím klienta z nabídky.“), `NOT_PENDING`, `NOT_CONFIRMED`, `STALE`, `UNEXPECTED` a výzva `suggestedHeading` z ručního zápisu.
- **Data.** Rezervace a služba „A“ jako v US-10, zápis `insertOccupying` (stav `pending`, `confirmed` nebo `cancelled`, s `cancelled_by = 'owner'`), jedinečné jméno (jen ASCII, kde test nezkouší diakritiku) a jedinečný telefon `uniquePhone()`. Den D je `firstOpenDayFromDayAfterTomorrow`. Hodiny serveru se pro potvrzení a přiřazení nenastavují (čas nehraje roli, den D se počítá ze skutečného času). U ručního zápisu (TC-16-11 až TC-16-14 a TC-16-21) platí postup z US-12: `serverClock` na dnešek 12:00 v Praze, `requireEmptyDays`, výchozí pravidla a rozvrh. Klienty kartotéky připravuje test přímo do tabulky `clients` (příprava, ne zkoušené chování): jméno 1 až 100 znaků bez mezer na krajích, telefon ve tvaru `NNN NNN NNN`, adresa prázdná nebo 5 až 200 znaků (omezení `clients_name_text`, `clients_phone_format`, `clients_address_text`, migrace 0017). Pro rezervaci přiřazenou ke klientovi sada zatím neumí zapsat `client_id` (viz Pro buildera).
- **Shoda klientů (kód, `repository.ts:24-39`).** Klient se nabídne mezi shodami, když má stejný uložený telefon, nebo stejné jméno bez ohledu na velikost písmen a diakritiku (`clients_name_match`, ICU, `deterministic = false`, `und-u-ks-level1`; ověřeno v dokumentaci PostgreSQL přes Context7: takové srovnání bere „Å“ a „A“, „z“ a „Z“ jako shodné). Pořadí v obou skupinách je podle jména v české abecedě (`cs-x-icu`, Č za C, Ch za H, rozhodnutí 2026-11-10 v aplikaci) a při stejném jménu podle `id`. Specifikace pořadí uvnitř skupiny nepředepisuje (AK1 říká „abecedně“ jen pro ostatní), proto se pořadí uvnitř skupiny shod nekontroluje. Pořadí „Nový klient“ vůči skupině shod AK1 neurčuje (kód: nabídka bez shody začíná „Nový klient“, se shodou je pořadí výzva, shody, „Nový klient“, ostatní); test kontroluje jen to, že „Nový klient“ v nabídce je a že shody jsou před ostatními.
- **Ostatní klienti v nabídce.** Nabídka obsahuje všechny klienty v databázi, i ty z jiných testů, které se neuklidily. Test proto kontroluje jen vlastní klienty a jejich vzájemné pořadí (např. index vlastních voleb), ne celý seznam. Jména pro kontrolu abecedy: příjmení na začátku, jedinečný dodatek za ním (`Cibulka QA<token>`, `Čermák QA<token>`, `Hrubý QA<token>`, `Chalupa QA<token>`), aby rozhodovalo příjmení a ne předpona; očekávané pořadí Cibulka, Čermák, Hrubý, Chalupa (jiné než pořadí podle kódových bodů a jiné než pořadí bez české abecedy).
- **Uložení.** Důkaz je databáze: `bookings` (`status`, `client_id`, `version`, jméno, telefon, adresa, `customer_*`), `clients` (podle jedinečného telefonu nebo jména), `audit_log` podle `entity_id` v pořadí `id`. Tvar auditu (kód, `api.ts`): potvrzení `booking.confirmed` s `before` `{"status":"pending"}` a `after` `{"status":"confirmed","clientId":"<id>"}` (bez `clientId`, když žádný klient nebyl vybrán, to se z formulářů nestane); vznik karty `client.created` s `entity_id` = id karty, `before` a `after` null, `actor = 'owner'`; přiřazení v detailu `booking.client_assigned` s `before` `{"clientId":"<starý>"}` nebo null a `after` `{"clientId":"<nový>"}`; ruční zápis `booking.created` s `clientId` v `after`; úprava karty `client.updated` s `after` `{"changed":"name,phone,address"}`. Osobní údaje v auditu nejsou (L-1).
- **Odpověď serveru.** Akce v detailu (potvrzení, přiřazení, ruční zápis) jsou serverové akce a čtou se jako v US-10 a US-12 (stav HTTP 200, strukturovaný výsledek, `status` a `code`). Potvrzení z lišty (`confirmAction`) je prostý formulář bez výsledku: chybu nevrací, jen ji potichu zahodí a stránka se znovu vykreslí. Test proto u lišty ověřuje jen databázi a stav stránky, ne hlášku.
- **Úklid.** Nejdřív rezervace, pak karty klientů (rezervace na kartu odkazuje, `bookings_client_id_clients_id_fk`, migrace 0017), pak záznamy auditu karet (`client.created`, `client.updated`) a rezervací podle `id`. Úklid běží i při pádu a mazá jen vlastní řádky: podle `id` připravených klientů a rezervací, vlastních jmen a telefonů (karty vzniklé v testu podle jedinečného telefonu nebo jména z rezervace) a vlastních záznamů auditu. Žádný plošný `delete`.

### Pro buildera (pomocníci, které sada zatím nemá, jen pojmenování)

- Zápis klienta kartotéky do `clients` s vráceným `id`, registrace k úklidu, čtení karty podle `id` a podle telefonu nebo jména, počet karet podle telefonu (`support/clients.ts` má jen pomocníky pro jména).
- `insertOccupying` s `clientId`, čtení `client_id`, `version` a poznámky rezervace, a čtení záznamů `audit_log` podle `entity_id` v pořadí zápisu (jako už jmenuje US-10).
- Pravidlo selhání auditu podle `entity_id` (TC-16-06) a jeho odstranění podle `entity_id` (jmenuje už US-10, `TestAuditFailure.arm` umí jen začátek jména).
- Page object přehledu, detailu rezervace (potvrzení, formulář „Uložit klienta“, úprava poznámky), formuláře ručního zápisu (US-12) a karty klienta (`/sprava/klienti/<id>`, pole „Jméno“, „Telefon“, „Adresa“, tlačítko „Uložit kontakty“).
- Odeslání rezervace klientem (TC-16-09): stávající page objecty klientské cesty (`pages/booking-page.ts`, `booking-submission.ts` a další), druhý kontext prohlížeče bez přihlášení majitelky, vlastní `x-forwarded-for`.
- Zachycení akce majitelky, její kopie a změna nebo vyjmutí pole (rozšíření `support/replay.ts`, jako v US-10 a US-12) a držení zámku zápisů s čekáním na `pg_locks` podle TK-04.

### TC-16-01

- Skupiny a pořadí se čtou přímo z nabídky (skupiny `optgroup`, popisky voleb). Nabídka v liště a v detailu je ta samá, proto jedna kontrola pro obě místa.
- Klient A: stejný telefon P, jiné jméno. Klient B: stejné jméno N, jiný telefon. Čtyři ostatní mají jiné jméno i telefon než R.

### TC-16-02

- Jméno R: `Nováková QA<token>`. Klient M: `novakova qa<token>` (jiný telefon). Klient Z: `Novakova QA<token>x` (jiný telefon). Klient T: telefon R s jinou poslední číslicí a jiným jménem. Z a T jsou ověření, že shoda je přesná jen v tom, co AK říká (stejné jméno nebo stejný telefon), ne „podobné“.
- Kód: velikost písmen a diakritika se při shodě jména nerozlišují (`clients_name_match`); specifikace říká jen „stejným jménem“. Štítek `kód`: očekává se, že tvrdé „stejné jméno“ zahrnuje i jiný zápis téhož jména. Kdyby to Tomáš odmítl, test se přepíše na přesnou shodu.

### TC-16-03

- Dvě rezervace v jednom testu: R1 se kontroluje v liště, R2 v detailu. Vybraná volba je `Nový klient: <jméno>` (hodnota `new`). Potvrzení bez zásahu do nabídky.
- Databáze: nová karta má jméno, telefon a adresu rezervace (`customer_name`, `customer_phone`, `customer_address`, u R1 adresa null); karty se hledají podle jedinečného telefonu.

### TC-16-04

- Výchozí volba je neaktivní „Vyberte klienta“ s prázdnou hodnotou (`client-select.tsx:30-35`), pole je `required`, takže prohlížeč odeslání zastaví; test ověří, že se nic neodeslalo (žádný požadavek akce, rezervace čekající) a že pole je neplatné (`checkValidity` je `false`). Lišta nemá po zablokovaném odeslání žádnou hlášku.
- Klient M: stejný telefon P, jiné jméno. Karta M musí zůstat beze změny (`version`, jméno, telefon, adresa) a nesmí mít žádný záznam `client.updated`.

### TC-16-05

- Krok 2: vypnout kontrolu prohlížeče pro formulář (`noValidate`), pak kliknout; formulář pošle prázdné pole `client`, server vrátí `CLIENT_NOT_FOUND` (`api.ts:636-637`, `ClientChoice` v `modules/clients/contracts.ts:8`); hláška `alert` zůstane viditelná, formulář detailu čekající rezervace po chybě zůstává.
- Krok 4: kopie požadavku s polem `client` nastaveným na platné, ale neexistující `uuid` (`ClientChoice` ho přijme, `clientExists` ne → `CLIENT_NOT_FOUND`, `api.ts:653-654`). Žádná karta klienta nevznikne.
- Krok 5: potvrzení z detailu s vybraným klientem M (volba podle popisku `<jméno> · <telefon>`), stejná cesta `confirmFromDetailAction` jako v krocích 3 a 4. Kroky 3 a 4 zůstávají beze změny stavu, takže R je v kroku 5 pořád čekající; formulář po chybě drží volbu (`detail-forms.tsx:42-43`), test proto nabídku znovu nastaví na M.

### TC-16-06

- Pravidlo selhání: akce `booking.confirmed`, `entity_id` = `id` R (stejný mechanismus jako TC-10-13: `docs/decisions.md`, Vyvolání chyby zápisu auditu). Zápis auditu `client.created` se nechat selhat nedá: `entity_id` nové karty test dopředu nezná a pravidlo bez `entity_id` a bez začátku jména by tabulka `qa.audit_fail_rules` odmítla. Test proto dokazuje „všechno nebo nic“ na poslední části transakce (karta už je v transakci vložená, rezervace přepsaná, audit selže); selhání první části se nezkouší (tedy AK4 je ověřené jen pro poslední část transakce).
- Kód: potvrzení vloží kartu (`createClient`), přepíše rezervaci (`confirmPending`) a teprve pak zapíše audit (`api.ts:647-665`), chyba se vrátí jako `UNEXPECTED` (`admin-actions.ts:77-82`, štítek `kód`: AK říká jen „neuloží se nic“). Počet záznamů `client.created` se před a po kroku 2 porovnává jako rozdíl, ne absolutně.
- Úklid: pravidlo se odstraní i při pádu (krok 3); karta po kroku 4 se uklidí jako v TC-16-03.

### TC-16-07

- Tři záložky z jednoho kontextu majitelky. Záložka s přehledem se načte před krokem 1 a její lišta ukazuje R čekající s výchozím „Nový klient“. Krok 3 je prosté odeslání bez výsledku (`confirmAction`): ověřuje se jen databáze (počet karet s údaji R zůstane 1, `client_id`, verze 2, jeden záznam `booking.confirmed`).
- Krok 2: server vrátí `NOT_PENDING` (kontrola stavu je před kontrolou verze a před založením karty, `api.ts:644`), v odpovědi `"code":"NOT_PENDING"`. Klient E nesmí mít žádnou rezervaci a nesmí mít záznam auditu.

### TC-16-08

- Souběh podle TK-04 (`docs/test-cases/US-10-potvrzeni-a-zruseni.md`, Společné zásady, bod „Souběh se vynucuje podle TK-04“): obě potvrzení čekají na zámek `pg_advisory_xact_lock(4210001)` (`api.ts:640`). Vítěz se předem neočekává, výsledek se porovnává s přípustnými výsledky: první kolo vždy jedna karta; druhé kolo buď jedna nová karta a `client_id` na ní, nebo žádná nová karta a `client_id` klienta E.
- Obě záložky jsou detaily (odpověď se dá přečíst); poražené odeslání vrací `NOT_PENDING`. Karty se počítají podle jedinečného telefonu R. Úklid karet obou kol.

### TC-16-09

- Telefon: klient C má uložený tvar `NNN NNN NNN`; rezervace se odešle s telefonem zapsaným jako `+420 NNN NNN NNN`. Aplikace ho uloží v jednom tvaru (`normalizePhone`, `modules/bookings/domain/phone.ts:4-7`: z číslic vezme posledních devět a seskupí je po třech, ověřeno čtením kódu; stejně dopadne i `NNNNNNNNN`), a proto shoda s kartou C platí. Samotné `normalizePhone` na `NNNNNNNNN` test nepouští, kdyby se jeho výsledek lišil, je to nález.
- Klientská cesta (skutečný widget ALTCHA, jako US-05) odešle rezervaci „u nás“ s jedinečným jménem, telefonem P a vlastní adresou v `x-forwarded-for`. Rezervace se najde podle jedinečného jména. Kontrola, že se při odeslání nic nepřiřadilo, je v databázi (`client_id` null), ne ve formuláři klienta.
- Krok 4 je potvrzení z lišty bez výběru: prohlížeč ho zastaví (pole `required`, viz TC-16-04). Test tedy dokazuje „bez volby zůstane bez klienta“ tím, že po zastaveném odeslání zůstane `client_id` null a stav čekající. Odmítnutí serverem je v TC-16-05.
- Úklid: rezervace podle jména, klient C podle telefonu, `booking_submissions` a `altcha_used_challenges` podle US-05.

### TC-16-10

- Příprava: klient C a rezervace R potvrzená, u klienta doma, s `client_id` C a s údaji `customer_*` shodnými s kartou. Nové hodnoty karty: jméno jiné než původní (jedinečné), jiný platný telefon `NNN NNN NNN`, adresa 5 až 200 znaků jiná než původní. Kontrola karty ukládá `updateClient` (`clients/api.ts:86-113`): jména, telefon a adresa jsou platné a audit `client.updated` nese jen názvy změněných polí.
- Detail R se po úpravě karty znovu načte (nová návštěva `goto`). Přehled dne R: řádek s původním jménem a telefonem.

### TC-16-11

- Formulář ručního zápisu ukazuje „Nový klient“ jako výchozí, když nemá shodu (`manual-form.tsx:43`, výchozí hodnota `new`). Klient E: jiné jméno a telefon než zapisovaná rezervace; v nabídce je ve skupině „Ostatní klienti“.
- Uložení končí přesměrováním na detail (`x-action-redirect`, jako US-12). Databáze: `client_id` = E, žádná karta s jménem a telefonem rezervace, `booking.created` s `clientId` = E, žádný `client.created`.

### TC-16-12

- První odeslání vrací `status` `confirm` s polem `clients` (`needs_client`, `admin-actions.ts:223-227`), bez `violations`; formulář zůstane s vyplněnými poli (`manual-form.tsx:23-25`) a ukáže prvek `alert` s výzvou `suggestedHeading`. Nabídka „Klient“ je znovu nakreslená s pamětí shod; nic není vybráno (`value` je `""`, výzva „Vyberte klienta“ je neaktivní volba a pole je `required`).
- Po kroku 5 přesměrování na detail; databáze jako v TC-16-11 s klientem M.
- Podmínka „shoda“ je v ručním zápisu stejná jako u potvrzení (`matchingClients`, `repository.ts:55-62`).

### TC-16-13

- Klient M má stejné jméno jako zapisovaná rezervace (jiný telefon). Po kroku 1 formulář nabídne shodu a „Nový klient“ už není vybraný; majitelka ho musí vybrat výslovně. Po odeslání se `clientChecked` pošle zpět a `createManualBooking` kartu založí (`api.ts:462-469`, štítek `kód`: AK9 říká jen „dokud majitelka klienta nezvolí“; „Nový klient“ je podle AK1 a AK3 jedna ze voleb, ne obejití).

### TC-16-14

- Kopie platného odeslání se mění jen v polích `client` a `clientChecked` (a vyjme se `confirm`, kdyby tam bylo). Krok 1: `client = new`, pole `clientChecked` chybí. Krok 2: `client = new`, `clientChecked` má cizí hodnotu. Obojí vrátí `status` `confirm` s `clients` (nabídka shody). Krok 3: `client` prázdné → `CLIENT_NOT_FOUND`. Krok 4: `client` = platné, ale neexistující `uuid` → `CLIENT_NOT_FOUND` (`api.ts:425-426, 470-473`).
- Každá kopie dostane vlastní `formToken`, jméno a telefon podle US-12 (zachycená kopie bez změny `formToken` by vrátila dřívější rezervaci). Úklid podle US-12.

### TC-16-15

- Příprava: potvrzená rezervace R bez klienta (`client_id` null, `version = 1`) a klienti E a F. Detail ukáže „zatím nepřiřazen“. Protože R nemá shodu v kartotéce, je v nabídce předvybraný „Nový klient“ (`detail-forms.tsx:180` s `client-select.tsx:30`); test vybere E a pak F podle jména.
- Krok 4: stejný klient znovu = žádná změna a žádný zápis (`api.ts:892`, štítek `kód`: AK říká jen „změna se zapíše do auditu“; že stejná volba není změna, je z kódu). Kontrola: verze i počet záznamů beze změny.
- Audit se čte v databázi i v pohledu (`/sprava/audit?rezervace=<id>`, odkaz „Historie rezervace v auditu“): dva záznamy `booking.client_assigned`, první `before` null a `after` `{"clientId":"<E>"}`, druhý `before` `{"clientId":"<E>"}` a `after` `{"clientId":"<F>"}`; `actor = 'owner'`.

### TC-16-16

- Příprava: potvrzená rezervace R u klienta doma s adresou, bez klienta, bez shody. Volba „Nový klient“ je předvybraná. Po uložení nová karta (`client.created`) a záznam `booking.client_assigned` s `before` null a `after` `{"clientId":"<nová karta>"}`. Karta má jméno, telefon a adresu z rezervace.

### TC-16-17

- Kopie odeslání „Uložit klienta“ se zachytí z detailu pomocné potvrzené rezervace X (s vlastním úklidem) kliknutím a zrušením odeslání v prohlížeči; v kopii se změní `bookingId` na R, `version` na verzi R (1) a `client` na E. Server vrátí `NOT_CONFIRMED` (`api.ts:890`, hláška `NOT_CONFIRMED` z `cs.ts:391`) dřív než zkontroluje verzi nebo klienta.
- Kód: v detailu čekající rezervace je pole „Klient“ součástí potvrzení (výběr, který se uloží až s „Potvrdit“), samostatné „Uložit klienta“ tam není (`detail-section.tsx:100-118`). Test proto kontroluje nepřítomnost tlačítka „Uložit klienta“ (`toHaveCount(0)`) a že se výběr v detailu nedá uložit jinak než potvrzením. Pole „Klient“ samotné v detailu čekající rezervace je (kód) a netvrdí se, že tam není.

### TC-16-18

- Příprava: zrušená rezervace R (`cancelled_by = 'owner'`) s `client_id` C. Detail zrušené rezervace nemá žádný formulář k výběru klienta (`detail-section.tsx:96-98`), jen údaj o klientovi („Klient“ s `booking-client`) a poznámku, že je rezervace zrušená. Kopie odeslání se zachytí z potvrzené rezervace X jako v TC-16-17 a pošle se s `bookingId` R. Server vrátí `NOT_CONFIRMED`.
- Databáze: `status`, `cancelled_by`, `version` a `client_id` beze změny, žádný záznam `booking.client_assigned`.

### TC-16-19

- Druhá záložka změní poznámku přes „Upravit rezervaci“ a „Uložit změny“ (změna jen poznámky nemá upozornění ani potvrzení, ale kdyby nějaké bylo, patří US-12). Verze R se zvedne o 1 (`app_src/src/modules/bookings/db/repository.ts`, každá změna zvedá `version`).
- Krok 3: první záložka odešle starou verzi; odpověď `"code":"STALE"` (`api.ts:891`). Po odpovědi se stránka znovu vykreslí (`revalidatePath`, `admin-actions.ts:157`), nabídka ukazuje aktuálního klienta C0 a nová verze je ve formuláři (`detail-forms.tsx:175, 180`). Hláška `STALE` zůstane po překreslení viditelná, protože formulář drží stav přes `useActionState` (`detail-forms.tsx:165, 169`, `FormMessage`). Test ji proto ověřuje jako viditelný prvek s rolí `alert` ve stránce po překreslení (text `STALE` z `cs.ts:392`); odpověď serveru (`"code":"STALE"`) je jen doplněk.
- Krok 5: po obnovení formuláře je verze nová; uložení projde (kontrola, že důvodem odmítnutí v kroku 3 byla jen zastaralost).

### TC-16-20

- Souběh podle TK-04: obě uložení čekají na zámek `4210001` (`assignClient` ho bere hned po kontrole přihlášení, `api.ts:887`), zámek se drží, dokud nejsou v `pg_locks` aspoň dvě neudělené žádosti. Pořadí přidělení zámku PostgreSQL nezaručuje; test vítěze předem neurčuje a posuzuje výsledek vůči přípustným: uložená je právě jedna volba, E nebo F, ta, jejíž odeslání zámek dostalo první.
- Poražené odeslání vrací `"code":"STALE"` (verze po prvním uložení je vyšší, `api.ts:891`). Verze R po kole je původní + 1, jeden záznam `booking.client_assigned`. Kola mají opačné pořadí kliknutí; test nečeká, že vítěz bude podle pořadí. Úklid obou kol včetně zámku (i při pádu).

### TC-16-21

- Postup jako TC-16-11 a US-12 (`serverClock`, `requireEmptyDays`, výchozí pravidla a rozvrh), jen místo je `client_home` (popisek v ručním formuláři „u klienta“, `cs.ts:80`) a adresa má 5 až 200 znaků (jedinečný text). Bez shody v kartotéce se formulář odešle s výchozí hodnotou `new` (`manual-form.tsx:43`, `client-select.tsx:30`); `createManualBooking` kartu založí z jména, telefonu a adresy rezervace (`modules/bookings/api.ts:462-469`, `createClient`) a uloží rezervaci s tímto `client_id`. Uložení končí přesměrováním na detail (jako TC-16-11).
- Databáze: `bookings.client_id` = id karty, karta se hledá podle jedinečného telefonu; `clients.name`, `phone` a `address` odpovídají `customer_name`, `customer_phone` a `customer_address` rezervace. Audit: `booking.created` s `clientId` v `after`, jeden `client.created` s `entity_id` = id karty. Úklid: rezervace, karta, záznamy auditu podle `entity_id` (jako TC-16-03).
