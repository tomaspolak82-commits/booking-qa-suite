# Test casy: Blokování hodin a dnů, upozornění na dotčené rezervace

Story: US-13

## Rozsah

- US-13/AK9
- US-13/AK10
- US-13/AK11
- US-13/AK12
- US-13/AK13

## Odloženo

- US-13/AK1: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-01 až TC-13-03; story má 14 AK a jedna dávka by měla přes 20 test casů, proto jsou dvě podle tématu)
- US-13/AK2: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-04 a TC-13-05)
- US-13/AK3: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-06 až TC-13-08)
- US-13/AK4: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-09 a TC-13-10)
- US-13/AK5: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-11 a TC-13-12)
- US-13/AK6: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-13)
- US-13/AK7: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-14 a TC-13-18)
- US-13/AK8: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-15 a TC-13-16)
- US-13/AK14: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-17)

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže. Dávka navazuje na Společné zásady `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (vlastní session majitelky, hodiny serveru na dnešek 12:00, den D, D2 a nastavení, služba A, výchozí stav a úklid blokací, formulář blokace, odpověď serveru každého odeslání a její značky, co dokazuje uložení blokace, audit, pojmenování chybějících pomocníků) a na `docs/test-cases/TK-02-opravneni-spravy.md` (zachycení požadavku formuláře majitelky a jeho kopie). Tady jsou jen odchylky a doplňky. Dávka ověřuje jedinou věc: kdy majitelku blokace upozorní na dotčené rezervace a kdy ji uloží rovnou. Ověřuje to u blokace zapsané majitelkou; obsazování času blokací při tvorbě rezervace klientem patří do US-02.

- **Dotčené rezervace.** Rezervace, které potřebuje test, zapisuje přímo do databáze jako předpoklad (`testBookings.insertOccupying`, ne chování pod testem): stav `pending`, `confirmed` nebo `cancelled`, místo „U nás“, jedinečné jméno z ASCII (tvar „QA Blok jmeno <jedinečný>“, zaregistrované k úklidu před zápisem) a jedinečný telefon v uloženém tvaru `NNN NNN NNN` (`uniquePhone`). Jména jen z ASCII proto, že odpověď serverové akce čtená z prohlížeče má zkomolenou diakritiku (`docs/decisions.md`, „Odpověď serverové akce čtená z prohlížeče“). Rezervace v jednom dni na sebe navazují, ale nepřekrývají se (tabulka překryv dvou nezrušených rezervací nepustí). Po testu se rezervace smažou podle jména. Zrušenou rezervaci `insertOccupying` zapíše s `cancelled_by = 'owner'` (`support/bookings.ts:144`); tabulka jinak stav `cancelled` bez `cancelled_by` odmítne (`bookings_cancelled_by_with_status`, `app_src/src/modules/bookings/db/schema.ts:57`), což platí i pro přímý zápis `UPDATE` v test casech. Před testem platí totéž co v D1 pro cizí data: v dnech testu nesmí být v `bookings` nezrušená rezervace, kterou si test nepřipravil, jinak `BLOKOVÁNO`.
- **Co kód počítá za dotčenou rezervaci.** Pravidlo z kódu: nezrušená rezervace, jejíž začátek je před koncem blokace a konec po začátku blokace (`app_src/src/modules/bookings/db/repository.ts:27-41`). Spec R-14/AK1 říká totéž slovy (čekající nebo potvrzená; zrušená ani rezervace končící přesně v začátku blokace ne). Rezervace začínající přesně v konci blokace se podle téhož porovnání nepočítá; AK to výslovně neříká, test ji ověřuje jako zrcadlový případ AK11 a opírá se o kód.
- **Upozornění majitelky.** Blokace, která zasahuje do dotčené rezervace, se napoprvé neuloží: odpověď serverové akce má stav `confirm` a seznam dotčených rezervací (`app_src/src/modules/bookings/api.ts:505-516`, `app_src/src/app/sprava/admin-actions.ts:246-248`), formulář ukáže prvek `data-testid="affected"` s rolí `alert`, větou „Blokace zasahuje do těchto rezervací:“ a pod ní seznam a pokyn, a nabídne tlačítko „Přesto zablokovat“ (`app_src/src/app/sprava/affected-bookings.tsx:6-17`, `blocks-forms.tsx:24,46-50`, texty `app_src/src/texts/cs.ts:154-156`, štítek `kód`: spec znění nepředepisuje). Každý řádek seznamu je „<den a čas začátku>–<čas konce>, <jméno>, <telefon>“ (`affected-bookings.tsx:13`); test si očekávaný řádek poskládá z vlastních dat (jméno, telefon, den dne D podle `czechDatePattern`, časy začátku a konce rezervace), ne z aplikace. Seznam je seřazen podle začátku rezervace.
- **Potvrzení.** Kód: tlačítko „Přesto zablokovat“ pošle stejné hodnoty formuláře a pole `confirm` s otiskem; blokace se uloží jen tehdy, když otisk odpovídá rozsahu blokace a seznamu dotčených rezervací v jejich verzích v okamžiku potvrzení (`api.ts:507-517`, `app_src/src/modules/bookings/contracts.ts:128-130`). Spec to nepředepisuje, jen říká, že potvrzení po změně seznamu blokaci neuloží (AK10); proto se podrobnosti otisku berou z kódu (štítek `kód`) jen tam, kde se uvádějí.
- **Rezervace po uložení beze změny.** Test před zápisem blokace uloží stav každé dotčené rezervace (stav, začátek, konec, `version`, `cancelled_by`) a po uložení blokace ho porovná: nic se nezměnilo a v `audit_log` není žádný řádek `booking.*` s `entity_id` těchto rezervací (chybí `TestBookings.versionOf` a čtení `audit_log` podle `entity_id`, jen pojmenování).
- **Co dokazuje „neuložilo se“.** V `blocks` není žádný nový řádek (nová ID v celé tabulce, ne jen ve dni testu) a počet řádků `audit_log` s akcí `block.created` se nezměnil; odpověď serveru nemá stav `saved`. Samotná hláška na stránce nestačí.
- **Co dokazuje „uložilo se rovnou, bez upozornění“.** Odpověď serveru se stavem `saved` hned na první odeslání (ne `confirm`), ve formuláři „Uloženo.“, na stránce není prvek `affected`, a řádek v `blocks`.
- **Každé kliknutí má vlastní POST a odpověď; otisk se čte ze stavu akce.** Platí pravidlo z `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (každé kliknutí „Zablokovat“ a „Přesto zablokovat“ se páruje s vlastním POST, HTTP 200 a vlastním výsledkem). U každé odpovědi se stavem `confirm` test přečte z těla neprázdný `fingerprint` ze stavu akce (`app_src/src/app/sprava/admin-actions.ts:46-56,84`). Pozor na záměnu: stav nese i `values` s odeslanými poli, tedy i hodnotu `confirm` z požadavku (`admin-actions.ts:61-65,74,84`); test čte pole `fingerprint`, ne `values.confirm`. Tvar odpovědi (stav, `affected`, `fingerprint`, `values`) ověří každý test case na svém prvním odeslání (žádný test case nezávisí na běhu jiného, ani na TC-13-21); nese-li tělo `"status":"confirm"` nebo `"status":"saved"`, je tvar rozpoznán a od té chvíle je chybějící, prázdný nebo vadný `fingerprint` pád testu (aplikace jím porušuje kód v `modules/bookings/api.ts:515`), ne `BLOKOVÁNO`. Tělo se stavem `error` (např. `UNEXPECTED`, `INVALID_INPUT`, `FOREIGN_REQUEST`, `admin-actions.ts:75-83`) na odeslání, které má podle test casu uložit nebo upozornit, je pád testu (chyba aplikace), ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen odeslání, jehož tělo nenese žádný ze stavů `saved`, `confirm` ani `error` (tvar nejde rozpoznat). U kopie požadavku test navíc ověří skutečně odeslanou hodnotu pole `confirm` (z těla kopie před odesláním), aby kopie nenesla jinou hodnotu, než test zamýšlel.
- **Úklid blokací.** Jako v D1: před každou akcí se zaznamenají ID všech blokací, po ní se hledají nová ID v celé tabulce (ne jen v dni testu) a uklízí se podle nich; nulový přírůstek `block.created` se měří až po přípravném úspěšném zápisu, který počítadlo dokazatelně zvýšil; kde test case přípravný zápis nemá, dokládá funkčnost počítadla jeho závěrečné uložení blokace, po kterém je počet vyšší o počet uložených blokací.
- **Kopie požadavku.** TC-13-22 posílá kopie požadavku z formuláře majitelky mimo prohlížeč. Zachycuje se odeslání tlačítkem „Přesto zablokovat“ (jen to nese pole `confirm`, a `withFields` pole nikdy nepřidává) i první odeslání bez něj (`docs/test-cases/TK-02-opravneni-spravy.md`, „Požadavek mimo prohlížeč“). Odpověď kopie, která není HTTP 200, je pád testu, ne `BLOKOVÁNO`.

