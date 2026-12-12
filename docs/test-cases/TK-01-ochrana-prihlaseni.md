# Test casy: Ochrana přihlášení majitelky: heslo a cookie

Story: TK-01

## Rozsah

- TK-01/AK1
- TK-01/AK2
- TK-01/AK3
- TK-01/AK4
- TK-01/AK13
- TK-01/AK14

## Odloženo

- TK-01/AK5: limity pokusů o přihlášení jsou v dávce `docs/test-cases/TK-01-limit-pokusu.md`
- TK-01/AK6: v dávce `docs/test-cases/TK-01-limit-pokusu.md`
- TK-01/AK7: v dávce `docs/test-cases/TK-01-limit-pokusu.md`
- TK-01/AK8: v dávce `docs/test-cases/TK-01-limit-pokusu.md`
- TK-01/AK9: v dávce `docs/test-cases/TK-01-limit-pokusu.md`
- TK-01/AK10: v dávce `docs/test-cases/TK-01-limit-pokusu.md`
- TK-01/AK11: v dávce `docs/test-cases/TK-01-limit-pokusu.md`
- TK-01/AK12: v dávce `docs/test-cases/TK-01-limit-pokusu.md`

## Otázky pro zadavatele

Žádné.

## TC-01-61: Heslo je v databázi jen jako otisk scrypt se solí a s parametry podle OWASP

- **AK:** TK-01/AK1
- **Typ:** pozitivní
- **Vrstva:** databáze
- **Předpoklady:** Majitelka má v databázi nastavené heslo. Test si před změnou uloží původní řádek majitelky a po testu ho vrátí. Nové heslo má 20 náhodných znaků.
- **Kroky:**
  1. Test nastaví majitelce nové heslo stejným způsobem jako příkaz na serveru.
  2. Test přečte z databáze uloženou hodnotu hesla.
  3. Test z uložené hodnoty přečte parametry, sůl a otisk.
  4. Test sám spočítá scrypt z nového hesla, se stejnou solí a stejnými parametry, a porovná výsledek s uloženým otiskem.
  5. Test spočítá z nového hesla jednoduché otisky (SHA-256, SHA-1, MD5) a porovná je s uloženou hodnotou.
- **Očekávaný výsledek:** Uložená hodnota má tvar `scrypt$N$r$p$sůl$otisk` (šest částí). Sůl není prázdná. Parametry nejsou slabší než minimum OWASP: `N` aspoň 131072, `r` aspoň 8, `p` aspoň 1. Test spočítaný otisk je stejný jako uložený. Uložená hodnota není stejná jako žádný jednoduchý otisk ani jako samotné heslo.
- **Důkaz:** Databáze: hodnota ve sloupci s heslem majitelky a výsledek vlastního výpočtu scrypt v testu.

## TC-01-62: Heslo s diakritikou, emoji a znakem `$` se uloží ve stejném tvaru

- **AK:** TK-01/AK1
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** Majitelka má v databázi nastavené heslo, test ho po sobě vrátí. Nové heslo je text „Příliš$žluťoučký😀“ (17 znaků) a tři náhodné znaky navíc, tedy 20 znaků.
- **Kroky:**
  1. Test nastaví majitelce toto heslo.
  2. Test přečte z databáze uloženou hodnotu a rozdělí ji podle `$`.
  3. Test sám spočítá scrypt z hesla (se solí a parametry z uložené hodnoty) a porovná výsledek s uloženým otiskem.
- **Očekávaný výsledek:** Uložená hodnota má přesně šest částí (znak `$` z hesla se do ní nedostal jako oddělovač). Parametry nejsou slabší než v TC-01-61. Test spočítaný otisk je stejný jako uložený. Celé heslo se v uložené hodnotě nevyskytuje jako text ani jako hex nebo base64.
- **Důkaz:** Databáze: hodnota ve sloupci s heslem majitelky a výsledek vlastního výpočtu scrypt.

## TC-01-63: Stejné heslo nastavené dvakrát dá dva různé otisky

