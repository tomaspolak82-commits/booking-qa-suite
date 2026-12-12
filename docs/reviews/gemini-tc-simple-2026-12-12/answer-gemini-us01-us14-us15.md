### Nálezy (seřazené podle závažnosti)

#### Vysoká závažnost

- **Souběh na staré hlášce (`alert` / `status`) ve vícekrokových test casech bez obnovy stránky**
  - **Místo:** `docs/test-cases/US-14-sprava-sluzeb.md` (TC-14-04, TC-14-06, TC-14-08, TC-14-10; ř. 280, 301), `docs/test-cases/US-15-pracovni-doba.md` (TC-15-06 až TC-15-09; ř. 325, 333), `docs/test-cases/US-15-pravidla-a-kontakt.md` (TC-15-41, TC-15-42, TC-15-44, TC-15-47, TC-15-48, TC-15-51, TC-15-52, TC-15-54, TC-15-55, TC-15-58, TC-15-60; ř. 371, 379, 453), `docs/test-cases/US-15-zmeny-a-rezervace.md` (TC-15-86; ř. 401).
  - **Proč je to problém:** V `US-01` autor sám upozorňuje, že po každém odmítnutí je nutné stránku znovu načíst, jinak starý `alert` okamžitě „dokáže“ nové odeslání (`docs/test-cases/US-01-vyber-sluzby-a-mista.md:244`). V `US-14` a všech třech souborech `US-15` ale pokyny pro automatizaci nařizují stránku neobnovovat a po každém kliknutí čekat na stejný `alert` (`INVALID_INPUT` / `day-error` / `affected`) nebo stejný `status` („Uloženo.“) a hned číst databázi.
  - **Dopad:** Od 2. kroku dál je hláška z předchozího kroku už viditelná v DOM. Čekání projde dřív, než server dokončí nový požadavek; u negativních testů může test přečíst starý stav DB a falešně projít i při chybě aplikace (kdy se neplatná hodnota ve skutečnosti uloží), u pozitivních testů vznikne nestabilita.
  - **Jak ho ověřit:** Před každým dalším krokem buď stránku znovu načíst, nebo explicitně vyžadovat čekání na dokončení síťové odpovědi serverové akce před čtením UI a DB (případně testy rozdělit).
  - **Jistota:** jisté.

- **`TC-15-01` (US-15/AK1) na sdílené databázi neověřuje čerstvou databázi a je závislý na ostatních testech**
  - **Místo:** `docs/test-cases/US-15-pracovni-doba.md:54-64, 299` (TC-15-01; slabé místo označené autorem).
  - **Proč je to problém:** `US-15/AK1` vyžaduje výchozí nastavení „nad čerstvou databází bez jakékoli změny nastavení“. Na sdílené DB po jiných testech, které nastavení mění a vracejí přes fixturu `testSettings`, `TC-15-01` nečte výsledek čerstvých migrací, ale stav po úklidu cizích testů. Porušuje to zásadu izolace v `docs/strategy.md:81`.
  - **Dopad:** Falešný průchod (fixtura vrátí `DEFAULT_RULES` z testovacího kódu, i kdyby migrace měla chybu) nebo falešný pád (cizí test po sobě nastavení nevrátil).
  - **Jak ho ověřit:** Spouštět `TC-15-01` prokazatelně jako první test nad čerstvě založenou DB (např. vyhrazený Playwright projekt/setup před ostatními testy) nebo proti samostatné čerstvé testovací DB.
  - **Jistota:** jisté.

#### Střední závažnost

- **`US-01/AK7` je odloženo bez garantovaného pokrytí a bez vlastního štítku**
  - **Místo:** `docs/test-cases/US-01-vyber-sluzby-a-mista.md:22` (slabé místo označené autorem).
  - **Proč je to problém:** `US-01/AK7` chybí v `## Rozsah` a v `## Odloženo` se jen odkazuje na `TC-04-07` z jiné dávky bez štítku `US-01/AK7`; doplnění štítku je ponecháno na uvážení buildera („Kdyby měl mít test i štítek...“). Podle `docs/strategy.md:21` a `docs/test-cases/README.md:41-45` tak není automaticky vynuceno ani ověřeno jeho pokrytí.
  - **Dopad:** Při změně `TC-04-07` ztratí `US-01/AK7` pokrytí bez varování `check:done`; z této dávky navíc není jisté, zda `TC-04-07` ověřuje výběr místa „U vás doma“ v UI klienta.
  - **Jak ho ověřit:** Buď zařadit `US-01/AK7` do `## Rozsah` dávky `US-04` se závazným štítkem `US-01/AK7` u `TC-04-07`, nebo přidat vlastní TC v `US-01`.
  - **Jistota:** jisté.

