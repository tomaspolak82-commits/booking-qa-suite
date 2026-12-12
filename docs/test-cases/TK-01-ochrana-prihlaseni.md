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
- **Heslo majitelky.** Test ho bere z fixtury `ownerPassword` (sada ho pro každý běh nastaví znovu, `docs/decisions.md`, „Databáze bez uložených hesel“); žádné heslo není v souboru ani v datech. Hesla, která si test vyrobí, jsou náhodná. Změna hesla (`setOwnerPassword`) smaže všechny řádky `sessions` (`app_src/scripts/owner-set-password.mjs:46`) a přepíše `owner.updated_at` (řádek 43). Test, který heslo mění, proto (1) před první změnou ověří, že v `sessions` nejsou cizí řádky (žádný řádek, který nevytvořil sám); jinak je výsledek `BLOKOVÁNO: v sessions jsou cizí řádky` se seznamem (otisk zkrácený, `expires_at`), nic se nemaže; (2) před první změnou zachytí celý řádek `owner` přesně: `password_hash` a `updated_at` jako text přímo z PostgreSQL (`updated_at::text`, mikrosekundy a pásmo), ne přes JS `Date`; (3) po testu, i když spadl, obnoví řádek `owner` zpět příkazem SQL (`update owner set password_hash = <zachycený>, updated_at = <zachycený text>::timestamptz where id = 1`), ne dalším voláním `setOwnerPassword` (to by `updated_at` přepsalo a smazalo session). Sada tím dostane zpět stejné heslo `ownerPassword` i stejnou verzi hesla. Jediné místo v aplikaci, které zapisuje `password_hash`, je `setOwnerPassword` (`owner-set-password.mjs:42-43`; ověřeno vyhledáním v `app_src`, mimo `tests`).
- **Nastavení hesla „příkazem na serveru“.** Příkaz `npm run owner:set-password` je interaktivní (skryté zadání). Test volá jeho jádro `setOwnerPassword(pool, heslo)` z `app_src/scripts/owner-set-password.mjs:34-54`, které kontroluje délku (`passwordProblem`, řádky 17-22), počítá otisk a zapisuje ho do tabulky `owner`. Stejnou funkci používá i příprava sady (`scripts/lib/test-db.mjs:110-111`). Zadání hesla z klávesnice (`main`) test nepokrývá; v této části zůstává jen zadání hesla z klávesnice nezkoušené.
- **Vrstva u AK3 a AK4.** Story je označuje vrstvou `kód`. Hranice (11, 12, 256, 257 znaků) ověřují test casy TC-01-64 až TC-01-68 s vrstvou `databáze` voláním jádra `setOwnerPassword`. Že příkaz na serveru opravdu volá toto jádro a nemá vlastní cestu k zápisu, dokládá TC-01-73 s vrstvou `kód` (čtení kódu, neautomatizuje se). Zadavatel může automatizované hranice vypustit a nechat jen `kód`.
- **Pomocníci, které sada zatím nemá (jen pojmenování pro buildera).** Fixtura s přístupem k tabulkám `owner`, `sessions` a `login_attempts` (čtení, posun časů, úklid) a se spojením pro `setOwnerPassword`; pomocník, který vyrobí zachycené přihlášení v prohlížeči a pošle jeho kopii mimo prohlížeč (viz níže); page object přihlášení (formulář „Přihlášení“, pole „Heslo“, tlačítko „Přihlásit“, hláška s rolí `alert`).
- **Přihlášení bez prohlížeče.** Přihlášení je serverová akce Next.js: POST na `/sprava` s hlavičkou `next-action` a tělem `multipart/form-data` (Next.js, dokumentace přes Context7: akce putuje v hlavičce a těle POST na stránku, ne na zvláštní adresu). Test nechá jedno přihlášení se špatným heslem proběhnout v prohlížeči (vlastní adresa v `x-forwarded-for`, např. z rozsahu 203.0.113.0/24), zachytí požadavek (adresa, všechny hlavičky včetně `origin`, `next-action` a `content-type` s hranicí, tělo) a pošle jeho kopie mimo prohlížeč (fixtura `request`). Kopii test sestaví znovu: tělo `multipart/form-data` znovu složí s novou hranicí a hlavičku `content-type` i `content-length` nechá spočítat klientem (nekopíruje je). Vymění hodnotu pole s heslem (pole, jehož hodnota je heslo zadané při zachycení; jeho jméno určí builder z těla) a hlavičku `x-forwarded-for`. Hlavička `origin` musí přesně sedět s hostem požadavku včetně portu (např. `http://127.0.0.1:<port>`), jinak aplikace požadavek odmítne jako cizí (`app_src/src/app/request-guard.ts:8-18`, porovnává `new URL(origin).host` s hlavičkou `host` nebo `x-forwarded-host`). Adresu, kterou aplikace opravdu viděla, test potvrdí vlastním řádkem `login_attempts` této adresy (po každém odeslání o jeden víc; chybí-li, je to pád testu). Odpověď se vyhodnocuje bez následování přesměrování (`maxRedirects: 0`). Odpověď s kódem `FOREIGN_REQUEST` nebo `UNEXPECTED` a jiný stav než 200 je pád testu.
- **Zachycení vzorového požadavku zapíše vlastní pokus.** Přihlášení v prohlížeči při zachycení je neúspěšný pokus, který se počítá do limitu účtu. Test po zachycení ověří, že řádků adresy zachycení v `login_attempts` je právě jeden, s `succeeded = false`, a smaže ho (je jeho); řádky jiných adres nezkoumá. Teprve potom začíná měřená část.
- **Izolace tabulky pokusů.** Rozhodnutí hlavní relace (`docs/decisions.md`, 2026-12-12, zapíše hlavní relace; nahrazuje dřívější „prázdný výchozí stav“): do limitů se počítají jen řádky `succeeded = false` mladší než 15 minut (`app_src/src/modules/auth/db/repository.ts:19-24`), úspěšná přihlášení jiných testů limit neovlivní. Před prvním požadavkem (i zachycením) test ověří, že v `login_attempts` není žádný cizí řádek `succeeded = false` mladší než 15 minut (cizí = adresa, kterou test nepoužívá). Jinak je výsledek `BLOKOVÁNO: v login_attempts jsou cizí neúspěšné řádky v okně` se seznamem těchto řádků (adresa, stáří, stav); test nic nemaže a ostatní cizí řádky nechá být. Počty řádků v test casech platí jen pro řádky vlastních adres. Po testu, i když spadl, smaže jen řádky svých adres (adresa zachycení a adresy testu).
- **Každé odeslání se dokládá vlastní odpovědí.** Odpověď je HTTP 200 a nese kód výsledku; v prohlížeči test před kontrolou stránky počká na odpověď právě tohoto POST (`waitForResponse` spuštěný spolu s klikem), ne na starý `alert`.
- **Co je odpověď.** Odpověď každého odeslání je HTTP 200; jiný stav je pád testu, ne `BLOKOVÁNO`. Špatné heslo: tělo nese kód `LOGIN_FAILED` a bez `Set-Cookie`. Správné heslo: odpověď nese hlavičku `Set-Cookie` s `__Host-session` a hlavičku `x-action-redirect`, jejíž část před středníkem je `/sprava` (`app_src/src/app/actions.ts:81-88`; Next.js za cestu připojí typ přesměrování, např. `/sprava;push`, a ten test nekontroluje). Stav zůstává 200 i u správného hesla: požadavek s hlavičkou `next-action` je „fetch“ akce a Next.js přesměrování předává hlavičkou, ne stavem 303 (nainstalovaný Next.js 16.4.5, `app_src/node_modules/next/dist/server/app-render/action-handler.js`, větev `isFetchAction`). Přesný tvar těla určuje Next.js a z kódu aplikace se nedá přečíst; test ho ověří na prvním zachyceném odeslání. Pořadí vyhodnocení: nejdřív kód `FOREIGN_REQUEST` nebo `UNEXPECTED` v těle je pád testu; teprve když tělo nenese žádný známý kód (tvar nejde přečíst), je výsledek `BLOKOVÁNO: tvar odpovědi serverové akce`, ne zelený test. `Set-Cookie` se čte ze syrových hlaviček (`headersArray()`), ne z úložiště cookie klienta (cookie je `Secure` a sada běží přes `http://127.0.0.1`).
- **Limity při přihlašování.** Každé přihlášení zapíše řádek do `login_attempts` (adresa je první položka `x-forwarded-for`, `request-guard.ts:22-25`). Test neposílá z jedné adresy víc než 4 neúspěšné pokusy (limity samy jsou v druhé dávce).
- **Úklid.** Řádky `sessions`, které test vytvořil, smaže podle otisku své cookie (otisk spočítá z hodnoty cookie); řádek `owner` obnoví podle bodu „Heslo majitelky“.

