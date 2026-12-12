# Test casy: Ochrana přihlášení majitelky: limit pokusů

Story: TK-01

## Rozsah

- TK-01/AK5
- TK-01/AK6
- TK-01/AK7
- TK-01/AK8
- TK-01/AK9
- TK-01/AK10
- TK-01/AK11
- TK-01/AK12

## Odloženo

- TK-01/AK1: uložení hesla je v dávce `docs/test-cases/TK-01-ochrana-prihlaseni.md`
- TK-01/AK2: v dávce `docs/test-cases/TK-01-ochrana-prihlaseni.md`
- TK-01/AK3: v dávce `docs/test-cases/TK-01-ochrana-prihlaseni.md`
- TK-01/AK4: v dávce `docs/test-cases/TK-01-ochrana-prihlaseni.md`
- TK-01/AK13: cookie je v dávce `docs/test-cases/TK-01-ochrana-prihlaseni.md`
- TK-01/AK14: v dávce `docs/test-cases/TK-01-ochrana-prihlaseni.md`

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

- **Čísla test casů.** TK-01 používá čísla od 61 (tato druhá dávka od 81), protože TK nemá vlastní předponu a číslo 01 sdílí s US-01; stejně jako TK-04.
- **Jak aplikace počítá (kód, na čem stojí hranice).** Každé přihlášení nejdřív zapíše řádek do `login_attempts` (`succeeded = false`) a smaže řádky starší než 15 minut všech adres (`app_src/src/modules/auth/db/repository.ts:11-16`). Potom spočítá neúspěšné řádky mladší než 15 minut: z adresy a na celém účtu; započítává i právě zapsaný řádek (`repository.ts:18-27`). Zamčeno je při víc než 5 z adresy nebo víc než 20 celkem (`app_src/src/modules/auth/domain/login-limit.ts:3-8`). Zamčený pokus končí kódem `LOGIN_LOCKED` a heslo se nekontroluje; jeho řádek zůstává `succeeded = false` (proto se počítá, AK7). Řádek se přepíše na `succeeded = true` jen po úspěšném přihlášení (`api.ts:38-52`). Okno i čas řádku řídí hodiny databáze (`now()`), ne hodiny serveru; test proto posouvá `attempted_at` v databázi (`docs/decisions.md`, „Řízení času aplikace“, bod 3) a `serverClock` nepoužívá. Hranice 15 minut: řádek se počítá, dokud `attempted_at > now() - 15 minut`; řádek přesně 15 minut starý se už nepočítá, ale ještě se nesmazal (maže se `attempted_at < now() - 15 minut`, `repository.ts:6, 13, 20`). Test proto používá věk 14 minut 50 sekund (v okně) a 15 minut 10 sekund (mimo okno), ne přesně 15. Vzorek se nastaví databázovým `now()` v okamžiku vložení nebo posunu (`attempted_at = now() - interval '14 minutes 50 seconds'`). Test dokládá, že vzorek během rozhodování nepřešel hranici: těsně před odesláním a těsně po přijetí odpovědi přečte `now()` z databáze; u řádků „v okně“ musí platit, že po odpovědi je řádek mladší než 15 minut, u řádků „mimo okno“ že před odesláním už starší než 15 minut byl. Když to neplatí (prostředí je příliš pomalé), je výsledek `BLOKOVÁNO: vzorek přešel hranici okna`, ne zelený ani červený test. Ostatní seedy (mladé 1 minutu) tuto kontrolu nepotřebují.
- **Adresa.** Adresa klienta je první položka hlavičky `x-forwarded-for` (`app_src/src/app/request-guard.ts:22-25`; Next.js čte hlavičku funkcí `headers()`, Context7). Každý test používá jedinečné adresy z rozsahu pro dokumentaci (203.0.113.0/24, 198.51.100.0/24), každou jen pro jednu úlohu; hlavičku bez adresy sada netestuje (`docs/decisions.md`, Technické otázky ze story).
- **Izolace tabulky pokusů.** Limit účtu 20 počítá neúspěchy všech adres napříč testy. Rozhodnutí hlavní relace (`docs/decisions.md`, 2026-12-12, zapíše hlavní relace; nahrazuje dřívější „prázdný výchozí stav“): do limitů se počítají jen řádky `succeeded = false` mladší než okno 15 minut (`repository.ts:19-24`), úspěšná přihlášení jiných testů limit neovlivní. „Čistá tabulka“ v Předpokladech proto znamená: test před prvním požadavkem (včetně zachycení vzorového požadavku) ověří, že v `login_attempts` není žádný cizí řádek `succeeded = false` mladší než 15 minut (cizí = adresa, kterou test nepoužívá). Jinak je výsledek `BLOKOVÁNO: v login_attempts jsou cizí neúspěšné řádky v okně` se seznamem těchto řádků (adresa, stáří, stav); test nic nemaže. Ostatní cizí řádky (úspěšné, nebo starší než okno, které aplikace sama maže) nechá být. Všechny počty řádků „celkem“ a „žádný jiný“ v test casech platí jen pro řádky vlastních adres (podle `client_key`), ne pro celou tabulku; neúspěšné řádky celkem v okně jsou tedy vlastní řádky testu, protože cizí tam nejsou. Po testu, i když spadl nebo byl přerušen, smaže jen řádky svých adres (adresa zachycení a všechny adresy testu, i seedované). Sada běží s jedním workerem (`playwright.config.ts:23`, podle `docs/decisions.md`), takže se testy nepřekrývají. Seed „předchozích neúspěchů“ jsou řádky vložené přímo do databáze (`succeeded = false`, `attempted_at = now() - 1 minuta`, pokud test case neříká jinak); zbytek jsou skutečné pokusy přes aplikaci. Řádky `sessions`, které test vytvořil, smaže podle otisku své cookie; cizí řádky v `sessions` nemaže.
- **Zachycení vzorového požadavku zapíše vlastní pokus.** Přihlášení v prohlížeči při zachycení je neúspěšný pokus, který se počítá do limitu účtu. Hned po zachycení test ověří, že řádků adresy zachycení v `login_attempts` je právě jeden, s `succeeded = false`, a smaže ho (je jeho); cizí řádky ostatních adres nezkoumá nad rámec „Izolace tabulky pokusů“. Před měřenou sérií (před prvním pokusem, který se počítá) test ještě ověří přesný počet a rozložení připravených pokusů (počet řádků vlastních adres celkem, podle adresy a stavu) proti tomu, co test case v Předpokladech uvádí; nesedí-li, je to pád testu „příprava pokusů nesouhlasí“, ne `BLOKOVÁNO`: výchozí stav (žádný cizí neúspěšný řádek v okně) už byl ověřen, seed vložil test sám a sada běží s jedním workerem, takže příčinou je chyba přípravy nebo nečekaný zápis aplikace.
- **Přihlášení bez prohlížeče.** Přihlášení je serverová akce Next.js: POST na `/sprava` s hlavičkou `next-action` a tělem `multipart/form-data`. Test nechá jedno přihlášení se špatným heslem proběhnout v prohlížeči z vlastní adresy zachycení, zachytí požadavek (adresa, všechny hlavičky včetně `origin`, `next-action`, `content-type` s hranicí, tělo) a pošle jeho kopie mimo prohlížeč (fixtura `request`). Kopii test sestaví znovu: tělo `multipart/form-data` složí s novou hranicí a hlavičky `content-type` i `content-length` nechá spočítat klientem (nekopíruje je). Vymění hodnotu pole s heslem (pole, jehož hodnota je heslo zadané při zachycení; jméno určí builder z těla) a hlavičku `x-forwarded-for`. Hlavička `origin` musí přesně sedět s hostem požadavku včetně portu (např. `http://127.0.0.1:<port>`), jinak aplikace požadavek odmítne jako cizí (`request-guard.ts:8-18`: `new URL(origin).host` proti `x-forwarded-host` nebo `host`). Adresu, kterou aplikace opravdu viděla, test potvrdí vlastním řádkem `login_attempts` této adresy (po každém odeslání o jeden víc; chybí-li, je to pád testu). Odpověď se vyhodnocuje bez následování přesměrování (`maxRedirects: 0`).
- **Co je odpověď.** Každé odeslání se dokládá vlastní odpovědí serveru. Odpověď je HTTP 200; jiný stav je pád testu, ne `BLOKOVÁNO`. Odpověď s kódem `FOREIGN_REQUEST` nebo `UNEXPECTED` je také pád testu. Tři druhy výsledku: (1) špatné heslo: tělo nese `LOGIN_FAILED`, bez `Set-Cookie`; (2) zamčeno: tělo nese `LOGIN_LOCKED`, bez `Set-Cookie`; (3) přihlášení: hlavička `Set-Cookie` s `__Host-session` a hlavička `x-action-redirect`, jejíž část před středníkem je `/sprava` (`app_src/src/app/actions.ts:80-88`; Next.js za cestu připojí typ přesměrování, např. `/sprava;push`, ten test nekontroluje). Stav je i u přihlášení 200: požadavek s hlavičkou `next-action` je „fetch“ akce a Next.js přesměrování předává hlavičkou, ne stavem 303 (Next.js 16.4.5, `app_src/node_modules/next/dist/server/app-render/action-handler.js`, větev `isFetchAction`). Přesný tvar těla určuje Next.js a z kódu aplikace se nedá přečíst; test ho ověří na zachyceném odeslání. Pořadí vyhodnocení: nejdřív kód `FOREIGN_REQUEST` nebo `UNEXPECTED` je pád testu; teprve když tělo nenese žádný známý kód (špatné heslo nenese `"code":"LOGIN_FAILED"`, tvar nejde přečíst), je výsledek `BLOKOVÁNO: tvar odpovědi serverové akce`. `Set-Cookie` se čte ze syrových hlaviček (`headersArray()`).
- **Hlášky v prohlížeči (kód).** `LOGIN_FAILED` = „Nesprávné heslo.“, `LOGIN_LOCKED` = „Příliš mnoho pokusů. Zkuste to prosím znovu za 15 minut.“ (`app_src/src/texts/cs.ts:447-448`; spec znění nepředepisuje). Zobrazují se v prvku s rolí `alert` (`app_src/src/app/sprava/login-form.tsx:16`).
- **Heslo majitelky.** Správné heslo je fixtura `ownerPassword`; špatné je jedinečný náhodný řetězec o 20 znacích. Hesla nejsou v souborech. Test heslo nemění.
- **Souběh a jak se vynutí.** `Promise.all` samo neprokáže, že se požadavky na serveru překrývají (stejné upozornění je v `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md`). Test překryv vynutí, jen jiným zámkem než TK-04. Aplikace při každém přihlášení nejdřív maže a vkládá do `login_attempts` (`repository.ts:11-15`; `delete` i `insert` berou na tabulce zámek `ROW EXCLUSIVE`, dokumentace PostgreSQL, Explicit Locking, Context7: `ROW EXCLUSIVE` je v konfliktu se `SHARE`, `SHARE ROW EXCLUSIVE`, `EXCLUSIVE` a `ACCESS EXCLUSIVE`; `delete` ho bere i když nesmaže žádný řádek). Test proto na spojení vlastníka otevře transakci a příkazem `lock table login_attempts in share row exclusive mode` zámek získá (čtení tabulky `select` blokováno není). Pak odešle všech deset kopií (požadavky se spustí bez čekání na jejich odpověď a pole spuštěných slibů se hned předá do `Promise.allSettled`, který se await-uje až po uvolnění zámku; `Promise.all` se nepoužije, aby případné odmítnutí neskončilo neošetřeným odmítnutím slibu) a zámek drží, dokud se v `pg_locks` neobjeví aspoň 2 neudělené žádosti o zámek `RowExclusiveLock` na relaci `login_attempts` (`locktype = 'relation'`, `relation = 'login_attempts'::regclass`, `granted = false`; čeká se přes `expect.poll`, ne pevný čas). Dvě, protože pool aplikace má jen dvě spojení (`app_src/src/db/client.ts:25`): víc čekajících žádostí než dvě nevznikne, ostatní požadavky čekají na volné spojení. Teprve pak test transakci zruší a zámek se uvolní. Žádný požadavek nesmí být zodpovězen před uvolněním zámku (jinak je to pád testu). Kdyby se do fronty na zámku nezařadily aspoň 2 žádosti do limitu čekání 5 s (pod `connectionTimeoutMillis: 10_000` poolu aplikace, `client.ts:25-26`; zámek se drží jen do prvního důkazu), je to pád testu se zprávou „aplikace při přihlášení nesáhla na login_attempts“, ne `BLOKOVÁNO`: zámek drží test sám, takže příčina je v aplikaci. Úklid v `finally`: (1) zrušit transakci a ukončit spojení se zámkem, (2) nechat doběhnout všechny kopie (`Promise.allSettled`), i když jedna spadla, (3) teprve potom smazat řádky svých adres. Jinak by pozdní kopie zapsala řádek až po úklidu.
- **Co souběh dokazuje a co ne.** Protože záznam pokusu vzniká před spočítáním (`repository.ts:9-16`) a zůstává neúspěšný až do úspěchu, platí pro jakékoli proložení: kdo projde kontrolou limitu, vidí při spočítání nejvýš limit, takže projde nejvýš tolik pokusů, kolik limit dovolí. Test proto neověřuje pořadí, jen počty odpovědí. Počet skutečných ověření hesla dokládá počet odpovědí `LOGIN_FAILED`; ostatní jsou `LOGIN_LOCKED`. Test nerozliší regresi „aplikace heslo ověří (vynaloží scrypt), ale vrátí `LOGIN_LOCKED`“: sada nemá instrumentaci, která by počet ověření hesla v aplikaci zaznamenala. Dokládá jen odpověď, kterou klient vidí.
- **Pomocníci, které sada zatím nemá (jen pojmenování pro buildera).** Fixtura s přístupem k `login_attempts` (vložení řádků s adresou, věkem a stavem, posun `attempted_at`, počty podle adresy, smazání všeho), `sessions` (počet, hledání podle otisku) a k odeslání zachyceného přihlášení z jiné adresy s jiným heslem; page object přihlášení (formulář „Přihlášení“, pole „Heslo“, tlačítko „Přihlásit“, hláška s rolí `alert`, rozpoznání správy podle navigace „Správa“ a tlačítka „Odhlásit“, jako v `docs/test-cases/US-08-prihlaseni-majitelky.md`).

