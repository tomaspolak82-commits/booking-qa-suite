# Test casy: Přihlášení majitelky

Story: US-08

## Rozsah

- US-08/AK1
- US-08/AK2
- US-08/AK3
- US-08/AK4
- US-08/AK5
- US-08/AK6

## Odloženo

Žádné. Všechna AK story jsou v Rozsahu. Ochrana přihlášení (otisk hesla, limity pokusů, příznaky cookie) patří do TK-01 a ověření přihlášení u každé operace do TK-02; sem nepatří.

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich.

- **Heslo majitelky.** Test ho bere z fixtury `ownerPassword` (sada ho pro každý běh nastaví znovu, `docs/decisions.md`, „Databáze bez uložených hesel“). Žádné heslo není zapsané v souboru ani v datech. Nové heslo v TC-08-10 si test vyrobí sám (náhodné, aspoň 12 znaků) a původní heslo po testu vrátí, i když test spadne.
- **Co je „správa viditelná“ a co ne.** Nadpis „Správa rezervací“ (`app_src/src/app/sprava/page.tsx:9`) stojí na stránce vždy, i bez přihlášení, takže nic nedokazuje. Správu dokazuje to, co se vykreslí jen po ověření přihlášení na serveru (`admin-section.tsx:43-53`): navigace s názvem „Správa“ (`texts.admin.nav.label`), tlačítko „Odhlásit“ a přehled dnů (`data-testid="overview-day"`). Tlačítko „Odhlásit“ a přehled dnů jsou jen v přehledu `/sprava` (`admin-section.tsx:59-61`); podstránky správy `/sprava/blokace` a `/sprava/klienti` mají jen navigaci „Správa“ (`blokace/blocks-section.tsx:17`, `klienti/clients-section.tsx:22`). Na podstránce proto správu dokazuje navigace „Správa“ a to, že na stránce není formulář „Přihlášení“. Specifikace tlačítko „Odhlásit“ na každé stránce nepředepisuje, rozhoduje kód (štítek `kód`). Bez přihlášení stránka místo toho ukáže formulář s nadpisem „Přihlášení“ a polem „Heslo“ a nic z uvedeného (štítek `kód`: texty z `app_src/src/texts/cs.ts:48-56`, spec znění nepředepisuje). Nepřihlášený přístup na `/sprava` nepřesměruje: odpoví HTTP 200 a formulář vykreslí na téže adrese (`admin-section.tsx:47`; v aplikaci není middleware ani `proxy`, ověřeno vyhledáním v `app_src/src`).
- **Jak vzniká a končí přihlášení (kód, na čem stojí test casy).** Správné heslo: server vloží do tabulky `sessions` řádek s otiskem SHA-256 náhodného obsahu cookie, s `created_at` a `expires_at = now() + 12 hodin` podle hodin databáze (`app_src/src/modules/auth/db/repository.ts:7, 40-50`), nastaví cookie `__Host-session` a přesměruje na `/sprava` (`app_src/src/app/actions.ts:81-88`). Platnost: řádek existuje, `expires_at > now()` (hodiny databáze) a `password_set_at` je shodné s `owner.updated_at` (`repository.ts:54-61`); kontrola platnost neprodlužuje. Odhlášení smaže řádek této session a cookie a přesměruje na `/sprava` (`actions.ts:91-97`, `repository.ts:63-65`). Změna hesla příkazem na serveru (`app_src/scripts/owner-set-password.mjs:34-54`) v jedné transakci změní otisk hesla, nastaví `owner.updated_at` a smaže všechny řádky `sessions`.
- **Čas (odchylka od zadání dávky, vědomá).** Zadání dávky chtělo posouvat hodiny serveru (`serverClock`). U vypršení přihlášení to nejde: o platnosti rozhodují hodiny databáze (`now()` v SQL, `repository.ts:7, 59`), ne `Date` v Node, který `serverClock` posouvá (`docs/decisions.md`, „Řízení času aplikace“, bod 1 a 3; ověřeno čtením kódu, během ne). Test proto podle bodu 3 těchto rozhodnutí posune uložené časy řádku své session v databázi (`created_at`, `expires_at`); hodiny serveru a databáze nechá být. Cookie v prohlížeči zůstane s původním datem konce (nastavuje se z `expires_at` v okamžiku přihlášení, `actions.ts:86`), takže test ukáže, že přihlášení vyprší na serveru, ne tím, že prohlížeč cookie zahodil. Posun se dělá jen na řádku, který test sám založil (podle otisku obsahu jeho cookie).
- **Pokusy o přihlášení a jejich úklid.** Každé přihlášení zapíše řádek do `login_attempts` s adresou z hlavičky `x-forwarded-for` (`actions.ts:75`, `request-guard.ts:22-25`; test ji posílá vlastní, `docs/strategy.md`, oddíl 7). Neúspěšné pokusy se počítají za 15 minut na adresu (limit 5) a na celý účet (limit 20, TK-01), napříč všemi testy. Test proto neudělá z jedné adresy víc než 4 neúspěšné pokusy a po sobě smaže řádky `login_attempts` své adresy, aby neúspěchy jedněch testů neuzamkly účet dalším. Limity samy se tu netestují (TK-01). Test, který počítá neúspěchy (TC-08-04), před začátkem přečte počet neúspěšných pokusů účtu za posledních 15 minut; jsou-li cizí (jiné adresy než testu) víc než 15, je výsledek `BLOKOVÁNO: cizí neúspěšné pokusy by s pěti pokusy testu překročily limit účtu 20` (pátý pokus se počítá jako neúspěšný, dokud nepovede, takže stačí 16 cizích). Zámek se počítá včetně právě rozhodovaného pokusu, ale zamyká se až při víc než 5 pokusech z adresy (`fromClient > 5`) a víc než 20 celkem (`app_src/src/modules/auth/domain/login-limit.ts:2-7`): čtyři chyby a pak správné heslo (TC-08-04) proto projdou. Limit 20 celkem na účet (`login-limit.ts:4`) je sdílený mezi všemi testy: test s mnoha chybami (TK-01) by při neuklizených `login_attempts` zamkl účet dalším testům, proto platí úklid níže.
- **Úklid (fixtura `testOwner`).** Po každém testu, i když spadl, fixtura (a) smaže jen řádky `sessions`, jejichž otisk vznikl z cookie tohoto testu (nikdy podle času ani všechny; cizí platná přihlášení zůstanou), (b) smaže řádky `login_attempts` adresy testu, (c) u testů, které sahají do tabulky `owner` (TC-08-10, TC-08-11, TC-08-12), vrátí původní `password_hash` a `updated_at` jedním příkazem `UPDATE owner …` z hodnot, které test před zásahem uložil jako text v plné přesnosti databáze (mikrosekundy; bez převodu přes JavaScript `Date`, který zaokrouhlí na milisekundy a rozbil by shodu s `sessions.password_set_at`, `repository.ts:54-58`). Funkci `setOwnerPassword` teardown nevolá: smazala by všechna přihlášení včetně cizích a nastavila by `updated_at` na nový čas. Ostatní testy tabulku `owner` nemění, takže ji teardown nechá. Úklid není jen krok testu, běží vždy v teardownu fixtury. Tabulka `audit_log` se po testech neuklízí (stejně jako v US-13).
- **Výchozí stav prohlížeče.** Každý test začíná v novém kontextu prohlížeče bez cookies, pokud test výslovně neříká jinak. „Majitelka se přihlásí“ je pak krok testu (jednou, správným heslem), ne předpoklad.
- **Pomocníci, které sada zatím nemá (jen pojmenování pro buildera).** Page object přihlášení a správy (formulář, hláška s rolí `alert`, tlačítko „Odhlásit“, navigace, přehled) a page object blokací (`/sprava/blokace`: přidání a odebrání blokace majitelkou, pro TC-08-06); fixtura `testOwner` v `support/` se čtením a posunem řádku `sessions` podle otisku cookie (posun jako `UPDATE … RETURNING`), počtem řádků `login_attempts` podle adresy a úklidem podle bodu výše, nastavením hesla funkcí `setOwnerPassword` z `app_src/scripts/owner-set-password.mjs` (tu už používá `scripts/lib/test-db.mjs`; příkaz `npm run owner:set-password` je interaktivní, test volá jeho jádro; používá ji jen TC-08-10 jako akci testu); držením zámku tabulky v samostatné transakci a čekáním na žádost o zámek v `pg_locks` (jako v TK-01); druhý kontext prohlížeče se stejnou hlavičkou `x-forwarded-for`; zachycení odpovědi serverové akce včetně hlavičky `Set-Cookie`.
- **Každé odeslání se dokládá vlastní odpovědí.** U každého odeslání formuláře (přihlášení, odhlášení, každý pokus v TC-08-04, TC-08-07 a TC-08-10) test před kliknutím začne čekat na odpověď serverové akce právě tohoto odeslání (`page.waitForResponse` na požadavek POST s hlavičkou `Next-Action`), přečte její stav HTTP a tělo a teprve potom ověřuje `alert` a stránku. Hláška `alert` se po dalším odeslání sama nemaže (formulář ji drží do úspěšného přihlášení, `app_src/src/app/sprava/login-form.tsx:10-16`), takže starý `alert` další pokus nedokazuje a test na jeho zmizení nečeká. Důkazem každého pokusu je jeho vlastní odpověď akce: tělo ve stavu `error` s konkrétním kódem (`LOGIN_FAILED`, ne `LOGIN_LOCKED` ani `UNEXPECTED`); text hlášky se čte až po ní. U přihlášení a odhlášení, která končí přesměrováním (`redirect("/sprava")`), test ověří zvlášť odpověď akce a zvlášť výslednou stránku (stránka s HTTP 200 stav akce nedokládá). Odpověď přesměrování: u přihlášení hlavička `Set-Cookie` s `__Host-session`, u obou hlavička `x-action-redirect` s cílem `/sprava` (hodnota má tvar `<cesta>;<typ>`, cíl se porovnává podle části před středníkem). Stav HTTP je u přesměrování i u špatného hesla 200: serverová akce volaná přes fetch (POST s `next-action`) nese přesměrování v hlavičce a odpověď ponechává úspěšnou, 303 vrací jen akce bez JavaScriptu (ověřeno v kódu nainstalovaného Next.js 16.4.5, `app_src/node_modules/next/dist/server/app-render/action-handler.js:860-865, 267`; dokumentace Next.js to výslovně neříká, Context7, 2026-12-12). Neočekávaný nebo nečitelný tvar odpovědi je pád testu, ne `BLOKOVÁNO`.
- **Cookie `Secure` přes `http://127.0.0.1`.** Aplikace nastavuje cookie jako `Secure` a sada běží přes `http://127.0.0.1` (`playwright.config.ts:15`). Neověřeno, zda Chromium takovou cookie uloží a pošle zpět. Test na prvním přihlášení (TC-08-01) ověří postupně, a to dřív, než čeká na vykreslení správy: (1) odpověď akce nese `Set-Cookie` s `__Host-session`, `Secure`, `Path=/` a bez `Domain`; (2) prohlížeč ji přijal (`context.cookies()` ji obsahuje); (3) test sám obnoví `/sprava` a prohlížeč s tímto požadavkem poslal cookie se stejnou hodnotou (hlavička `Cookie` v požadavku zachyceném před obnovením). Jen když odpověď platnou cookie poslala a prohlížeč ji nepřijal nebo neposlal, je výsledek `BLOKOVÁNO: prohlížeč neukládá nebo neposílá Secure cookie z http://127.0.0.1`. Když odpověď `Set-Cookie` nenese nebo nese cookie, kterou by prohlížeč kvůli předponě `__Host-` odmítl (chybí `Secure`, jiná `Path`, je `Domain`), je to pád testu (chyba aplikace), ne `BLOKOVÁNO`.
- **Odpověď, která není očekávaná.** Odpověď aplikace, která má jiný stav, tvar nebo obsah, než říká test case a zásady výše, je pád testu, ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen chybějící prostředí nebo data (databáze, klíč, cookie podle bodu výše, výchozí stav dat podle těchto zásad). Pomalý běh testu `BLOKOVÁNO` není; výjimka je jen pojistka času v TC-08-06, která se vyhodnocuje před každou kontrolou, ne po pádu. `BLOKOVÁNO` je jen chybějící prostředí (databáze, klíč, cookie podle bodu výše).