- **AK:** TK-01/AK2
- **Typ:** pozitivní
- **Vrstva:** databáze
- **Předpoklady:** Majitelka má v databázi nastavené heslo, test ho po sobě vrátí. Nové heslo má 20 náhodných znaků.
- **Kroky:**
  1. Test nastaví toto heslo a přečte uloženou hodnotu (hodnota 1).
  2. Test nastaví stejné heslo znovu a přečte uloženou hodnotu (hodnota 2).
  3. Test obě hodnoty rozdělí podle `$`.
  4. Test z hesla spočítá scrypt zvlášť pro obě hodnoty (vždy s jejich solí) a porovná s uloženými otisky.
- **Očekávaný výsledek:** Hodnota 1 a hodnota 2 jsou různé. Liší se sůl i otisk, parametry jsou stejné. U obou hodnot je test spočítaný otisk stejný jako uložený, takže obě patří k tomuto heslu.
- **Důkaz:** Databáze: obě hodnoty ve sloupci s heslem majitelky přečtené po sobě a výsledky výpočtu scrypt.

## TC-01-64: Heslo o délce 11 znaků se nepřijme

- **AK:** TK-01/AK3
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Majitelka má v databázi nastavené heslo, test ho po sobě vrátí. Heslo má 11 náhodných znaků. Test si zapamatuje uložené heslo majitelky a vloží vlastní přihlášení (řádek relace), aby poznal, že se nic nesmazalo.
- **Kroky:**
  1. Test se pokusí nastavit heslo o 11 znacích.
  2. Test přečte z databáze uložené heslo majitelky a své přihlášení.
- **Očekávaný výsledek:** Nastavení skončí chybou, heslo se nepřijme (zpráva o aspoň 12 znacích; znění AK nepředepisuje, test z ní kontroluje jen číslo 12). Uložené heslo majitelky je beze změny a vlastní přihlášení testu v databázi je pořád.
- **Důkaz:** Chyba z nastavení; databáze: heslo majitelky a řádek přihlášení před a po.

## TC-01-65: Heslo o délce 12 znaků se přijme

- **AK:** TK-01/AK3
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** Majitelka má v databázi nastavené heslo, test ho po sobě vrátí. Heslo má přesně 12 náhodných znaků.
- **Kroky:**
  1. Test nastaví heslo o 12 znacích.
  2. Test přečte z databáze uloženou hodnotu.
  3. Test sám spočítá scrypt z tohoto hesla (se solí a parametry z uložené hodnoty) a porovná s uloženým otiskem.
- **Očekávaný výsledek:** Nastavení projde bez chyby. Uložená hodnota je jiná než před nastavením, má tvar z TC-01-61 a test spočítaný otisk je stejný jako uložený, takže se uložilo právě toto heslo.
- **Důkaz:** Databáze: hodnota před a po a výsledek výpočtu scrypt.

## TC-01-66: Délka hesla se počítá ve znacích, ne v jednotkách UTF-16

- **AK:** TK-01/AK3
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** Majitelka má v databázi nastavené heslo, test ho po sobě vrátí. Heslo A je 11 emoji (11 znaků, ale 22 jednotek UTF-16), heslo B je 12 emoji (12 znaků, 24 jednotek).
- **Kroky:**
  1. Test se pokusí nastavit heslo A a přečte uloženou hodnotu.
  2. Test nastaví heslo B a přečte uloženou hodnotu.
- **Očekávaný výsledek:** Heslo A (11 znaků) se nepřijme a uložená hodnota je beze změny. Heslo B (12 znaků) se přijme. (Délka ve znacích, ne v jednotkách: štítek `kód`, specifikace říká „délka v znacích“.)
- **Důkaz:** Chyba z prvního pokusu; databáze: uložená hodnota po každém kroku.

## TC-01-67: Heslo o délce 256 znaků se přijme

- **AK:** TK-01/AK4
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** Majitelka má v databázi nastavené heslo, test ho po sobě vrátí. Heslo má přesně 256 náhodných znaků.
- **Kroky:**
  1. Test nastaví toto heslo.
  2. Test přečte z databáze uloženou hodnotu.
  3. Test sám spočítá scrypt z celého hesla (se solí a parametry z uložené hodnoty) a porovná s uloženým otiskem.
