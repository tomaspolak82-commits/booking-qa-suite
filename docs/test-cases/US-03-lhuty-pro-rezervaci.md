# Test casy: Lhůty pro rezervaci (uzávěrka, nejzazší termín, dnešek, přechody času, pražský den)

Story: US-03

## Rozsah

- US-03/AK1
- US-03/AK2
- US-03/AK3
- US-03/AK4
- US-03/AK5
- US-03/AK6
- US-03/AK7
- US-03/AK8
- US-03/AK9
- US-03/AK10

## Odloženo

Žádné kritérium story US-03 není odloženo, všech deset je v Rozsahu.

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich.

- **Dny.** „Dnes“ je pražský kalendářní den hodin serveru v okamžiku odeslání, „den(N)“ je dnes + N kalendářních dnů, „zítřek“ je den(1). Dny se počítají v pražském čase (`support/dates.ts`), ne přičítáním 24 hodin. Žádné pevné datum; jediné dny, které test počítá z pravidla, jsou dny přechodu času: poslední neděle v březnu a poslední neděle v říjnu (pravidlo Evropské unie; v Praze se na jaře přeskakuje ze 2:00 na 3:00, na podzim se ze 3:00 vrací na 2:00). „Nejbližší budoucí“ den přechodu je první takový den po dnešku (dnešek se nebere). Test vypočtený den ověří: je to neděle a pražský posun od UTC je v sobotu před ním jiný než v pondělí po něm (o hodinu). Když prostředí nemá časová data zóny `Europe/Prague`, je výsledek `BLOKOVÁNO` (pravidlo se nepodařilo spočítat, ne chyba aplikace); když data jsou a výpočet dá jiný den nebo jiný posun, je to chyba pomocníka a test spadne (stejné pravidlo jako v `docs/test-cases/US-04-mrizka-zacatku.md`, „Den přechodu a kontrolní den“; `support/clock-days.ts`).
- **Pracovní doba a pravidla.** Test před během nastaví pravidla na výchozí (`testSettings.useRules()`: uzávěrka 18:00, nejzazší termín 90 dní, mřížka 30 minut) a u každého dne, na který se rezervuje, nastaví pracovní dobu jeho dne v týdnu na 9:00–17:00 jako otevřenou (`setWeekday`, na výchozí rozvrh se nespoléhá, den může být víkend). Kde test case říká „zavřený“, nastaví příznak „Zavřeno“ a hodiny nechá uložené. Původní hodnoty se po testu vrátí i při pádu (fixtura `testSettings`). Služba klienta je aktivní, jedinečně pojmenovaná, 60 minut; místo je „U nás“; čas rezervace je 09:00, pokud test case neříká jinak; na dnech testu nejsou žádné cizí rezervace ani blokace.
- **Řízení času (`docs/decisions.md`, Řízení času aplikace).** Čas serveru nastavuje fixtura `serverClock` (`set(okamžik)`, po testu se vrátí i při pádu); okamžik z pražského času a dne vyrobí `pragueInstant(den, 'HH:MM')`. Hodiny po nastavení běží dál od nastaveného okamžiku, proto se „17:59“ nastavuje na 17:59:00 (zbývá 59 s do uzávěrky) a „18:00“ na 18:00:00 (cokoli pozdější v téže minutě je pořád „18:00“, uzávěrka se porovnává na minuty, `app_src/src/modules/bookings/domain/availability.ts:56`, štítek `kód`). Aby minuta při pomalém běhu neutekla, test si poznamená skutečný čas těsně PŘED nastavením hodin na T1 a po výsledku odeslání ověří, že uplynulo méně než 50 s: když 50 s nebo víc, je výsledek `BLOKOVÁNO` (minutu se nepodařilo udržet), ne pád. Test, který nepotřebuje přesnou minutu, nastaví hodiny serveru na dnešek 12:00 pražského času, aby jeho výsledek nezávisel na půlnoci (platí pro všechny test casy, které by jinak běžely „na skutečném čase“, i pro krok (1) postupu B). Čas prohlížeče se nemění; pravidla čtou jen čas serveru (`app_src/src/app/actions.ts:54` při odeslání, `app_src/src/app/booking-section.tsx:29` při vykreslení stránky; obojí `new Date()`, který preload hodin nahrazuje).
- **ALTCHA a hodiny.** Widget si výzvu vezme až při kliknutí na „Odeslat rezervaci“ (`app_src/src/modules/protection/api.ts:26`), tedy už při nastavených hodinách; výzva i ověření řešení čtou tytéž hodiny serveru (`protection/api.ts:34, 57, 76`, `Date.now()`; výzva platí 10 minut a smí vypršet nejvýš za 10 minut od „teď“, `protection/domain/rules.ts:13-16`). Hodiny se proto vždy nastaví dřív, než se vezme výzva. Kopie požadavku (postup B) si čerstvé řešení spočítá v Node až po nastavení hodin (`support/altcha.ts`, `solvedAltcha`); řešení vyrobené před posunem hodin by bylo vypršené nebo nesmyslně vzdálené a skončilo by `BOT_CHECK_FAILED`, což test nepropustí jako odmítnutí z jiné příčiny (viz „Co dokazuje“).
- **Postup A: odeslání v prohlížeči přes dva časy (E2E).** Tak klient, který formulář otevřel dřív a odešle ho později. (1) Test nastaví hodiny na den X a čas T0. (2) Klient otevře úvodní stránku, zvolí „U nás“, svou službu a cílový den, klikne na „Zobrazit volné časy“, vybere 09:00, vyplní jméno a platný telefon. (3) Test si poznamená skutečný čas těsně před nastavením a nastaví hodiny na tentýž den X a čas T1. (4) Klient klikne na „Odeslat rezervaci“ a test počká na konečný výsledek (potvrzení, nebo hláška s rolí `alert`). Den X je v T0 i T1 stejný pražský den, takže cílový den ve skrytém poli formuláře (`booking-form.tsx:74`) platí i po posunu. Pokud je v T0 cílový den v nabídce bez času (po uzávěrce), formulář vůbec nevznikne (`booking-form.tsx:53`); proto je T0 vždy před uzávěrkou, kde se formulář zobrazí. Kde se cílový den nezavírá uzávěrkou (dny od den(2) dál), stačí T0 = T1 a stránka se načte přímo v daném čase.
- **Postup B: kopie požadavku mimo prohlížeč (API).** Tam, kde formulář sám neodešle hodnotu, kterou test potřebuje (den, který stránka nenabídne), nebo kde je potřeba víc odeslání za sebou. (1) Test nastaví hodiny serveru na dnešek 12:00 pražského času; klient odešle v prohlížeči rezervaci na den D (první otevřený den od pozítří) v 09:00 s jedinečným jménem a telefonem; test zachytí požadavek serverové akce (`support/replay.ts`, `pages/booking-page.ts`), ověří na odpovědi, že nese stav `saved` a hodnoty shrnutí (jinak `BLOKOVÁNO`, tvar odpovědi se z kódu určit nedá, `app_src/src/app/actions.ts:20-23`), a v databázi je právě 1 řádek tohoto klienta (na den D v 09:00; test case, který na den D posílá kopii, jí dá jiný čas, aby ji neodmítlo `SLOT_TAKEN`). (2) Test nastaví hodiny podle test casu, vezme čerstvé řešení ALTCHA a pošle kopii požadavku s vyměněnými poli `date`, `time`, `formToken` (nový, jedinečný), `altcha`, a navíc `name` a `phone` (každá kopie má vlastní jedinečné jméno a telefon, jméno se zaregistruje k úklidu před odesláním), aby se jednotlivé kopie nepotkaly na limitu budoucích rezervací na telefon (`PHONE_LIMIT`, nastavení `maxBookingsPerPhone`, `app_src/src/modules/bookings/api.ts:194`; výchozí hodnota 2, `app_src/migrations/0011_phase5-phone-limit.sql:1`) a šly dohledat podle jména. Kopie se posílá s tou samou adresou v `x-forwarded-for` jako původní odeslání. (3) Odpověď je text ve formátu Next.js, test v ní hledá podřetězce: odmítnutí = `"status":"error"` a přesný kód (`refusedMarkers`), uložení = `"status":"saved"` a hodnoty shrnutí (`savedMarkers`). U kopie, která má být odmítnuta, je pádem testu (ne `BLOKOVÁNO`) odpověď `saved` i odpověď s jiným kódem; Odpověď kopie, která není HTTP 200, je také pád testu (může jít o chybu aplikace). `BLOKOVÁNO` je jen krok (1) (zachycení vzorového požadavku) a odpověď, ze které nejde přečíst stav vůbec (nenese ani `saved`, ani `error`). U kopie, která má projít, je pádem odpověď `error`.
- **Co dokazuje odmítnutí a uložení.** Odmítnutí dokazují dvě věci dohromady: odpověď s přesným kódem chyby (u E2E celý text hlášky s rolí `alert`: text chyby daného kódu + věta „Pokud si nevíte rady, zavolejte nám“ + „: “ + telefon majitelky, `app_src/src/app/booking-form.tsx:62-64`; telefon si test sám nastaví fixturou `testContact` na hodnotu `OWNER_CONTACT_PHONE` z `data/`, jako v dávce `US-02-pracovni-doba-a-soukromi.md` u AK11) a databáze, ve které není žádná rezervace s jedinečným jménem klienta (tabulka `bookings` pravidla lhůt nehlídá, takže když je aplikace vynechá, rezervace se uloží a řádek to ukáže). Uložení dokazuje řádek v databázi (den a čas začátku v pražském čase, `status = 'pending'`), ne zelená hláška. Úplná kontrola odmítnutí vyžaduje, aby se příčina dala přiřadit jen k lhůtě: den je otevřený, čas v pracovní době, telefon platný, ALTCHA platné a kontrolní větev (stejný požadavek, jiný čas nebo den) projde.
- **Kódy chyb a hlášky.** AK říká jen „neprojde“. Přesný kód odmítnutí je z kódu (štítek `kód`): `BOOKING_CLOSED` pro dnešek, minulost a zítřek po uzávěrce, `TOO_FAR_AHEAD` pro den za nejzazším termínem, `DAY_CLOSED` pro zavřený den (`app_src/src/modules/bookings/domain/availability.ts:53-58, 86-90`; první porušené pravidlo vrací `checkStart`, řádek 133, a pravidla lhůt se kontrolují jako první). Texty hlášek (`app_src/src/texts/cs.ts:441-443`: „Na tento den už rezervaci přijmout nemůžeme. Vyberte prosím pozdější den.“, „Tak daleko dopředu zatím rezervace nepřijímáme. Vyberte prosím dřívější den.“, „V tento den nepracujeme. Vyberte prosím jiný den.“) a věta „V tento den není volný termín.“ (`cs.ts:25`; AK10 a spec R-12/AK2 ji předepisují bez tečky na konci, tečka je z kódu) se berou z `data/`, ne z testu.
- **Klient a úklid.** Každý běh má jedinečné jméno a telefon klienta (u postupu B každá kopie vlastní), jméno se zaregistruje k úklidu před odesláním, rezervace, které projdou, se po testu uklidí. Klient posílá vlastní adresu v hlavičce `x-forwarded-for`, takže ho nezastaví limit 10 rezervací za hodinu na adresu. Rezervace uložené při posunutých hodinách mají termíny v budoucnosti; uklízí se podle jména jako každé jiné. Tabulky `booking_submissions` a `altcha_used_challenges` si po posunutých hodinách ponesou řádky s pozdějšími časy; jiný test se na nich nepotká (vlastní adresa, jedinečné ID výzvy, `protection/api.ts:73-87`), neověřeno během běhu.