- **Chybí hraniční okamžik konce rezervace pro `US-15/AK33` a `US-15/AK34`**
  - **Místo:** `docs/test-cases/US-15-zmeny-a-rezervace.md:234-245` (TC-15-84) a `275-286` (TC-15-87).
  - **Proč je to problém:** `TC-15-84` nastavuje hodiny 30 min před koncem rezervace (10:30 pro 10:00–11:00) a `TC-15-87` až 2 hodiny po konci (12:00 pro 09:00–10:00). Ani jeden test neověřuje přesnou hranici konce rezervace (např. `10:59` vs. `11:00`).
  - **Dopad:** Neodhalí se chyba v ostré/neostré nerovnosti (`>` vs. `>=`) ani chyba časového pásma o 1–2 hodiny (UTC vs. Europe/Prague).
  - **Jak ho ověřit:** Posunout časy v `TC-15-84` na minutu před koncem (`10:59`) a v `TC-15-87` na přesný čas konce (`10:00` pro rezervaci `09:00–10:00`).
  - **Jistota:** jisté.

- **`TC-15-50` (krok 4) nemá kontrolní zápis ani kontrolu kódu chyby databáze**
  - **Místo:** `docs/test-cases/US-15-pravidla-a-kontakt.md:180-192, 411` (TC-15-50).
  - **Proč je to problém:** Na rozdíl od ostatních DB testů (`TC-15-43`, `46`, `49`, `53`, `56`) nemá `TC-15-50` před odmítnutým zápisem kontrolní platný zápis a v `Pro automatizaci:411` výslovně nekontroluje kód chyby PostgreSQL (`22P02`).
  - **Dopad:** Překlep v SQL dotazu, špatný název sloupce nebo chyba oprávnění vyhodí výjimku a krok 4 falešně projde, aniž by prokázal odmítnutí hodnoty `12:30`.
  - **Jak ho ověřit:** Přidat kontrolní platný zápis (stejně jako v `TC-15-49`) a/nebo kontrolovat konkrétní chybový kód PostgreSQL (`22P02`).
  - **Jistota:** jisté.

- **Negativní validace v `US-14` se ověřují téměř jen při úpravě služby, nikoli při jejím přidání**
  - **Místo:** `docs/test-cases/US-14-sprava-sluzeb.md:70-81, 95-105, 119-130, 144-155` (TC-14-04, TC-14-06, TC-14-08, TC-14-10).
  - **Proč je to problém:** Všechny negativní hranice délky (`10`, `245`), ceny (`-1`, `20001`), názvu (`81` znaků, mezery, prázdný) a popisu (`501` znaků, mezery, prázdný) jsou testovány jen přes formulář úpravy („Uložit změny“). Formulář „Nová služba“ se negativně zkouší jen hodnotou `17` minut v `TC-14-16`.
  - **Dopad:** Pokud má vytvoření nové služby oddělenou nebo slabší validaci než úprava, testy chybu neodhalí.
  - **Jak ho ověřit:** Rozšířit negativní scénáře (nebo část z nich rozdělit mezi přidání a úpravu), aby i „Nová služba“ ověřila odmítnutí neplatné ceny, názvu a popisu.
  - **Jistota:** jisté.

