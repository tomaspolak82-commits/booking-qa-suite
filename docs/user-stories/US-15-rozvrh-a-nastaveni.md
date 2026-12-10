# US-15: Rozvrh a nastavení

Jako majitelka chci sama nastavit pracovní dobu, pauzy, lhůty pro rezervaci, limit rezervací na telefon a kontaktní telefon, abych nemusela nikoho žádat o úpravu aplikace, když se změní můj režim.

## Kontext

Majitelka jednou za čas upraví, kdy pracuje (třeba kratší středa nebo zavřený pátek), jak dlouhá je pauza mezi masážemi, kolik dní dopředu a do kolika hodin se dá rezervovat a kolik rezervací smí mít jeden telefon. Změna se hned projeví v nabídce volných časů pro klienty. Před uložením nové pracovní doby ji aplikace upozorní, kterým už přijatým rezervacím by nová doba nevyhovovala; nic samo neruší, klienty obvolá majitelka.

## Akceptační kritéria

- **AK1:** Když majitelka změní pracovní dobu středy na 10:00–18:00 a uloží, pak se v nabídce klienta pro středu hned nabízejí časy v rozmezí 10:00–18:00 a čas 9:00 se nenabízí. *(zdroj: M-8, M-8/AK1)*
- **AK2:** Když majitelka u dne zaškrtne „Zavřeno“ a uloží, pak nabídka toho dne zobrazí jen „V tento den není volný termín“. *(zdroj: M-8/AK1)*
- **AK3:** Když majitelka u dne s pracovní dobou 9:00–17:00 zaškrtne „Zavřeno“, uloží, a později „Zavřeno“ zruší, pak jsou v polích zpět časy 9:00 a 17:00; po dobu, kdy byl den zavřený, ho nabídka brala jako zavřený. *(zdroj: M-8/AK6)*
- **AK4:** Když majitelka u dne vyplní jen jeden z časů, nebo začátek, který není před koncem, nebo čas, který není po 5 minutách (např. 9:03), nebo čas se sekundami, pak se rozvrh neuloží, u chybného dne se ukáže hláška (např. „Pátek: vyplňte čas od a do, nebo zaškrtněte Zavřeno.“) a databáze takový den odmítne i při zápisu mimo aplikaci. *(zdroj: M-8/AK2)*
- **AK5:** Když majitelka zadá pracovní dobu 0:00–24:00, pak se rozvrh uloží. *(zdroj: M-8/AK2)*
- **AK6:** Když majitelka zadá pauzu u nás 0 nebo 60 minut, pak se uloží; hodnoty 61 a −1 se neuloží, ani přímo v databázi. *(zdroj: M-8/AK3)*
- **AK7:** Když majitelka zvolí interval začátků, pak se uloží jen hodnoty 10, 15, 20, 30 a 60 minut; jiná hodnota (např. 25) se neuloží, ani přímo v databázi. *(zdroj: M-8/AK3)*
- **AK8:** Když majitelka nastaví uzávěrku, pak se uloží jen celá hodina 0 až 23 (hodinu mimo tento rozsah databáze také odmítne); nejzazší termín 1 a 365 dní se uloží, 0 a 366 se neuloží, ani přímo v databázi. *(zdroj: M-8/AK3)*
- **AK9:** Když majitelka nastaví pauzu na přesun na 0 nebo na 60 minut, pak se uloží; 61 minut a záporná hodnota se neuloží. *(zdroj: R-02/AK5)*
- **AK10:** Když majitelka změní interval začátků na 15 minut, pak se v nabídce klienta nově nabízí i čas 9:15. *(zdroj: R-03/AK3)*
- **AK11:** Když majitelka změní uzávěrku na 12:00, pak odeslání rezervace na zítřek v 11:59 projde a ve 12:00 neprojde; když změní nejzazší termín na 30 dní, pak rezervace na 30. den projde a na 31. den neprojde. *(zdroj: R-05/AK5)*
- **AK12:** Když majitelka nastaví limit rezervací na telefon na 1 nebo 10, pak se uloží; hodnoty 0 a 11 se neuloží, ani přímo v databázi. *(zdroj: R-06/AK4)*
- **AK13:** Když majitelka změní limit rezervací na telefon, pak se změna projeví u dalšího odeslání rezervace a zapíše se do auditního logu. *(zdroj: R-06/AK4)*
- **AK14:** Když majitelka sníží limit pod počet rezervací, které už nějaký telefon má, pak se existující rezervace nezruší a další rezervace z toho telefonu přes web neprojde. *(zdroj: R-06/AK4)*
- **AK15:** Když majitelka změní kontaktní telefon na platné české číslo, pak se nové číslo ukáže na obrazovce potvrzení další rezervace jako telefon pro zrušení. *(zdroj: M-8/AK4)*
- **AK16:** Když majitelka zadá kontaktní telefon v neplatném formátu (např. osm číslic nebo písmena), pak se neuloží a obrazovka potvrzení ukazuje původní číslo. *(zdroj: M-8/AK4)*
- **AK17:** Když majitelka zvolí v nastavení uzávěrky hodinu 18, pak se pod polem ukáže věta „Rezervaci na středu lze poslat nejpozději v úterý do 18:00“; u hodiny 0 věta „Rezervaci na středu lze poslat nejpozději v pondělí do 24:00“. *(zdroj: M-8/AK5)*
- **AK18:** Když se rozvrh, pravidla nebo kontakt neuloží (neplatná hodnota), pak formulář ukáže hodnoty, které majitelka odeslala, včetně zaškrtnutého „Zavřeno“, a ne původní uložené hodnoty; u rozvrhu je hláška u každého chybného dne. *(zdroj: M-8/AK7)*
- **AK19:** Když majitelka uloží rozvrh, po kterém by čekající nebo potvrzená rezervace, která ještě neskončila (i právě probíhající), ležela celá nebo zčásti mimo pracovní dobu nebo ve dni označeném jako zavřený, pak aplikace před uložením vypíše dotčené rezervace a uloží rozvrh až po potvrzení; rezervace zůstanou beze změny. *(zdroj: M-10, M-10/AK1)*
- **AK20:** Když by po změně rozvrhu mimo pracovní dobu ležela jen rezervace, která už skončila, nebo zrušená rezervace, pak aplikace nevypíše žádné upozornění a rozvrh se uloží hned. *(zdroj: M-10, M-10/AK1)*

## Mimo rozsah

- Auditní záznam každé změny nastavení (co se zapíše, že beze změny nevznikne nic, a že při selhání zápisu se změna neuloží): TK-06.
- Oprávnění (jen přihlášená majitelka, cizí Origin): TK-02.
- Přihlášení majitelky: US-08. Výpis auditního logu: US-18.
- Chování samotné nabídky časů a lhůt z pohledu klienta (mřížka, uzávěrka, pauzy): US-02, US-03, US-04.
- Správa služeb (číselník): US-14. Blokace hodin a dnů: US-13.

## Otázky pro zadavatele

- **Q1:** Kód při uložení pravidel (uzávěrka, nejzazší termín, pauzy, interval, limit na telefon) neupozorní na existující rezervace, které by nové pravidlo porušily (`app_src/src/modules/settings/api.ts:167-187`), upozornění je jen u rozvrhu. Specifikace upozornění u pravidel nepožaduje (M-10 se týká jen rozvrhu) a R-13 říká, že pozdější změna existující rezervace nemění. Návrh: je to záměr, testovat jen, že existující rezervace po změně pravidel zůstanou beze změny.