## TC-03-01: Odeslání na zítřek v 17:59 projde

- **AK:** US-03/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** postup A, den X je dnes (skutečný pražský den), T0 = 17:00, T1 = 17:59:00. Cílový den je zítřek; jeho den v týdnu má test nastavený jako otevřený 9:00–17:00 (zítřek může být víkend). Žádné cizí rezervace.
- **Kroky:**
  1. Test nastaví hodiny serveru na dnešek 17:00 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a zítřek, klikne na „Zobrazit volné časy“ a vybere 09:00.
  3. Klient vyplní jméno a platný telefon.
  4. Test si poznamená skutečný čas a těsně poté nastaví hodiny na dnešek 17:59:00.
  5. Klient klikne na „Odeslat rezervaci“ a test počká na konečný výsledek.
  6. Test se podívá do databáze na rezervaci podle jména klienta.
- **Očekávaný výsledek:** Rezervace na zítřek odeslaná v 17:59, tedy minutu před uzávěrkou, projde (AK1) a uloží se ve stavu `pending`.
- **Důkaz:** zobrazí se potvrzení („Děkujeme, rezervaci jsme přijali“, `data-testid="confirmation"`); v tabulce `bookings` právě 1 řádek s tímto jménem, `status = 'pending'`, začátek zítra v 09:00 pražského času; od poznamenaného času před nastavením hodin do výsledku neuplynulo 50 s

## TC-03-02: Odeslání na zítřek v 18:00 neprojde

- **AK:** US-03/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** přesně jako TC-03-01, jen T1 = 18:00:00. Klient formulář otevřel před uzávěrkou (T0 = 17:00) a odesílá ho v 18:00. Kontrolní větev je TC-03-01: stejný postup, stejný den, stejný formulář, rozdíl je jen minuta odeslání, takže příčinou odmítnutí je uzávěrka.
- **Kroky:**
  1. Test nastaví hodiny serveru na dnešek 17:00 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a zítřek, klikne na „Zobrazit volné časy“ a vybere 09:00.
  3. Klient vyplní jméno a platný telefon.
  4. Test nastaví hodiny na dnešek 18:00:00.
  5. Klient klikne na „Odeslat rezervaci“; test počká na konečný výsledek a přečte hlášku s rolí `alert`.
  6. Test se podívá do databáze na rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání na zítřek v 18:00 neprojde (AK2): klient dostane hlášku, že na tento den už rezervaci přijmout nemůžeme, a nic se neuloží.