## TC-13-21: Blokace přes čekající a potvrzenou rezervaci napoprvé nic neuloží, vypíše je a po potvrzení se uloží beze změny rezervací

- **AK:** US-13/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D; v den D tři rezervace: R1 čekající 13:00–14:00, R2 potvrzená 14:00–15:00, R3 čekající 15:00–16:00 (jedinečná jména a telefony). Blokace 13:30–14:30 zasahuje do R1 i R2 jen částí, R3 leží až za ní; v den D zatím žádná blokace.
- **Kroky:**
  1. Test uloží stav R1, R2 a R3 (stav, začátek, konec, `version`) a počet `block.created` v `audit_log`.
  2. Majitelka otevře `/sprava/blokace`, zadá den D, od 13:30, do 14:30 a klikne na „Zablokovat“; test vyhodnotí odpověď serveru.
  3. Test přečte formulář a řádky `blocks` ve dni D.
  4. Majitelka klikne na „Přesto zablokovat“; test vyhodnotí odpověď serveru.
  5. Test přečte řádky `blocks`, seznam blokací majitelky, stav R1, R2, R3 a řádky `audit_log` rezervací.
- **Očekávaný výsledek:** Po kroku 2 odpověď nemá stav `saved` (má `confirm`) a formulář ukáže upozornění se dvěma řádky: R1 (13:00–14:00, jméno, telefon) a R2 (14:00–15:00, jméno, telefon) v tomto pořadí; R3 tam není. Blokace není uložená a tlačítko „Přesto zablokovat“ je vidět (AK9: před uložením aplikace upozorní a vypíše dotčené rezervace). Po kroku 4 odpověď má stav `saved`, ve formuláři je „Uloženo.“ a v seznamu je blokace 13:30–14:30 (AK9: po potvrzení se uloží). R1 je dál čekající, R2 dál potvrzená a R3 dál čekající, beze změny času i verze, žádná není zrušená.
- **Důkaz:** odpověď kroku 2 (200, `confirm`, neprázdný `fingerprint`, jména R1 a R2, jméno R3 chybí; na tomto prvním odeslání se ověří tvar odpovědi); `blocks` po kroku 3 bez řádku, počet `block.created` beze změny; odpověď kroku 4 (200, `saved`); `blocks` po kroku 5: jediný nový řádek 13:30–14:30 pražského času; stav a `version` R1, R2, R3 shodné se stavem z kroku 1; v `audit_log` žádný řádek `booking.*` těchto rezervací; v `audit_log` jeden nový `block.created`