## TC-08-01: Správné heslo přihlásí a ukáže správu rezervací

- **AK:** US-08/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** nový kontext prohlížeče bez cookies (Společné zásady); heslo majitelky z fixtury `ownerPassword`; test si zapamatuje otisky existujících řádků `sessions`. Počet řádků se neporovnává: přihlášení maže prošlé řádky (`repository.ts:42`), takže přírůstek by záležel na cizích datech.
- **Kroky:**
  1. Majitelka otevře `/sprava` bez přihlášení.
  2. Test ověří, že je vidět formulář „Přihlášení“ a že není navigace „Správa“, tlačítko „Odhlásit“ ani přehled dnů.
  3. Majitelka zadá správné heslo a klikne na „Přihlásit“ (test už před kliknutím čekal na odpověď akce a zachytává požadavky kontextu).
  4. Test vyhodnotí odpověď akce: `Set-Cookie` s `__Host-session` (atributy podle bodu „Cookie `Secure`“), `x-action-redirect` na `/sprava`, stav HTTP 200.
  5. Test přečte cookie `__Host-session` z kontextu prohlížeče (`BLOKOVÁNO` podle bodu „Cookie `Secure`“, ještě před čekáním na stránku) a spočítá z ní otisk SHA-256.
  6. Test obnoví `/sprava` a ověří, že zachycený požadavek nesl tutéž cookie.
  7. Test počká na výslednou stránku: navigace „Správa“ je vidět.
