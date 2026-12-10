# US-15: Rozvrh a nastavení

Jako majitelka chci sama nastavit pracovní dobu, pauzy, lhůty pro rezervaci, limit rezervací na telefon a kontaktní telefon, abych nemusela nikoho žádat o úpravu aplikace, když se změní můj režim.

## Kontext

Majitelka jednou za čas upraví, kdy pracuje (třeba kratší středa nebo zavřený pátek), jak dlouhá je pauza mezi masážemi, kolik dní dopředu a do kolika hodin se dá rezervovat a kolik rezervací smí mít jeden telefon. Změna se hned projeví v nabídce volných časů pro klienty. Před uložením nové pracovní doby ji aplikace upozorní, kterým už přijatým rezervacím by nová doba nevyhovovala; nic samo neruší, klienty obvolá majitelka.

Předpoklad testu: test řídí aktuální čas aplikace (ne jen prohlížeče); způsob určí příprava prostředí. Týká se kritérií s uzávěrkou, nejzazším termínem a rezervacemi, které ještě neskončily.

## Akceptační kritéria

- **AK1:** Když se aplikace spustí nad čerstvou databází bez jakékoli změny nastavení, pak jsou nastaveny výchozí hodnoty: týdenní rozvrh Po–Pá 9:00–17:00 (víkend zavřený), interval začátků 30 minut, pauza u nás 0 a pauza na přesun 30 minut, uzávěrka den předem v 18:00, nejzazší termín 90 dní, limit rezervací na telefon 2. *(zdroj: M-8)*
- **AK2:** Když majitelka změní pracovní dobu středy na 10:00–18:00 a uloží, pak se v nabídce klienta pro středu hned nabízejí časy v rozmezí 10:00–18:00 a čas 9:00 se nenabízí. *(zdroj: M-8, M-8/AK1)*
- **AK3:** Když majitelka u dne zaškrtne „Zavřeno“ a uloží, pak nabídka toho dne zobrazí jen „V tento den není volný termín“. *(zdroj: M-8/AK1, R-12/AK2)*
- **AK4:** Když majitelka u dne s pracovní dobou 9:00–17:00 zaškrtne „Zavřeno“, uloží, a později „Zavřeno“ zruší, pak jsou v polích zpět časy 9:00 a 17:00; po dobu, kdy byl den zavřený, ho nabídka brala jako zavřený. *(zdroj: M-8/AK6)*
- **AK5:** Když majitelka u pátku vyplní jen čas od 9:00 a čas do nechá prázdný, pak se rozvrh neuloží. *(zdroj: M-8/AK2)*
- **AK6:** Když majitelka u dne zadá začátek 17:00 a konec 9:00 (nebo stejný začátek i konec, 9:00–9:00), pak se rozvrh neuloží. *(zdroj: M-8/AK2)*
- **AK7:** Když majitelka u dne zadá čas, který není po 5 minutách (např. 9:03), pak se rozvrh neuloží. *(zdroj: M-8/AK2)*
- **AK8:** Když majitelka u dne zadá čas se sekundami (např. 9:00:30), pak se rozvrh neuloží. *(zdroj: M-8/AK2)*
- **AK9:** Když se rozvrh kvůli neplatnému dni neuloží, pak se u chybného dne ukáže hláška (např. „Pátek: vyplňte čas od a do, nebo zaškrtněte Zavřeno.“). *(zdroj: M-8/AK2, M-8/AK7)*
- **AK10:** Když se do databáze mimo aplikaci zapíše den s jedním vyplněným časem, s koncem před začátkem, s časem mimo krok 5 minut (9:03) nebo s časem se sekundami, pak ho databáze odmítne a původní rozvrh zůstane. *(zdroj: M-8/AK2)*
- **AK11:** Když se do databáze mimo aplikaci zapíše den se stejným začátkem i koncem (9:00–9:00), pak ho databáze odmítne a původní rozvrh zůstane. *(zdroj: M-8/AK2)*
- **AK12:** Když majitelka zadá pracovní dobu 0:00–24:00, pak se rozvrh uloží. *(zdroj: M-8/AK2)*
- **AK13:** Když majitelka zadá pauzu u nás 0 nebo 60 minut, pak se uloží; hodnoty 61 a −1 se neuloží, ani přímo v databázi. *(zdroj: M-8/AK3)*
- **AK14:** Když majitelka zvolí interval začátků, pak se uloží jen hodnoty 10, 15, 20, 30 a 60 minut; jiná hodnota (např. 25) se neuloží, ani přímo v databázi. *(zdroj: M-8/AK3)*
- **AK15:** Když majitelka nastaví uzávěrku na hodinu 0 nebo 23, pak se uloží; hodinu 24 a −1 aplikace neuloží a databáze je také odmítne. *(zdroj: M-8/AK3)*
- **AK16:** Když majitelka nastaví uzávěrku na 12:30 (ne celou hodinu), pak se neuloží, ani přímo v databázi. *(zdroj: M-8/AK3)*
- **AK17:** Když majitelka nastaví nejzazší termín rezervace na 1 nebo 365 dní, pak se uloží; hodnoty 0 a 366 se neuloží, ani přímo v databázi. *(zdroj: M-8/AK3)*
- **AK18:** Když majitelka nastaví pauzu na přesun na 0 nebo na 60 minut, pak se uloží; 61 minut a záporná hodnota se neuloží. *(zdroj: R-02/AK5)*
- **AK19:** Když majitelka změní interval začátků na 15 minut, pak se v nabídce klienta nově nabízí i čas 9:15. *(zdroj: R-03/AK3)*
- **AK20:** Když majitelka změní uzávěrku na 12:00, pak odeslání rezervace na zítřek v 11:59 projde a ve 12:00 neprojde. *(zdroj: R-05/AK5)*
- **AK21:** Když majitelka změní nejzazší termín na 30 dní, pak rezervace na 30. den projde a na 31. den neprojde. *(zdroj: R-05/AK5)*
- **AK22:** Když majitelka nastaví limit rezervací na telefon na 1 nebo 10, pak se uloží; hodnoty 0 a 11 se neuloží, ani přímo v databázi. *(zdroj: R-06/AK4)*
- **AK23:** Když majitelka změní limit rezervací na telefon, pak se změna projeví u dalšího odeslání rezervace. *(zdroj: R-06/AK4)*
- **AK24:** Když majitelka změní limit rezervací na telefon, pak se změna zapíše do auditního logu jako změna pravidel. *(zdroj: L-1/AK5, R-06/AK4)*
- **AK25:** Když majitelka sníží limit pod počet rezervací, které už nějaký telefon má, pak se existující rezervace nezruší a další rezervace z toho telefonu přes web neprojde. *(zdroj: R-06/AK4)*
- **AK26:** Když majitelka změní pracovní dobu dne, pak existující rezervace zůstanou beze změny (čas, služba, stav). *(zdroj: R-13)*
- **AK27:** Když majitelka změní kontaktní telefon na platné české číslo, pak se nové číslo ukáže na obrazovce potvrzení další rezervace jako telefon pro zrušení. *(zdroj: M-8/AK4)*
- **AK28:** Když majitelka zadá kontaktní telefon v neplatném formátu (např. osm číslic nebo písmena), pak se neuloží a obrazovka potvrzení ukazuje původní číslo. *(zdroj: M-8/AK4)*
- **AK29:** Když majitelka zvolí v nastavení uzávěrky hodinu 18, pak obrazovka nastavení ukáže větu s příkladem, např. „Rezervaci na středu lze poslat nejpozději v úterý do 18:00“. *(zdroj: M-8/AK5)*
- **AK30:** Když majitelka zvolí v nastavení uzávěrky hodinu 0, pak obrazovka nastavení ukáže větu s příkladem, např. „Rezervaci na středu lze poslat nejpozději v pondělí do 24:00“. *(zdroj: M-8/AK5)*
- **AK31:** Když se rozvrh, pravidla nebo kontakt neuloží (neplatná hodnota), pak formulář ukáže hodnoty, které majitelka odeslala, včetně zaškrtnutého „Zavřeno“, a ne původní uložené hodnoty. *(zdroj: M-8/AK7)*
- **AK32:** Když se rozvrh neuloží kvůli neplatné hodnotě ve více dnech, pak je hláška u každého chybného dne. *(zdroj: M-8/AK7)*
- **AK33:** Když majitelka uloží rozvrh, po kterém by čekající nebo potvrzená rezervace, která ještě neskončila (i právě probíhající), ležela celá nebo zčásti mimo pracovní dobu nebo ve dni označeném jako zavřený, pak aplikace před uložením vypíše dotčené rezervace a uloží rozvrh až po potvrzení; rezervace zůstanou beze změny. *(zdroj: M-10, M-10/AK1)*
- **AK34:** Když by po změně rozvrhu mimo pracovní dobu ležela jen rezervace, která už skončila, nebo zrušená rezervace, pak aplikace nevypíše žádné upozornění a rozvrh se uloží hned. *(zdroj: M-10, M-10/AK1)*
- **AK35:** Když se po zobrazení upozornění na rezervace mimo novou pracovní dobu a před potvrzením uložení objeví nová rezervace mimo tuto dobu, pak potvrzení kontrolu provede znovu, rozvrh se potichu neuloží a majitelka dostane aktualizované upozornění i s touto rezervací. *(zdroj: M-10, M-10/AK1)*

## Mimo rozsah

- Auditní záznam každé změny nastavení (co se zapíše, že beze změny nevznikne nic, a že při selhání zápisu se změna neuloží): TK-06.
- Oprávnění (jen přihlášená majitelka, cizí Origin): TK-02.
- Přihlášení majitelky: US-08. Výpis auditního logu: US-18.
- Chování samotné nabídky časů a lhůt z pohledu klienta (mřížka, uzávěrka, pauzy): US-02, US-03, US-04.
- Změna služby a její vliv na existující rezervace (snímek služby, R-13): US-14.
- Správa služeb (číselník): US-14. Blokace hodin a dnů: US-13.

## Otázky pro zadavatele

Žádné.