## TC-13-22: Blokaci přes rezervace neuloží ani opakované odeslání, ani chybný nebo cizí otisk potvrzení, jen správný

- **AK:** US-13/AK9
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** dny D a D2; v den D čekající rezervace R 13:00–14:00, v den D2 čekající rezervace S 13:00–14:00; v obou dnech žádná blokace. Kód: otisk není tajný, falešný jen přiměje server zeptat se znovu (`app_src/src/modules/bookings/contracts.ts:130`).
- **Kroky:**
  1. Majitelka v prohlížeči zadá den D2, od 13:00, do 15:00 a odešle; test zachytí tento první požadavek (bez pole `confirm`) a z odpovědi přečte otisk FS (`"fingerprint"`, řetězec, který je sám JSON, v těle je s escapovanými uvozovkami).
  2. Majitelka klikne na „Přesto zablokovat“; test zachytí tento požadavek (druhé odeslání, nese pole `confirm` s hodnotou FS), ověří odpověď `saved`, smaže vzniklou blokaci dne D2 a teprve potom zapíše počet `block.created` v `audit_log` (přípravný úspěšný zápis zvýšil počítadlo o jedna).
  3. Majitelka v prohlížeči zadá den D, od 13:00, do 15:00 a odešle; test z odpovědi přečte otisk F této blokace, odpověď má stav `confirm`.
  4. Test pošle mimo prohlížeč kopii zachyceného prvního požadavku z kroku 1 (bez pole `confirm`) se dnem D, od 13:00, do 15:00, opakovaně dvakrát po sobě; po prvním upozornění nesmí žádné z odeslání projít.
  5. Test pošle mimo prohlížeč tyto kopie zachyceného druhého požadavku z kroku 2 s týmiž hlavičkami, vždy se dnem D, od 13:00, do 15:00: (a) pole `confirm` nahrazené hodnotou `x`; (b) pole `confirm` beze změny (otisk FS dne D2); (c) pole `confirm` nahrazené prázdným řetězcem. Test u každé před odesláním ověří, že tělo nese zamýšlenou hodnotu `confirm`, a zkontroluje odpověď.
  6. Test přečte řádky `blocks` (nová ID oproti kroku 2 v celé tabulce), počet `block.created` v `audit_log` a stav R.
  7. Kontrolní větev: test pošle kopii s polem `confirm` nahrazeným otiskem F (ověří, že tělo nese F) a zkontroluje odpověď a `blocks`; potom znovu přečte stav R.
