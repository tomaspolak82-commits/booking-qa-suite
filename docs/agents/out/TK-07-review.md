# TK-07 — nezávislé review

Kontroloval Codex 2026-12-13 podle aktuálního `docs/agents/reviewer.md`, nad HEAD `cbcf77d` a pracovním stromem. Rozsah: oba soubory test casů TK-07, user story, všech 12 souborů testů TK-07 a jejich hlavní závislosti. Existující změny TK-06 nejsou součástí tohoto review.

Jde o statickou kontrolu. Testy, překladač ani databáze nebyly spuštěny; příklady regresí v tabulce jsou závěry ze čtení, nikoli provedené mutační testy. Všech 34 automatizovaných test casů má vlastní tag `@TC-07-…`; TC-07-74, 78 a 97 jsou správně bez běhového testu, mají ruční vrstvu.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
|---|---|---|---|---|---|
| 1 | TC-07-75 vytvoří dvě překrývající se čekající rezervace; kontrola stavů se k aplikaci nedostane. | střední | `tests/tk-07/state-without-colour.spec.ts:21` | `prepareOwnerData` vloží na D rezervaci 09:00–10:00 (`support/tk07-fixtures.ts:122`), následné `writeThreeStates` vloží další pending na stejný interval (`:137`). Omezení `bookings_no_overlap` v `app_src/migrations/0005_booking-location-and-overlap-guard.sql:6` zakazuje překryv nezrušených rezervací. To je chyba přípravy testu, nikoli aplikace. | Použít `prepareClientDay` a potom pouze `writeThreeStates`; ponechat ověření všech tří stavů i úklid. |
| 2 | TC-07-69 vyřazuje z očekávaného seznamu i běžná pole a tlačítka s `tabindex="-1"`; znepřístupnění klávesnicí může projít. | střední | `pages/tk07-tab-walk.ts:50` | Např. přidání `tabindex="-1"` k poli telefonu ručního zápisu vyřadí pole ze seznamu `expected` i z procházení Tab. `skippedAndExtra` (`:160`) pak chybějící ovládací prvek neohlásí. TC požaduje, aby žádný ovládací prvek nebyl přeskočen. | Seznam požadovaných nativních ovládacích prvků odvodit nezávisle na jejich aktuálním tabindexu; záporný tabindex pole nesmí znamenat výjimku. |
| 3 | TC-07-67 kontroluje barvu obrysu, ale ne to, zda se obrys vykresluje, ani zda Tab prošel všechny prvky. | střední | `support/tk07-checks.ts:62` | `expectOutlineContrast` porovnává pouze poměr barev. Např. `[data-testid="managed-service"] :focus-visible { outline-width: 0; }` se zachovanou tmavou `outline-color` projde. `outlineProblem` a `skippedAndExtra` se zde nevolají; samostatný TC-07-69 správu služeb neprochází (`tests/tk-07/keyboard.spec.ts:126`). | Před kontrastem zavolat také `expectVisibleOutlines(walk, label)`, včetně kontroly úplnosti průchodu. |
| 4 | TC-07-93 může počítat kontrast s neexistujícím ztmavením fotky. | střední | `pages/tk07-hero.ts:75` | Čte se pouze `::before.backgroundColor`. Regrese `header[data-look="hero"]::before { content: none; }` ponechá deklarovanou barvu, ale vrstva se nevytvoří; podobně působí `opacity: 0`. Test ověří jen alfa kanál barvy (`tests/tk-07/gap-hero-band.spec.ts:33`) a výpočet nad ní projde, přestože bílý text může ležet přímo na světlé fotce. | Ověřit vytvoření a viditelnost pseudo-elementu, jeho rozměry a pořadí vrstev; zahrnout jeho opacity do výpočtu. |
| 5 | TC-07-66/67 ignorují CSS `opacity` prvku a jeho předků, takže vypočtený kontrast nemusí být kontrast viditelného textu. | střední | `pages/tk07-look.ts:51` | Pozadí se skládá jen z `backgroundColor` a popředí z `style.color` (`:88`). Např. `footer { opacity: .1; }` zesvětlí skutečný text téměř k pozadí, ale zde zůstane původní vysoký poměr. | Zohlednit skládání opacity včetně předků, případně nepodporované případy explicitně označit jako nezměřitelné a nenechat je projít. |
| 6 | TC-07-72/73 přehlédnou překrytí řádků téhož textového prvku. | střední | `pages/tk07-measure.ts:120` | Range vrací obdélníky jednotlivých řádků, ale dvojice se stejným `element` se bez kontroly zahodí. Např. při 200% písmu `p { line-height: .2; }` mohou řádky víceřádkového odstavce překrývat samy sebe; bez overflow hidden nezasáhne ani kontrola ořezu. | Kontrolovat i různé řádky uvnitř stejného prvku; odfiltrovat pouze skutečně duplicitní měření. |
| 7 | TC-07-79 obchází skutečné kliknutí uživatele na popisek. | střední | `pages/tk07-measure.ts:147` | Používá `label.click()` uvnitř `page.evaluate`, tedy DOM aktivaci bez testu zásahu myší. Překrytý popisek nebo popisek s `pointer-events: none` tak může být vyhodnocen jako funkční, přestože na něj uživatel neklikne. | Pole a asociovaný label získat v page objectu a klikat přes Playwright bez `force`; následně ověřit fokus nebo změnu volby. |
| 8 | TC-07-76 neuklidí svůj neúspěšný pokus o přihlášení. | nízká | `tests/tk-07/state-without-colour.spec.ts:45` | Callback nepoužívá `testOwner`, ale na řádku 66 odešle špatné heslo. `OwnerLoginPage.submitPassword` úklid neprovádí. Mazání `login_attempts` podle adresy je až v `TestOwner.cleanUp` (`support/owner.ts:307`), fixtura vzniká jen při požadavku na `testOwner` (`support/fixtures.ts:148`). | Vyžádat fixturu `testOwner` i pro tento test, aby její teardown uklidil pokus i při selhání aserce. |
| 9 | TC-07-93 zaokrouhluje poměr před porovnáním s minimem. | nízká | `tests/tk-07/gap-hero-band.spec.ts:34` | `round2(4.499)` dá 4.5, takže skutečný kontrast pod AK16 projde. Ostatní kontrastové kontroly porovnávají nezaokrouhlené poměry. | Porovnávat původní poměr; zaokrouhlovat jen text reportu. |