- **Důkaz:** `alert` je viditelný a jeho celý text = text chyby `BOOKING_CLOSED` z `data/` + věta o telefonu + telefon majitelky, který si test sám nastavil (fixtura `testContact`, hodnota `OWNER_CONTACT_PHONE` z `data/`); potvrzení se neukáže; v tabulce `bookings` žádný řádek s jménem klienta; od poznamenaného času před nastavením hodin neuplynulo 50 s

## TC-03-03: Po uzávěrce zítřek neprojde ani o minutu později a ani večer

- **AK:** US-03/AK2
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** postup B, den D z kroku (1); cílový den je zítřek (otevřený 9:00–17:00, test ho nastaví). Tři kopie na zítřek v dnešních časech 17:59:00, 18:01 a 23:55 (pět minut před půlnocí, aby odeslání nepřešlo do dalšího dne), každá na jiný čas rezervace (09:00, 10:00, 11:00), aby se při chybějící uzávěrce nepotkaly na `SLOT_TAKEN`. Kopie v 17:59:00 je kontrolní větev: ukáže, že zítřek v ten den ještě projde, takže pozdější odmítnutí je dílem času.
- **Kroky:**
  1. Test provede postup B, krok (1): hodiny na dnešek 12:00, klient odešle v prohlížeči rezervaci na den D.
  2. Test si poznamená skutečný čas, nastaví hodiny na dnešek 17:59:00, vezme čerstvé řešení ALTCHA a pošle kopii s zítřkem, časem 09:00 a vlastním jménem a telefonem; přečte odpověď a ověří, že uplynulo méně než 50 s.
  3. Test nastaví hodiny na dnešek 18:01, vezme nové řešení ALTCHA a pošle kopii s zítřkem, časem 10:00 (jiné jméno a telefon); přečte odpověď.
  4. Test nastaví hodiny na dnešek 23:55, vezme nové řešení a pošle třetí kopii s časem 11:00; přečte odpověď.
  5. Test se podívá do databáze na rezervace podle jmen z kroků 2 až 4.
- **Očekávaný výsledek:** V 17:59:00 zítřek projde, v 18:01 i v 23:55 už ne: po uzávěrce se zítřek nepřijímá až do půlnoci (R-05: nejpozději den předem do 18:00; AK2).
- **Důkaz:** odpověď po kroku 2 nese `saved`; odpovědi po krocích 3 a 4 nesou `error` a kód `BOOKING_CLOSED`; v `bookings` je řádek jen z kroku 2 (zítra 09:00, `pending`) a žádný řádek ze kroků 3 a 4

## TC-03-04: Odeslání na dnešek neprojde v žádnou hodinu

- **AK:** US-03/AK3
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** postup B, den D z kroku (1). Cílový den je dnešek, jeho den v týdnu má test nastavený jako otevřený 9:00–17:00, takže jediné porušené pravidlo je dnešek. Čas v kopii na dnešek je 09:00 v hodinách 00:01 a 09:00 a 13:00 v hodinách 12:00, 17:59:00, 18:00:00 a 23:55 (jedna kopie na hodinu). Ve 12:00 je 13:00 ještě budoucnost téhož dne: kopie na dnešek na budoucí čas odhalí implementaci „odmítni jen minulý čas“. V 17:59, 18:00 a 23:55 je 13:00 už minulost, ale je to čas v pracovní době, takže odmítnutí musí přijít z pravidla o dnešku, ne z nedostupného času. Hodiny serveru se nastaví na dnešek postupně na 00:01, 09:00, 12:00, 17:59:00, 18:00:00 a 23:55 (hranice uzávěrky, před začátkem práce, uprostřed dne, těsně před půlnocí). Kontrolní větev: v 12:00 se navíc pošle kopie na den(2) (otevřený 9:00–17:00), která projde; protože postup B krok (1) rezervoval den D = první otevřený den od pozítří (to je den(2), pokud je otevřený) v 09:00, dostane kontrolní kopie čas 13:00, aby ji neodmítlo `SLOT_TAKEN`; ukáže, že kopie a postup fungují a že se odmítá jen dnešek.
- **Kroky:**
  1. Test provede postup B, krok (1).
  2. Pro každou z šesti hodin: test nastaví hodiny na dnešek v tuto hodinu, vezme čerstvé řešení ALTCHA a pošle kopii s dneškem a časem podle předpokladů (09:00 v hodinách 00:01 a 09:00, jinak 13:00; každá s vlastním jménem a telefonem); přečte odpověď.
  3. Test nastaví hodiny na dnešek 12:00, vezme nové řešení a pošle kopii na den(2), čas 13:00 (vlastní jméno a telefon); přečte odpověď.
  4. Test se podívá do databáze na rezervace podle jmen ze všech kopií.
- **Očekávaný výsledek:** Rezervace na dnešek neprojde v žádnou hodinu (AK3), ani před otevřením, ani po uzávěrce; žádná se neuloží. Na den(2) odeslání v 12:00 projde.
- **Důkaz:** všech šest odpovědí nese `error` a kód `BOOKING_CLOSED`; odpověď kroku 3 nese `saved`; v `bookings` žádný řádek ze šesti kopií na dnešek a právě 1 řádek z kroku 3 (den(2), 13:00; vedle něj řádek z kroku 1 v 09:00)

## TC-03-05: Výběr dne nenabídne dnešek v žádnou hodinu

- **AK:** US-03/AK3
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** výchozí pravidla (90 dní). Hodiny serveru se nastaví na dnešek postupně na 00:30, 12:00 a 23:30 (stránka se načte při každé hodině znovu). Očekávání je z F-3/AK1 (výběr dne od zítřka do nejzazšího termínu) a z AK3: dnešek se rezervovat nedá nikdy, proto ho stránka vůbec nenabídne.
- **Kroky:**
  1. Test nastaví hodiny serveru na dnešek 00:30 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“ a svou službu; test přečte hodnoty výběru „Den“.
  3. Totéž s hodinami na dnešek 12:00.
  4. Totéž s hodinami na dnešek 23:30.
- **Očekávaný výsledek:** Ve výběru „Den“ není dnešek v žádné z hodin; první možnost je zítřek (AK3, F-3/AK1).
- **Důkaz:** v každém ze tří načtení je první hodnota výběru dne zítřek a žádná hodnota se nerovná dneškovi

## TC-03-06: Den „dnes + 90“ jde zvolit a rezervace na něj projde, den „dnes + 91“ se nenabídne