## TC-01-81: Šestý pokus ze stejné adresy se správným heslem se po pěti neúspěších odmítne

- **AK:** TK-01/AK5
- **Typ:** pozitivní
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka `login_attempts`; adresa A; zachycené přihlášení; počet řádků `sessions` zapamatován.
- **Kroky:**
  1. Test pošle z adresy A pět kopií se špatným heslem, každou po odpovědi předchozí.
  2. Test pošle šestou kopii se správným heslem z adresy A.
  3. Test přečte řádky `login_attempts` adresy A a počet řádků `sessions`.
- **Očekávaný výsledek:** Pět odpovědí je „špatné heslo“ (stav 200, `LOGIN_FAILED`). Šestá je „zamčeno“ (stav 200, `LOGIN_LOCKED`, bez `Set-Cookie`). Přihlášení se odmítlo a žádná session nevznikla (AK5).
- **Důkaz:** pět těl odpovědí s `LOGIN_FAILED`, šesté s `LOGIN_LOCKED`; databáze: počet `sessions` beze změny, adresa A má 6 řádků `login_attempts`, všechny `succeeded = false`

## TC-01-82: Zamčená adresa v prohlížeči ukáže hlášku a správu nepustí

- **AK:** TK-01/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** čistá tabulka `login_attempts`; kontext prohlížeče s hlavičkou `x-forwarded-for` adresy A; počet řádků `sessions` zapamatován.
- **Kroky:**
  1. Majitelka otevře `/sprava`.
  2. Pětkrát po sobě: majitelka zadá špatné heslo a klikne na „Přihlásit“; test klik spojí s čekáním na odpověď právě tohoto POST (`waitForResponse`), ověří stav 200 a v těle kód `LOGIN_FAILED`, a až potom kontroluje hlášku s rolí `alert` (pokus 2 až 5 nejdřív počká na novou odpověď, starý `alert` nový pokus nedokládá).
  3. Majitelka zadá správné heslo a klikne na „Přihlásit“; test opět počká na odpověď tohoto POST, ověří stav 200, v těle kód `LOGIN_LOCKED` a že odpověď nenese `Set-Cookie`.
  4. Test ověří hlášku s rolí `alert` a stav stránky.
  5. Test z kontextu prohlížeče přečte cookie.