- **Očekávaný výsledek:** Majitelka je přihlášená a vidí správu rezervací: navigaci „Správa“, tlačítko „Odhlásit“ a přehled dnů (`overview-day`). Formulář „Přihlášení“ ani hláška chyby tam není (AK1). Adresa je `/sprava`. Cookie vyprší nejpozději v čase konce přihlášení (štítek `kód`: aplikace nastavuje cookie `expires` z `expires_at`, `actions.ts:81-87`; spec dobu cookie nepředepisuje; cookie s kratším životem by ukončila přihlášení v prohlížeči před koncem 12 hodin, AK3).
- **Důkaz:** odpověď serverové akce (`Set-Cookie`, `x-action-redirect`); stav stránky podle bodu „Co je správa viditelná“ před přihlášením (formulář, žádná správa) a po něm (správa, žádný formulář); požadavek z kroku 6 s cookie; databáze: existuje právě jeden řádek `sessions` s otiskem cookie, `expires_at - created_at` je právě 12 hodin a `expires_at` je v budoucnu; `expires` cookie z `context.cookies()` se od `expires_at` liší nejvýš o 1 sekundu; tabulka `login_attempts` má pro adresu testu jeden řádek `succeeded = true`

## TC-08-02: Přihlášení z podstránky správy skončí na přehledu

- **AK:** US-08/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-08-01 (bez čtení počtu řádků `sessions`). Kód: každé úspěšné přihlášení přesměruje na `/sprava` (`app_src/src/app/actions.ts:88`), spec o cíli mlčí (štítek `kód`). Podstránka správy bez přihlášení ukáže stejný formulář (`app_src/src/app/sprava/klienti/clients-section.tsx:13`).
- **Kroky:**
  1. Majitelka bez přihlášení otevře `/sprava/klienti`.
  2. Test ověří, že je vidět formulář „Přihlášení“ a není navigace „Správa“.
  3. Majitelka zadá správné heslo a klikne na „Přihlásit“ (test čeká na odpověď akce podle Společných zásad).
  4. Test vyhodnotí odpověď akce (`Set-Cookie`, `x-action-redirect` na `/sprava`) a počká na navigaci „Správa“.
- **Očekávaný výsledek:** Majitelka je přihlášená a vidí správu rezervací. Adresa je `/sprava` (ne `/sprava/klienti`) a je vidět přehled dnů.
- **Důkaz:** odpověď akce; stav stránky (navigace, přehled dnů, žádný formulář) a adresa; databáze: existuje řádek `sessions` s otiskem cookie z tohoto přihlášení