- **Slabý a rozporný důkaz u `TC-14-08` a `TC-14-10` (81/501 znaků a prázdné pole)**
  - **Místo:** `docs/test-cases/US-14-sprava-sluzeb.md:119-130, 144-155, 299-301, 310` (TC-14-08, TC-14-10).
  - **Proč je to problém:** Očekávaný výsledek kroku 3 připouští „hláška od aplikace nebo od prohlížeče“ a pole `Důkaz` uvádí jen databázi (chybí v něm důkaz chybové hlášky i pro kroky 1–2). Oproti tomu `Pro automatizaci` (ř. 299–301, 310) žádá obejití `maxLength` i `noValidate` a ověření serverové chyby `INVALID_INPUT`.
  - **Dopad:** Reviewer porovnávající test proti horní části TC by přijal test, který u kroku 3 ověřuje jen HTML `required` (bez serveru) a nekontroluje chybovou hlášku; u kroku 1 hrozí tiché zkrácení `maxLength` (na rozdíl od `TC-15-09`, kde je odstranění omezení přímo v krocích).
  - **Jak ho ověřit:** Přesunout odstranění `maxLength` a vypnutí klientské validace (`noValidate`) do kroků TC (jako v `TC-15-09`) a doplnit chybovou hlášku do `Důkaz`.
  - **Jistota:** jisté.

- **Globální závislost `TC-15-80`–`TC-15-89` a `TC-01-14` na stavu celé sdílené databáze**
  - **Místo:** `docs/test-cases/US-15-zmeny-a-rezervace.md:185, 324` (TC-15-80 až TC-15-89); `docs/test-cases/US-01-vyber-sluzby-a-mista.md:223, 320` (TC-01-14).
  - **Proč je to problém:** `TC-15-80`–`TC-15-89` vyžadují, aby v celé DB neexistovala žádná cizí neukončená rezervace (jinak končí `BLOKOVÁNO`), a ověřují pevný počet položek v upozornění (`dvě položky`), což naráží na `docs/strategy.md:81, 83`. `TC-01-14` navíc vypíná všechny aktivní služby v DB včetně výchozí.
  - **Dopad:** Testy nemohou běžet paralelně (`workers > 1`) a jakýkoli neuklizený zbytek po pádu předchozího testu (nebo přerušení běhu u `TC-01-14`) zablokuje či rozbije další testy.
  - **Jak ho ověřit:** U `TC-15-81`–`89` ověřovat přítomnost vlastních rezervací R1/R2 a nepřítomnost R3 (místo globálního počtu), a u `TC-01-14` i `TC-15-80`–`89` explicitně zakotvit sériové spouštění (např. `test.describe.serial` / konfigurace workeru) v požadavcích sady.
  - **Jistota:** jisté.

- **Riziko vypršení ALTCHA nebo `formToken` při posunu hodin o 59–60 minut v `TC-15-72` a `TC-15-73`**
  - **Místo:** `docs/test-cases/US-15-zmeny-a-rezervace.md:75-79, 91-95, 338` (TC-15-72, TC-15-73).
  - **Proč je to problém:** Formulář se otevírá v `11:00` a před odesláním se hodiny serveru posunou na `11:59` resp. `12:00` (+59/+60 min). Pokud má výzva ALTCHA nebo `formToken` kratší platnost (např. 15 minut zmiňovaných v `docs/strategy.md:89`) počítanou proti hodinám serveru, požadavek vyprší ještě před kontrolou uzávěrky.
  - **Dopad:** `TC-15-72` falešně spadne na vypršeném tokenu/ALTCHA; `TC-15-73` by mohl odmítnout z nesprávné příčiny, pokud test nekontroluje přesný text/kód `BOOKING_CLOSED`.
  - **Jak ho ověřit:** Otevírat formulář těsněji před uzávěrkou (např. `11:55` místo `11:00`), případně ověřit v `app_src`, jak `serverClock` ovlivňuje expiraci ALTCHA a `formToken`.
  - **Jistota:** domněnka (kód aplikace ani `US-03` Postup A nejsou v balíku).

#### Nízká závažnost

- **`TC-15-15` (US-15/AK31) neověřuje zachování pole „Pauza na přesun ke klientovi“ po chybě**
  - **Místo:** `docs/test-cases/US-15-pracovni-doba.md:238-250, 364` (TC-15-15).
  - **Proč je to problém:** Formulář „Pravidla rezervací“ má 6 polí (`docs/test-cases/US-15-pravidla-a-kontakt.md:366`), ale `TC-15-15` mění a ověřuje jen 5 z nich; `#travelPauseMinutes` zcela chybí.
  - **Dopad:** Kdyby se pole pauzy na přesun po chybě validace resetovalo na původní hodnotu, test to neodhalí.
  - **Jak ho ověřit:** Do kroku 2 a očekávaného výsledku v `TC-15-15` doplnit změnu a kontrolu pauzy na přesun (např. z 30 na 20).
  - **Jistota:** jisté.