## Kontroly kódu

Žádný TC této dávky nemá výhradně vrstvu `kód`. TC-07-66, 67 a 93 mají kombinaci `E2E, kód`, a proto níže kontroluji jejich zdrojovou část po jednotlivých krocích. „Splněno“ znamená ověřenou deklaraci, zapojení nebo výpočet z hodnot ve zdroji; nepotvrzuje vykreslení v prohlížeči. Úplná měření všech prvků a interakce jsou bez běhu neověřené. Nálezy výše hodnotí slabiny testů, nikoli prokázaná porušení kontrastu v dnešní aplikaci.

### TC-07-66 — běžný text

| Krok | Soubor:řádek a zjištění | Výsledek zdrojové části |
|---|---|---|
| 1 | `app_src/src/app/booking-section.tsx:58`: volba místa; `:89`: po zvolení místa zapojuje `BookingForm`. `globals.css:415` dává klientským sekcím bílé pozadí. | splněno |
| 2 | `app_src/src/app/globals.css:50`: paper/ink; `:99`: ink-muted; `:136`: berry-dark pro odkazy. Nezávislé dosazení těchto barev dává ink/paper 17,2358 : 1, ink-muted/paper 7,4121 : 1, ink-muted/panel 6,6966 : 1; všechny nad 4,5. Kontrola nepokrývá každý výsledný pixel či text. | splněno pro uvedené hodnoty; úplné měření neověřeno |
| 3 | `app_src/src/app/booking-form.tsx:80`: volby času; `:89`: telefon; `app_src/src/app/actions.ts:55`: řešení ALTCHA, `:57`: chyba operace vrácená formuláři. `app_src/src/texts/cs.ts:432` obsahuje hlášku o telefonu. | splněno — cesta chyby a její text jsou zapojené; konkrétní odeslání neověřeno |
| 4 | `app_src/src/app/booking-form.tsx:62`: role alert; `globals.css:281` a `:282`: error-bg/ink. Výpočet 14,8283 : 1. | splněno pro přímé barvy |
| 5 | `app_src/src/app/not-found.tsx:15`: main, nadpis, odstavec a odkaz. Používají základní barvy z `globals.css:50`, `:136`. | splněno pro deklarace; návštěva neověřena |
| 6 | `app_src/src/app/sprava/admin-section.tsx:47`: nepřihlášenému vrací `LoginForm`; `login-form.tsx:15` zapojuje nadpis, pole a tlačítko s paper/berry, výpočet 5,0212 : 1. | splněno pro zapojení a barvy |
| 7 | `app_src/src/app/sprava/admin-section.tsx:43` načítá přehled; `:108` vykresluje dny a `:120` rezervace. | splněno pro zdrojové zapojení |
| 8 | `app_src/src/app/sprava/booking-status.tsx:6` deklaruje pending/confirmed/cancelled s text-ink a vlastními pozadími; `:15` vypisuje text stavu. Výpočty 14,5887 / 14,0201 / 14,1223 : 1. | splněno pro všechny tři deklarované kombinace |
| 9 | `app_src/src/app/sprava/audit/page.tsx:12`, `sluzby/page.tsx:8`, `nastaveni/page.tsx:8`: main, nadpis a příslušná sekce. | splněno pro existenci a zapojení stránek |
| 10 | `app_src/src/app/globals.css:105`, `:195`, `:296`: panely, pole a tabulky; `nastaveni/settings-section.tsx:18` zapojuje tři formuláře. `app_src/tests/architecture/theme-contrast.test.ts:63` obsahuje seznam textových dvojic a `:107` jejich kontrolu proti 4,5; tento test nebyl spuštěn. | splněno pro deklarace a existenci kontroly; celostránkové měření neověřeno |

