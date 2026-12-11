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
- **Co je „správa viditelná“ a co ne.** Nadpis „Správa rezervací“ (`app_src/src/app/sprava/page.tsx:9`) stojí na stránce vždy, i bez přihlášení, takže nic nedokazuje. Správu dokazuje to, co se vykreslí jen po ověření přihlášení na serveru (`admin-section.tsx:43-53`): navigace s názvem „Správa“ (`texts.admin.nav.label`), tlačítko „Odhlásit“ a přehled dnů (`data-testid="overview-day"`). Bez přihlášení stránka místo toho ukáže formulář s nadpisem „Přihlášení“ a polem „Heslo“ a nic z uvedeného (štítek `kód`: texty z `app_src/src/texts/cs.ts:48-56`, spec znění nepředepisuje). Nepřihlášený přístup na `/sprava` nepřesměruje: odpoví HTTP 200 a formulář vykreslí na téže adrese (`admin-section.tsx:47`; v aplikaci není middleware ani `proxy`, ověřeno vyhledáním v `app_src/src`).
- **Jak vzniká a končí přihlášení (kód, na čem stojí test casy).** Správné heslo: server vloží do tabulky `sessions` řádek s otiskem SHA-256 náhodného obsahu cookie, s `created_at` a `expires_at = now() + 12 hodin` podle hodin databáze (`app_src/src/modules/auth/db/repository.ts:7, 40-50`), nastaví cookie `__Host-session` a přesměruje na `/sprava` (`app_src/src/app/actions.ts:81-88`). Platnost: řádek existuje, `expires_at > now()` (hodiny databáze) a `password_set_at` je shodné s `owner.updated_at` (`repository.ts:54-61`); kontrola platnost neprodlužuje. Odhlášení smaže řádek této session a cookie a přesměruje na `/sprava` (`actions.ts:91-97`, `repository.ts:63-65`). Změna hesla příkazem na serveru (`app_src/scripts/owner-set-password.mjs:34-54`) v jedné transakci změní otisk hesla, nastaví `owner.updated_at` a smaže všechny řádky `sessions`.
- **Čas (odchylka od zadání dávky, vědomá).** Zadání dávky chtělo posouvat hodiny serveru (`serverClock`). U vypršení přihlášení to nejde: o platnosti rozhodují hodiny databáze (`now()` v SQL, `repository.ts:7, 59`), ne `Date` v Node, který `serverClock` posouvá (`docs/decisions.md`, „Řízení času aplikace“, bod 1 a 3; ověřeno čtením kódu, během ne). Test proto podle bodu 3 těchto rozhodnutí posune uložené časy řádku své session v databázi (`created_at`, `expires_at`); hodiny serveru a databáze nechá být. Cookie v prohlížeči zůstane s původním datem konce (nastavuje se z `expires_at` v okamžiku přihlášení, `actions.ts:86`), takže test ukáže, že přihlášení vyprší na serveru, ne tím, že prohlížeč cookie zahodil. Posun se dělá jen na řádku, který test sám založil (podle otisku obsahu jeho cookie).
- **Pokusy o přihlášení a jejich úklid.** Každé přihlášení zapíše řádek do `login_attempts` s adresou z hlavičky `x-forwarded-for` (`actions.ts:75`, `request-guard.ts:22-25`; test ji posílá vlastní, `docs/strategy.md`, oddíl 7). Neúspěšné pokusy se počítají za 15 minut na adresu (limit 5) a na celý účet (limit 20, TK-01), napříč všemi testy. Test proto neudělá z jedné adresy víc než 4 neúspěšné pokusy a po sobě smaže řádky `login_attempts` své adresy, aby neúspěchy jedněch testů neuzamkly účet dalším. Limity samy se tu netestují (TK-01).
- **Pomocníci, které sada zatím nemá (jen pojmenování pro buildera).** Page object přihlášení a správy (formulář, hláška s rolí `alert`, tlačítko „Odhlásit“, navigace, přehled); fixtura `testOwner` v `support/` se čtením a posunem řádku `sessions` podle otisku cookie, počtem řádků `login_attempts` podle adresy a jejich úklidem, nastavením hesla funkcí `setOwnerPassword` z `app_src/scripts/owner-set-password.mjs` (tu už používá `scripts/lib/test-db.mjs`; příkaz `npm run owner:set-password` je interaktivní, test volá jeho jádro) s vrácením původního hesla po testu; druhý kontext prohlížeče se stejnou hlavičkou `x-forwarded-for`.
- **Cookie `Secure` přes `http://127.0.0.1`.** Aplikace nastavuje cookie jako `Secure` a sada běží přes `http://127.0.0.1` (`playwright.config.ts:15`). Neověřeno, zda Chromium takovou cookie uloží. Když odpověď na správné heslo cookie nastaví, ale prohlížeč ji neuloží (`context.cookies()` je bez `__Host-session`), je výsledek `BLOKOVÁNO: prohlížeč neukládá Secure cookie z http://127.0.0.1`, ne pád testu a ne nová hodnota do testu.
- **Odpověď, která není očekávaná.** Odpověď aplikace, která není HTTP 200 nebo ukazuje něco jiného, než říká test case, je pád testu, ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen chybějící prostředí (databáze, klíč, cookie podle bodu výše).