- **Očekávaný výsledek:** Obě opakování kroku 4 i kopie (a), (b) a (c) skončí HTTP 200 se stavem `confirm` (server se zeptá znovu a vypíše R, s neprázdným otiskem) a blokace se neuloží; opakované odeslání bez potvrzení, chybná, cizí ani prázdná hodnota potvrzení blokaci nepustí (AK9: uloží se po potvrzení, ne bez něj). Kontrolní kopie se správným otiskem F vrátí `saved` a uloží blokaci 13:00–15:00 dne D; R zůstane čekající a beze změny i po uložení.
- **Důkaz:** těla odpovědí (200; u opakování a kopií (a) až (c) `"status":"confirm"` s neprázdným `fingerprint` a bez `"status":"saved"`, u kontrolní `"status":"saved"`); skutečně odeslané hodnoty `confirm` z těl kopií; `blocks` ve dni D po kroku 5 bez řádku, po kroku 7 jeden řádek 13:00–15:00; počet `block.created` po kroku 5 beze změny, po kroku 7 vyšší o jedna; stav a `version` R beze změny před i po kroku 7

## TC-13-23: Rezervace, která přibude mezi upozorněním a potvrzením, blokaci neuloží a majitelka dostane nový seznam

- **AK:** US-13/AK10
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D; v den D čekající rezervace R1 13:00–14:00; žádná jiná rezervace ani blokace.
- **Kroky:**
  1. Majitelka zadá den D, od 13:00, do 15:00 a klikne na „Zablokovat“; test vyhodnotí odpověď serveru (`confirm`) a přečte upozornění.
  2. Test zapíše do databáze čekající rezervaci R2 14:00–15:00 (klient mezitím rezervoval; předpoklad, ne chování pod testem).
  3. Majitelka klikne na „Přesto zablokovat“ (otisk ze stavu před R2); test vyhodnotí odpověď serveru a přečte upozornění a řádky `blocks`.
  4. Majitelka klikne na „Přesto zablokovat“ znovu (nový otisk); test vyhodnotí odpověď serveru a přečte řádky `blocks`, seznam blokací a stav R1 a R2.
- **Očekávaný výsledek:** Upozornění v kroku 1 vypíše jen R1. Krok 3 blokaci neuloží: odpověď nemá stav `saved` (má `confirm`) a upozornění teď vypisuje R1 i R2 v pořadí podle začátku, s tlačítkem „Přesto zablokovat“ (AK10: potvrzení blokaci potichu neuloží a majitelka dostane nový seznam). Krok 4 blokaci 13:00–15:00 uloží (`saved`). R1 i R2 zůstanou čekající a beze změny.
- **Důkaz:** odpověď kroku 1 (200, `confirm`, neprázdný `fingerprint` F1, jméno R1, bez jména R2); odpověď kroku 3 (200, `confirm`, neprázdný `fingerprint` F2 různý od F1, jména R1 a R2, bez `saved`; skutečně odeslané `confirm` bylo F1); `blocks` po kroku 3 bez řádku (nová ID v celé tabulce) a počet `block.created` beze změny; odpověď kroku 4 (200, `saved`); `blocks` po kroku 4 jeden řádek 13:00–15:00 a počet `block.created` vyšší o jedna (dokládá, že počítadlo funguje, takže nulový přírůstek po kroku 3 něco znamená); stav a `version` R1 a R2 bez změny a bez řádků `booking.*` v `audit_log`

## TC-13-24: Co mezi upozorněním a potvrzením přibude jinde než v rozsahu blokace, nebo zrušené, potvrzení nezastaví; potvrzená rezervace ano

- **AK:** US-13/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D; v den D čekající rezervace R1 13:00–14:00. Čtyři varianty, každá s novou blokací 13:00–15:00 a s úklidem blokace i přidané rezervace po variantě. Spec AK10 mluví o čekající nebo potvrzené rezervaci „v rozsahu blokace“; ostatní varianty se berou z kódu (otisk zahrnuje jen nezrušené rezervace v rozsahu, `app_src/src/modules/bookings/api.ts:505-512`, štítek `kód`) a platí na ně AK9 (po potvrzení se uloží) a AK12.
- **Kroky:**
  1. Varianta (a): majitelka odešle blokaci 13:00–15:00 (upozornění na R1), test zapíše potvrzenou rezervaci R2 14:00–15:00 a majitelka klikne na „Přesto zablokovat“.
  2. Varianta (b): jako (a), ale test zapíše čekající rezervaci R3 15:00–16:00 (začíná přesně tam, kde blokace končí, tedy v rozsahu není) a majitelka klikne na „Přesto zablokovat“.
  3. Varianta (c): jako (a), ale test zapíše zrušenou rezervaci R4 14:00–15:00 a majitelka klikne na „Přesto zablokovat“.
  4. Varianta (d): jako (a), ale test mezitím R1 zruší zápisem do databáze (`status = 'cancelled'`, `cancelled_by = 'owner'` a `version = version + 1`; bez `cancelled_by` zápis odmítne omezení `bookings_cancelled_by_with_status`) a majitelka klikne na „Přesto zablokovat“.
  5. U každé varianty test vyhodnotí odpověď serveru na kliknutí a přečte řádky `blocks` (nová ID v celé tabulce) a počet `block.created`.