## TC-01-61: Heslo je v databázi jen jako otisk scrypt se solí a s parametry podle OWASP

- **AK:** TK-01/AK1
- **Typ:** pozitivní
- **Vrstva:** databáze
- **Předpoklady:** náhodné heslo o 20 znacích (`Nové`, test ho zná); původní řádek `owner` zachycen a `sessions` ověřena podle Společných zásad.
- **Kroky:**
  1. Test nastaví heslo `Nové` jádrem příkazu `setOwnerPassword`.
  2. Test přečte sloupec `owner.password_hash` (řádek `id = 1`).
  3. Test rozloží hodnotu podle `$` na části a z řetězce přečte `N`, `r`, `p`, sůl a otisk (base64 dekóduje na bajty).
  4. Test nezávisle spočítá `crypto.scrypt` z hesla `Nové`, dekódované soli a parametrů z řetězce, s délkou klíče rovnou délce dekódovaného otisku a s `maxmem` 192 MiB (výchozích 32 MiB na `N = 131072, r = 8` nestačí, Node vyhodí `memory limit exceeded`; stejně `app_src/src/modules/auth/api.ts:17-18`), a porovná výsledek s otiskem po bajtech.
  5. Test z hesla `Nové` spočítá jednoduché otisky (SHA-256, SHA-1, MD5; hex i base64) a porovná je s celou hodnotou i s otiskem.
  6. Test obnoví řádek `owner` podle Společných zásad.