### TC-07-67 — velký text, hranice, fokus

| Krok | Soubor:řádek a zjištění | Výsledek zdrojové části |
|---|---|---|
| 1 | `app_src/src/app/booking-section.tsx:89` zapojuje formulář po volbě místa. | splněno pro zapojení |
| 2 | `app_src/src/app/globals.css:67`, `:74`, `:80`: velikosti a váhy h1/h2/h3; barva se dědí z ink. Ink/paper 17,2358 a ink/panel 15,5721 : 1 překračují minimum 3. Pás patří TC-07-93. | splněno pro deklarace |
| 3 | `app_src/src/app/globals.css:197`, `:225`, `:447`, `:451`: okraje polí, fieldsetů a voleb. Line/paper 4,1317, line/panel 3,7329 a berry/blush 4,2835 : 1 jsou nad 3. | splněno pro přímé barvy; všechny skutečné okraje neověřeny |
| 4 | `app_src/src/app/booking-section.tsx:58` a `booking-form.tsx:80` obsahují nativní radio volby; `booking-form.tsx:84` a následující řádky pole. Skutečné pořadí Tab a šipek nelze čtením TSX provést. | nesplněno jako statický důkaz průchodu; běh neproveden |
| 5 | `app_src/src/app/globals.css:273`: `:focus-visible` má 3px obrys a 3px odstup. Focus/paper 17,2358, focus/panel 15,5721 a focus/pending 14,5887 : 1. | splněno pro pravidlo a výpočet; každý fokus neověřen |
| 6 | `app_src/src/app/sprava/admin-section.tsx:73` a `:120`: ovládání přehledu; `rezervace/nova/manual-form.tsx:33`: BookingFields, `rezervace/booking-fields.tsx:24`: nativní pole; `sluzby/service-form.tsx:21`: formulář služby. Sdílejí uvedené CSS. | splněno pro zapojení; opakovaný průchod a měření neověřeny |

### TC-07-93 — ztmavení fotky