- **Očekávaný výsledek:** Varianta (a): blokace se neuloží a upozornění vypíše R1 a R2 (potvrzená rezervace, která přibyla, také změní seznam). Varianty (b), (c) a (d): odpověď má stav `saved` a blokace 13:00–15:00 se uloží, rezervace zůstanou beze změny (seznam dotčených rezervací se po přidání rezervace mimo rozsah ani zrušené nezměnil; v (d) už nezbývá žádná dotčená rezervace).
- **Důkaz:** odpovědi akcí (200; (a) `confirm` s jmény R1 a R2, ostatní `saved`); `blocks` ve dni D: v (a) bez řádku a počet `block.created` beze změny, v (b) až (d) jeden řádek 13:00–15:00 a počet vyšší o jedna; stavy rezervací shodné se zapsanými, bez změny `version` u rezervací, které test nezměnil

## TC-13-25: Blokace, která navazuje na rezervaci na minutu přesně, se uloží bez upozornění; o 5 minut delší upozorní

- **AK:** US-13/AK11
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D; v den D čekající rezervace RP 10:00–11:00 a potvrzená rezervace RC 14:00–15:00; žádná blokace. Dotčená rezervace se počítá podle ostrého porovnání (`app_src/src/modules/bookings/db/repository.ts:39`).
- **Kroky:**
  1. Majitelka zablokuje den D od 11:00 do 12:00 (začíná přesně tam, kde RP končí); test vyhodnotí odpověď serveru.
  2. Majitelka zablokuje den D od 09:00 do 10:00 (končí přesně tam, kde RP začíná); test vyhodnotí odpověď serveru.
  3. Majitelka zablokuje den D od 15:00 do 16:00 (začíná přesně tam, kde RC končí); test vyhodnotí odpověď serveru.
  4. Majitelka zablokuje den D od 13:00 do 14:00 (končí přesně tam, kde RC začíná); test vyhodnotí odpověď serveru.
  5. Kontrolní větev: majitelka zablokuje den D od 10:55 do 12:00 (zasahuje 5 minut do RP); test vyhodnotí odpověď serveru a přečte upozornění.
  6. Kontrolní větev: majitelka zablokuje den D od 09:00 do 10:05 (zasahuje 5 minut do RP); test vyhodnotí odpověď serveru a přečte upozornění.
  7. Kontrolní větev: majitelka zablokuje den D od 14:55 do 16:00 (zasahuje 5 minut do RC); test vyhodnotí odpověď serveru a přečte upozornění.
  8. Test přečte řádky `blocks` ve dni D (nová ID v celé tabulce) a počet `block.created` (základ zapsaný před krokem 1).
- **Očekávaný výsledek:** Kroky 1 až 4 vrátí `saved` hned napoprvé, bez upozornění (AK11: blokace, která začíná přesně v čase, kdy rezervace končí, ji do seznamu nezařadí; stejně se chová zrcadlový případ, kdy blokace končí v začátku rezervace). Kroky 5 a 6 vrátí `confirm` a vypíšou právě RP, krok 7 vrátí `confirm` a vypíše právě RC; tyto tři blokace se neuloží.
- **Důkaz:** odpovědi akcí (200; kroky 1 až 4 `saved`, kroky 5 až 7 `confirm` s jménem jen dotčené rezervace); `blocks` ve dni D: právě čtyři nové řádky 11:00–12:00, 09:00–10:00, 15:00–16:00 a 13:00–14:00, žádný z časů kroků 5 až 7; počet `block.created` vyšší právě o čtyři (kroky 5 až 7 nezapsaly nic); stav RP a RC beze změny

## TC-13-26: Zrušená rezervace se do upozornění nezařadí

