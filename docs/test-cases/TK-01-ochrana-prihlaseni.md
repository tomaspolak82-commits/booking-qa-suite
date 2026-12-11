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

## Společné zásady dávky

- **Čísla test casů.** TK-01 používá čísla od 61 (druhá dávka od 81), protože TK nemá vlastní předponu a číslo 01 sdílí s US-01; stejně jako TK-04.
- **Heslo majitelky.** Test ho bere z fixtury `ownerPassword` (sada ho pro každý běh nastaví znovu, `docs/decisions.md`, „Databáze bez uložených hesel“); žádné heslo není v souboru ani v datech. Hesla, která si test vyrobí, jsou náhodná. Test, který heslo mění, ho po sobě vrátí na `ownerPassword`, i když spadne. Změna hesla smaže všechny řádky `sessions` (`app_src/scripts/owner-set-password.mjs:46`), proto ji test dělá jen tam, kde sám nepotřebuje cizí session.
- **Nastavení hesla „příkazem na serveru“.** Příkaz `npm run owner:set-password` je interaktivní (skryté zadání). Test volá jeho jádro `setOwnerPassword(pool, heslo)` z `app_src/scripts/owner-set-password.mjs:34-54`, které kontroluje délku (`passwordProblem`, řádky 17-22), počítá otisk a zapisuje ho do tabulky `owner`. Stejnou funkci používá i příprava sady (`scripts/lib/test-db.mjs:110-111`). Zadání hesla z klávesnice (`main`) test nepokrývá; v této části zůstává jen zadání hesla z klávesnice nezkoušené.
- **Vrstva u AK3 a AK4.** Story je označuje vrstvou `kód`. Jádro příkazu jde spustit a výsledek ukázat v databázi, proto má test case vrstvy `databáze, kód`: důkaz je výsledek volání v databázi a k tomu odkaz na místo v kódu. Zadavatel může vrstvu zúžit na `kód` (pak se neautomatizuje).
- **Pomocníci, které sada zatím nemá (jen pojmenování pro buildera).** Fixtura s přístupem k tabulkám `owner`, `sessions` a `login_attempts` (čtení, posun časů, úklid) a se spojením pro `setOwnerPassword`; pomocník, který vyrobí zachycené přihlášení v prohlížeči a pošle jeho kopii mimo prohlížeč (viz níže); page object přihlášení (formulář „Přihlášení“, pole „Heslo“, tlačítko „Přihlásit“, hláška s rolí `alert`).
- **Přihlášení bez prohlížeče.** Přihlášení je serverová akce Next.js: POST na `/sprava` s hlavičkou `next-action` a tělem `multipart/form-data` (Next.js, dokumentace přes Context7: akce putuje v hlavičce a těle POST na stránku, ne na zvláštní adresu). Test nechá jedno přihlášení se špatným heslem proběhnout v prohlížeči (vlastní adresa v `x-forwarded-for`, např. z rozsahu 203.0.113.0/24), zachytí požadavek (adresa, všechny hlavičky včetně `origin`, `next-action` a `content-type` s hranicí, tělo) a pošle jeho kopie mimo prohlížeč (fixtura `request`). U kopie vymění hodnotu pole s heslem (pole, jehož hodnota je heslo zadané při zachycení; jeho jméno určí builder z těla) a hlavičku `x-forwarded-for`. Hlavičku `origin` ponechá, bez ní aplikace odmítne požadavek jako cizí (`app_src/src/app/request-guard.ts:8-18`). Zachycený pokus bere z adresy zachycení, ta se uklidí.
- **Co je odpověď.** Odpověď každého odeslání je HTTP 200; jiný stav je pád testu, ne `BLOKOVÁNO`. Špatné heslo: tělo nese kód `LOGIN_FAILED` a bez `Set-Cookie`. Správné heslo: odpověď nese hlavičku `Set-Cookie` s `__Host-session` a hlavičku `x-action-redirect` na `/sprava` (`app_src/src/app/actions.ts:81-88`). Přesný tvar těla a hlavičky určuje Next.js a z kódu aplikace se nedá přečíst; test ho ověří na prvním zachyceném odeslání (špatné heslo musí nést `"code":"LOGIN_FAILED"`), a když tvar nesedí, je výsledek `BLOKOVÁNO: tvar odpovědi serverové akce`, ne zelený test. `Set-Cookie` se čte ze syrových hlaviček (`headersArray()`), ne z úložiště cookie klienta (cookie je `Secure` a sada běží přes `http://127.0.0.1`).
- **Limity při přihlašování.** Každé přihlášení zapíše řádek do `login_attempts` (adresa je první položka `x-forwarded-for`, `request-guard.ts:22-25`). Test neposílá z jedné adresy víc než 4 neúspěšné pokusy a po sobě smaže řádky `login_attempts` svých adres (limity samy jsou v druhé dávce).
- **Úklid.** Řádky `sessions`, které test vytvořil, smaže podle otisku své cookie. Heslo se vrací na `ownerPassword`.