- **Očekávaný výsledek:** Po pěti neúspěších je u každého hláška „Nesprávné heslo.“. Šestý pokus se správným heslem ukáže hlášku „Příliš mnoho pokusů. Zkuste to prosím znovu za 15 minut.“ Dál je vidět formulář „Přihlášení“, není navigace „Správa“ ani tlačítko „Odhlásit“, cookie `__Host-session` v prohlížeči není.
- **Důkaz:** odpovědi šesti POST (stav 200, kódy `LOGIN_FAILED` ×5 a `LOGIN_LOCKED`, bez `Set-Cookie` u posledního); stav stránky a text hlášky; databáze: počet `sessions` beze změny, adresa A má 6 řádků `login_attempts`, všechny `succeeded = false`

## TC-01-83: Zámek platí jen pro adresu, která překročila limit

- **AK:** TK-01/AK5
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresy A a B; test vloží do `login_attempts` 5 neúspěšných řádků adresy A (seed).
- **Kroky:**
  1. Test pošle z adresy A kopii se správným heslem.
  2. Test pošle z adresy B kopii se správným heslem.
  3. Test přečte řádky `login_attempts` obou adres a řádek `sessions` podle otisku cookie z kroku 2.
- **Očekávaný výsledek:** Z adresy A: „zamčeno“, bez cookie. Z adresy B: přihlášení se povede (cookie `__Host-session`), protože limit 5 se počítá na jednu adresu (AK5, „z jedné IP adresy“); limit účtu 20 se nepřekročil (v tabulce je 6 neúspěšných řádků).
- **Důkaz:** odpověď A (`LOGIN_LOCKED`), odpověď B (`Set-Cookie`, `x-action-redirect`); databáze: adresa A má 6 neúspěšných řádků, adresa B jeden řádek `succeeded = true`, existuje řádek `sessions` s otiskem cookie z B