## TC-08-01: Správné heslo přihlásí a ukáže správu rezervací

- **AK:** US-08/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** žádná platná session v prohlížeči; heslo majitelky z fixtury `ownerPassword`; test si zapamatuje počet řádků `sessions`.
- **Kroky:**
  1. Majitelka otevře `/sprava` bez přihlášení.
  2. Test ověří, že je vidět formulář „Přihlášení“ a že není navigace „Správa“, tlačítko „Odhlásit“ ani přehled dnů.
  3. Majitelka zadá správné heslo a klikne na „Přihlásit“.
  4. Test počká na výsledek přihlášení (navigace „Správa“ je vidět).
  5. Test přečte cookie `__Host-session` z kontextu prohlížeče a spočítá z ní otisk SHA-256.
- **Očekávaný výsledek:** Majitelka je přihlášená a vidí správu rezervací: navigaci „Správa“, tlačítko „Odhlásit“ a přehled dnů (`overview-day`). Formulář „Přihlášení“ ani hláška chyby tam není (AK1). Adresa je `/sprava`.
- **Důkaz:** stav stránky podle bodu „Co je správa viditelná“ před přihlášením (formulář, žádná správa) a po něm (správa, žádný formulář); databáze: tabulka `sessions` má o jeden řádek víc a existuje řádek s otiskem cookie, `expires_at - created_at` je právě 12 hodin a `expires_at` je v budoucnu; tabulka `login_attempts` má pro adresu testu jeden řádek `succeeded = true`

## TC-08-02: Přihlášení z podstránky správy skončí na přehledu

- **AK:** US-08/AK1
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** jako TC-08-01. Kód: každé úspěšné přihlášení přesměruje na `/sprava` (`app_src/src/app/actions.ts:88`), spec o cíli mlčí (štítek `kód`). Podstránka správy bez přihlášení ukáže stejný formulář (`app_src/src/app/sprava/klienti/clients-section.tsx:13`).
- **Kroky:**
  1. Majitelka bez přihlášení otevře `/sprava/klienti`.
  2. Test ověří, že je vidět formulář „Přihlášení“ a není navigace „Správa“.
  3. Majitelka zadá správné heslo a klikne na „Přihlásit“.
  4. Test počká na navigaci „Správa“.
- **Očekávaný výsledek:** Majitelka je přihlášená a vidí správu rezervací. Adresa je `/sprava` (ne `/sprava/klienti`) a je vidět přehled dnů.
- **Důkaz:** stav stránky (navigace, přehled dnů, žádný formulář) a adresa; databáze: nový řádek `sessions`

## TC-08-03: Špatné heslo nepřihlásí

- **AK:** US-08/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-08-01; test si zapamatuje počet řádků `sessions`.
- **Kroky:**
  1. Majitelka otevře `/sprava` bez přihlášení.
  2. Zadá heslo, které nikdy nenastavila (jedinečný náhodný řetězec o délce 20 znaků), a klikne na „Přihlásit“.
  3. Test počká na hlášku s rolí `alert`.
  4. Test ověří stav stránky.