- **AK:** US-13/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D; dvě části. (1) V den D jen zrušená rezervace RX 13:00–14:00 (stav `cancelled`, zrušila majitelka). (2) Po smazání blokace z části (1) se k RX přidá čekající rezervace RP 14:00–15:00 (RX zůstává). Na začátku žádná blokace.
- **Kroky:**
  1. Část (1): majitelka zablokuje den D od 13:00 do 15:00; test vyhodnotí odpověď serveru a přečte formulář a řádky `blocks`.
  2. Test smaže blokaci vzniklou v části (1) a zapíše RP.
  3. Část (2): majitelka zablokuje den D od 13:00 do 15:00; test vyhodnotí odpověď serveru a přečte upozornění.
  4. Majitelka klikne na „Přesto zablokovat“; test vyhodnotí odpověď serveru a přečte řádky `blocks` a stav RX a RP.
- **Očekávaný výsledek:** V části (1) odpověď má hned stav `saved`, žádné upozornění, blokace se uloží (AK12: zrušená rezervace se do seznamu nezařadí, takže není co vypisovat). V části (2) upozornění vypíše právě RP (14:00–15:00, jméno, telefon); jméno ani telefon RX tam nejsou ani v odpovědi serveru. Po potvrzení se blokace uloží; RX zůstane zrušená a RP čekající, beze změny.
- **Důkaz:** odpovědi akcí (200; část (1) `saved`, část (2) `confirm` s jménem RP a bez jména a telefonu RX v těle i na stránce, potom `saved`); `blocks`: po kroku 1 jeden řádek 13:00–15:00, po kroku 4 jeden řádek 13:00–15:00; počet `block.created` po kroku 1 vyšší o jedna a po kroku 3 beze změny oproti kroku 2 (v kroku 2 test blokaci z části (1) smazal), po kroku 4 vyšší o jedna; stav a `version` RX (`cancelled`) a RP (`pending`) shodné se zapsanými

## TC-13-27: Blokace bez dotčené rezervace se uloží bez upozornění, i když ve dni nebo jiný den rezervace jsou

- **AK:** US-13/AK13
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** dny D, D2 a D3 (další otevřený den po D2); v den D čekající rezervace RA 09:00–10:00, v den D2 potvrzená rezervace RB 13:00–14:00 (stejné hodiny jako blokace níže, ale jiný den); v den D3 žádná rezervace; žádná blokace.
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00 (ve dni je rezervace, ale mimo úsek); test vyhodnotí odpověď serveru.
  2. Majitelka zablokuje celý den D3 (den bez rezervací); test vyhodnotí odpověď serveru.
  3. Test přečte řádky `blocks` ve dnech D a D3 a stav RA a RB.
  4. Kontrolní větev: majitelka zablokuje celý den D2 (rezervace RB je ve dni); test vyhodnotí odpověď serveru a přečte upozornění.
  5. Test přečte řádky `blocks` ve dni D2.
- **Očekávaný výsledek:** Kroky 1 a 2 vrátí hned `saved`, ve formuláři je „Uloženo.“ a upozornění se neukáže (AK13: blokace, která nezasahuje do žádné čekající ani potvrzené rezervace, se uloží bez upozornění). Krok 4 vrátí `confirm` a vypíše právě RB (celodenní blokace zasáhne rezervaci kdekoli ve dni); neuloží se.
- **Důkaz:** odpovědi akcí (200; kroky 1 a 2 `saved`, krok 4 `confirm` s jménem RB); `blocks`: ve dni D jeden řádek 13:00–15:00, ve dni D3 jeden řádek od půlnoci do půlnoci pražského času, ve dni D2 žádný; počet `block.created` po krocích 1 a 2 vyšší o dva, po kroku 4 beze změny; stav RA a RB beze změny

## TC-13-28: Změna verze stále dotčené rezervace mezi upozorněním a potvrzením blokaci neuloží, starý otisk se nevrátí

- **AK:** US-13/AK10
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D; v den D čekající rezervace R1 13:00–14:00, žádná jiná rezervace ani blokace. Kód: otisk obsahuje rozsah blokace a dvojice `[id, version]` dotčených rezervací (`app_src/src/modules/bookings/api.ts:505-512`), takže změna verze téže rezervace otisk změní, i když seznam jmen zůstane stejný. Spec AK10 mluví o rezervaci, která „přibude“; tento případ z kódu přidává zpřísnění (štítek `kód`), a nic jej nevylučuje.
- **Kroky:**
  1. Majitelka zadá den D, od 13:00, do 15:00 a klikne na „Zablokovat“; test vyhodnotí odpověď serveru, přečte neprázdný `fingerprint` F1 a upozornění s R1.
  2. Test změní R1 stejným zápisem, jakým aplikace mění verzi: poznámka rezervace upravená v databázi s `version = version + 1` (test ověří, že se verze zvýšila a ID zůstalo, jinak `BLOKOVÁNO`: příprava nezabrala). Teprve potom zapíše počet `block.created` v `audit_log` a počet řádků `audit_log` s `entity_id` R1.
  3. Majitelka klikne na „Přesto zablokovat“ (nese F1); test vyhodnotí odpověď serveru, přečte `fingerprint` F2 a upozornění.
  4. Test přečte řádky `blocks` (nová ID v celé tabulce) a počty z kroku 2 znovu.
  5. Majitelka klikne na „Přesto zablokovat“ znovu (nese F2); test vyhodnotí odpověď serveru a přečte `blocks`, stav a `version` R1, řádky `audit_log` s `entity_id` R1 a počet `block.created`.