## TC-01-84: Pátý pokus se správným heslem po čtyřech neúspěších projde

- **AK:** TK-01/AK6
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresa A; zachycené přihlášení.
- **Kroky:**
  1. Test pošle z adresy A čtyři kopie se špatným heslem, každou po odpovědi předchozí.
  2. Test pošle pátou kopii se správným heslem z adresy A.
  3. Test přečte řádky `login_attempts` adresy A a hledá řádek `sessions` podle otisku cookie.
- **Očekávaný výsledek:** Čtyři odpovědi „špatné heslo“, pátá je přihlášení (stav 200, `Set-Cookie`, `x-action-redirect` na `/sprava`); přihlášení se povedlo (AK6).
- **Důkaz:** odpovědi; databáze: adresa A má 4 řádky `succeeded = false` a 1 řádek `succeeded = true`, existuje řádek `sessions` s otiskem cookie

## TC-01-85: Úspěšné přihlášení předchozí neúspěchy nesmaže

- **AK:** TK-01/AK5, TK-01/AK6
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresa A; zachycené přihlášení. Kód: do limitu se počítají jen neúspěšné řádky mladší než 15 minut, úspěšné pokusy neresetují čítač (`repository.ts:18-27`); spec mlčí (štítek `kód`). Počet řádků `sessions` se nesrovnává s hodnotou před testem: úspěšné přihlášení maže vypršelé cizí řádky (`repository.ts:42`).
- **Kroky:**
  1. Test pošle z adresy A čtyři kopie se špatným heslem.
  2. Test pošle pátou kopii se správným heslem (přihlášení), z hlavičky `Set-Cookie` vezme otisk cookie a přečte počet řádků `sessions` a řádek s tímto otiskem.
  3. Test pošle šestou kopii se špatným heslem.
  4. Test pošle sedmou kopii se špatným heslem.
  5. Test pošle osmou kopii se správným heslem.
  6. Test přečte řádky `login_attempts` adresy A podle stavu, počet řádků `sessions` a řádek s otiskem z kroku 2.