- **AK:** US-03/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** výchozí pravidla (90 dní), hodiny serveru nastavené na dnešek 12:00 pražského času (aby výsledek nezávisel na půlnoci); test spočítá den(90) a den(91) od tohoto dne. Dny v týdnu den(90) a den(91) má test nastavené jako otevřené 9:00–17:00, takže den(91) by se nenabídl jen kvůli lhůtě.
- **Kroky:**
  1. Test nastaví hodiny serveru na dnešek 12:00 pražského času; klient otevře úvodní stránku, zvolí „U nás“ a svou službu; test přečte hodnoty výběru „Den“.
  2. Klient zvolí den(90), klikne na „Zobrazit volné časy“ a vybere 09:00.
  3. Klient vyplní jméno a platný telefon a klikne na „Odeslat rezervaci“.
  4. Test počká na konečný výsledek a podívá se do databáze na rezervaci podle jména klienta.
- **Očekávaný výsledek:** Nejzazší nabízený den je den(90), den(91) se nenabízí; na den(90) se časy nabídnou a rezervace projde (AK4).
- **Důkaz:** výběr „Den“ má právě 90 hodnot, první je zítřek, poslední den(90), hodnota den(91) tam není; po kroku 2 je vybraný den(90) a nabídka obsahuje 09:00; zobrazí se potvrzení; v `bookings` právě 1 řádek s tímto jménem, začátek den(90) v 09:00 pražského času, `status = 'pending'`

## TC-03-07: Odeslání na „dnes + 91“ neprojde, na „dnes + 90“ projde

- **AK:** US-03/AK4
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** postup B s hodinami na dnešek 12:00 pražského času (krok (1) i kopie); den D z kroku (1) je den(2) nebo později, zatímco kopie míří na den(90) a den(91), takže se s ním nepotkají; cílové dny den(91) a den(90), oba otevřené 9:00–17:00 (nastaví test), takže jediné porušené pravidlo u den(91) je nejzazší termín. Kopie na den(90) je kontrolní větev: ukáže, že odmítnutí den(91) je dílem lhůty.
- **Kroky:**
  1. Test provede postup B, krok (1).
  2. Test vezme čerstvé řešení ALTCHA a pošle kopii s dnem den(91), časem 09:00 a vlastním jménem a telefonem; přečte odpověď.
  3. Test vezme nové řešení a pošle kopii s dnem den(90), časem 09:00 (jiné jméno a telefon); přečte odpověď.
  4. Test se podívá do databáze na rezervace podle jmen z kroků 2 a 3.
- **Očekávaný výsledek:** Rezervace na den(91) neprojde, na den(90) projde (AK4).
- **Důkaz:** odpověď po kroku 2 nese `error` a kód `TOO_FAR_AHEAD`; po kroku 3 nese `saved`; v `bookings` žádný řádek z kroku 2 a právě 1 řádek z kroku 3 (den(90), 09:00, `pending`)

## TC-03-08: Neděle v 17:59 a termín v pondělí: projde

- **AK:** US-03/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** postup A, den X je první neděle od pozítří, která není den přechodu času (není to poslední neděle března ani října), T0 = 17:00, T1 = 17:59:00. Cílový den je pondělí po ní (zítřek ze dne X). Neděli test nastaví jako zavřenou (příznak „Zavřeno“; AK: zavřené dny uzávěrku neposouvají) a pondělí jako otevřené 9:00–17:00. Hodiny serveru se tím posunou na nejvýš asi týden dopředu.
- **Kroky:**
  1. Test nastaví hodiny serveru na neděli X 17:00 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a pondělí, klikne na „Zobrazit volné časy“ a vybere 09:00.
  3. Klient vyplní jméno a platný telefon.
  4. Test si poznamená skutečný čas a těsně poté nastaví hodiny na neděli X 17:59:00.
  5. Klient klikne na „Odeslat rezervaci“ a test počká na konečný výsledek.
  6. Test se podívá do databáze na rezervaci podle jména klienta.
- **Očekávaný výsledek:** Rezervace na pondělí odeslaná v neděli v 17:59 projde (AK5): uzávěrka se počítá podle kalendářního dne, zavřená neděle ji neposouvá.
- **Důkaz:** zobrazí se potvrzení; v `bookings` právě 1 řádek s tímto jménem, začátek v pondělí v 09:00 pražského času, `status = 'pending'`; od skutečného času poznamenaného těsně před nastavením hodin uplynulo méně než 50 s

## TC-03-09: Neděle v 18:00 a termín v pondělí: neprojde, úterý projde

- **AK:** US-03/AK5
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-03-08, T1 = 18:00:00; navíc úterý po neděli X má test nastavené jako otevřené 9:00–17:00. Druhá půlka je hraniční případ: uzávěrka se týká jen zítřka (kalendářního dne po dni odeslání), úterý (den(2)) tedy v neděli po 18:00 ještě projde a zavřená neděle ani blížící se víkend nic neposouvají. Kontrolní větev pro první půlku je TC-03-08.
- **Kroky:**
  1. Test nastaví hodiny serveru na neděli X 17:00 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a pondělí, klikne na „Zobrazit volné časy“, vybere 09:00 a vyplní jméno a platný telefon.
  3. Test nastaví hodiny na neděli X 18:00:00.
  4. Klient klikne na „Odeslat rezervaci“; test počká na konečný výsledek a přečte hlášku s rolí `alert`.
  5. Test se podívá do databáze na rezervace podle jména klienta.
  6. Klient stránku načte znovu (hodiny jsou stále v neděli po 18:00), zvolí „U nás“, svou službu a úterý, klikne na „Zobrazit volné časy“, vybere 09:00, vyplní tentýž telefon a nové jedinečné jméno a odešle formulář.
  7. Test počká na konečný výsledek a podívá se do databáze na rezervace podle obou jmen.
- **Očekávaný výsledek:** V neděli v 18:00 rezervace na pondělí neprojde (AK5); rezervace na úterý v tutéž chvíli projde (uzávěrka se nepřenáší na další dny).
- **Důkaz:** po kroku 4 celý text `alert` = text chyby `BOOKING_CLOSED` z `data/` + věta o telefonu + telefon majitelky nastavený testem (`testContact`, `OWNER_CONTACT_PHONE` z `data/`); po kroku 5 žádný řádek s prvním jménem; po kroku 7 zobrazené potvrzení a v `bookings` právě 1 řádek s druhým jménem, začátek v úterý v 09:00, `pending`, a žádný řádek na pondělí

## TC-03-10: Víkend uzávěrku neposouvá: v pátek i v sobotu po 18:00 projde rezervace na pondělí