- **Očekávaný výsledek:** Majitelka se nepřihlásí (AK2). Hláška s rolí `alert` má celý text „Nesprávné heslo.“ (`app_src/src/texts/cs.ts:447`, štítek `kód`: spec znění nepředepisuje). Dál je vidět formulář „Přihlášení“; není navigace „Správa“, tlačítko „Odhlásit“ ani přehled dnů. V prohlížeči není cookie `__Host-session`.
- **Důkaz:** stav stránky a hláška; databáze: počet řádků `sessions` se nezměnil, v `login_attempts` je pro adresu testu jeden řádek `succeeded = false`

## TC-08-04: Heslo, které se správnému jen podobá, nepřihlásí; správné poté ano

- **AK:** US-08/AK2
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-08-03. Varianty vznikají ze správného hesla z fixtury `ownerPassword`: (a) správné heslo s mezerou na konci, (b) správné heslo bez posledního znaku, (c) správné heslo se změněnou velikostí prvního písmene, (d) správné heslo s jedním znakem na konci navíc. Čtyři neúspěšné pokusy z jedné adresy jsou pod limitem 5 (TK-01), takže páté, správné přihlášení není zamčené (`app_src/src/modules/auth/domain/login-limit.ts`, hranici hlídá TK-01).
- **Kroky:**
  1. Majitelka otevře `/sprava` bez přihlášení.
  2. Pro každou variantu (a) až (d) zvlášť: zadá heslo, klikne na „Přihlásit“ a test počká na hlášku s rolí `alert`.
  3. Po poslední variantě zadá správné heslo a klikne na „Přihlásit“.
- **Očekávaný výsledek:** Žádná z variant nepřihlásí, u každé je hláška „Nesprávné heslo.“ a formulář „Přihlášení“; mezera na konci se neořezává (hesla se porovnávají přesně). Správné heslo po čtyřech neúspěších přihlásí a ukáže správu (AK1).
- **Důkaz:** stav stránky po každé variantě; databáze: po čtyřech pokusech 0 nových řádků `sessions` a 4 řádky `login_attempts` této adresy s `succeeded = false`, po správném hesle nový řádek `sessions` a pátý pokus `succeeded = true`

## TC-08-05: Prázdné heslo se neodešle a nepřihlásí

- **AK:** US-08/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-08-03. Pole „Heslo“ je povinné (`required`, `app_src/src/app/sprava/login-form.tsx:20`); prohlížeč prázdné odeslání zastaví.
- **Kroky:**
  1. Majitelka otevře `/sprava` bez přihlášení.
  2. Nechá pole „Heslo“ prázdné a klikne na „Přihlásit“.
  3. Test ověří stav stránky a že neodešel žádný požadavek na server s odesláním formuláře (zachycení požadavků kontextu).
- **Očekávaný výsledek:** Majitelka se nepřihlásí; zůstane formulář „Přihlášení“ a pole „Heslo“ je neplatné (HTML kontrola povinného pole). Žádná správa.
- **Důkaz:** stav stránky (formulář, pole neplatné, žádná správa); žádný požadavek POST na `/sprava`; databáze: pro adresu testu 0 řádků `login_attempts` a počet řádků `sessions` beze změny

## TC-08-06: Po 11 hodinách a 58 minutách je majitelka stále přihlášená, i když pracuje

- **AK:** US-08/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** majitelka je přihlášená (jako TC-08-01). Časy se posouvají podle bodu „Čas“ ve Společných zásadách: test v databázi posune `created_at` i `expires_at` řádku této session tak, aby od přihlášení uplynulo 11 hodin 58 minut (do konce zbývají 2 minuty; pevných 11:59 z AK se nepoužívá, aby test stihl proběhnout před koncem platnosti, a protože pro AK platí „méně než 12 hodin“).
- **Kroky:**
  1. Majitelka se přihlásí správným heslem.
  2. Test zapíše `expires_at` své session.
  3. Test posune časy řádku své session o 11 hodin 58 minut zpět.
  4. Majitelka pracuje: otevře `/sprava`, přepne přehled na denní a pak na týdenní pohled a otevře `/sprava/klienti` a `/sprava/blokace`; po každém kroku test ověří stav stránky.
  5. Test znovu přečte `expires_at` své session.