- **Očekávaný výsledek:** Pokus 2 se přihlásí. Pokus 3 je „špatné heslo“ (pátý neúspěch, na limitu). Pokus 4 je „zamčeno“ (šestý neúspěch). Pokus 5 je „zamčeno“, bez `Set-Cookie`.
- **Důkaz:** odpovědi pěti kroků; databáze: adresa A má 4+1+1+1 = 7 řádků `succeeded = false` a 1 řádek `succeeded = true`; řádek `sessions` s otiskem z kroku 2 existuje a počet `sessions` po kroku 6 je stejný jako po kroku 2 (zamčené ani špatné pokusy session nevytvořily)

## TC-01-86: Odmítnuté pokusy se počítají jako neúspěšné a adresa zůstává zablokovaná

- **AK:** TK-01/AK7
- **Typ:** pozitivní
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresa A; zachycené přihlášení.
- **Kroky:**
  1. Test pošle z adresy A pět kopií se špatným heslem.
  2. Test pošle šestou kopii se špatným heslem (odmítnutý pokus).
  3. Test pošle sedmou kopii se správným heslem (odmítnutý pokus).
  4. Test spočítá řádky `login_attempts` adresy A podle stavu.
  5. Test pošle osmou kopii se správným heslem (adresa zůstává zablokovaná).
  6. Test znovu spočítá řádky.
  7. Test posune `attempted_at` dvou z původních pěti neúspěšných řádků (kroku 1) na 15 minut 10 sekund do minulosti (mimo okno; vzorek podle bodu „Jak aplikace počítá“, včetně kontroly `now()`).
  8. Test pošle devátou kopii se správným heslem.
  9. Test znovu spočítá řádky v okně.