## TC-01-61: Heslo je v databázi jen jako otisk scrypt se solí a s parametry podle OWASP

- **AK:** TK-01/AK1
- **Typ:** pozitivní
- **Vrstva:** databáze
- **Předpoklady:** náhodné heslo o 20 znacích (`Nové`), původní z `ownerPassword`.
- **Kroky:**
  1. Test nastaví heslo `Nové` jádrem příkazu `setOwnerPassword`.
  2. Test přečte sloupec `owner.password_hash` (řádek `id = 1`).
  3. Test rozloží hodnotu podle `$` na části.
  4. Test z hesla `Nové` spočítá jednoduché otisky: SHA-256, SHA-1 a MD5, každý jako hex i base64.
  5. Test vrátí původní heslo.
- **Očekávaný výsledek:** Hodnota má tvar `scrypt$N$r$p$sůl$otisk` (šest částí). `N` je aspoň 131072 (2^17), `r` aspoň 8, `p` aspoň 1 (minimum OWASP pro scrypt podle komentáře v `app_src/src/modules/auth/api.ts:17`; samotné znění OWASP zde neověřeno). Sůl i otisk jsou neprázdné a platné base64. Hodnota neobsahuje heslo `Nové` jako podřetězec a není shodná s žádným z jednoduchých otisků ani s nimi nezačíná. Sloupec není prázdný.
- **Důkaz:** hodnota ve sloupci `owner.password_hash` (dotaz přes fixturu `db`)

## TC-01-62: Heslo s diakritikou, emoji a znakem `$` se uloží ve stejném tvaru

- **AK:** TK-01/AK1
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** heslo o 14 znacích typu „Příliš$žluťoučký😀“ (diakritika, `$` jako oddělovač uložené hodnoty, znak mimo základní rovinu Unicode), složené testem s náhodnou částí.
- **Kroky:**
  1. Test nastaví toto heslo jádrem příkazu.
  2. Test přečte `owner.password_hash` a rozloží ho podle `$`.
  3. Test vrátí původní heslo.
- **Očekávaný výsledek:** Hodnota má přesně šest částí podle `$` (znak `$` z hesla se do hodnoty nedostal), parametry jako v TC-01-61 a neobsahuje heslo ani jeho část delší než 3 znaky.
- **Důkaz:** hodnota ve sloupci `owner.password_hash`

## TC-01-63: Stejné heslo nastavené dvakrát dá dva různé otisky

- **AK:** TK-01/AK2
- **Typ:** pozitivní
- **Vrstva:** databáze
- **Předpoklady:** náhodné heslo o 20 znacích.
- **Kroky:**
  1. Test nastaví heslo jádrem příkazu a přečte `owner.password_hash` (hodnota 1).
  2. Test nastaví stejné heslo znovu a přečte `owner.password_hash` (hodnota 2).
  3. Test rozloží obě hodnoty podle `$`.
  4. Test vrátí původní heslo.
- **Očekávaný výsledek:** Hodnota 1 a hodnota 2 jsou různé. Liší se sůl (pátá část) i otisk (šestá část); parametry jsou stejné.
- **Důkaz:** obě hodnoty ve sloupci `owner.password_hash` přečtené po sobě

## TC-01-64: Heslo o délce 11 znaků se nepřijme

- **AK:** TK-01/AK3
- **Typ:** negativní
- **Vrstva:** databáze, kód
- **Předpoklady:** heslo o 11 znacích (náhodné, jen znaky základní roviny); test si zapamatuje `owner.password_hash` a `owner.updated_at`; test vytvoří session (řádek `sessions` s vlastním otiskem), aby poznal, že se nic nesmazalo. Kód: `passwordProblem` odmítne méně než 12 znaků (`app_src/scripts/owner-set-password.mjs:14, 17-22`), kontrola je i uvnitř `setOwnerPassword` (řádek 35).
- **Kroky:**
  1. Test zavolá `setOwnerPassword` s heslem o 11 znacích.
  2. Test přečte `owner.password_hash`, `owner.updated_at` a řádek své session.