- **Očekávaný výsledek:** Krok 3 blokaci neuloží: odpověď má stav `confirm`, neprázdný `fingerprint` F2 různý od F1 a upozornění vypisuje R1 (stejné jméno). V kroku 4 není žádná nová blokace a počty v `audit_log` se oproti kroku 2 nezměnily. Krok 5 blokaci 13:00–15:00 uloží (`saved`) a R1 zůstane čekající (AK10: potvrzení po změně potichu neuloží, majitelka dostane nový seznam).
- **Důkaz:** odpovědi akcí (200; krok 1 `confirm` s F1, krok 3 `confirm` s F2 ≠ F1 a bez `saved`, krok 5 `saved`); skutečně odeslané `confirm` v kroku 3 bylo F1, v kroku 5 F2; `blocks` po kroku 4 bez nového řádku, po kroku 5 jeden řádek 13:00–15:00; počty `block.created` a řádků auditu R1 po kroku 4 stejné jako po kroku 2; po kroku 5 počet `block.created` vyšší o jedna, počet řádků auditu R1 stále stejný a R1 čekající s `version` z kroku 2 (uložení blokace rezervaci nezměnilo)

## TC-13-29: Otisk potvrzení patří k rozsahu blokace: potvrzení jiného úseku se stejnou množinou rezervací blokaci neuloží

- **AK:** US-13/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D; v den D čekající rezervace R1 13:00–14:00, žádná jiná rezervace ani blokace. Úseky níže (13:00–15:00, 13:00–14:30 a 13:30–14:30) zasahují do R1 a do žádné jiné rezervace, tedy mají stejnou množinu dotčených rezervací a liší se jen rozsahem: první změna mění jen konec, druhá jen začátek, aby každá složka otisku (`startsAt`, `endsAt`) měla vlastní důkaz. Kód: otisk obsahuje `startsAt` a `endsAt` blokace (`api.ts:507-512`; štítek `kód`: spec vazbu na rozsah nepředepisuje, ale potvrzení jiné blokace než té, na kterou se majitelka dívala, by obešlo AK10).
- **Kroky:**
  1. Majitelka zadá den D, od 13:00, do 15:00 a klikne na „Zablokovat“; test vyhodnotí odpověď serveru a přečte neprázdný `fingerprint` FA a upozornění s R1; test zapíše počet `block.created`.
  2. Majitelka v téže stránce změní „Do“ na 14:30 (úsek 13:00–14:30, začátek stejný) a klikne na „Přesto zablokovat“ (nese FA); test vyhodnotí odpověď serveru, přečte `fingerprint` FB a upozornění a řádky `blocks` (nová ID v celé tabulce) a počet `block.created`.
  3. Majitelka v téže stránce změní „Od“ na 13:30 (úsek 13:30–14:30, konec stejný) a klikne na „Přesto zablokovat“ (nese FB); test vyhodnotí odpověď serveru, přečte `fingerprint` FC a upozornění a řádky `blocks` a počet `block.created`.
  4. Majitelka klikne na „Přesto zablokovat“ znovu (nese FC); test vyhodnotí odpověď serveru a přečte `blocks`, stav R1 a počet `block.created`.
- **Očekávaný výsledek:** Krok 2 blokaci neuloží: odpověď má stav `confirm`, `fingerprint` FB různý od FA, upozornění vypisuje R1; v `blocks` není nový řádek. Krok 3 ji také neuloží: `confirm`, `fingerprint` FC různý od FB, upozornění vypisuje R1. Krok 4 uloží blokaci 13:30–14:30 (rozsah, který majitelka odeslala naposledy), R1 zůstane čekající.
- **Důkaz:** odpovědi akcí (200; krok 1 `confirm` s FA, krok 2 `confirm` s FB ≠ FA a bez `saved`, krok 3 `confirm` s FC ≠ FB a bez `saved`, krok 4 `saved`); skutečně odeslané `confirm` v kroku 2 bylo FA a pole „Do“ `14:30`, v kroku 3 FB a pole „Od“ `13:30`; `blocks` po krocích 2 a 3 bez nového řádku a počet `block.created` beze změny, po kroku 4 jeden řádek 13:30–14:30 pražského času (ne 13:00–15:00 ani 13:00–14:30) a počet vyšší o jedna; stav a `version` R1 beze změny