- **AK:** US-03/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** postup A s T0 = T1 (cílový den není zítřek, uzávěrka se ho netýká, stránka se načte přímo v daném čase). Den X1 je nejbližší pátek od pozítří, jehož víkend ani pondělí po něm nejsou dnem přechodu času; X2 je sobota po něm. Cíl je pondělí po nich (pro X1 je to den(3), pro X2 den(2)); pondělí má test nastavené jako otevřené 9:00–17:00, sobotu a neděli jako zavřené. Smysl: uzávěrka se počítá podle kalendářního dne (spec R-05/AK7), takže „den předem“ pro pondělí je neděle, a odeslání v pátek nebo v sobotu po 18:00 ji nepřekročilo. Pondělí se pro obě odeslání shoduje, proto druhé odeslání dostane jiný čas (13:00), aby se obě nepotkala na obsazeném čase.
- **Kroky:**
  1. Test nastaví hodiny serveru na pátek X1 18:30 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a pondělí, klikne na „Zobrazit volné časy“, vybere 09:00, vyplní jméno a platný telefon a odešle formulář; test počká na konečný výsledek.
  3. Test nastaví hodiny na sobotu X2 18:30.
  4. Klient stránku načte znovu, zvolí „U nás“, svou službu a pondělí, klikne na „Zobrazit volné časy“, vybere 13:00, vyplní nové jedinečné jméno a telefon a odešle formulář; test počká na konečný výsledek.
  5. Test se podívá do databáze na rezervace podle obou jmen.
- **Očekávaný výsledek:** Obě rezervace na pondělí projdou (AK5: víkend a zavřené dny uzávěrku neposouvají).
- **Důkaz:** po obou odeslání zobrazené potvrzení; v `bookings` právě 1 řádek s prvním jménem (pondělí, 09:00) a právě 1 s druhým (pondělí, 13:00), oba `pending`

## TC-03-11: V den přechodu na letní čas v 17:59 projde rezervace na pondělí

- **AK:** US-03/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** postup A, den X je nejbližší budoucí poslední neděle v březnu (Společné zásady, výpočet a ověření dne), T0 = 17:00, T1 = 17:59:00 pražského času (tehdy je v Praze letní čas, UTC+2). Cílový den je pondělí po ní, otevřené 9:00–17:00 (nastaví test); neděli test nastaví jako zavřenou. Smysl: odeslání v den hodinového skoku hodin (ze 2:00 na 3:00) musí počítat uzávěrku podle pražských hodin, ne podle UTC ani podle uplynulých 24 hodin.
- **Kroky:**
  1. Test vypočte den X a nastaví hodiny serveru na X 17:00 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a pondělí, klikne na „Zobrazit volné časy“, vybere 09:00 a vyplní jméno a platný telefon.
  3. Test si poznamená skutečný čas a těsně poté nastaví hodiny na X 17:59:00.
  4. Klient klikne na „Odeslat rezervaci“ a test počká na konečný výsledek.
  5. Test se podívá do databáze na rezervaci podle jména klienta.
- **Očekávaný výsledek:** Odeslání v 17:59 pražského času v den přechodu na letní čas na pondělí projde (AK6).
- **Důkaz:** zobrazí se potvrzení; v `bookings` právě 1 řádek s tímto jménem, začátek v pondělí po X v 09:00 pražského času, `pending`; od skutečného času poznamenaného těsně před nastavením hodin uplynulo méně než 50 s

## TC-03-12: V den přechodu na letní čas v 18:00 rezervace na pondělí neprojde

- **AK:** US-03/AK6
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-03-11, jen T1 = 18:00:00 pražského času. Kontrolní větev je TC-03-11 (stejný den, stejný postup, jiná minuta).
- **Kroky:**
  1. Test vypočte den X a nastaví hodiny serveru na X 17:00 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a pondělí, klikne na „Zobrazit volné časy“, vybere 09:00 a vyplní jméno a platný telefon.
  3. Test nastaví hodiny na X 18:00:00.
  4. Klient klikne na „Odeslat rezervaci“; test počká na konečný výsledek a přečte hlášku s rolí `alert`.
  5. Test se podívá do databáze na rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání v 18:00 pražského času v den přechodu na letní čas na pondělí neprojde (AK6).
- **Důkaz:** celý text `alert` = text chyby `BOOKING_CLOSED` z `data/` + věta o telefonu + telefon majitelky nastavený testem (`testContact`, `OWNER_CONTACT_PHONE` z `data/`); v `bookings` žádný řádek s jménem klienta; od poznamenaného času před nastavením hodin neuplynulo 50 s

## TC-03-13: V den přechodu na zimní čas v 17:59 projde rezervace na pondělí

- **AK:** US-03/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-03-11, ale den X je nejbližší budoucí poslední neděle v říjnu (po přechodu platí zimní čas, UTC+1; ten den má 25 hodin). Cílový den je pondělí po ní. T0 = 17:00, T1 = 17:59:00.
- **Kroky:**
  1. Test vypočte den X a nastaví hodiny serveru na X 17:00 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a pondělí, klikne na „Zobrazit volné časy“, vybere 09:00 a vyplní jméno a platný telefon.
  3. Test si poznamená skutečný čas a těsně poté nastaví hodiny na X 17:59:00.
  4. Klient klikne na „Odeslat rezervaci“ a test počká na konečný výsledek.
  5. Test se podívá do databáze na rezervaci podle jména klienta.
- **Očekávaný výsledek:** Odeslání v 17:59 pražského času v den přechodu na zimní čas na pondělí projde (AK7).
- **Důkaz:** zobrazí se potvrzení; v `bookings` právě 1 řádek s tímto jménem, začátek v pondělí po X v 09:00 pražského času, `pending`; od skutečného času poznamenaného těsně před nastavením hodin uplynulo méně než 50 s

## TC-03-14: V den přechodu na zimní čas v 18:00 rezervace na pondělí neprojde

- **AK:** US-03/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-03-13, jen T1 = 18:00:00. Kontrolní větev je TC-03-13.
- **Kroky:**
  1. Test vypočte den X a nastaví hodiny serveru na X 17:00 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“, svou službu a pondělí, klikne na „Zobrazit volné časy“, vybere 09:00 a vyplní jméno a platný telefon.
  3. Test nastaví hodiny na X 18:00:00.
  4. Klient klikne na „Odeslat rezervaci“; test počká na konečný výsledek a přečte hlášku s rolí `alert`.
  5. Test se podívá do databáze na rezervace podle jména klienta.
- **Očekávaný výsledek:** Odeslání v 18:00 pražského času v den přechodu na zimní čas na pondělí neprojde (AK7).
- **Důkaz:** celý text `alert` = text chyby `BOOKING_CLOSED` z `data/` + věta o telefonu + telefon majitelky nastavený testem (`testContact`, `OWNER_CONTACT_PHONE` z `data/`); v `bookings` žádný řádek s jménem klienta; od poznamenaného času před nastavením hodin neuplynulo 50 s

## TC-03-15: Přechod na letní čas uvnitř 90 dní: „dnes + 90“ projde, „dnes + 91“ neprojde