- **Očekávaný výsledek:** Hodnota má tvar `scrypt$N$r$p$sůl$otisk` (šest částí). Parametry nejsou slabší než minimum OWASP: `N` ≥ 131072 (2^17), `r` ≥ 8, `p` ≥ 1 (AK1 žádá „minimum OWASP“; silnější parametry AK splňují; minimum podle komentáře v `app_src/src/modules/auth/api.ts:17`, samotné znění OWASP zde neověřeno). Přesné hodnoty 131072 / 8 / 1 má kód (štítek `kód`: `owner-set-password.mjs:12`) a ty se jen zapíší do výsledku, test na nich nelpí. Sůl má 16 bajtů a otisk 32 bajtů (štítek `kód`: `app_src/scripts/owner-set-password.mjs:25, 27`; AK žádá jen sůl a minimum parametrů). Nezávisle spočítaný scrypt se rovná uloženému otisku bajt po bajtu (tedy sloupec obsahuje otisk tohoto hesla, ne něco jiného). Hodnota není shodná s žádným jednoduchým otiskem ani heslem `Nové`.
- **Důkaz:** hodnota ve sloupci `owner.password_hash` (dotaz přes fixturu `db`) a výsledek nezávislého výpočtu scrypt v testu

## TC-01-62: Heslo s diakritikou, emoji a znakem `$` se uloží ve stejném tvaru

- **AK:** TK-01/AK1
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** heslo o 14 znacích typu „Příliš$žluťoučký😀“ (diakritika, `$` jako oddělovač uložené hodnoty, znak mimo základní rovinu Unicode), složené testem s náhodnou částí.
- **Kroky:**
  1. Test nastaví toto heslo jádrem příkazu.
  2. Test přečte `owner.password_hash` a rozloží ho podle `$`.
  3. Test nezávisle spočítá `crypto.scrypt` (heslo jako řetězec UTF-8, sůl a parametry z řetězce, `maxmem` 192 MiB jako v TC-01-61) a porovná po bajtech s otiskem.
  4. Test obnoví řádek `owner` podle Společných zásad.