## TC-08-03: Špatné heslo nepřihlásí

- **AK:** US-08/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-08-01; test si zapamatuje množinu otisků v `sessions` (neúspěšné přihlášení nic nevkládá ani nemaže, takže má zůstat stejná).
- **Kroky:**
  1. Majitelka otevře `/sprava` bez přihlášení.
  2. Zadá heslo, které nikdy nenastavila (jedinečný náhodný řetězec o délce 20 znaků), a klikne na „Přihlásit“.
  3. Test (už před kliknutím čekal na odpověď akce) vyhodnotí odpověď: HTTP 200, bez `Set-Cookie` s `__Host-session`, tělo ve stavu `error` s kódem `LOGIN_FAILED`.
  4. Test počká na hlášku s rolí `alert` a ověří stav stránky.
- **Očekávaný výsledek:** Majitelka se nepřihlásí (AK2). Hláška s rolí `alert` má celý text „Nesprávné heslo.“ (`app_src/src/texts/cs.ts:447`, štítek `kód`: spec znění nepředepisuje). Dál je vidět formulář „Přihlášení“; není navigace „Správa“, tlačítko „Odhlásit“ ani přehled dnů. V prohlížeči není cookie `__Host-session`.
- **Důkaz:** odpověď akce (200, `LOGIN_FAILED`, bez `Set-Cookie`); stav stránky a hláška; databáze: množina otisků v `sessions` se nezměnila, v `login_attempts` je pro adresu testu jeden řádek `succeeded = false`

## TC-08-04: Heslo, které se správnému jen podobá, nepřihlásí; správné poté ano

- **AK:** US-08/AK1, US-08/AK2
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-08-03; cizí neúspěšné pokusy účtu podle Společných zásad (nejvýš 15). Varianty vznikají ze správného hesla z fixtury `ownerPassword`: (a) správné heslo s mezerou na konci, (b) správné heslo bez posledního znaku, (c) správné heslo se změněnou velikostí prvního písmene hesla, (d) správné heslo s jedním znakem na konci navíc. Fixtura `ownerPassword` heslo vyrábí tak, aby mělo aspoň jedno písmeno a nejvýš 255 znaků (délka 12 až 256 podle TK-01; u 256 znaků by varianta (d) dokazovala jen odmítnutí délky, ne přesnost porovnání); když ho takové nemá, je výsledek `BLOKOVÁNO` (chyba přípravy dat sady, ne aplikace). Test u každé varianty ověří, že se od hesla z fixtury opravdu liší; u (c) změní velikost prvního písmene v hesle (ne prvního znaku, který může být číslice nebo symbol). Čtyři neúspěšné pokusy z jedné adresy jsou pod zámkem: počet zahrnuje právě rozhodovaný pokus, ale zamyká se až při víc než 5 (`app_src/src/modules/auth/domain/login-limit.ts:2-7`), takže páté, správné přihlášení projde (hranici hlídá TK-01).
- **Kroky:**
  1. Majitelka otevře `/sprava` bez přihlášení.
  2. Pro každou variantu (a) až (d) zvlášť: test začne čekat na odpověď akce tohoto odeslání, majitelka zadá heslo a klikne na „Přihlásit“; test vyhodnotí odpověď (HTTP 200, stav `error` s kódem `LOGIN_FAILED`, bez `Set-Cookie` s `__Host-session`) a teprve pak ověří hlášku s rolí `alert`. Starý `alert` zůstává na stránce i po dalším odeslání, proto další pokus dokazuje jen jeho vlastní odpověď a nový řádek `login_attempts`; na zmizení hlášky se nečeká.
  3. Test přečte řádky `login_attempts` adresy a množinu otisků v `sessions` (před správným heslem).
  4. Test začne čekat na odpověď akce, majitelka zadá správné heslo a klikne na „Přihlásit“; test vyhodnotí odpověď (`Set-Cookie`, `x-action-redirect` na `/sprava`) i výslednou stránku.
- **Očekávaný výsledek:** Žádná z variant nepřihlásí, u každé je hláška „Nesprávné heslo.“ a formulář „Přihlášení“; mezera na konci se neořezává (hesla se porovnávají přesně). Správné heslo po čtyřech neúspěších přihlásí a ukáže správu (AK1).
- **Důkaz:** odpovědi akcí (čtyřikrát 200 s `LOGIN_FAILED`, bez `Set-Cookie`; potom `Set-Cookie`); stav stránky po každé variantě; databáze: po čtyřech pokusech (krok 3) množina otisků v `sessions` beze změny a 4 řádky `login_attempts` této adresy s `succeeded = false`, po správném hesle řádek `sessions` s otiskem nové cookie a pátý pokus `succeeded = true`

## TC-08-05: Prázdné heslo se neodešle a nepřihlásí

- **AK:** US-08/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-08-03. Štítek `kód`: pole „Heslo“ je povinné (`required`, `app_src/src/app/sprava/login-form.tsx:20`) a prohlížeč prázdné odeslání zastaví; spec zastavení před odesláním nepředepisuje, AK2 chce jen, aby se majitelka nepřihlásila.
- **Kroky:**
  1. Majitelka otevře `/sprava` bez přihlášení.
  2. Nechá pole „Heslo“ prázdné a klikne na „Přihlásit“.
  3. Test ověří stav stránky a že neodešel žádný požadavek na server s odesláním formuláře (zachycení požadavků kontextu).