- **Očekávaný výsledek:** Volání skončí chybou (zpráva o aspoň 12 znacích). Hodnota `owner.password_hash` i `owner.updated_at` je beze změny, řádek session existuje (nic se nezměnilo, ani přihlášení se nezrušila).
- **Důkaz:** výjimka z volání; dotaz do tabulek `owner` a `sessions` před a po; odkaz na kód `owner-set-password.mjs:17-22`

## TC-01-65: Heslo o délce 12 znaků se přijme

- **AK:** TK-01/AK3
- **Typ:** hraniční
- **Vrstva:** databáze, kód
- **Předpoklady:** heslo o přesně 12 znacích (náhodné, základní rovina).
- **Kroky:**
  1. Test zavolá `setOwnerPassword` s heslem o 12 znacích.
  2. Test přečte `owner.password_hash` a `owner.updated_at`.
  3. Test vrátí původní heslo.
- **Očekávaný výsledek:** Volání projde bez chyby. `owner.password_hash` je jiné než před voláním a má tvar z TC-01-61.
- **Důkaz:** dotaz do tabulky `owner` před a po; odkaz na kód `owner-set-password.mjs:17-22`

## TC-01-66: Délka hesla se počítá ve znacích, ne v jednotkách UTF-16

- **AK:** TK-01/AK3
- **Typ:** hraniční
- **Vrstva:** databáze, kód
- **Předpoklady:** heslo A z 11 emoji (22 jednotek UTF-16, 11 znaků) a heslo B z 12 emoji (24 jednotek, 12 znaků). Kód počítá `[...password].length` (`owner-set-password.mjs:18`, komentář `app_src/src/modules/auth/api.ts:43`); spec říká „délka v znacích“ a rozhodně ne v jednotkách (štítek `kód`).
- **Kroky:**
  1. Test zavolá `setOwnerPassword` s heslem A a přečte `owner.password_hash`.
  2. Test zavolá `setOwnerPassword` s heslem B a přečte `owner.password_hash`.
  3. Test vrátí původní heslo.
- **Očekávaný výsledek:** Heslo A (11 znaků) se nepřijme, hodnota je beze změny. Heslo B (12 znaků) se přijme.
- **Důkaz:** výjimka a hodnota `owner.password_hash` po každém volání; odkaz na kód

## TC-01-67: Heslo o délce 256 znaků se přijme

- **AK:** TK-01/AK4
- **Typ:** hraniční
- **Vrstva:** databáze, kód
- **Předpoklady:** heslo o přesně 256 znacích (náhodné, základní rovina).
- **Kroky:**
  1. Test zavolá `setOwnerPassword` s tímto heslem.
  2. Test přečte `owner.password_hash`.
  3. Test vrátí původní heslo.
- **Očekávaný výsledek:** Volání projde bez chyby a `owner.password_hash` se změnil na hodnotu ve tvaru z TC-01-61 (horní hranice 256, `owner-set-password.mjs:15, 19`; stejný limit `PASSWORD_MAX_LENGTH` v `app_src/src/modules/auth/contracts.ts:8`).
- **Důkaz:** dotaz do tabulky `owner` před a po; odkaz na kód

## TC-01-68: Heslo o délce 257 znaků se nepřijme

- **AK:** TK-01/AK4
- **Typ:** negativní
- **Vrstva:** databáze, kód
- **Předpoklady:** heslo o přesně 257 znacích; test si zapamatuje `owner.password_hash` a `owner.updated_at`.
- **Kroky:**
  1. Test zavolá `setOwnerPassword` s heslem o 257 znacích.
  2. Test přečte `owner.password_hash` a `owner.updated_at`.
- **Očekávaný výsledek:** Volání skončí chybou (zpráva o nejvýš 256 znacích); hodnoty v tabulce `owner` jsou beze změny.
- **Důkaz:** výjimka; dotaz do tabulky `owner` před a po; odkaz na kód `owner-set-password.mjs:17-22`

## TC-01-69: Cookie `__Host-session` po přihlášení má bezpečné příznaky