- **Chybějící symetrické a hraniční negativní vstupy v rozvrhu, pravidlech, službách a kontaktu**
  - **Místo:** `docs/test-cases/US-15-pracovni-doba.md` (TC-15-05, TC-15-08, TC-15-11), `docs/test-cases/US-15-pravidla-a-kontakt.md` (TC-15-42, TC-15-52, TC-15-55, TC-15-60), `docs/test-cases/US-14-sprava-sluzeb.md` (TC-14-04, TC-14-06).
  - **Proč je to problém:** Chybí několik základních hraničních/negativních případů: (a) prázdný čas „Od“ při vyplněném „Do“ (v UI `TC-15-05` i v DB `TC-15-11`) a čas nad `24:00` (např. `24:05` / `25:00`) v rozvrhu; (b) prázdná nebo nečíselná hodnota (např. `abc`, `12.5`) u textových číselných polí délky, ceny, pauz, nejzazšího termínu a limitu; (c) prázdný kontaktní telefon nebo jen mezery v `TC-15-60`.
  - **Dopad:** Asymetrická podmínka v kódu/DB (např. kontrola jen `closes_at`) nebo přijetí prázdného/desetinného vstupu může uniknout.
  - **Jak ho ověřit:** Doplnit tyto vstupy do stávajících negativních test casů (po vyřešení obnovy stránky mezi kroky).
  - **Jistota:** jisté.

- **Duplicitní test casy `TC-15-03` a `TC-15-10`**
  - **Místo:** `docs/test-cases/US-15-pracovni-doba.md:80-91` (TC-15-03 vůči TC-15-04 na ř. 93–107) a `172-182` (TC-15-10 vůči TC-15-06 na ř. 123–133 a TC-15-08 na ř. 147–157).
  - **Proč je to problém:** `TC-15-03` je podmnožinou kroků 1–2 v `TC-15-04` (stačí v `TC-15-04` v kroku 2 ověřit i nepřítomnost formuláře a připsat AK3). `TC-15-10` opakuje přesně tytéž dva neplatné vstupy (`09:03/17:00` a `17:00/09:00`) jako `TC-15-08` a `TC-15-06` jen pro ověření textu hlášky u pátku.
  - **Dopad:** Zbytečně prodlužují běh E2E sady (další přihlášení a ukládání formuláře) bez přínosu pro pokrytí.
  - **Jak ho ověřit:** Sloučit `TC-15-03` do `TC-15-04` a ověření textů a jedinečnosti hlášky z `TC-15-10` přesunout přímo do `TC-15-06` a `TC-15-08` (stejně jako `TC-15-05` spojuje AK5 a AK9).
  - **Jistota:** jisté.

---

### Co jsem nemohl posoudit a proč

- **Kód aplikace (`app_src/`) a pomocný kód testů (`pages/`, `support/`, `data/`):** Nebyly součástí balíku; tvrzení o chování aplikace (např. reset formuláře v Reactu po chybě, klíče selectů, platnost `formToken`/ALTCHA při posunu `serverClock`, názvy DB constraintů a migrací) jsem proto nemohl ověřit.
- **Původní specifikaci (`app_src/docs/spec.md`) a `docs/decisions.md`:** Nebyly přiloženy, takže nešlo ověřit soulad AK se specifikací ani to, kde specifikace skutečně mlčí (štítky `kód`).
- **Dávky mimo tento balík (`US-04`, `US-03`, `US-07`, `US-18`, `TK-03`, `TK-07` aj.):** Nemohl jsem ověřit faktické pokrytí `US-01/AK7` v `TC-04-07`, funkčnost „Postupu A / Postupu B“ z `US-03`, zda `US-07` zobrazuje klientovi na potvrzení cenu/délku služby (pro posouzení „a zobrazí“ v `US-01/AK2`), ani autorova slabá místa mimo tento balík (`US-18`, `TK-03/AK4`, `TK-07/AK10` a `AK16`).