- **Očekávaný výsledek:** Nastavení projde bez chyby a uložená hodnota se změnila na hodnotu ve tvaru z TC-01-61. Test spočítaný otisk je stejný jako uložený, takže se uložilo celé heslo, ne zkrácené.
- **Důkaz:** Databáze: hodnota před a po a výsledek výpočtu scrypt.

## TC-01-68: Heslo o délce 257 znaků se nepřijme

- **AK:** TK-01/AK4
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** Majitelka má v databázi nastavené heslo, test ho po sobě vrátí. Heslo má přesně 257 náhodných znaků.
- **Kroky:**
  1. Test se pokusí nastavit toto heslo.
  2. Test přečte z databáze uložené heslo majitelky.
- **Očekávaný výsledek:** Nastavení skončí chybou (zpráva o nejvýš 256 znacích; znění AK nepředepisuje, test z ní kontroluje jen číslo 256). Uložené heslo majitelky je beze změny.
- **Důkaz:** Chyba z nastavení; databáze: heslo majitelky před a po.

## TC-01-69: Cookie `__Host-session` po přihlášení má bezpečné příznaky

- **AK:** TK-01/AK13
- **Typ:** pozitivní
- **Vrstva:** API
- **Předpoklady:** Majitelka má v databázi nastavené heslo (správné heslo zná test). Test má vlastní adresu, ze které se přihlašuje.
- **Kroky:**
  1. Test se přihlásí správným heslem z vlastní adresy.
  2. Test přečte hlavičky odpovědi, které nastavují cookie, a rozebere cookie `__Host-session` na jméno a jednotlivé příznaky.
- **Očekávaný výsledek:** Přihlášení se povede (odpověď nastaví cookie a pošle majitelku do správy). Cookie `__Host-session` je v odpovědi právě jedna a má neprázdnou hodnotu. Má příznaky `HttpOnly` a `Secure`, `SameSite=Lax` a `Path=/`; příznak `Domain` chybí. Příznaky jsou v odpovědi vždy, ne jen v nastavení prohlížeče. Doplněk z kódu (štítek `kód`, AK13 ho nežádá): `Expires` je za 12 hodin od přihlášení (plus minus minuta).
- **Důkaz:** Odpověď serveru (hlavičky cookie a stav); databáze: nový řádek přihlášení s otiskem hodnoty cookie a v záznamu pokusů jeden úspěšný pokus vlastní adresy.

## TC-01-70: Špatné heslo cookie nenastaví

- **AK:** TK-01/AK13
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Jako v TC-01-69. Špatné heslo má 20 náhodných znaků. Test si zapamatuje, jaká přihlášení v databázi jsou.
- **Kroky:**
  1. Test se pokusí přihlásit špatným heslem z vlastní adresy.
  2. Test přečte hlavičky odpovědi a přihlášení v databázi.
- **Očekávaný výsledek:** Odpověď je „špatné heslo“ a nenastavuje cookie `__Host-session`. V databázi nevznikl žádný nový řádek přihlášení (cookie vzniká jen po úspěšném přihlášení).
- **Důkaz:** Odpověď serveru; databáze: přihlášení před a po.

## TC-01-71: V databázi je jen otisk cookie, hodnota cookie ne

- **AK:** TK-01/AK14
- **Typ:** pozitivní
- **Vrstva:** databáze, API
- **Předpoklady:** Jako v TC-01-69.
- **Kroky:**
  1. Test se přihlásí správným heslem a z odpovědi vezme hodnotu cookie.
  2. Test spočítá otisk této hodnoty (SHA-256).
  3. Test prohledá všechny tabulky aplikace, jestli se někde najde hodnota cookie (jako text, hex i base64).
  4. Test najde v tabulce přihlášení řádek s otiskem z kroku 2.
- **Očekávaný výsledek:** Hodnota cookie se nenajde v žádné tabulce, ani ve sloupci s otiskem přihlášení. Existuje právě jeden řádek přihlášení s otiskem hodnoty cookie a otisk je jiný než hodnota cookie. (Že otisk je SHA-256, je štítek `kód`; AK říká jen „otisk“.)
- **Důkaz:** Databáze: hledání hodnoty cookie ve všech tabulkách (nula nálezů) a řádek přihlášení podle otisku.

## TC-01-72: Dvě přihlášení mají dva různé otisky a žádná hodnota cookie v databázi