- **Očekávaný výsledek:** Majitelka se nepřihlásí; zůstane formulář „Přihlášení“ a pole „Heslo“ je neplatné (HTML kontrola povinného pole). Žádná správa.
- **Důkaz:** stav stránky (formulář, pole neplatné, žádná správa); žádný požadavek POST na `/sprava`; databáze: pro adresu testu 0 řádků `login_attempts` a počet řádků `sessions` beze změny

## TC-08-06: Po 11 hodinách a 59 minutách je majitelka stále přihlášená, i když prochází správu

- **AK:** US-08/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** nový kontext bez cookies (jako TC-08-01); přihlášení je krok 1. Časy se posouvají podle bodu „Čas“ ve Společných zásadách: jedním příkazem `UPDATE sessions SET created_at = now() - interval '11 hours 59 minutes', expires_at = now() + interval '1 minute' … RETURNING expires_at, now()` test posune řádek své session (podle otisku) tak, aby od přihlášení uplynulo 11 hodin 59 minut a do konce zbýval právě 60 sekund od posunu (časy se vztahují k `now()` databáze, ne k původním hodnotám, takže doba mezi přihlášením a posunem nic neubere). `RETURNING` vrátí `expires_at`, referenční hodnotu pro porovnání po práci, a `now()`. Pojistka času: před každou kontrolou stránky (než se vyhodnotí aserce) test přečte z databáze `expires_at - now()` a skutečný čas od posunu; zbývá-li do konce 10 sekund nebo méně (uplynulo 50 s a víc), je výsledek `BLOKOVÁNO: kontroly nestihly proběhnout před koncem platnosti přihlášení`. Pojistka se měří z databáze, ne z chování aplikace, takže skutečně předčasně ukončené přihlášení (zbývá víc než 10 s, ale správa zmizela) je pád. Dlouhou práci se zápisem hlídá TC-08-13 s velkou rezervou času; tady se jen prochází správa.
- **Kroky:**
  1. Majitelka se přihlásí správným heslem (odpověď akce podle Společných zásad).
  2. Test posune časy řádku své session příkazem s `RETURNING` a zapíše vrácený `expires_at` a čas.
  3. Majitelka otevře `/sprava`; test ověří pojistku a stav stránky.
  4. Majitelka přepne přehled na denní pohled; test ověří pojistku a stav stránky.
  5. Majitelka přepne přehled na týdenní pohled; test ověří pojistku a stav stránky.
  6. Majitelka otevře `/sprava/blokace`; test ověří pojistku a stav stránky.
  7. Majitelka otevře `/sprava/klienti`; test ověří pojistku a stav stránky.
  8. Test znovu přečte `expires_at` své session.
- **Očekávaný výsledek:** Na každé stránce je vidět správa podle bodu „Co je správa viditelná“: v přehledu `/sprava` (i v denním a týdenním pohledu) navigace „Správa“, tlačítko „Odhlásit“ a přehled dnů, na `/sprava/blokace` a `/sprava/klienti` navigace „Správa“; formulář „Přihlášení“ se neukáže; majitelka je stále přihlášená (AK3). Procházení správy přihlášení neprodloužilo.
- **Důkaz:** stav stránky po každém kroku; databáze: řádek session existuje, `expires_at` po práci je shodné s hodnotou z `RETURNING` (neprodloužilo se při čtení) a je v budoucnu; zbývající čas z databáze před každou kontrolou (pojistka)

## TC-08-07: Po 12 hodinách přihlášení vyprší a práce ho neprodloužila

- **AK:** US-08/AK4
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** nový kontext bez cookies (jako TC-08-01); přihlášení je krok 1. Hranice podle kódu: platí jen, dokud `expires_at > now()` (`app_src/src/modules/auth/db/repository.ts:59`). Test posune řádek své session tak, aby od přihlášení uplynulo právě 12 hodin: `created_at = now() - 12 hodin`, `expires_at = now()` (jedním příkazem). Další dotaz aplikace vidí `now()` o něco později, proto test dokazuje „po 12 hodinách je přihlášení neplatné“, ne jeden přesný tik hodin databáze (rozdíl `>` a `>=` zvenku nejde pozorovat; `docs/decisions.md`, „Noční běh“, US-08).
- **Kroky:**
  1. Majitelka se přihlásí správným heslem (odpověď akce podle Společných zásad); test zapíše `created_at`, `expires_at` a hodnotu cookie.
  2. Majitelka pracuje: otevře `/sprava/klienti` a `/sprava/blokace` a vrátí se na `/sprava`; test ověří, že je vidět správa, a znovu přečte `expires_at`.
  3. Test posune časy řádku své session tak, aby uplynulo právě 12 hodin.
  4. Test začne zachytávat požadavky a majitelka obnoví stránku `/sprava`; test ověří, že požadavek nesl cookie se stejnou hodnotou jako v kroku 1 (zneplatnění tedy rozhodl server, ne chybějící cookie).
  5. Majitelka otevře `/sprava/klienti`; test ověří totéž.
  6. Test přečte cookie v prohlížeči a řádek své session v databázi (před dalším přihlášením, které prošlé řádky maže, `repository.ts:42`).
  7. Majitelka se znovu přihlásí správným heslem (odpověď akce podle Společných zásad).