- **Očekávaný výsledek:** Na každé stránce je vidět správa (navigace „Správa“, tlačítko „Odhlásit“), formulář „Přihlášení“ se neukáže; majitelka je stále přihlášená (AK3). Práce přihlášení neprodloužila.
- **Důkaz:** stav stránky po každém kroku; databáze: řádek session existuje a `expires_at` po práci je stejné jako po posunu, tedy přihlášení se prací neprodloužilo (a je v budoucnu, jinak by stránky ukázaly formulář)

## TC-08-07: Po 12 hodinách přihlášení vyprší a práce ho neprodloužila

- **AK:** US-08/AK4
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-08-06. Hranice podle kódu: platí jen, dokud `expires_at > now()` (`app_src/src/modules/auth/db/repository.ts:59`), tedy při přesně 12 hodinách (`expires_at = created_at + 12 h = now()`) už neplatí. Test posune řádek své session tak, aby od přihlášení uplynulo právě 12 hodin: `created_at = now() - 12 hodin`, `expires_at = now()` (jedním příkazem, čas databáze v okamžiku příkazu; další dotaz aplikace už vidí `now()` pozdější).
- **Kroky:**
  1. Majitelka se přihlásí správným heslem a test zapíše `created_at` a `expires_at` své session.
  2. Majitelka pracuje: otevře `/sprava/klienti` a `/sprava/blokace` a vrátí se na `/sprava`; test ověří, že je vidět správa, a znovu přečte `expires_at`.
  3. Test posune časy řádku své session tak, aby uplynulo právě 12 hodin.
  4. Majitelka obnoví stránku `/sprava`.
  5. Majitelka otevře `/sprava/klienti`.
  6. Test přečte cookie v prohlížeči.
  7. Majitelka se znovu přihlásí správným heslem.
- **Očekávaný výsledek:** Po kroku 1 a 2 je `expires_at` přesně o 12 hodin později než `created_at` a práce ho nezměnila (doba se neprodlužuje). Po kroku 4 a 5 je místo správy vidět formulář „Přihlášení“, není navigace ani tlačítko „Odhlásit“; přihlášení vypršelo, i když majitelka stále pracovala (AK4). Cookie v prohlížeči je pořád přítomná (vypršelo to na serveru). Po novém přihlášení je správa vidět (nová session).
- **Důkaz:** stav stránky; databáze: `expires_at - created_at` = 12 hodin před posunem, `expires_at` neměnné po práci, po posunu `expires_at <= now()`; `context.cookies()` obsahuje `__Host-session`; po novém přihlášení nový řádek `sessions` s jiným otiskem

## TC-08-08: Po odhlášení přihlášení přestane platit okamžitě

- **AK:** US-08/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** majitelka je přihlášená (jako TC-08-01); test si zapíše obsah cookie `__Host-session` a jeho otisk SHA-256.
- **Kroky:**
  1. Majitelka se přihlásí správným heslem; test přečte cookie.
  2. Majitelka klikne na „Odhlásit“.
  3. Test počká, až je vidět formulář „Přihlášení“, a ověří, že není navigace „Správa“ ani přehled dnů.
  4. Test přečte cookie v prohlížeči a řádek `sessions`.
  5. Test pošle požadavek `GET /sprava` bez prohlížeče s hlavičkou `Cookie: __Host-session=<zapsaný obsah>` a s adresou v `x-forwarded-for`.
  6. Test pošle stejný požadavek na `/sprava/klienti`.
- **Očekávaný výsledek:** Po odhlášení se zobrazí formulář „Přihlášení“ na adrese `/sprava`. Cookie v prohlížeči není. Starý obsah cookie, poslaný znovu, nepřihlásí: obě odpovědi mají stav HTTP 200, obsahují formulář „Přihlášení“ a neobsahují tlačítko „Odhlásit“ ani navigaci „Správa“ (AK5: přihlášení přestalo platit okamžitě, ne až s koncem platnosti).
- **Důkaz:** stav stránky; `context.cookies()` bez `__Host-session`; databáze: řádek `sessions` s otiskem původního cookie neexistuje a `expires_at` byl před odhlášením v budoucnu (přihlášení neskončilo časem); těla odpovědí na požadavky se starou cookie; kontrolní větev: tentýž požadavek s cookie zapsanou před odhlášením, odeslaný před krokem 2, vrací správu (test tak ví, že hlavička cookie v tomto tvaru funguje)