| Krok | Soubor:řádek a zjištění | Výsledek zdrojové části |
|---|---|---|
| 1 | `app_src/src/app/page.tsx:13`: header s dekorativní fotkou, h1 a p; `globals.css:459` mění na širší obrazovce pouze velikost h1. | splněno pro strukturu; okno 1280 px neotevřeno |
| 2 | `app_src/src/app/globals.css:386`: text pásu dědí paper `#ffffff`; v prohlédnutých pravidlech h1 a p nemají jinou barvu (`:402`, `:406`). | splněno |
| 3 | `app_src/src/app/globals.css:375`: shade 72 %; `:388`: pseudo-element s `content: ""`, inset 0 a z-index 1; `:393`: color-mix night/transparent; `:395`: textový blok nad ním se z-index 2. | splněno pro dnešní deklarace; mezera testu je nález 4 |
| 4 | Z night `#1d2738` (`globals.css:21`) a shade 72 % vychází složení nad bílou sRGB `(92,28; 99,48; 111,72)`. Výpočet jsem provedl samostatnou aritmetikou, bez spuštění aplikačních testů. Aplikační kontrola obdobného výpočtu existuje v `app_src/tests/architecture/theme-contrast.test.ts:152`. | splněno |
| 5 | Pro bílé popředí vychází nezaokrouhlený kontrast 6,010892 : 1; stejný pro h1 i p a vyšší než 4,5. | splněno pro zdrojové hodnoty |
| 6 | `app_src/src/app/globals.css:375` a `:388` nejsou omezeny media query; širší varianta `:456` mění padding a velikost h1, nikoli barvy nebo shade. Zdrojový výpočet je tedy stejný pro obě šířky. | splněno pro pravidla; skutečné vykreslení 360 px neověřeno |

### Doplňkové statické kontroly

- AK12: `app_src/src/app/globals.css:32` deklaruje systémová písma, `:42` kořenové písmo 112,5 %. Hledání v `app_src/src` nenašlo `@font-face` ani `next/font`. To je zdrojový důkaz, nikoli provedená síťová kontrola TC-07-71. Přepočet 112,5 % na 18 px předpokládá výchozí základ prohlížeče 16 px — **neověřeno v kódu aplikace**.
- TC-07-97 (ruční): složka `app_src/src/app/photos/` obsahuje `hero-oil-candle.jpg` a `service-back-massage.jpg`; `app_src/docs/decisions.md:107` uvádí oba názvy, zdrojové odkazy a Unsplash License. Přítomnost zápisu **splněno**; původ souborů ani aktuální podmínky licence nebyly externě ověřovány.
- TC-07-80: obecné hlášky ve zdroji jsou opravdu v `app_src/src/texts/cs.ts:430` a `:378`; testy požadující vysvětlení prázdného jména a povolené délky služby zůstávají přísné. Rozpor s požadovaným obsahem hlášek vyplývá ze zdroje, jejich skutečné selhání v tomto review neověřeno. Nejde o důvod měnit očekávání podle dnešní aplikace.

## Test casy bez výhrad ke staticky prohlédnuté automatizaci

TC-07-61 až 65, 68, 70, 71, 77, 80 až 92 a 94 až 96. TC-07-80 má výhradu k aplikaci popsanou výše, nikoli k testovému očekávání.

TC-07-74 a 78 vyžadují člověka; jejich provedení nepotvrzuji. TC-07-97 má výše jen zdrojovou kontrolu dokumentace. TC-07-66, 67, 69, 72, 73, 75, 76, 79 a 93 mají nálezy v tabulce.

## Omezení a změny

- Přečteny oba test-case dokumenty, user story, všechny testy TK-07, všechny soubory s předponou `tk07` v pages/support/data a relevantní části sdílených page objectů, fixtur, přípravy a úklidu dat; v aplikaci zejména CSS, klientský formulář, přehled, stavové štítky, přihlášení, formuláře služeb, ručního zápisu, zapojení nastavení, audit a dokumentace fotek. Celý `app_src` ani všechny tranzitivní importy čteny nebyly.
- Neověřeny skutečné výsledky axe, layout, síťové požadavky, načtení ALTCHA, čitelnost očima, databázový úklid za běhu ani stabilita časových limitů. Výklad API axe, Playwrightu a prohlížeče není důkazem z aplikačního kódu; u těchto vlastností platí **neověřeno v kódu**.
- `CLAUDE.md`, `.claude` ani `.env` nebyly čteny. Závěry dřívějších review nebyly přebírány.
- Vytvořen pouze tento soubor. Testy ani aplikační kód nebyly změněny; žádné testy ani databázové příkazy nebyly spuštěny.