- **AK:** TK-01/AK13
- **Typ:** pozitivní
- **Vrstva:** API
- **Předpoklady:** přihlášení bez prohlížeče podle Společných zásad; vlastní adresa v `x-forwarded-for`; správné heslo z `ownerPassword`.
- **Kroky:**
  1. Test zachytí přihlášení v prohlížeči se špatným heslem (jen pro tvar požadavku).
  2. Test pošle kopii se správným heslem a vlastní adresou.
  3. Test přečte všechny hlavičky `Set-Cookie` odpovědi.
- **Očekávaný výsledek:** Odpověď má HTTP 200. Právě jedna hlavička `Set-Cookie` začíná `__Host-session=` s neprázdnou hodnotou a obsahuje příznaky `HttpOnly`, `Secure`, `SameSite=Lax` a `Path=/`; neobsahuje atribut `Domain`. Příznaky jsou v hlavičce vždy, ne jen v nastavení prohlížeče (AK13). Datum `Expires` je za 12 hodin od přihlášení (±1 minuta; štítek `kód`, `app_src/src/app/actions.ts:86`).
- **Důkaz:** hlavičky odpovědi (`Set-Cookie`, stav 200); v databázi nový řádek `sessions` s otiskem hodnoty cookie

## TC-01-70: Špatné heslo cookie nenastaví

- **AK:** TK-01/AK13
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-01-69, ale heslo je náhodný řetězec o 20 znacích; test si zapamatuje počet řádků `sessions`.
- **Kroky:**
  1. Test pošle kopii zachyceného přihlášení se špatným heslem.
  2. Test přečte hlavičky odpovědi a počet řádků `sessions`.
- **Očekávaný výsledek:** Odpověď má HTTP 200, tělo nese `LOGIN_FAILED`, žádná hlavička `Set-Cookie` s `__Host-session` a počet řádků `sessions` se nezměnil (cookie vzniká jen po úspěšném přihlášení, AK13).
- **Důkaz:** hlavičky a tělo odpovědi; dotaz do tabulky `sessions` před a po

## TC-01-71: V tabulce session je jen otisk cookie, hodnota cookie ne

- **AK:** TK-01/AK14
- **Typ:** pozitivní
- **Vrstva:** databáze, API
- **Předpoklady:** jako TC-01-69. Kód: otisk je SHA-256 zapsaný jako hex (`app_src/src/modules/auth/api.ts:35`, štítek `kód`); AK říká jen „otisk“.
- **Kroky:**
  1. Test se přihlásí kopií se správným heslem a z hlavičky `Set-Cookie` vezme hodnotu cookie `H`.
  2. Test spočítá SHA-256 hodnoty `H` (hex).
  3. Test vyhledá hodnotu `H` v textové podobě každého řádku každé tabulky schématu `public` (hledání podřetězce funkcí `strpos`, ne `like`, protože `_` v hodnotě je v `like` zástupný znak).
  4. Test vyhledá řádek `sessions` s otiskem z kroku 2.
- **Očekávaný výsledek:** Hodnota `H` se v žádné tabulce nenajde, ani ve sloupci `sessions.token_hash`. Existuje právě jeden řádek `sessions` s `token_hash` rovným otisku `H` a jeho hodnota je různá od `H`.
- **Důkaz:** dotaz přes všechny tabulky schématu `public` (počet výskytů `H` = 0) a dotaz do `sessions` podle otisku

## TC-01-72: Dvě přihlášení mají dva různé otisky a žádná hodnota cookie v databázi

- **AK:** TK-01/AK14
- **Typ:** hraniční
- **Vrstva:** databáze, API
- **Předpoklady:** jako TC-01-71.
- **Kroky:**
  1. Test se přihlásí dvakrát po sobě kopií se správným heslem (z jedné adresy) a vezme hodnoty cookie `H1` a `H2`.
  2. Test přečte řádky `sessions` s otisky `H1` a `H2`.
  3. Test hledá `H1` a `H2` v tabulkách schématu `public` jako v TC-01-71.
- **Očekávaný výsledek:** `H1` a `H2` jsou různé, v `sessions` jsou dva řádky s různými otisky, žádná z hodnot se v databázi nenajde (každé přihlášení má vlastní hodnotu).
- **Důkaz:** hodnoty z `Set-Cookie`; dotazy do `sessions` a přes tabulky `public`