- **Očekávaný výsledek:** Hodnota má přesně šest částí podle `$` (znak `$` z hesla se do hodnoty nedostal), parametry nejsou slabší než v TC-01-61, nezávisle spočítaný scrypt se rovná uloženému otisku bajt po bajtu. Celé heslo se v hodnotě nevyskytuje ani jako text, ani jako hex či base64 jeho UTF-8 podoby. (Náhodná shoda krátkého úseku base64 s částí hesla test nezkoumá a nevadí.)
- **Důkaz:** hodnota ve sloupci `owner.password_hash` a výsledek nezávislého výpočtu scrypt

## TC-01-63: Stejné heslo nastavené dvakrát dá dva různé otisky

- **AK:** TK-01/AK2
- **Typ:** pozitivní
- **Vrstva:** databáze
- **Předpoklady:** náhodné heslo o 20 znacích.
- **Kroky:**
  1. Test nastaví heslo jádrem příkazu a přečte `owner.password_hash` (hodnota 1).
  2. Test nastaví stejné heslo znovu a přečte `owner.password_hash` (hodnota 2).
  3. Test rozloží obě hodnoty podle `$`.
  4. Test obnoví řádek `owner` podle Společných zásad.
- **Očekávaný výsledek:** Hodnota 1 a hodnota 2 jsou různé. Liší se sůl (pátá část) i otisk (šestá část); parametry jsou stejné.
- **Důkaz:** obě hodnoty ve sloupci `owner.password_hash` přečtené po sobě

## TC-01-64: Heslo o délce 11 znaků se nepřijme

- **AK:** TK-01/AK3
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** heslo o 11 znacích (náhodné, jen znaky základní roviny); řádek `owner` zachycen a `sessions` ověřena prázdná podle Společných zásad; test si zapamatuje `owner.password_hash` a `owner.updated_at` a vloží vlastní řádek `sessions` (vlastní otisk, platnost v budoucnu, povinný sloupec `password_set_at` = zachycená hodnota `owner.updated_at`, `app_src/src/modules/auth/db/schema.ts:23`), aby poznal, že se nic nesmazalo. Kód: `passwordProblem` odmítne méně než 12 znaků (`app_src/scripts/owner-set-password.mjs:14, 17-22`), kontrola je i uvnitř `setOwnerPassword` (řádek 35).
- **Kroky:**
  1. Test zavolá `setOwnerPassword` s heslem o 11 znacích.
  2. Test přečte `owner.password_hash`, `owner.updated_at` a řádek své session.
- **Očekávaný výsledek:** Volání skončí chybou (zpráva o aspoň 12 znacích; znění zprávy AK nepředepisuje, je to štítek `kód`: `owner-set-password.mjs:19`, a test z ní kontroluje jen číslo 12). Hodnota `owner.password_hash` i `owner.updated_at` je beze změny, řádek session existuje (nic se nezměnilo, ani přihlášení se nezrušila).
- **Důkaz:** výjimka z volání; dotaz do tabulek `owner` a `sessions` před a po. Po testu test smaže svůj řádek `sessions` a obnoví řádek `owner` (Společné zásady).

## TC-01-65: Heslo o délce 12 znaků se přijme

- **AK:** TK-01/AK3
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** heslo o přesně 12 znacích (náhodné, základní rovina); řádek `owner` zachycen a `sessions` ověřena podle Společných zásad.
- **Kroky:**
  1. Test zavolá `setOwnerPassword` s heslem o 12 znacích.
  2. Test přečte `owner.password_hash` a `owner.updated_at`.
  3. Test obnoví řádek `owner` podle Společných zásad.
- **Očekávaný výsledek:** Volání projde bez chyby. `owner.password_hash` je jiné než před voláním a má tvar z TC-01-61.
- **Důkaz:** dotaz do tabulky `owner` před a po

## TC-01-66: Délka hesla se počítá ve znacích, ne v jednotkách UTF-16

- **AK:** TK-01/AK3
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** řádek `owner` zachycen a `sessions` ověřena podle Společných zásad; heslo A z 11 emoji (22 jednotek UTF-16, 11 znaků) a heslo B z 12 emoji (24 jednotek, 12 znaků). Kód počítá `[...password].length` (`owner-set-password.mjs:18`, komentář `app_src/src/modules/auth/api.ts:43`); spec říká „délka v znacích“ a rozhodně ne v jednotkách (štítek `kód`).
- **Kroky:**
  1. Test zavolá `setOwnerPassword` s heslem A a přečte `owner.password_hash`.
  2. Test zavolá `setOwnerPassword` s heslem B a přečte `owner.password_hash`.
  3. Test obnoví řádek `owner` podle Společných zásad.