- **AK:** TK-01/AK14
- **Typ:** hraniční
- **Vrstva:** databáze, API
- **Předpoklady:** Jako v TC-01-69.
- **Kroky:**
  1. Test se přihlásí dvakrát po sobě správným heslem a vezme obě hodnoty cookie.
  2. Test najde v databázi řádky přihlášení s otisky obou hodnot.
  3. Test prohledá všechny tabulky aplikace jako v TC-01-71 a hledá obě hodnoty.
- **Očekávaný výsledek:** Obě hodnoty cookie jsou různé, v databázi jsou dva řádky přihlášení s různými otisky a žádná z hodnot cookie se v databázi nenajde.
- **Důkaz:** Databáze: dva řádky přihlášení podle otisků a hledání obou hodnot ve všech tabulkách.

## TC-01-73: Příkaz na serveru nastavuje heslo jen přes kód, který hlídá délku

- **AK:** TK-01/AK3, TK-01/AK4
- **Typ:** pozitivní
- **Vrstva:** kód
- **Předpoklady:** Čtení kódu aplikace. Neautomatizuje se, vede se zvlášť. Doplňuje TC-01-64 až TC-01-68, které hranice zkouší na jádru příkazu.
- **Kroky:**
  1. Čtenář otevře `app_src/package.json` a najde příkaz `owner:set-password` (řádek 22).
  2. Čtenář ověří, že příkaz spouští `node scripts/owner-set-password.mjs`.
  3. Čtenář otevře `app_src/scripts/owner-set-password.mjs` a ověří, že na konci souboru (řádek 103) se `main` zavolá, když se soubor spouští přímo.
  4. Čtenář projde `main` (řádky 71-101): načte heslo, zavolá kontrolu délky a po shodě opakovaného zadání zavolá `setOwnerPassword`.
  5. Čtenář ověří, že `setOwnerPassword` (řádky 34-54) sama kontrolu délky volá hned na začátku a chybu vyhodí dřív, než se heslo zpracuje a zapíše.
  6. Čtenář ověří, že kontrola odmítá méně než 12 a víc než 256 znaků počítaných v bodech Unicode.
  7. Čtenář vyhledá v `app_src` (mimo `tests`) jiný zápis do sloupce s heslem majitelky.
- **Očekávaný výsledek:** Příkaz `owner:set-password` opravdu spouští soubor, jehož `main` zapisuje heslo jen přes `setOwnerPassword`, a ta hlídá délku 12 až 256 znaků (AK3, AK4). Jiný zápis hesla majitelky v aplikaci není.
- **Důkaz:** Odkaz na řádek 22 v `app_src/package.json` a na řádky 14-15, 17-22, 34-36, 71-101, 103 v `owner-set-password.mjs`; výsledek vyhledání v `app_src`.

## TC-01-74: Horní hranice délky se počítá ve znacích, ne v jednotkách UTF-16

- **AK:** TK-01/AK4
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** Majitelka má v databázi nastavené heslo, test ho po sobě vrátí. Heslo C je 256 emoji (256 znaků, 512 jednotek UTF-16), heslo D je 257 emoji (257 znaků, 514 jednotek).
- **Kroky:**
  1. Test nastaví heslo C a přečte uloženou hodnotu.
  2. Test sám spočítá scrypt z hesla C (se solí a parametry z uložené hodnoty) a porovná s uloženým otiskem.
  3. Test se pokusí nastavit heslo D a přečte uloženou hodnotu.