- **Očekávaný výsledek:** Pokusy 6 a 7 jsou „zamčeno“. V záznamu je po kroku 4 sedm neúspěšných pokusů adresy A (AK7) a žádný úspěšný. Osmý pokus je také „zamčeno“; po kroku 6 je v záznamu osm neúspěšných. V kroku 8 je v okně 3 původní + 2 odmítnuté (6., 7.) + 1 odmítnutý (8.) + právě zapsaný devátý = 7 neúspěšných, tedy víc než 5: pokus je „zamčeno“. Implementace, která by odmítnuté pokusy nepočítala, by v okně viděla jen 3 původní + devátý = 4 a správné heslo by pustila; tento krok ji odhalí (starší řádky aplikace při pokusu smaže, test je nezkoumá).
- **Důkaz:** odpovědi; databáze: počet řádků adresy A s `succeeded = false` = 7 po kroku 4 a 8 po kroku 6, bez řádku `succeeded = true`; po kroku 8 je v okně 7 neúspěšných (3 původní, 2 odmítnuté, osmý a devátý pokus); počet `sessions` beze změny

## TC-01-87: Pokusy starší než 15 minut se do limitu nepočítají

- **AK:** TK-01/AK8
- **Typ:** pozitivní
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresa A; zachycené přihlášení.
- **Kroky:**
  1. Test pošle z adresy A pět kopií se špatným heslem.
  2. Test nastaví `attempted_at` všech pěti řádků adresy A na `now() - 15 minut 10 sekund` (mimo okno; kontrola `now()` před a po odeslání podle bodu „Jak aplikace počítá“).
  3. Test pošle kopii se správným heslem z adresy A.
  4. Test přečte řádky `login_attempts` adresy A.
- **Očekávaný výsledek:** Pět neúspěchů starších než 15 minut se do limitu nepočítá: přihlášení se správným heslem projde (`Set-Cookie`, `x-action-redirect`) (AK8).
- **Důkaz:** odpověď kroku 3; databáze: existuje řádek `sessions` s otiskem cookie; adresa A má řádek `succeeded = true` (starší pokusy aplikace smazala při dalším pokusu, `repository.ts:13`; test na smazání netrvá, jen to hlásí, pokud k němu došlo)

## TC-01-88: Z pěti neúspěchů se nepočítá jen ten starý

- **AK:** TK-01/AK8
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresa A; zachycené přihlášení; seed: 1 neúspěšný řádek adresy A starý 15 minut 10 sekund (mimo okno; kontrola `now()` před a po odeslání) a 4 neúspěšné řádky mladé 1 minutu; před odesláním test ověří počet a rozložení řádků.
- **Kroky:**
  1. Test pošle z adresy A kopii se správným heslem.
  2. Test přečte řádky `login_attempts` adresy A.
- **Očekávaný výsledek:** V okně jsou jen 4 neúspěchy (pátý starší než 15 minut se nepočítá), proto se správné heslo přijme (jako v AK6).
- **Důkaz:** odpověď (`Set-Cookie`); databáze: existuje řádek `sessions` s otiskem cookie, adresa A má 4 mladé neúspěšné řádky a 1 úspěšný

## TC-01-89: Pokusy mladší než 15 minut se do limitu počítají

- **AK:** TK-01/AK8
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresa A; zachycené přihlášení; seed: 5 neúspěšných řádků adresy A starých 14 minut 50 sekund (stále v okně; kontrola `now()` před a po odeslání, že žádný řádek nepřešel 15 minut); před odesláním test ověří počet a rozložení řádků.
- **Kroky:**
  1. Test pošle z adresy A kopii se správným heslem.
  2. Test přečte řádky `login_attempts` adresy A a počet řádků `sessions`.