- **Očekávaný výsledek:** Po kroku 1 a 2 je `expires_at` přesně o 12 hodin později než `created_at` a práce ho nezměnila (doba se neprodlužuje). Po kroku 4 a 5 je místo správy vidět formulář „Přihlášení“, není navigace ani tlačítko „Odhlásit“; přihlášení vypršelo, i když majitelka stále pracovala (AK4). Cookie v prohlížeči je pořád přítomná (vypršelo to na serveru). Po novém přihlášení je správa vidět (nová session).
- **Důkaz:** stav stránky; požadavky z kroků 4 a 5 s cookie; databáze (krok 6): řádek s otiskem původní cookie existuje, `expires_at - created_at` = 12 hodin před posunem, `expires_at` neměnné po práci, po posunu `expires_at <= now()`; `context.cookies()` obsahuje `__Host-session`; po novém přihlášení řádek `sessions` s jiným otiskem

## TC-08-08: Po odhlášení přihlášení přestane platit okamžitě

- **AK:** US-08/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** nový kontext bez cookies (jako TC-08-01); přihlášení je krok 1. Test si zapíše obsah cookie `__Host-session` a jeho otisk SHA-256. Kód: odhlášení maže cookie příkazem `cookieStore.delete` bez atributů (`app_src/src/app/actions.ts:95`), tedy hlavičkou bez `Secure`, a u cookie s předponou `__Host-` ji prohlížeč může ignorovat; AK5 chce jen okamžitý konec platnosti přihlášení, o cookie v prohlížeči mlčí, proto ji tento test nehodnotí (ověřuje se jen to, co AK5 říká: starý obsah cookie nepřihlásí). Správu v odpovědi test pozná podle značek, ne podle slova „Správa“ (nadpis „Správa rezervací“ stojí na stránce vždy): prvek `nav` s názvem „Správa“ a tlačítko `button` s textem „Odhlásit“ v rozebraném HTML (na `/sprava/klienti` jen `nav`, tlačítko tam není, bod „Co je správa viditelná“); tělo se čte celé, správa se streamuje.
- **Kroky:**
  1. Majitelka se přihlásí správným heslem; test přečte cookie a řádek své session (`expires_at` je v budoucnu).
  2. Kontrolní větev: test pošle požadavky `GET /sprava` a `GET /sprava/klienti` bez prohlížeče s hlavičkou `Cookie: __Host-session=<zapsaný obsah>` a s adresou v `x-forwarded-for`; obě odpovědi obsahují správu a ne formulář „Přihlášení“: `/sprava` navigaci „Správa“ i tlačítko „Odhlásit“, `/sprava/klienti` navigaci „Správa“ (tlačítko tam není ani s platným přihlášením, bod „Co je správa viditelná“); test tak ví, že cookie v tomto tvaru funguje.
  3. Test začne čekat na odpověď akce odhlášení; majitelka klikne na „Odhlásit“; test vyhodnotí odpověď akce (HTTP 200, `x-action-redirect` na `/sprava`).
  4. Hned po odpovědi akce, před čekáním na stránku, test pošle `GET /sprava` se starou cookie.
  5. Test pošle stejný požadavek na `/sprava/klienti`.
  6. Test počká na výslednou stránku po přesměrování, až je vidět formulář „Přihlášení“, a ověří, že není navigace „Správa“ ani přehled dnů.
  7. Test přečte řádek `sessions` podle otisku.
- **Očekávaný výsledek:** Po odhlášení se zobrazí formulář „Přihlášení“ na adrese `/sprava`. Starý obsah cookie, poslaný znovu hned po odpovědi odhlášení, nepřihlásí: obě odpovědi mají stav HTTP 200, obsahují formulář „Přihlášení“ a neobsahují tlačítko „Odhlásit“ ani navigaci „Správa“ (AK5: přihlášení přestalo platit okamžitě, ne až s koncem platnosti).
- **Důkaz:** odpovědi kontrolní větve (správa) a po odhlášení (formulář, bez správy); odpověď akce; stav stránky; databáze: řádek `sessions` s otiskem původního cookie po odhlášení neexistuje a `expires_at` byl před odhlášením v budoucnu (přihlášení neskončilo časem)

## TC-08-09: Odhlášení v jednom prohlížeči neukončí přihlášení v druhém

- **AK:** US-08/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** dva samostatné kontexty prohlížeče (A a B) bez cookies, každé odeslání s vlastní odpovědí akce podle Společných zásad, se stejnou adresou v `x-forwarded-for`; majitelka se v obou přihlásí správným heslem (krok 1) a obě přihlášení mají vlastní řádek `sessions` (přihlášení nezruší dřívější přihlášení, `app_src/src/modules/auth/db/repository.ts:40-50`). Kód: odhlášení maže jen řádek své cookie (`app_src/src/modules/auth/api.ts:61-64`), spec o druhém prohlížeči při odhlášení mlčí (štítek `kód`; opačný případ, změnu hesla, ošetřuje US-08/AK6).
- **Kroky:**
  1. Majitelka se přihlásí v kontextu A a v kontextu B; test ověří správu v obou a v databázi dva řádky `sessions` s různým otiskem.
  2. Majitelka v kontextu A klikne na „Odhlásit“.
  3. Test v kontextu A ověří formulář „Přihlášení“.
  4. Majitelka v kontextu B obnoví `/sprava`.
- **Očekávaný výsledek:** V kontextu A přihlášení přestalo platit. V kontextu B je pořád vidět správa, protože odhlášení zrušilo jen přihlášení z A.
- **Důkaz:** stav stránky v obou kontextech; databáze: řádek `sessions` s otiskem cookie z A neexistuje, řádek s otiskem cookie z B existuje