- **AK:** US-03/AK8
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** postup B. Den X je 20 dní před nejbližším budoucím posledním nedělí března (Y), takže Y leží mezi dnem odeslání a den(90). Hodiny se nastaví na X ve dvou časech: 12:00 a 23:30 pražského času. Večerní čas je záměrný: kdyby aplikace počítala „90 dní“ jako 90 × 24 hodin, skok o hodinu v Y posune výsledek v pražském čase o den (v 23:30 před Y by uplynulých 90 × 24 hodin skončilo až 00:30 dne den(91)). Cílové dny den(90) a den(91) (počítané od X, ne od skutečného dneška) mají dny v týdnu otevřené 9:00–17:00 (nastaví test), takže jediné porušené pravidlo je nejzazší termín. Obě odeslání z jednoho dne na tentýž den(90) nesmí kolidovat, druhé proto dostane čas 13:00. Doplněk proti implementaci „začátek nejpozději teď + 90 × 24 h“: v 23:30 před přechodem je teď + 90 × 24 h = den(91) 00:30 v pražském čase, takže by den(91) v 09:00 odmítla i ta vadná implementace stejně jako správná. Proto se v 23:30 pošle navíc kopie na den(91) v 00:00 (vadná implementace by ji přijala, správná odmítne jako `TOO_FAR_AHEAD`). Dnu v týdnu den(91) test nastaví pracovní dobu 00:00–24:00 (aplikace „24:00“ podporuje, `app_src/src/modules/bookings/domain/availability.ts:107`), takže 00:00 je čas z mřížky a v pracovní době; mřížka se počítá od začátku pracovní doby po 30 minutách (`availability.ts:98`), takže časy 09:00 a 13:00 zůstávají na mřížce (540 a 780 minut dělitelné 30) a ostatní kopie na den(91) v 09:00 zůstávají platné a odmítá je jen lhůta.
- **Kroky:**
  1. Test provede postup B, krok (1) (hodiny na dnešek 12:00).
  2. Test nastaví hodiny na X 12:00 pražského času, vezme čerstvé řešení ALTCHA a pošle kopii s dnem den(90) od X a časem 09:00; přečte odpověď.
  3. Test vezme nové řešení a pošle kopii s dnem den(91) od X a časem 09:00; přečte odpověď.
  4. Test nastaví hodiny na X 23:30, vezme nové řešení a pošle kopii s dnem den(90) od X a časem 13:00; přečte odpověď.
  5. Test vezme nové řešení a pošle kopii s dnem den(91) od X a časem 09:00; přečte odpověď.
  6. Test vezme nové řešení a pošle kopii s dnem den(91) od X a časem 00:00; přečte odpověď.
  7. Test se podívá do databáze na rezervace podle jmen ze všech kopií.
- **Očekávaný výsledek:** Přechod na letní čas mezi odesláním a termínem lhůtu nezmění: den „dnes + 90“ projde a den „dnes + 91“ neprojde, v poledne i v 23:30; dny se počítají kalendářně v pražském čase, ne po 24 hodinách (AK8).
- **Důkaz:** odpovědi po krocích 2 a 4 nesou `saved`; odpovědi po krocích 3, 5 a 6 nesou `error` a kód `TOO_FAR_AHEAD`; v `bookings` právě 2 řádky (den(90) od X v 09:00 a ve 13:00, `pending`) a žádný na den(91); test ověří, že Y leží po X a před den(90) od X

## TC-03-16: Přechod na zimní čas uvnitř 90 dní: „dnes + 90“ projde, „dnes + 91“ neprojde

- **AK:** US-03/AK8
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-03-15, jen přechod je poslední neděle v říjnu (Y; den má 25 hodin), den X je 20 dní před ní a časy hodin jsou 12:00 a 00:30 pražského času. Ranní čas je záměrný: hodiny jsou na dni X (20 dní před přechodem) v 00:30; kdyby aplikace počítala 90 × 24 hodin, 25hodinový den v Y by posunul výsledek v pražském čase o hodinu zpět a 90 × 24 h od X 00:30 by skončilo v 23:30 dne den(89) od X, takže by se den(90) chybně odmítl.
- **Kroky:**
  1. Test provede postup B, krok (1) (hodiny na dnešek 12:00).
  2. Test nastaví hodiny na X 12:00 pražského času, vezme čerstvé řešení ALTCHA a pošle kopii s dnem den(90) od X a časem 09:00; přečte odpověď.
  3. Test vezme nové řešení a pošle kopii s dnem den(91) od X a časem 09:00; přečte odpověď.
  4. Test nastaví hodiny na X 00:30, vezme nové řešení a pošle kopii s dnem den(90) od X a časem 13:00; přečte odpověď.
  5. Test vezme nové řešení a pošle kopii s dnem den(91) od X a časem 09:00; přečte odpověď.
  6. Test se podívá do databáze na rezervace podle jmen ze všech kopií.
- **Očekávaný výsledek:** Přechod na zimní čas mezi odesláním a termínem lhůtu nezmění: den „dnes + 90“ projde a den „dnes + 91“ neprojde, v poledne i v 00:30 (AK8).
- **Důkaz:** odpovědi po krocích 2 a 4 nesou `saved`; odpovědi po krocích 3 a 5 nesou `error` a kód `TOO_FAR_AHEAD`; v `bookings` právě 2 řádky (den(90) od X v 09:00 a ve 13:00, `pending`) a žádný na den(91); test ověří, že Y leží po X a před den(90) od X

## TC-03-17: V 00:30 pražského času se zítřek počítá podle pražského dne a rezervace na něj projde

- **AK:** US-03/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** postup A s T0 = T1, den X je dnešek (skutečný pražský den), čas 00:30 pražského času. V tu chvíli je podle UTC ještě předchozí den (v zimě 23:30 UTC, v létě 22:30 UTC předchozího dne). Aplikace, která by dnešek počítala podle UTC, by za „dnes“ považovala včerejšek a pražský dnešek by nabídla jako „zítřek“. Cílový den je pražský zítřek, otevřený 9:00–17:00 (nastaví test).
- **Kroky:**
  1. Test nastaví hodiny serveru na dnešek 00:30 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“ a svou službu; test přečte hodnoty výběru „Den“.
  3. Klient zvolí pražský zítřek, klikne na „Zobrazit volné časy“ a vybere 09:00.
  4. Klient vyplní jméno a platný telefon, klikne na „Odeslat rezervaci“ a test počká na konečný výsledek.
  5. Test se podívá do databáze na rezervaci podle jména klienta.
- **Očekávaný výsledek:** „Dnešek“ je pražský den, ne předchozí den podle UTC: první nabízený den je pražský zítřek a rezervace na něj, odeslaná v 00:30, před uzávěrkou, projde (AK9).
- **Důkaz:** první hodnota výběru „Den“ je pražský zítřek a pražský dnešek v něm není; zobrazí se potvrzení; v `bookings` právě 1 řádek s tímto jménem, začátek pražského zítřka v 09:00, `pending`

## TC-03-18: V 00:30 pražského času termín na pražský dnešek neprojde