## TC-13-30: Blokace uvnitř delší rezervace do ní zasahuje a upozorní

- **AK:** US-13/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D; v den D čekající rezervace R 13:00–14:00; žádná blokace. Blokace 13:20–13:40 leží celá uvnitř rezervace, žádný její okraj se nedotýká blokace; rezervace ji tedy obklopuje. Kód počítá dotčenou rezervaci z porovnání začátku a konce proti rozsahu blokace (`app_src/src/modules/bookings/db/repository.ts:39`), proto případ, kdy rezervace začíná před blokací a končí po ní, odliší správné porovnání od kontroly „začátek nebo konec rezervace padá do blokace“.
- **Kroky:**
  1. Test uloží stav R (stav, začátek, konec, `version`) a počet `block.created` v `audit_log`.
  2. Majitelka zadá den D, od 13:20, do 13:40 a klikne na „Zablokovat“; test vyhodnotí odpověď serveru.
  3. Test přečte formulář a řádky `blocks` (nová ID v celé tabulce) a počet `block.created`.
  4. Majitelka klikne na „Přesto zablokovat“; test vyhodnotí odpověď serveru.
  5. Test přečte řádky `blocks`, seznam blokací majitelky, stav R, řádky `audit_log` rezervace a počet `block.created`.
- **Očekávaný výsledek:** Po kroku 2 odpověď nemá stav `saved` (má `confirm`) a upozornění vypíše právě R (13:00–14:00, jméno, telefon); blokace není uložená (AK9: blokace zasahuje do rezervace, tedy upozorní). Po kroku 4 odpověď má stav `saved`, v seznamu je blokace 13:20–13:40 a R zůstane čekající, beze změny.
- **Důkaz:** odpověď kroku 2 (200, `confirm`, neprázdný `fingerprint`, jméno R); `blocks` a počet `block.created` po kroku 3 beze změny; odpověď kroku 4 (200, `saved`); `blocks` po kroku 5: jediný nový řádek 13:20–13:40 pražského času a počet `block.created` vyšší o jedna; stav a `version` R shodné s krokem 1 a žádný řádek `booking.*` v `audit_log` této rezervace

## TC-13-31: Blokace celého dne přes rezervaci se po potvrzení uloží jako celý den

- **AK:** US-13/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D; v den D potvrzená rezervace R 09:00–10:00; žádná blokace. Kód: po upozornění se formulář znovu vykreslí s hodnotami z odeslání a zaškrtávátko „Celý den“ drží jen přes `defaultChecked={sent.wholeDay === "on"}` (`app_src/src/app/sprava/blokace/blocks-forms.tsx:30-31`), časy zůstanou prázdné; kdyby se zaškrtnutí ztratilo, potvrzení by odeslalo prázdné časy a skončilo chybou (`admin-actions.ts:238-241`).
- **Kroky:**
  1. Test uloží stav R (stav, začátek, konec, `version`) a počet `block.created` v `audit_log`.
  2. Majitelka zadá den D, zaškrtne „Celý den“ (časy nevyplňuje) a klikne na „Zablokovat“; test vyhodnotí odpověď serveru.
  3. Test přečte formulář (zaškrtnutí „Celý den“, pole „Od“ a „Do“) a řádky `blocks` (nová ID v celé tabulce) a počet `block.created`.
  4. Majitelka klikne na „Přesto zablokovat“; test vyhodnotí odpověď serveru.
  5. Test přečte řádky `blocks`, seznam blokací majitelky, stav R a počet `block.created`.
- **Očekávaný výsledek:** Po kroku 2 odpověď nemá stav `saved` (má `confirm`) a upozornění vypíše právě R (09:00–10:00, jméno, telefon); blokace není uložená. Ve formuláři zůstane „Celý den“ zaškrtnuté a pole „Od“ a „Do“ prázdná. Po kroku 4 odpověď má stav `saved`, v seznamu je řádek blokace dne D s textem „celý den“ a R zůstane potvrzená, beze změny (AK9: po potvrzení se uloží a rezervace zůstanou beze změny).
- **Důkaz:** odpověď kroku 2 (200, `confirm`, neprázdný `fingerprint`, jméno R); `blocks` a počet `block.created` po kroku 3 beze změny; odpověď kroku 4 (200, `saved`, ne `error`); `blocks` po kroku 5: jediný nový řádek, `starts_at` a `ends_at` rovné půlnocím dne D a D+1 pražského času podle výpočtu PostgreSQL, počet `block.created` vyšší o jedna; stav a `version` R shodné s krokem 1 a žádný řádek `booking.*` v `audit_log` této rezervace