## TC-08-10: Změna hesla zruší všechna dosavadní přihlášení

- **AK:** US-08/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-08-09: dva kontexty A a B (dva prohlížeče), v obou se majitelka přihlásí krokem 1; test má původní heslo z `ownerPassword`. Nové heslo si test vyrobí (náhodné, 20 znaků, jiné než původní). Heslo se mění stejnou funkcí jako příkaz na serveru (Společné zásady), která smaže všechny řádky `sessions`, i cizí; proto test před krokem 2 přečte celou tabulku `sessions` a jsou-li v ní jiné platné řádky než dva z kroku 1, je výsledek `BLOKOVÁNO: v databázi jsou cizí přihlášení, která změna hesla smaže`. Teardown vrátí původní `password_hash` a `updated_at` příkazem `UPDATE` z hodnot uložených před krokem 2 (ne funkcí `setOwnerPassword`) a smaže session podle otisků cookie testu.
- **Kroky:**
  1. Majitelka se přihlásí v kontextu A a v kontextu B; test ověří správu v obou, že v databázi jsou dva řádky `sessions` těchto přihlášení, a přečte `owner.password_hash` a `owner.updated_at` (text).
  2. Správce změní heslo na nové (funkce `setOwnerPassword`).
  3. Majitelka obnoví `/sprava` v kontextu A a pak v kontextu B.
  4. Test začne čekat na odpověď akce tohoto odeslání; majitelka v kontextu A zadá původní heslo a klikne na „Přihlásit“; test vyhodnotí odpověď (stav `error`, bez `Set-Cookie`) a teprve pak `alert`.
  5. Test znovu začne čekat na novou odpověď akce; majitelka v kontextu A zadá nové heslo a klikne na „Přihlásit“; test vyhodnotí odpověď (200, `Set-Cookie`, `x-action-redirect` na `/sprava`) i výslednou stránku.
  6. Majitelka v kontextu B obnoví `/sprava`.
- **Očekávaný výsledek:** Po změně hesla je v obou kontextech vidět formulář „Přihlášení“, žádná správa; obě dosavadní přihlášení přestala platit (AK6). Původní heslo nepřihlásí, hláška „Nesprávné heslo.“. Nové heslo přihlásí a ukáže správu. Kontext B po přihlášení v A stále ukazuje formulář „Přihlášení“: nové přihlášení v jednom prohlížeči druhému přihlášení neobnoví, v B by se majitelka musela přihlásit sama.
- **Důkaz:** stav stránky v obou kontextech po změně, po původním a po novém heslu; databáze: po změně hesla nemá žádný ze dvou zapsaných otisků cookie řádek `sessions`, `owner.password_hash` se změnil a `owner.updated_at` je novější; po novém přihlášení nový řádek `sessions`

## TC-08-11: Přihlášení vytvořené s dřívějším heslem neplatí, ani když jeho řádek zůstal

- **AK:** US-08/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** nový kontext bez cookies (jako TC-08-01); přihlášení je krok 1. Teardown vrátí `owner.updated_at` podle Společných zásad. Kód: platnost session vyžaduje, aby `sessions.password_set_at` bylo shodné s `owner.updated_at` (`app_src/src/modules/auth/db/repository.ts:54-61`, `db/schema.ts:17-18`); tak nepřežije přihlášení, které se se změnou hesla minulo (souběh). Test tento stav vyrobí přímo: řádek session nechá a změní jen `owner.updated_at` o jednu sekundu dopředu, po testu vrátí původní hodnotu.
- **Kroky:**
  1. Majitelka se přihlásí správným heslem; test ověří správu a přečte řádek `sessions` a `owner.updated_at`.
  2. Test posune `owner.updated_at` o jednu sekundu dopředu.
  3. Majitelka obnoví `/sprava`.
  4. Test vrátí původní `owner.updated_at` (v plné přesnosti databáze, bez převodu přes JavaScript `Date`; stejný návrat provede teardown fixtury `testOwner` i při pádu, Společné zásady, „Úklid“).
  5. Majitelka obnoví `/sprava`.
- **Očekávaný výsledek:** Po kroku 3 je místo správy formulář „Přihlášení“, i když řádek session existuje a ještě nevypršel (verze hesla nesedí, AK6). Po kroku 5 je správa zase vidět, protože verze znovu sedí (kontrola, že důvodem byla verze hesla, ne něco jiného).
- **Důkaz:** stav stránky v krocích 3 a 5; databáze: řádek `sessions` existuje po celou dobu, `expires_at` je v budoucnu, `owner.updated_at` je v kroku 3 jiné než `sessions.password_set_at`

## TC-08-12: Přihlášení rozpracované při změně hesla se nezaloží