- **Očekávaný výsledek:** Heslo C (256 znaků) se přijme a test spočítaný otisk je stejný jako uložený. Heslo D (257 znaků) se nepřijme (chyba o nejvýš 256 znacích) a uložená hodnota je beze změny. Implementace, která by počítala jednotky UTF-16, by odmítla už heslo C. (Počítání ve znacích je štítek `kód`, jako v TC-01-66.)
- **Důkaz:** Chyba z druhého pokusu; databáze: uložená hodnota po každém kroku; výsledek výpočtu scrypt.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Čísla test casů.** TK-01 používá čísla od 61 (druhá dávka od 81), protože TK nemá vlastní předponu a číslo 01 sdílí s US-01; stejně jako TK-04.
- **Heslo majitelky a jeho úklid.** Test bere správné heslo z fixtury `ownerPassword` (sada ho pro každý běh nastaví znovu, `docs/decisions.md`, „Databáze bez uložených hesel“); žádné heslo není v souboru ani v datech. Hesla, která si test vyrobí, jsou náhodná. Změna hesla (`setOwnerPassword`) smaže všechny řádky `sessions` (`app_src/scripts/owner-set-password.mjs:46`) a přepíše `owner.updated_at` (řádek 43). Test, který heslo mění: (1) před první změnou ověří, že v `sessions` nejsou cizí řádky (žádný řádek, který nevytvořil sám); jinak je výsledek `BLOKOVÁNO: v sessions jsou cizí řádky` se seznamem (otisk zkrácený, `expires_at`), nic se nemaže; (2) před první změnou zachytí řádek `owner` přesně: `password_hash` a `updated_at` jako text přímo z PostgreSQL (`updated_at::text`, mikrosekundy a pásmo), ne přes JS `Date`; (3) po testu, i když spadl, obnoví řádek `owner` příkazem SQL (`update owner set password_hash = <zachycený>, updated_at = <zachycený text>::timestamptz where id = 1`), ne dalším voláním `setOwnerPassword` (to by `updated_at` přepsalo a smazalo session). Sada tím dostane zpět stejné heslo i stejnou verzi hesla. Jediné místo v aplikaci, které zapisuje `password_hash`, je `setOwnerPassword` (`owner-set-password.mjs:42-43`; ověřeno vyhledáním v `app_src`, mimo `tests`).
- **Nastavení hesla „příkazem na serveru“.** Příkaz `npm run owner:set-password` je interaktivní (skryté zadání). Test volá jeho jádro `setOwnerPassword(pool, heslo)` z `owner-set-password.mjs:34-54`, které kontroluje délku (`passwordProblem`, řádky 17-22), počítá otisk a zapisuje ho do tabulky `owner`. Stejnou funkci používá i příprava sady (`scripts/lib/test-db.mjs:110-111`). Zadání hesla z klávesnice (`main`) test nepokrývá, to dokládá TC-01-73 čtením kódu.
- **Vrstva u AK3 a AK4.** Story je označuje vrstvou `kód`. Hranice (11, 12, 256, 257 znaků) ověřují TC-01-64 až TC-01-68 a TC-01-74 s vrstvou `databáze` voláním jádra `setOwnerPassword`. Že příkaz opravdu volá toto jádro, dokládá TC-01-73 (čtení kódu, neautomatizuje se). Zadavatel může automatizované hranice vypustit a nechat jen `kód`.
- **Nezávislý výpočet scrypt.** Test počítá `crypto.scrypt` z hesla, dekódované soli a parametrů z uložené hodnoty, s délkou klíče rovnou délce dekódovaného otisku. `maxmem` se spočítá z parametrů (aspoň `2 × 128 × N × r` bajtů), ne pevně: Node s výchozími 32 MiB na `N = 131072, r = 8` vyhodí `memory limit exceeded` a pevných 192 MiB (jako v `app_src/src/modules/auth/api.ts:18`) by nestačilo na silnější povolené parametry (např. `N = 262144`, asi 256 MiB). Test case 61 až 63, 65, 67, 74 tak platí i pro silnější parametry, než má dnes aplikace (`N = 131072, r = 8, p = 1`, štítek `kód`: `owner-set-password.mjs:12`; test na těchto hodnotách nelpí, jen je zapíše do výsledku). Minimum OWASP je podle komentáře v `api.ts:17`, samotné znění OWASP zde není ověřeno.
- **Pomocníci, které sada zatím nemá (jen pojmenování pro buildera).** Fixtura s přístupem k tabulkám `owner`, `sessions` a `login_attempts` (čtení, úklid) a se spojením pro `setOwnerPassword`; pomocník, který vyrobí zachycené přihlášení v prohlížeči a pošle jeho kopii mimo prohlížeč; page object přihlášení (formulář „Přihlášení“, pole „Heslo“, tlačítko „Přihlásit“, hláška s rolí `alert`); funkce „najdi hodnotu v celé databázi“ (viz TC-01-71).
- **Přihlášení bez prohlížeče.** Přihlášení je serverová akce Next.js: POST na `/sprava` s hlavičkou `next-action` a tělem `multipart/form-data` (Next.js, dokumentace přes Context7: akce putuje v hlavičce a těle POST na stránku, ne na zvláštní adresu). Test nechá jedno přihlášení se špatným heslem proběhnout v prohlížeči (vlastní adresa v `x-forwarded-for`, např. z rozsahu 203.0.113.0/24), zachytí požadavek (adresa, všechny hlavičky včetně `origin`, `next-action` a `content-type` s hranicí, tělo) a pošle jeho kopie mimo prohlížeč (fixtura `request`). Kopii test sestaví znovu: tělo `multipart/form-data` složí s novou hranicí a hlavičky `content-type` i `content-length` nechá spočítat klientem (nekopíruje je). Vymění hodnotu pole s heslem (pole, jehož hodnota je heslo zadané při zachycení; jméno určí builder z těla) a hlavičku `x-forwarded-for`. Hlavička `origin` musí přesně sedět s hostem požadavku včetně portu (např. `http://127.0.0.1:<port>`), jinak aplikace požadavek odmítne jako cizí (`app_src/src/app/request-guard.ts:8-18`, `new URL(origin).host` proti `host` nebo `x-forwarded-host`). Odpověď se vyhodnocuje bez následování přesměrování (`maxRedirects: 0`).
- **Formulář v prohlížeči.** `LoginForm` používá `useActionState` (`app_src/src/app/sprava/login-form.tsx:10`), takže hláška `alert` z minulého odeslání zůstává, dokud nedojde nová odpověď. Platí pravidlo pro formuláře správy (`docs/decisions.md`, 2026-12-12): test zachytí odpověď serverové akce spolu s klikem (`waitForResponse`, vzor `submitAndWaitForReply` v `pages/booking-page.ts`) a hlášku čte až po ní. V této dávce se prohlížeč používá jen k zachycení vzorového požadavku.
- **Adresy a vlastní řádky `login_attempts`.** Test si pro zachycení i pro každou adresu v testu vybere náhodnou adresu z rozsahu pro dokumentaci (203.0.113.0/24) a před prvním použitím ověří, že v `login_attempts` nemá žádný řádek (jakéhokoli stavu). Je-li obsazená, vybere jinou. Jen u takto ověřených adres test po testu, i když spadl, smaže řádky podle adresy; řádky jiných adres nemaže ani nezkoumá. Vedle toho před prvním požadavkem (i zachycením) ověří, že v `login_attempts` není žádný cizí řádek `succeeded = false` mladší než 15 minut (`app_src/src/modules/auth/db/repository.ts:19-24`; rozhodnutí hlavní relace, `docs/decisions.md`, 2026-12-12, „TK-01, výchozí stav `login_attempts`“). Jinak je výsledek `BLOKOVÁNO: v login_attempts jsou cizí neúspěšné řádky v okně` se seznamem (adresa, stáří, stav); nic se nemaže.
- **Nový pokus se pozná podle nového `id`, ne podle počtu řádků.** Aplikace před každým pokusem smaže všechny řádky starší než 15 minut (`repository.ts:13`), počet řádků adresy proto po odeslání nemusí stoupnout o jeden. Test si před odesláním zapamatuje `id` řádků své adresy a po odpovědi hledá nový řádek s `id`, které před tím nebylo (po každém odeslání jeden). Chybí-li, je to pád testu. Adresu, kterou aplikace opravdu viděla, test tím potvrdí.
- **Zachycení vzorového požadavku zapíše vlastní pokus.** Přihlášení v prohlížeči při zachycení je neúspěšný pokus. Test po zachycení ověří, že řádků adresy zachycení v `login_attempts` je právě jeden, s `succeeded = false`, a smaže ho (adresa byla ověřena jako prázdná, řádek je jeho). Teprve potom začíná měřená část.
- **Co je odpověď.** Odpověď každého odeslání je HTTP 200; jiný stav je pád testu. Špatné heslo: tělo nese kód `LOGIN_FAILED` a odpověď nenese cookie `__Host-session` (jiná, nesouvisející cookie test nezajímá). Správné heslo: odpověď nese hlavičku `Set-Cookie` s `__Host-session` a hlavičku `x-action-redirect`, jejíž část před středníkem je `/sprava` (`app_src/src/app/actions.ts:81-88`; Next.js za cestu připojí typ přesměrování, např. `/sprava;push`, ten test nekontroluje). Stav zůstává 200 i u správného hesla: požadavek s hlavičkou `next-action` je „fetch“ akce a Next.js přesměrování předává hlavičkou, ne stavem 303 (ověřeno v nainstalovaném Next.js 16.4.5, `app_src/node_modules/next/dist/server/app-render/action-handler.js`, větev `isFetchAction`, řádky 860-864). Přesný tvar těla určuje Next.js a z kódu aplikace se nedá přečíst. Pořadí vyhodnocení: kód `FOREIGN_REQUEST` nebo `UNEXPECTED` v těle je pád testu; `BLOKOVÁNO: tvar odpovědi serverové akce` je jen výsledek zachyceného vzorového odeslání se špatným heslem, když v jeho těle test nenajde `LOGIN_FAILED` (test pak neumí odpověď přečíst). V měřené části je odpověď bez známého kódu a bez cookie s přesměrováním pád testu (regrese aplikace se tak nemůže schovat za `BLOKOVÁNO`). Úspěšné přihlášení se pozná podle cookie a přesměrování, tělo se nečte. `Set-Cookie` se čte ze syrových hlaviček (`headersArray()`), ne z úložiště cookie klienta (cookie je `Secure` a sada běží přes `http://127.0.0.1`).
- **Limity při přihlašování.** Každé přihlášení zapíše řádek do `login_attempts` (adresa je první položka `x-forwarded-for`, `request-guard.ts:22-25`). Test neposílá z jedné adresy víc než 4 neúspěšné pokusy (limity jsou v druhé dávce).
- **Řádky `sessions`: porovnávat množiny, ne počty.** Úspěšné přihlášení maže vypršelé cizí řádky (`repository.ts:42`), počet řádků proto může klesnout, i když test nic nesmazal. Tam, kde test case říká „nevznikl žádný nový řádek přihlášení“, test před odesláním přečte množinu `token_hash` v `sessions` a po odpovědi ověří, že v ní není žádná hodnota, která předtím nebyla. Nová hodnota tam je pád testu a test ji smaže (vznikla jeho požadavkem a sada běží s jedním workerem). Řádek, který vznikl úspěšným přihlášením testu, se hledá podle otisku jeho cookie.
- **Úklid.** Řádky `sessions`, které test vytvořil, smaže podle otisku své cookie (SHA-256 hodnoty cookie, hex) a podle nových hodnot z bodu výše; řádek `owner` obnoví podle bodu „Heslo majitelky a jeho úklid“. Úklid běží v `finally`.