- **AK:** US-03/AK9
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** postup B, hodiny na dnešek 00:30 pražského času (viz TC-03-17). Cílový dnešek má test nastavený jako otevřený 9:00–17:00, takže jediné porušené pravidlo je dnešek. Aplikace počítající den podle UTC by dnešek považovala za zítřek před uzávěrkou a rezervaci by přijala. Kontrolní větev: kopie na pražský zítřek v téže chvíli projde (zítřek, otevřený 9:00–17:00). Krok 4 (smysl): server, který by den počítal podle UTC jen při kontrole odeslání, by dnešek odmítl stejným `BOOKING_CLOSED` a zítřek přijal, takže předchozí kopie by ho neodhalily; takový server by ale za „dnes“ považoval včerejšek a den(90) pražského dne by spočítal jako 91. Proto se ve stejném okamžiku (dnes 00:30 Praha) pošle kopie na pražský den(90), otevřený 9:00–17:00 (nastaví test), která musí projít; vadný server vrátí `TOO_FAR_AHEAD`.
- **Kroky:**
  1. Test provede postup B, krok (1) (hodiny na dnešek 12:00).
  2. Test nastaví hodiny na dnešek 00:30 pražského času, vezme čerstvé řešení ALTCHA a pošle kopii s pražským dneškem a časem 09:00; přečte odpověď.
  3. Test vezme nové řešení a pošle kopii s pražským zítřkem a časem 09:00 (jiné jméno a telefon); přečte odpověď.
  4. Test vezme nové řešení a pošle kopii s pražským den(90) a časem 09:00 (jiné jméno a telefon); přečte odpověď.
  5. Test se podívá do databáze na rezervace podle jmen z kroků 2 až 4.
- **Očekávaný výsledek:** Termín na pražský dnešek v 00:30 neprojde (AK9: dnešek se počítá podle pražského dne), termín na pražský zítřek projde, protože není po uzávěrce, a pražský den(90) také projde.
- **Důkaz:** odpověď po kroku 2 nese `error` a kód `BOOKING_CLOSED`; po krocích 3 a 4 nese `saved`; v `bookings` žádný řádek z kroku 2 a po jednom řádku z kroků 3 (pražský zítřek, 09:00, `pending`) a 4 (pražský den(90), 09:00, `pending`)

## TC-03-19: Zavřený den „dnes + 90“ nenabídne čas, den „dnes + 91“ se nenabídne ani otevřený

- **AK:** US-03/AK10
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** výchozí pravidla (90 dní), hodiny serveru nastavené na dnešek 12:00 pražského času. Den v týdnu den(90) má test nastavený jako zavřený (příznak „Zavřeno“, hodiny 9:00–17:00 zůstanou uložené), den v týdnu den(91) jako otevřený 9:00–17:00 (den(90) a den(91) jsou po sobě jdoucí dny, tedy různé dny v týdnu); jinak by se den(91) nenabídl možná kvůli zavření, ne kvůli lhůtě. Očekávání v kroku 4 je z kódu (štítek `kód`): neznámý nebo nenabízený den v adrese aplikace potichu nahradí prvním nabízeným dnem (`app_src/src/modules/bookings/api.ts:144`; spec mlčí, vedeno jako nález v `docs/decisions.md`); AK požaduje jen, aby se den(91) nenabídl, což tato náhrada splňuje. Větu „V tento den není volný termín.“ předepisuje R-12/AK2 (a US-02/AK10), ne AK10 této story, která říká jen „nenabídne se žádný čas“.
- **Kroky:**
  1. Test nastaví hodiny serveru na dnešek 12:00 pražského času; klient otevře úvodní stránku, zvolí „U nás“ a svou službu; test přečte hodnoty výběru „Den“.
  2. Klient zvolí den(90) a klikne na „Zobrazit volné časy“; test přečte vybraný den a část stránky pod výběrem dne.
  3. Test otevře úvodní stránku adresou s parametry `misto` (U nás), `sluzba` a `den` = den(91).
  4. Test přečte vybraný den ve výběru a nabídku pod ním.
- **Očekávaný výsledek:** Zavřený den(90) jde zvolit, ale nenabídne žádný čas, jen větu „V tento den není volný termín.“ (AK10: nenabídne se žádný čas; věta je z R-12/AK2). Den(91) se nenabídne, ani když je otevřený: není ve výběru dne a adresa s ním ho nevybere, ale podle kódu ho nahradí první nabízený den (zítřek).
- **Důkaz:** po kroku 1 je poslední hodnota výběru den(90) a hodnota den(91) tam není; po kroku 2 je vybraný den(90), text za výběrem dne se rovná přesně větě z `data/` a není tam volba času, pole „Jméno a příjmení“ ani tlačítko „Odeslat rezervaci“; po kroku 4 je vybraný den přesně první hodnota výběru dne (zítřek) a není to den(91); formulář, pokud je, nese jako skryté pole `date` zítřek, ne den(91)

## TC-03-20: Odeslání na zavřený den „dnes + 90“ a na „dnes + 91“ server odmítne

- **AK:** US-03/AK10
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** postup B s hodinami na dnešek 12:00; stav dnů jako v TC-03-19 (den(90) zavřený, den(91) otevřený 9:00–17:00), ale zachycený požadavek z kroku (1) vzniká dřív, než se den(90) zavře. Kontrolní větev: po otevření dne v týdnu den(90) kopie na den(90) projde, takže odmítnutí před tím způsobilo zavření.
- **Kroky:**
  1. Test provede postup B, krok (1) (hodiny na dnešek 12:00).
  2. Test zavře den v týdnu den(90) (příznak „Zavřeno“), vezme čerstvé řešení ALTCHA a pošle kopii s dnem den(90) a časem 09:00; přečte odpověď.
  3. Test vezme nové řešení a pošle kopii s dnem den(91) (otevřený) a časem 09:00; přečte odpověď.
  4. Test otevře den v týdnu den(90) (příznak „Zavřeno“ zruší), vezme nové řešení a pošle kopii s dnem den(90) a časem 09:00; přečte odpověď.
  5. Test se podívá do databáze na rezervace podle jmen z kroků 2 až 4.
- **Očekávaný výsledek:** Na zavřený den(90) se nenabídne a nepřijme žádný čas, na den(91) se nepřijme žádný čas ani tehdy, kdyby byl otevřený (AK10). Po otevření den(90) téže kopie projde, takže příčinou prvního odmítnutí byl zavřený den.
- **Důkaz:** odpověď po kroku 2 nese `error` a kód `DAY_CLOSED`; po kroku 3 nese `error` a kód `TOO_FAR_AHEAD`; po kroku 4 nese `saved`; v `bookings` žádný řádek z kroků 2 a 3 a právě 1 řádek z kroku 4 (den(90), 09:00, `pending`)

## TC-03-21: Přechod na letní čas uvnitř 90 dní: výběr dne nabídne právě 90 po sobě jdoucích dnů