- **AK:** US-08/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** nový kontext bez cookies (jako TC-08-01). Kód (štítek `kód`, spec Z-1/AK6 říká jen „změna hesla zruší všechna přihlášení“): přihlášení nejdřív ověří heslo (`app_src/src/modules/auth/api.ts:42-46`) a teprve potom vloží řádek `sessions` jen tehdy, když uložený otisk hesla je pořád ten ověřený; jinak vrátí `LOGIN_FAILED` (`app_src/src/modules/auth/db/repository.ts:38-50`). Přihlášení, které se se změnou hesla minulo, tedy nesmí přežít. Souběh vynutí test: v samostatné transakci drží `LOCK TABLE sessions IN ACCESS EXCLUSIVE MODE`. První příkaz vkládání session je `DELETE FROM sessions` (`repository.ts:42`), který chce zámek `ROW EXCLUSIVE`, a ten je s tímto zámkem v konfliktu (dokumentace PostgreSQL, „Table-Level Locks“, Context7, 2026-12-12), takže přihlášení po ověření hesla čeká. Heslo se při čekání mění přímo příkazem `UPDATE owner` (jiný `password_hash`, `updated_at = now()`), ne funkcí `setOwnerPassword`, která maže `sessions` a čekala by na zámek také. Původní `password_hash` a `updated_at` test uloží před zásahem a teardown je vrátí podle Společných zásad; zámek se uvolní i při pádu (konec transakce v teardownu).
- **Kroky:**
  1. Majitelka otevře `/sprava` bez přihlášení; test ověří formulář „Přihlášení“, přečte množinu otisků v `sessions` a `owner.password_hash` a `owner.updated_at` (text).
  2. Test v samostatné transakci vezme zámek tabulky `sessions`.
  3. Test začne čekat na odpověď akce; majitelka zadá správné heslo a klikne na „Přihlásit“.
  4. Test počká v `pg_locks` (nejvýš 30 sekund), až se objeví nepřidělená žádost o zámek na `sessions`; když se neobjeví, je to pád („přihlášení nedošlo k vložení session“), ne `BLOKOVÁNO`.
  5. Test v jiném spojení změní `owner.password_hash` a `owner.updated_at` a ověří, že se změna uložila.
  6. Test ukončí transakci se zámkem.
  7. Test vyhodnotí odpověď akce: HTTP 200, tělo ve stavu `error` s kódem `LOGIN_FAILED`, bez `Set-Cookie`; potom ověří hlášku s rolí `alert`.
  8. Majitelka obnoví `/sprava`.
- **Očekávaný výsledek:** Přihlášení rozpracované v okamžiku změny hesla se nezaloží: odpověď je chyba, v prohlížeči není cookie `__Host-session`, po obnovení je vidět formulář „Přihlášení“ a žádná správa (AK6: s dřívějším heslem nezačne platit žádné přihlášení).
- **Důkaz:** žádost o zámek v `pg_locks` (krok 4); změněný řádek `owner` před uvolněním zámku; odpověď akce (200, `LOGIN_FAILED`, bez `Set-Cookie`); stav stránky; `context.cookies()` bez `__Host-session`; databáze: množina otisků v `sessions` stejná jako v kroku 1 (žádný nový řádek)

## TC-08-13: Zápis blokace přihlášení neprodlouží

- **AK:** US-08/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** nový kontext bez cookies (jako TC-08-01); přihlášení je krok 1. Přihlášení se posune `UPDATE … RETURNING` podle bodu „Čas“ tak, aby od přihlášení uplynulo 11 hodin 30 minut (`created_at = now() - interval '11 hours 30 minutes'`, `expires_at = now() + interval '30 minutes'`); rezerva 30 minut stačí na celou práci, proto tu pojistka času není. Den D vybere test sám: první den od 30 dní dopředu, který podle databáze nemá žádnou rezervaci `pending` ani `confirmed` a žádnou blokaci; blokuje se „Celý den“, takže nevznikne dvoukrokové potvrzení (`app_src/src/modules/bookings/api.ts:505-517`) ani chyba času v den přechodu (`prague-time.ts:66`). Zápisová operace majitelky: přidání a odebrání blokace přes `/sprava/blokace` (její správnost patří US-13; tady je to práce, při které se přihlášení nesmí prodloužit). Nové ID blokace test zjistí jako rozdíl množiny ID v `blocks` před přidáním a po něm; úklid i v teardownu je podle tohoto ID (ne podle času), řádky `audit_log` se neuklízejí.
- **Kroky:**
  1. Majitelka se přihlásí správným heslem (odpověď akce podle Společných zásad).
  2. Test posune řádek své session příkazem s `RETURNING` a zapíše vrácený `expires_at`; vybere den D a zapíše ID řádků v `blocks`.
  3. Majitelka otevře `/sprava/blokace`, zaškrtne „Celý den“, zvolí den D a odešle; test vyhodnotí odpověď akce a ověří, že je blokace v seznamu.
  4. Test přečte ID nové blokace a řádek `audit_log` `block.created` s tímto ID; přečte `expires_at` session.
  5. Majitelka blokaci odebere; test vyhodnotí odpověď akce a ověří, že ze seznamu zmizela.
  6. Test ověří, že řádek `blocks` s ID neexistuje, a přečte `expires_at` session.
  7. Majitelka otevře `/sprava/klienti`; test ověří stav stránky.
- **Očekávaný výsledek:** Přidání i odebrání blokace proběhlo jako přihlášené, správa je vidět na každé stránce (na `/sprava/blokace` a `/sprava/klienti` navigace „Správa“, bod „Co je správa viditelná“) a formulář „Přihlášení“ se neukáže. Majitelka je stále přihlášená (AK3), práce včetně zápisů přihlášení neprodloužila.
- **Důkaz:** odpovědi obou akcí; stav stránky po každém kroku; databáze: nová blokace s ID z kroku 4 vznikla (`block.created` v `audit_log` podle tohoto ID) a po kroku 5 neexistuje; `expires_at` po přidání, po odebrání i na konci je shodné s hodnotou z `RETURNING` a je v budoucnu