### TC-01-61

- Hodnotu `password_hash` rozložit podle `$` na `scrypt`, `N`, `r`, `p`, sůl, otisk (base64 dekódovat na bajty). Jednoduché otisky: SHA-256, SHA-1, MD5, hex i base64, porovnat s celou hodnotou i s otiskem.
- Délky soli a otisku (kód dnes 16 a 32 bajtů, `owner-set-password.mjs:25, 27`) test jen zapíše do výsledku; AK žádá jen sůl a minimum parametrů.

### TC-01-62

- Heslo složit v testu (17 znaků + 3 náhodné) a před použitím ověřit, že má přesně 20 znaků (`[...heslo].length`). Znak `$` v hesle prověřuje, že aplikace při ukládání nerozbila oddělovač. Po obnově hesla není třeba nic dalšího.

### TC-01-63

- Oba zápisy stejného hesla dokazuje nezávislý výpočet, ne jen to, že se hodnoty liší (poškozený druhý zápis by prošel).

### TC-01-64

- Vlastní řádek `sessions`: vlastní otisk, platnost v budoucnu, povinný sloupec `password_set_at` = zachycená hodnota `owner.updated_at` (`app_src/src/modules/auth/db/schema.ts:23`). Test ho po testu smaže a obnoví řádek `owner`.
- Kód: `passwordProblem` odmítne méně než 12 znaků (`owner-set-password.mjs:14, 17-22`), kontrola je i uvnitř `setOwnerPassword` (řádek 35). Znění zprávy (řádek 19) je štítek `kód`, test z něj kontroluje jen číslo 12.