## TC-08-09: Odhlášení v jednom prohlížeči neukončí přihlášení v druhém

- **AK:** US-08/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** dva samostatné kontexty prohlížeče (A a B) se stejnou adresou v `x-forwarded-for`; v obou se majitelka přihlásila správným heslem a obě mají vlastní řádek `sessions` (přihlášení nezruší dřívější přihlášení, `app_src/src/modules/auth/db/repository.ts:40-50`). Kód: odhlášení maže jen řádek své cookie (`app_src/src/modules/auth/api.ts:61-64`), spec o druhém prohlížeči při odhlášení mlčí (štítek `kód`; opačný případ, změnu hesla, ošetřuje US-08/AK6).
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
- **Předpoklady:** jako TC-08-09: majitelka je přihlášená ve dvou kontextech A a B (dva prohlížeče) a test má původní heslo z `ownerPassword`. Nové heslo si test vyrobí (náhodné, 20 znaků, jiné než původní). Heslo se mění stejnou funkcí jako příkaz na serveru (Společné zásady); původní heslo se po testu vrátí a tím se smažou i všechny session, které test založil.
- **Kroky:**
  1. Majitelka se přihlásí v kontextu A a v kontextu B; test ověří správu v obou a že v databázi jsou dva řádky `sessions` těchto přihlášení.
  2. Správce změní heslo na nové (funkce `setOwnerPassword`).
  3. Majitelka obnoví `/sprava` v kontextu A a pak v kontextu B.
  4. Majitelka v kontextu A zadá původní heslo a klikne na „Přihlásit“.
  5. Majitelka v kontextu A zadá nové heslo a klikne na „Přihlásit“.
  6. Majitelka v kontextu B obnoví `/sprava`.
- **Očekávaný výsledek:** Po změně hesla je v obou kontextech vidět formulář „Přihlášení“, žádná správa; obě dosavadní přihlášení přestala platit (AK6). Původní heslo nepřihlásí, hláška „Nesprávné heslo.“. Nové heslo přihlásí a ukáže správu. Kontext B po přihlášení v A stále ukazuje formulář „Přihlášení“: nové přihlášení v jednom prohlížeči druhému přihlášení neobnoví, v B by se majitelka musela přihlásit sama.
- **Důkaz:** stav stránky v obou kontextech po změně, po původním a po novém heslu; databáze: po změně hesla nemá žádný ze dvou zapsaných otisků cookie řádek `sessions`, `owner.password_hash` se změnil a `owner.updated_at` je novější; po novém přihlášení nový řádek `sessions`

## TC-08-11: Přihlášení vytvořené s dřívějším heslem neplatí, ani když jeho řádek zůstal

- **AK:** US-08/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** majitelka je přihlášená (jako TC-08-01). Kód: platnost session vyžaduje, aby `sessions.password_set_at` bylo shodné s `owner.updated_at` (`app_src/src/modules/auth/db/repository.ts:54-61`, `db/schema.ts:17-18`); tak nepřežije přihlášení, které se se změnou hesla minulo (souběh). Test tento stav vyrobí přímo: řádek session nechá a změní jen `owner.updated_at` o jednu sekundu dopředu, po testu vrátí původní hodnotu.
- **Kroky:**
  1. Majitelka se přihlásí správným heslem; test ověří správu a přečte řádek `sessions` a `owner.updated_at`.
  2. Test posune `owner.updated_at` o jednu sekundu dopředu.
  3. Majitelka obnoví `/sprava`.
  4. Test vrátí původní `owner.updated_at`.
  5. Majitelka obnoví `/sprava`.
- **Očekávaný výsledek:** Po kroku 3 je místo správy formulář „Přihlášení“, i když řádek session existuje a ještě nevypršel (verze hesla nesedí, AK6). Po kroku 5 je správa zase vidět, protože verze znovu sedí (kontrola, že důvodem byla verze hesla, ne něco jiného).
- **Důkaz:** stav stránky v krocích 3 a 5; databáze: řádek `sessions` existuje po celou dobu, `expires_at` je v budoucnu, `owner.updated_at` je v kroku 3 jiné než `sessions.password_set_at`