- **Očekávaný výsledek:** Heslo A (11 znaků) se nepřijme, hodnota je beze změny. Heslo B (12 znaků) se přijme.
- **Důkaz:** výjimka a hodnota `owner.password_hash` po každém volání

## TC-01-67: Heslo o délce 256 znaků se přijme

- **AK:** TK-01/AK4
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** heslo o přesně 256 znacích (náhodné, základní rovina); řádek `owner` zachycen a `sessions` ověřena podle Společných zásad.
- **Kroky:**
  1. Test zavolá `setOwnerPassword` s tímto heslem.
  2. Test přečte `owner.password_hash`.
  3. Test nezávisle spočítá `crypto.scrypt` z celého 256znakového hesla (sůl a parametry z řetězce, `maxmem` 192 MiB) a porovná po bajtech s otiskem.
  4. Test obnoví řádek `owner` podle Společných zásad.
- **Očekávaný výsledek:** Volání projde bez chyby a `owner.password_hash` se změnil na hodnotu ve tvaru z TC-01-61 (horní hranice 256, `owner-set-password.mjs:15, 19`; stejný limit `PASSWORD_MAX_LENGTH` v `app_src/src/modules/auth/contracts.ts:8`). Nezávisle spočítaný otisk se rovná uloženému, takže se uložilo celé heslo, ne zkrácené.
- **Důkaz:** dotaz do tabulky `owner` před a po; výsledek nezávislého výpočtu scrypt

## TC-01-68: Heslo o délce 257 znaků se nepřijme

- **AK:** TK-01/AK4
- **Typ:** negativní
- **Vrstva:** databáze
- **Předpoklady:** heslo o přesně 257 znacích; řádek `owner` zachycen a `sessions` ověřena podle Společných zásad; test si zapamatuje `owner.password_hash` a `owner.updated_at`.
- **Kroky:**
  1. Test zavolá `setOwnerPassword` s heslem o 257 znacích.
  2. Test přečte `owner.password_hash` a `owner.updated_at`.
- **Očekávaný výsledek:** Volání skončí chybou (zpráva o nejvýš 256 znacích; znění AK nepředepisuje, štítek `kód`: `owner-set-password.mjs:20`, test z ní kontroluje jen číslo 256); hodnoty v tabulce `owner` jsou beze změny.
- **Důkaz:** výjimka; dotaz do tabulky `owner` před a po

## TC-01-69: Cookie `__Host-session` po přihlášení má bezpečné příznaky

- **AK:** TK-01/AK13
- **Typ:** pozitivní
- **Vrstva:** API
- **Předpoklady:** přihlášení bez prohlížeče podle Společných zásad; vlastní adresa v `x-forwarded-for`; správné heslo z `ownerPassword`.
- **Kroky:**
  1. Test zachytí přihlášení v prohlížeči se špatným heslem (jen pro tvar požadavku).
  2. Test pošle kopii se správným heslem a vlastní adresou.
  3. Test přečte všechny hlavičky `Set-Cookie` odpovědi (syrové, `headersArray()`) a každou, která začíná `__Host-session=`, rozebere: části oddělené `;`, ořezané; první část je `jméno=hodnota`, ostatní jsou atributy (jméno atributu bez ohledu na velikost písmen, případná hodnota za `=`).
- **Očekávaný výsledek:** Odpověď má HTTP 200. Je právě jedna hlavička `Set-Cookie` pro `__Host-session` s neprázdnou hodnotou. Rozbor ukazuje atributy porovnané celé, ne jako podřetězec: `HttpOnly` je přítomen jako samostatný atribut, `Secure` také, `SameSite` má hodnotu `Lax` bez ohledu na velikost písmen (hodnota atributu je podle RFC 6265bis nerozlišující velikost; aplikace předává `"lax"`, `actions.ts:84`, a serializátor cookies v Next.js ji zapíše beze změny, takže `SameSite=lax` AK13 splňuje) a `Path` má hodnotu přesně `/` (hodnota jako `/sprava` neprojde); atribut `Domain` chybí (AK13). Příznaky jsou v hlavičce vždy, ne jen v nastavení prohlížeče. Doplněk, který není z AK13, ale z kódu (štítek `kód`: `app_src/src/modules/auth/db/repository.ts:7` a `app_src/src/app/actions.ts:86`): atribut `Expires` je za 12 hodin od přihlášení (±1 minuta, podle hodin databáze).
- **Důkaz:** rozbor hlaviček odpovědi (`Set-Cookie`, stav 200); v databázi nový řádek `sessions` s otiskem hodnoty cookie (smaže se po testu), v `login_attempts` jeden řádek adresy testu s `succeeded = true`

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