### TC-01-65

- Přesně 12 znaků základní roviny Unicode. Nezávislý výpočet je stejný jako v TC-01-67.

### TC-01-66

- Kód počítá `[...password].length` (`owner-set-password.mjs:18`, komentář `app_src/src/modules/auth/api.ts:43`). 11 emoji mají `.length` 22, takže implementace s `password.length` by heslo A přijala.

### TC-01-67

- Horní hranice 256 (`owner-set-password.mjs:15, 19`; stejný limit `PASSWORD_MAX_LENGTH` v `app_src/src/modules/auth/contracts.ts:8`).

### TC-01-68

- Znění zprávy (`owner-set-password.mjs:20`) je štítek `kód`, test z ní kontroluje jen číslo 256.

### TC-01-69

- Zachycení a kopie podle bodu „Přihlášení bez prohlížeče“: zachytí se přihlášení se špatným heslem (jen pro tvar požadavku), pak se pošle kopie se správným heslem a vlastní adresou. V odpovědi se čtou všechny hlavičky `Set-Cookie` (`headersArray()`) a ty, které začínají `__Host-session=`, se rozeberou: části oddělené `;`, ořezané; první část je `jméno=hodnota`, ostatní jsou příznaky (jméno bez ohledu na velikost písmen, případná hodnota za `=`). Příznaky se porovnávají celé, ne jako podřetězec: `HttpOnly` a `Secure` jako samostatné příznaky, `SameSite` s hodnotou `Lax` bez ohledu na velikost písmen (aplikace předává `"lax"`, `actions.ts:84`, a serializátor Next.js ji zapíše beze změny; hodnota je podle RFC 6265bis nerozlišující velikost), `Path` přesně `/` (hodnota jako `/sprava` neprojde), `Domain` chybí.
- `Expires` za 12 hodin (plus minus minuta, podle hodin databáze): `repository.ts:7`, `actions.ts:86`. Štítek `kód`.