- **Očekávaný výsledek:** Pokusy staré 14 minut 50 sekund se počítají: přihlášení se odmítne („zamčeno“, bez `Set-Cookie`). Protějšek k TC-01-87 ukazuje, že hranice je kolem 15 minut, ne dřív.
- **Důkaz:** odpověď (`LOGIN_LOCKED`); databáze: 5 starých a 1 nový řádek adresy A, všechny `succeeded = false`, počet `sessions` beze změny

## TC-01-90: Dvacet neúspěchů z různých adres zamkne účet i pro novou adresu

- **AK:** TK-01/AK9
- **Typ:** pozitivní
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; zachycené přihlášení; seed: 20 neúspěšných řádků ze čtyř adres, z každé 5 (limit adresy 5 se tím nepřekročí, zámek může způsobit jen součet); nová adresa N, která v tabulce není.
- **Kroky:**
  1. Test pošle z adresy N kopii se správným heslem.
  2. Test přečte řádky `login_attempts` a počet řádků `sessions`.
- **Očekávaný výsledek:** Přihlášení se odmítne („zamčeno“, bez `Set-Cookie`), protože s právě zapsaným pokusem je neúspěchů 21 (AK9).
- **Důkaz:** odpověď (`LOGIN_LOCKED`); databáze: počet `sessions` beze změny, počet neúspěšných řádků vlastních adres celkem 21, každá ze čtyř seedovaných adres má 5, adresa N 1

## TC-01-91: Devatenáct neúspěchů z různých adres účet nezamkne

- **AK:** TK-01/AK10
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; zachycené přihlášení; seed: 19 neúspěšných řádků ze čtyř adres (5, 5, 5, 4); nová adresa N.
- **Kroky:**
  1. Test pošle z adresy N kopii se správným heslem.
  2. Test přečte řádky `login_attempts` a hledá řádek `sessions` podle otisku cookie.
- **Očekávaný výsledek:** Přihlášení se povede (`Set-Cookie`, `x-action-redirect`), protože s právě zapsaným pokusem je neúspěchů 20, tedy na limitu, ne přes něj (AK10).
- **Důkaz:** odpověď; databáze: existuje řádek `sessions` s otiskem cookie, adresa N má řádek `succeeded = true`

## TC-01-92: Pokusy z různých adres starší než 15 minut se do limitu účtu nepočítají

- **AK:** TK-01/AK9, TK-01/AK8
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; zachycené přihlášení; seed: 20 neúspěšných řádků ze čtyř adres (5 z každé) starých 14 minut 50 sekund (v okně; kontrola `now()` před a po odeslání v kroku 1); nové adresy N1 a N2; před krokem 1 test ověří počet a rozložení řádků (20 řádků, čtyři adresy po 5) a zapamatuje si počet řádků `sessions`.
- **Kroky:**
  1. Test pošle z adresy N1 kopii se správným heslem.
  2. Test přečte počet řádků `sessions` (po zamčeném pokusu).
  3. Test nastaví `attempted_at` všech 20 seedovaných řádků na `now() - 15 minut 10 sekund` (mimo okno; kontrola `now()` před a po odeslání v kroku 4).
  4. Test pošle z adresy N2 kopii se správným heslem.
  5. Test přečte řádky `login_attempts` a řádek `sessions` podle otisku cookie z kroku 4.
- **Očekávaný výsledek:** Krok 1: „zamčeno“ (20 neúspěchů v okně, s vlastním 21), počet `sessions` v kroku 2 je stejný jako před krokem 1. Krok 4: přihlášení se povede (starší pokusy se nepočítají, v okně jsou jen neúspěšný pokus N1 a vlastní pokus N2, tedy 2 neúspěchy).
- **Důkaz:** obě odpovědi; databáze: po kroku 1 (čtení v kroku 2) počet `sessions` beze změny oproti stavu před krokem 1, po kroku 4 (čtení v kroku 5) existuje řádek `sessions` s otiskem cookie z N2 a adresa N2 má řádek `succeeded = true`

## TC-01-93: Deset souběžných špatných pokusů z jedné adresy projde kontrolou hesla nejvýš jednou