## TC-01-74: Horní hranice délky se počítá ve znacích, ne v jednotkách UTF-16

- **AK:** TK-01/AK4
- **Typ:** hraniční
- **Vrstva:** databáze
- **Předpoklady:** řádek `owner` zachycen a `sessions` ověřena podle Společných zásad; heslo C z 256 znaků mimo základní rovinu Unicode (např. 256× „😀“: 256 znaků, 512 jednotek UTF-16) a heslo D z 257 takových znaků (257 znaků, 514 jednotek). Kód počítá `[...password].length` (`owner-set-password.mjs:18`); AK4 říká „256 znaků“ (štítek `kód` u způsobu počítání, jako v TC-01-66).
- **Kroky:**
  1. Test zavolá `setOwnerPassword` s heslem C a přečte `owner.password_hash`.
  2. Test nezávisle spočítá `crypto.scrypt` z hesla C (sůl a parametry z řetězce, `maxmem` 192 MiB) a porovná po bajtech s otiskem.
  3. Test si zapamatuje `owner.password_hash` a zavolá `setOwnerPassword` s heslem D.
  4. Test přečte `owner.password_hash`.
  5. Test obnoví řádek `owner` podle Společných zásad.
- **Očekávaný výsledek:** Heslo C (256 znaků) se přijme a nezávisle spočítaný otisk se rovná uloženému. Heslo D (257 znaků) se nepřijme (chyba o nejvýš 256 znacích) a hodnota je beze změny. Implementace, která by počítala jednotky UTF-16 (`password.length`), by odmítla už heslo C.
- **Důkaz:** výjimka z druhého volání; hodnota `owner.password_hash` po každém volání; výsledek nezávislého výpočtu scrypt

## TC-01-73: Příkaz na serveru nastavuje heslo jen přes jádro, které hlídá délku

- **AK:** TK-01/AK3, TK-01/AK4
- **Typ:** pozitivní
- **Vrstva:** kód
- **Předpoklady:** čtení `app_src/scripts/owner-set-password.mjs`; neautomatizuje se, vede se zvlášť. Doplňuje TC-01-64 až TC-01-68, které hranice zkouší na jádru `setOwnerPassword`.
- **Kroky:**
  1. Čtenář otevře `owner-set-password.mjs` a najde funkci `main` (řádky 71-101): načte heslo (řádek 84), zavolá `passwordProblem` (řádek 85) a po shodě opakovaného zadání zavolá `setOwnerPassword(pool, password)` (řádek 96).
  2. Čtenář ověří, že `setOwnerPassword` (řádky 34-54) sama volá `passwordProblem` (řádek 35) a chybu vyhodí dřív, než se spočítá otisk nebo otevře transakce.
  3. Čtenář ověří, že `passwordProblem` (řádky 17-22) odmítá méně než 12 a víc než 256 znaků počítaných v bodech Unicode (`[...password].length`) a že konstanty jsou `MIN_LENGTH = 12`, `MAX_LENGTH = 256` (řádky 14-15).
  4. Čtenář vyhledá v `app_src` (mimo `tests`) jiný zápis do sloupce `password_hash`.
- **Očekávaný výsledek:** Příkaz zapisuje heslo jen voláním `setOwnerPassword`, která hlídá délku 12 až 256 znaků (AK3, AK4). Jiný zápis do `owner.password_hash` v aplikaci není (jediný zápis jsou řádky 42-43).
- **Důkaz:** odkaz na řádky 14-15, 17-22, 34-36, 84-96 v `owner-set-password.mjs`; výsledek vyhledání `password_hash` v `app_src`