### TC-01-70

- Špatné heslo je náhodný řetězec o 20 znacích. Vyhodnocení se omezuje na cookie `__Host-session` (ne na jakoukoli `Set-Cookie`). Kontrola nových řádků `sessions` podle bodu „Řádky `sessions`“.

### TC-01-71

- Otisk je SHA-256 zapsaný jako hex (`api.ts:35`, štítek `kód`). Hodnota cookie je v hlavičce `Set-Cookie` URL-bezpečné base64 (`randomBytes(32).toString("base64url")`, `api.ts:47`).
- Hledání: pro každou uživatelskou tabulku mimo systémová schémata (`pg_catalog`, `information_schema`) se hledá hodnota (a její hex a base64 podoba) v textu řádku (`row::text`; sloupec `bytea` se do textu vypisuje jako hex) funkcí `strpos`, ne `like` (`_` v hodnotě je v `like` zástupný znak). Aplikace má tabulky v schématu `public`; rozsah se ale bere z katalogu, ne ze seznamu, aby nový sloupec nebo tabulka neunikly.
- Vlastní kontrola hledání: před použitím test na stejném spojení vytvoří dočasnou tabulku (`create temp table`) se sloupcem `text` a sloupcem `bytea` s vymyšlenou hodnotou, hledání ji musí najít v obou; jinak je to pád testu (kontrola by nic neprokazovala). Dočasná tabulka zmizí s koncem spojení.

### TC-01-72

- Dvě přihlášení z jedné adresy, každé jinou kopií požadavku (stejné tělo, nová hranice). Hledání jako v TC-01-71, včetně vlastní kontroly.

### TC-01-73

- Čtení kódu, neautomatizuje se. Bez změny proti staršímu konceptu je nový jen krok 1 až 3 (vazba příkazu z `package.json` na soubor a na volání `main` při přímém spuštění).

### TC-01-74

- 256 × „😀“ a 257 × „😀“. Kód počítá `[...password].length` (`owner-set-password.mjs:18`). `maxmem` podle bodu „Nezávislý výpočet scrypt“.