- **AK:** US-03/AK8
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** výchozí pravidla (90 dní). Den X, den Y (nejbližší budoucí poslední neděle března) a ověření dne jako v TC-03-15: X je 20 dní před Y, takže Y leží mezi dnem odeslání a den(90) od X. Hodiny serveru se nastaví na X 23:30 pražského času (záměrně jako v TC-03-15). Očekávání je z AK8, z AK10 (poslední nabízený den je den(90), den(91) se nenabídne) a z F-3/AK1 (výběr dne je od zítřka do nejzazšího termínu, vše v pražských kalendářních dnech). Z kódu (štítek `kód`): nabídku dnů sestavuje `bookableDays` jako pražský dnešek + 1 až + 90 po kalendářních dnech (`app_src/src/modules/bookings/domain/availability.ts:47-50`), stránka ji vykreslí z hodin serveru při načtení (`app_src/src/app/booking-section.tsx:29, 31, 78`; `app_src/src/modules/bookings/api.ts:143`) a nabídka nezávisí na pracovní době dne ani na místě, takže na rozvrhu dnů v týdnu nezáleží. Smysl: chyba „dny po 24 hodinách“ by od 23:30 před přechodem na letní čas po skoku hodin přeskočila jeden den (den po Y by se nabídl až o den později) a poslední nabízený den by byl den(91).
- **Kroky:**
  1. Test vypočte X a Y (a ověří, že Y leží po X a před den(90) od X) a nastaví hodiny serveru na X 23:30 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“ a svou službu; test přečte všechny hodnoty výběru „Den“ v pořadí.
- **Očekávaný výsledek:** Nabídka dnů přes přechod na letní čas je úplná a bez děr: 90 dnů od zítřka (X + 1) do den(90) od X, každý den právě jednou, den přechodu Y je v nabídce, den(91) není (AK8, AK10, F-3/AK1).
- **Důkaz:** výběr „Den“ má právě 90 hodnot; první hodnota je pražský zítřek od X, poslední den(90) od X; hodnota den(91) od X tam není; hodnoty jsou navzájem různé a každá je o jeden kalendářní den (v pražském kalendáři, počítáno jako datum, ne jako 24 hodin) po předchozí; hodnota Y je v nabídce na 20. místě

## TC-03-22: Přechod na zimní čas uvnitř 90 dní: výběr dne nabídne právě 90 po sobě jdoucích dnů

- **AK:** US-03/AK8
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** jako TC-03-21, jen přechod je poslední neděle října (Y; den má 25 hodin), X je 20 dní před ní a hodiny serveru se nastaví na X 00:30 pražského času (záměrně jako v TC-03-16). Smysl: chyba „dny po 24 hodinách“ by od 00:30 před přechodem na zimní čas po návratu hodin o hodinu nabídla jeden den dvakrát (24 hodin po dni před Y v 00:30 je ještě tentýž kalendářní den ve 23:30) a poslední nabízený den by byl den(89) od X.
- **Kroky:**
  1. Test vypočte X a Y (a ověří, že Y leží po X a před den(90) od X) a nastaví hodiny serveru na X 00:30 pražského času.
  2. Klient otevře úvodní stránku, zvolí „U nás“ a svou službu; test přečte všechny hodnoty výběru „Den“ v pořadí.
- **Očekávaný výsledek:** Nabídka dnů přes přechod na zimní čas je úplná a bez duplicit: 90 dnů od zítřka (X + 1) do den(90) od X, každý den právě jednou, den přechodu Y (25hodinový) je v nabídce jednou, den(91) není (AK8, AK10, F-3/AK1).
- **Důkaz:** výběr „Den“ má právě 90 hodnot; první hodnota je pražský zítřek od X, poslední den(90) od X; hodnota den(91) od X tam není; hodnoty jsou navzájem různé a každá je o jeden kalendářní den po předchozí; hodnota Y je v nabídce právě jednou, na 20. místě

## TC-03-23: U „U vás doma“ neprojde dnešek ani „dnes + 91“, „dnes + 90“ projde

- **AK:** US-03/AK3, US-03/AK4
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** postup B s hodinami na dnešek 12:00 pražského času, ale v kroku (1) klient zvolí místo „U vás doma (přijedeme za vámi)“ a vyplní platnou adresu z `data/` (5 až 200 znaků po ořezání mezer, pravidlo US-05, `app_src/src/modules/bookings/contracts.ts:11`), takže zachycený požadavek nese `location` = `client_home` i pole `address`; kopie ho pošlou beze změny těchto dvou polí (jinak `BLOKOVÁNO` podle postupu B, krok (1)). Dnešek, den(91) a den(90) mají své dny v týdnu otevřené 9:00–17:00 (nastaví test), takže jediné porušené pravidlo je lhůta; den D z kroku (1) je den(2) nebo později a kopie míří jinam. Každá kopie má vlastní jméno a telefon. Očekávání je z AK3, AK4 a R-05 (spec nerozlišuje místo); z kódu (štítek `kód`): pravidla lhůt se kontrolují v `assessStart` jako první pro obě místa (`app_src/src/modules/bookings/domain/availability.ts:86-87`; `location` slouží jen k pauzám, řádky 119-121) a `createBooking` volá `checkStart` s odeslaným místem (`app_src/src/modules/bookings/api.ts:189`); adresa se kontroluje před lhůtami (`api.ts:261-263`), proto má kopie platnou adresu a kontrolní větev (den(90)) musí projít. Kopie na den(90) je kontrolní větev: ukáže, že kopie, místo a adresa jsou v pořádku a odmítnutí způsobila lhůta. Pauzy mezi masážemi (cesta) se nepotkají, protože rezervace z kroku (1) je na jiný den.
- **Kroky:**
  1. Test provede postup B, krok (1) s místem „U vás doma“ a platnou adresou (hodiny na dnešek 12:00); test ověří, že zachycený požadavek nese `location` = `client_home` a pole `address`.
  2. Test vezme čerstvé řešení ALTCHA a pošle kopii s dneškem a časem 13:00 (vlastní jméno a telefon); přečte odpověď.
  3. Test vezme nové řešení a pošle kopii s dnem den(91) a časem 09:00 (jiné jméno a telefon); přečte odpověď.
  4. Test vezme nové řešení a pošle kopii s dnem den(90) a časem 09:00 (jiné jméno a telefon); přečte odpověď.
  5. Test se podívá do databáze na rezervace podle jmen z kroků 2 až 4.
- **Očekávaný výsledek:** Lhůty platí i pro „U vás doma“: dnešek neprojde (AK3), den(91) neprojde (AK4), den(90) projde (AK4) a nic se u odmítnutých neuloží.
- **Důkaz:** odpověď po kroku 2 nese `error` a kód `BOOKING_CLOSED`; po kroku 3 nese `error` a kód `TOO_FAR_AHEAD`; po kroku 4 nese `saved`; v `bookings` žádný řádek z kroků 2 a 3 a právě 1 řádek z kroku 4 (den(90), 09:00, `pending`, `location = 'client_home'`, `customer_address` = adresa z kroku 1)