- **AK:** TK-01/AK11
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresa A; zachycené přihlášení; seed: 4 neúspěšné řádky adresy A (mladé 1 minutu); před odesláním test ověří, že adresa A má právě těchto 4 řádků a žádné jiné vlastní řádky; připraveno 10 kopií se špatným heslem (každé jiné špatné heslo); zámek `login_attempts` podle bodu „Souběh a jak se vynutí“.
- **Kroky:**
  1. Test na spojení vlastníka otevře transakci a získá zámek tabulky `login_attempts`.
  2. Test odešle 10 kopií z adresy A současně (spuštěné sliby hned do `Promise.allSettled`, bez čekání na něj) a počká v `pg_locks` na aspoň 2 čekající žádosti o zámek na `login_attempts`.
  3. Test zámek uvolní (zruší transakci) a počká na všechny odpovědi (`allSettled`).
  4. Test spočítá odpovědi podle druhu (`LOGIN_FAILED`, `LOGIN_LOCKED`).
  5. Test přečte řádky `login_attempts` adresy A.
  6. Test pošle z adresy A kopii se správným heslem.
- **Očekávaný výsledek:** Všechny odpovědi mají stav 200. Heslo se zkontroluje nejvýš u jednoho pokusu: nejvýš jedna odpověď je „špatné heslo“ (heslo se kontrolovalo), ostatní (aspoň devět) „zamčeno“ (AK11). Že heslo se u „zamčeno“ opravdu neověřovalo, test nerozliší (viz „Co souběh dokazuje a co ne“). V záznamu je z adresy A celkem 14 neúspěšných pokusů (4 seed + 10). Následný pokus se správným heslem je „zamčeno“.
- **Důkaz:** počty druhů odpovědí; stav `pg_locks` před uvolněním zámku (aspoň 2 čekající žádosti; jinak pád testu „aplikace při přihlášení nesáhla na login_attempts“); databáze: adresa A má 14 řádků `succeeded = false` po kroku 5 a 15 po kroku 6, žádný `succeeded = true`; počet `sessions` beze změny

## TC-01-94: Souběžné pokusy z čistých adres nepřekročí limit účtu

- **AK:** TK-01/AK12
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; zachycené přihlášení; seed: 18 neúspěšných řádků ze šesti adres, z každé 3 (mladé 1 minutu); deset dalších čistých adres C1 až C10; připraveno 10 kopií se špatným heslem, každá z jiné adresy C; adresa N11 pro závěrečný pokus; před odesláním test ověří, že šest seedovaných adres má právě 18 řádků po 3 a žádné jiné vlastní řádky; zámek `login_attempts` podle bodu „Souběh a jak se vynutí“. Výklad AK12 (rozhodnutí hlavní relace): AK u deseti souběžných pokusů nepíše, jaké heslo mají. Berou se špatná hesla, stejně jako v AK11, protože jen tak dává smysl závěr „každý další pokus s tímto účtem se odmítne i se správným heslem“: pokus se správným heslem by se přihlásil a řádek by přešel na `succeeded = true`, čímž by se nepočítal a závěr by neplatil. Test tak neověřuje případ, kdy některý z deseti pokusů má správné heslo.
- **Kroky:**
  1. Test na spojení vlastníka otevře transakci a získá zámek tabulky `login_attempts`.
  2. Test odešle 10 kopií z adres C1 až C10 současně (spuštěné sliby hned do `Promise.allSettled`, bez čekání na něj) a počká v `pg_locks` na aspoň 2 čekající žádosti o zámek na `login_attempts`.
  3. Test zámek uvolní a počká na všechny odpovědi (`allSettled`).
  4. Test spočítá odpovědi podle druhu a neúspěšné řádky celkem a podle adres.
  5. Test pošle z adresy N11 kopii se správným heslem.
  6. Test pošle z adresy C1 kopii se správným heslem.
- **Očekávaný výsledek:** Všechny odpovědi mají stav 200. Heslo se zkontroluje nejvýš u dvou pokusů (limit účtu 20 se nepřekročí): nejvýš dvě odpovědi „špatné heslo“, ostatní (aspoň osm) „zamčeno“ (AK12). Neúspěšných řádků vlastních adres je celkem 28 a každá adresa C má právě jeden. Každý další pokus s tímto účtem se odmítne i se správným heslem: pokusy v krocích 5 a 6 jsou „zamčeno“, bez `Set-Cookie`. Počet skutečných ověření hesla dokládá jen počet odpovědí „špatné heslo“ (viz „Co souběh dokazuje a co ne“).
- **Důkaz:** počty druhů odpovědí; stav `pg_locks` před uvolněním zámku (aspoň 2 čekající žádosti; jinak pád testu); databáze: u vlastních adres 28 řádků `succeeded = false` po kroku 4, 30 po kroku 6, žádný `succeeded = true`; počet `sessions` beze změny
