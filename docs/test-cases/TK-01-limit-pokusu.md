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

## TC-01-81: Šestý pokus ze stejné adresy se správným heslem se po pěti neúspěších odmítne

- **AK:** TK-01/AK5
- **Typ:** pozitivní
- **Vrstva:** API, databáze
- **Předpoklady:** Adresa A, ze které dosud nikdo nezkoušel přihlášení. Test si zapamatuje, jaká přihlášení v databázi jsou.
- **Kroky:**
  1. Test pošle z adresy A pět pokusů se špatným heslem, každý až po odpovědi na předchozí.
  2. Test pošle z adresy A šestý pokus se správným heslem.
  3. Test přečte z databáze pokusy adresy A a přihlášení.
- **Očekávaný výsledek:** Prvních pět odpovědí je „špatné heslo“. Šestá je „zamčeno“ a nenastaví cookie. Přihlášení se odmítlo a žádné nové přihlášení nevzniklo (AK5).
- **Důkaz:** Odpovědi serveru; databáze: adresa A má 6 neúspěšných pokusů a žádný úspěšný, v přihlášeních není žádný nový řádek.

## TC-01-82: Zamčená adresa v prohlížeči ukáže hlášku a správu nepustí

- **AK:** TK-01/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Adresa A, ze které dosud nikdo nezkoušel přihlášení; prohlížeč majitelky se na server hlásí z adresy A. Test si zapamatuje, jaká přihlášení v databázi jsou.
- **Kroky:**
  1. Majitelka otevře `/sprava`.
  2. Pětkrát po sobě: majitelka zadá špatné heslo a klikne na „Přihlásit“. Po každém pokusu test počká na odpověď serveru a až pak čte hlášku.
  3. Majitelka zadá správné heslo a klikne na „Přihlásit“. Test počká na odpověď serveru.
  4. Test zkontroluje hlášku a stránku.
  5. Test přečte cookie prohlížeče.
- **Očekávaný výsledek:** Po každém z prvních pěti pokusů je vidět hláška „Nesprávné heslo.“. Šestý pokus se správným heslem ukáže hlášku „Příliš mnoho pokusů. Zkuste to prosím znovu za 15 minut.“ (znění hlášek je štítek `kód`, specifikace ho nepředepisuje). Dál je vidět formulář „Přihlášení“, není vidět navigace „Správa“ ani tlačítko „Odhlásit“ a cookie `__Host-session` v prohlížeči není.
- **Důkaz:** Pohled majitelky: hlášky a stránka. Odpovědi šesti odeslání (pětkrát „špatné heslo“, jednou „zamčeno“ bez cookie). Databáze: adresa A má 6 neúspěšných pokusů a žádný úspěšný, v přihlášeních není žádný nový řádek.

## TC-01-83: Zámek platí jen pro adresu, která překročila limit

- **AK:** TK-01/AK5
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Adresy A a B, ze kterých dosud nikdo nezkoušel přihlášení. Test zapíše do databáze 5 neúspěšných pokusů adresy A staré asi minutu.
- **Kroky:**
  1. Test pošle z adresy A pokus se správným heslem.
  2. Test pošle z adresy B pokus se správným heslem.
  3. Test přečte z databáze pokusy obou adres a najde přihlášení vzniklé v kroku 2.
- **Očekávaný výsledek:** Z adresy A: „zamčeno“, bez cookie. Z adresy B: přihlášení se povede, protože limit 5 platí pro jednu adresu (AK5: „z jedné IP adresy“) a limit účtu 20 není překročený (v databázi je 6 neúspěšných pokusů).
- **Důkaz:** Odpověď A („zamčeno“) a odpověď B (cookie a přesměrování do správy); databáze: adresa A má 6 neúspěšných pokusů, adresa B jeden úspěšný, existuje přihlášení s otiskem cookie z kroku 2.

## TC-01-84: Pátý pokus se správným heslem po čtyřech neúspěších projde

- **AK:** TK-01/AK6
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Adresa A, ze které dosud nikdo nezkoušel přihlášení.
- **Kroky:**
  1. Test pošle z adresy A čtyři pokusy se špatným heslem, každý až po odpovědi na předchozí.
  2. Test pošle z adresy A pátý pokus se správným heslem.
  3. Test přečte z databáze pokusy adresy A a najde přihlášení podle otisku cookie.
- **Očekávaný výsledek:** Čtyři odpovědi „špatné heslo“, pátá je přihlášení (cookie a přesměrování do správy). Přihlášení se povedlo (AK6).
- **Důkaz:** Odpovědi serveru; databáze: adresa A má 4 neúspěšné pokusy a 1 úspěšný, existuje přihlášení s otiskem cookie.

## TC-01-85: Úspěšné přihlášení předchozí neúspěchy nesmaže

- **AK:** TK-01/AK5, TK-01/AK6
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Adresa A, ze které dosud nikdo nezkoušel přihlášení. Z kódu (štítek `kód`, specifikace mlčí): do limitu se počítají jen neúspěšné pokusy mladší než 15 minut, úspěšné pokusy čítač nenulují.
- **Kroky:**
  1. Test pošle z adresy A pokusy 1 až 4 se špatným heslem, každý až po odpovědi na předchozí.
  2. Test pošle pokus 5 se správným heslem.
  3. Test z cookie spočítá otisk (SHA-256) a najde přihlášení s tímto otiskem.
  4. Test pošle pokus 6 se špatným heslem.
  5. Test pošle pokus 7 se špatným heslem.
  6. Test pošle pokus 8 se správným heslem.
  7. Test přečte z databáze pokusy adresy A.
- **Očekávaný výsledek:** Pokusy 1 až 4: „špatné heslo“. Pokus 5: přihlášení se povede. Pokus 6: „špatné heslo“ (pátý neúspěch, ještě na limitu). Pokus 7: „zamčeno“ (šestý neúspěch). Pokus 8: „zamčeno“, bez cookie. Každou z osmi odpovědí test ověří zvlášť.
- **Důkaz:** Odpovědi serveru všech osmi pokusů; databáze: adresa A má 7 neúspěšných pokusů (4 + pokusy 6, 7 a 8) a 1 úspěšný; přihlášení s otiskem z kroku 3 existuje a v přihlášeních po kroku 6 nepřibyl žádný další nový řádek.

## TC-01-86: Odmítnuté pokusy se počítají jako neúspěšné a adresa zůstává zablokovaná

- **AK:** TK-01/AK7
- **Typ:** pozitivní
- **Vrstva:** API, databáze
- **Předpoklady:** Adresa A, ze které dosud nikdo nezkoušel přihlášení. Test si zapamatuje, jaká přihlášení v databázi jsou.
- **Kroky:**
  1. Test pošle z adresy A pět pokusů se špatným heslem.
  2. Test pošle z adresy A šestý pokus se špatným heslem (odmítnutý).
  3. Test pošle z adresy A sedmý pokus se správným heslem (odmítnutý).
  4. Test spočítá pokusy adresy A podle stavu.
  5. Test v databázi „zestárne“ dva z prvních pěti neúspěšných pokusů na víc než 15 minut.
  6. Test pošle z adresy A osmý pokus se správným heslem.
  7. Test přečte z databáze pokusy adresy A, které jsou mladší než 15 minut.
- **Očekávaný výsledek:** Pokusy 6 a 7 jsou „zamčeno“. Po kroku 4 má adresa A v záznamu sedm neúspěšných pokusů a žádný úspěšný (AK7). Osmý pokus je také „zamčeno“, adresa zůstává zablokovaná. V krocích 5 a 6 jsou do limitu v okně započítány 3 původní pokusy, 2 odmítnuté a osmý, tedy 6 neúspěšných, víc než 5. Kdyby aplikace jeden z odmítnutých pokusů nezapočítala, bylo by jich 5 a správné heslo by prošlo.
- **Důkaz:** Odpovědi serveru; databáze: po kroku 4 má adresa A 7 neúspěšných a žádný úspěšný pokus; po kroku 6 je v okně 6 neúspěšných a žádný úspěšný; v přihlášeních není žádný nový řádek.

## TC-01-87: Pokusy starší než 15 minut se do limitu nepočítají

- **AK:** TK-01/AK8
- **Typ:** pozitivní
- **Vrstva:** API, databáze
- **Předpoklady:** Adresa A, ze které dosud nikdo nezkoušel přihlášení.
- **Kroky:**
  1. Test pošle z adresy A pět pokusů se špatným heslem.
  2. Test v databázi „zestárne“ všech pět pokusů na víc než 15 minut.
  3. Test pošle z adresy A pokus se správným heslem.
  4. Test přečte z databáze pokusy adresy A.
- **Očekávaný výsledek:** Pět neúspěchů starších než 15 minut se do limitu nepočítá: přihlášení se správným heslem projde (AK8).
- **Důkaz:** Odpověď serveru z kroku 3 (cookie a přesměrování); databáze: existuje přihlášení s otiskem cookie a adresa A má úspěšný pokus. Starší pokusy aplikace při dalším pokusu smaže; test na smazání netrvá.

## TC-01-88: Z pěti neúspěchů se nepočítá jen ten starý

- **AK:** TK-01/AK8
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Adresa A, ze které dosud nikdo nezkoušel přihlášení. Test zapíše do databáze 1 neúspěšný pokus adresy A starý víc než 15 minut a 4 neúspěšné pokusy staré asi minutu. Před odesláním ověří počet a stáří.
- **Kroky:**
  1. Test pošle z adresy A pokus se správným heslem.
  2. Test přečte z databáze pokusy adresy A.
- **Očekávaný výsledek:** V okně jsou jen 4 neúspěchy (pátý je starší než 15 minut a nepočítá se), proto se správné heslo přijme (jako v AK6).
- **Důkaz:** Odpověď serveru (cookie a přesměrování); databáze: existuje přihlášení s otiskem cookie, adresa A má 4 mladé neúspěšné pokusy a 1 úspěšný.

## TC-01-89: Pokusy mladší než 15 minut se do limitu počítají

- **AK:** TK-01/AK8
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Adresa A, ze které dosud nikdo nezkoušel přihlášení. Test zapíše do databáze 5 neúspěšných pokusů adresy A starých těsně pod 15 minut. Před odesláním ověří počet a stáří.
- **Kroky:**
  1. Test pošle z adresy A pokus se správným heslem.
  2. Test přečte z databáze pokusy adresy A a přihlášení.
- **Očekávaný výsledek:** Pokusy těsně pod 15 minut se počítají: přihlášení se odmítne („zamčeno“, bez cookie). Je to protějšek k TC-01-87: hranice je kolem 15 minut, ne dřív.
- **Důkaz:** Odpověď serveru („zamčeno“); databáze: adresa A má 5 starších a 1 nový neúspěšný pokus a žádný úspěšný, v přihlášeních není žádný nový řádek.

## TC-01-90: Dvacet neúspěchů z různých adres zamkne účet i pro novou adresu

- **AK:** TK-01/AK9
- **Typ:** pozitivní
- **Vrstva:** API, databáze
- **Předpoklady:** Čtyři adresy, ze kterých dosud nikdo nezkoušel přihlášení, a nová adresa N. Test zapíše do databáze 20 neúspěšných pokusů, z každé ze čtyř adres 5 (limit adresy se tím nepřekročí, zámek může způsobit jen součet). Pokusy jsou staré asi minutu. Před odesláním ověří počet a rozložení.
- **Kroky:**
  1. Test pošle z adresy N pokus se správným heslem.
  2. Test přečte z databáze pokusy a přihlášení.
- **Očekávaný výsledek:** Přihlášení se odmítne („zamčeno“, bez cookie), protože s právě zapsaným pokusem je neúspěchů 21 (AK9).
- **Důkaz:** Odpověď serveru („zamčeno“); databáze: každá ze čtyř adres má 5 neúspěšných pokusů, adresa N 1, dohromady 21; v přihlášeních není žádný nový řádek.

## TC-01-91: Devatenáct neúspěchů z různých adres účet nezamkne

- **AK:** TK-01/AK10
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Čtyři adresy, ze kterých dosud nikdo nezkoušel přihlášení, adresa Z a nová adresa N. Test zapíše do databáze 19 neúspěšných pokusů ze čtyř adres (5, 5, 5, 4) a jeden úspěšný pokus adresy Z, vše staré asi minutu. Před odesláním ověří počet a rozložení.
- **Kroky:**
  1. Test pošle z adresy N pokus se správným heslem.
  2. Test přečte z databáze pokusy a najde přihlášení podle otisku cookie.
- **Očekávaný výsledek:** Přihlášení se povede, protože s právě zapsaným pokusem je neúspěchů 20, tedy na limitu, ne přes něj (AK10). Úspěšný pokus adresy Z se do limitu nepočítá: v okně je 21 pokusů, ale jen 20 neúspěšných.
- **Důkaz:** Odpověď serveru (cookie a přesměrování); databáze: existuje přihlášení s otiskem cookie, adresa N má úspěšný pokus.

## TC-01-92: Pokusy z různých adres starší než 15 minut se do limitu účtu nepočítají

- **AK:** TK-01/AK9, TK-01/AK8
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Čtyři adresy, ze kterých dosud nikdo nezkoušel přihlášení, a nové adresy N1 a N2. Test zapíše do databáze 20 neúspěšných pokusů, z každé ze čtyř adres 5, starých těsně pod 15 minut. Před krokem 1 ověří počet, rozložení a stáří a zapamatuje si, jaká přihlášení v databázi jsou.
- **Kroky:**
  1. Test pošle z adresy N1 pokus se správným heslem.
  2. Test přečte z databáze přihlášení.
  3. Test v databázi „zestárne“ všech 20 zapsaných pokusů na víc než 15 minut.
  4. Test pošle z adresy N2 pokus se správným heslem.
  5. Test přečte z databáze pokusy a najde přihlášení podle otisku cookie z kroku 4.
- **Očekávaný výsledek:** Krok 1: „zamčeno“ (20 neúspěchů v okně a vlastní pokus, tedy 21). V kroku 2 nevzniklo žádné nové přihlášení. Krok 4: přihlášení se povede, protože starší pokusy se nepočítají a v okně jsou jen neúspěšný pokus adresy N1 a vlastní pokus adresy N2.
- **Důkaz:** Obě odpovědi serveru; databáze: po kroku 1 žádný nový řádek přihlášení; po kroku 4 existuje přihlášení s otiskem cookie z adresy N2 a adresa N2 má úspěšný pokus.

## TC-01-93: Deset souběžných špatných pokusů z jedné adresy projde kontrolou hesla nejvýš jednou

- **AK:** TK-01/AK11
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Adresa A, ze které dosud nikdo nezkoušel přihlášení. Test zapíše do databáze 4 neúspěšné pokusy adresy A staré asi minutu a ověří, že adresa A má právě tyto čtyři pokusy. Test si zapamatuje, jaká přihlášení v databázi jsou. Deset pokusů se špatným heslem, každý s jiným heslem.
- **Kroky:**
  1. Test zamkne v databázi tabulku pokusů, aby se požadavky na serveru zdržely.
  2. Test odešle z adresy A všech deset pokusů najednou a počká, až aspoň dva požadavky čekají na zámek.
  3. Test zámek uvolní a počká na všech deset odpovědí.
  4. Test spočítá odpovědi podle druhu.
  5. Test přečte z databáze pokusy adresy A.
  6. Test pošle z adresy A pokus se správným heslem.
- **Očekávaný výsledek:** Heslo se zkontroluje nejvýš u jednoho z pokusů: nejvýš jedna odpověď je „špatné heslo“ a ostatní (aspoň devět) jsou „zamčeno“ (AK11). V záznamu je z adresy A celkem 14 neúspěšných pokusů (4 zapsané a 10 nových). Následný pokus se správným heslem je „zamčeno“.
- **Důkaz:** Počty druhů odpovědí serveru (všechny mají stav 200); databáze: adresa A má po kroku 5 čtrnáct neúspěšných pokusů, deset z nich s novým `id`, a po kroku 6 patnáct; žádný úspěšný pokus; v přihlášeních není žádný nový řádek. Počet skutečných kontrol hesla test odečte jen z odpovědí „špatné heslo“.

## TC-01-94: Souběžné pokusy z čistých adres nepřekročí limit účtu

- **AK:** TK-01/AK12
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** Šest adres, ze kterých dosud nikdo nezkoušel přihlášení, deset dalších čistých adres C1 až C10 a adresa N11. Test zapíše do databáze 18 neúspěšných pokusů ze šesti adres, z každé 3, staré asi minutu, a ověří počet a rozložení. Test si zapamatuje, jaká přihlášení v databázi jsou. Deset pokusů se špatným heslem, každý z jiné adresy C.
- **Kroky:**
  1. Test zamkne v databázi tabulku pokusů, aby se požadavky na serveru zdržely.
  2. Test odešle z adres C1 až C10 všech deset pokusů najednou a počká, až aspoň dva požadavky čekají na zámek.
  3. Test zámek uvolní a počká na všech deset odpovědí.
  4. Test spočítá odpovědi podle druhu a neúspěšné pokusy celkem a podle adres.
  5. Test pošle z adresy N11 pokus se správným heslem.
  6. Test pošle z adresy C1 pokus se správným heslem.
- **Očekávaný výsledek:** Heslo se zkontroluje nejvýš u dvou pokusů (limit účtu 20 se nepřekročí): nejvýš dvě odpovědi jsou „špatné heslo“, ostatní (aspoň osm) „zamčeno“ (AK12). Neúspěšných pokusů vlastních adres je dohromady 28 a každá adresa C má právě jeden. Každý další pokus s tímto účtem se odmítne i se správným heslem: pokusy v krocích 5 a 6 jsou „zamčeno“, bez cookie.
- **Důkaz:** Počty druhů odpovědí serveru; databáze: u vlastních adres 28 neúspěšných pokusů po kroku 4 a 30 po kroku 6, deset nových `id` v kroku 4; žádný úspěšný pokus; v přihlášeních není žádný nový řádek.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Čísla test casů.** TK-01 používá čísla od 61 (tato druhá dávka od 81), protože TK nemá vlastní předponu a číslo 01 sdílí s US-01; stejně jako TK-04.
- **Jak aplikace počítá (kód, na čem stojí hranice).** Každé přihlášení nejdřív smaže řádky starší než 15 minut všech adres a zapíše řádek do `login_attempts` (`succeeded = false`; `app_src/src/modules/auth/db/repository.ts:11-16`). Potom spočítá neúspěšné řádky mladší než 15 minut: z adresy a na celém účtu; započítává i právě zapsaný řádek (`repository.ts:18-27`). Zamčeno je při víc než 5 z adresy nebo víc než 20 celkem (`app_src/src/modules/auth/domain/login-limit.ts:3-8`). Zamčený pokus končí kódem `LOGIN_LOCKED` a heslo se nekontroluje (`api.ts:39-40`: kontrola limitu je před hledáním hesla); jeho řádek zůstává `succeeded = false` (proto se počítá, AK7). Řádek se přepíše na `succeeded = true` jen po úspěšném přihlášení (`api.ts:38-52`).
- **Čas.** Okno i čas řádku řídí hodiny databáze (`now()`), ne hodiny serveru; test proto posouvá `attempted_at` v databázi (`docs/decisions.md`, „Řízení času aplikace“, bod 3) a `serverClock` nepoužívá. Řádek se počítá, dokud `attempted_at > now() - 15 minut`; řádek přesně 15 minut starý se už nepočítá, ale ještě se nesmazal (maže se `attempted_at < now() - 15 minut`, `repository.ts:6, 13, 20`). Test proto používá věk 14 minut 55 sekund („těsně pod“, v okně) a 15 minut 5 sekund („víc než 15 minut“, mimo okno), ne přesně 15. Vzorek se nastaví databázovým `now()` v okamžiku vložení nebo posunu (`attempted_at = now() - interval '14 minutes 55 seconds'`). Pět sekund je kompromis: menší rozdíl by dělal test náchylný na pomalý počítač, větší rozdíl by nepoznal posun hranice o pár sekund. Posun okna o méně než pět sekund test nepozná; AK ho nežádá.
- **Kontrola vzorku.** Těsně před odesláním a těsně po přijetí odpovědi test přečte `now()` z databáze; u řádků „těsně pod“ musí platit, že po odpovědi je řádek ještě mladší než 15 minut, u řádků „víc než 15 minut“ že před odesláním už starší než 15 minut byl. Když to neplatí (prostředí je příliš pomalé, nebo je aplikace zpomalená), je to pád testu s chybou měření („vzorek přešel hranici okna“), ne `BLOKOVÁNO` a ne zelený test: pomalou aplikaci nesmí tahle kontrola skrýt. Seedy „mladé asi minutu“ tuto kontrolu nepotřebují.
- **Adresa.** Adresa klienta je první položka hlavičky `x-forwarded-for` (`app_src/src/app/request-guard.ts:22-25`; Next.js čte hlavičku funkcí `headers()`, Context7). Každý test si vybere náhodné adresy z rozsahů pro dokumentaci (203.0.113.0/24, 198.51.100.0/24), každou jen pro jednu úlohu, a před prvním použitím ověří, že v `login_attempts` nemají žádný řádek jakéhokoli stavu (včetně úspěšných). Obsazenou adresu nahradí jinou. Hlavička bez adresy se netestuje (`docs/decisions.md`, Technické otázky ze story).
- **Izolace tabulky pokusů.** Rozhodnutí hlavní relace (`docs/decisions.md`, 2026-12-12, „TK-01, výchozí stav `login_attempts`“): do limitů se počítají jen řádky `succeeded = false` mladší než okno 15 minut (`repository.ts:19-24`), úspěšná přihlášení jiných testů limit neovlivní. „Čistá“ adresa v Předpokladech znamená právě to ověření bez řádků. Před prvním požadavkem (včetně zachycení vzorového požadavku) test navíc ověří, že v `login_attempts` není žádný cizí řádek `succeeded = false` mladší než 15 minut (cizí = adresa, kterou test nepoužívá). Jinak je výsledek `BLOKOVÁNO: v login_attempts jsou cizí neúspěšné řádky v okně` se seznamem (adresa, stáří, stav); test nic nemaže a ostatní cizí řádky (úspěšné, nebo starší než okno, které aplikace sama maže) nechá být. Všechny počty řádků v test casech platí jen pro řádky vlastních adres, ne pro celou tabulku. Po testu, i když spadl nebo byl přerušen, smaže jen řádky svých ověřených adres (adresa zachycení a všechny adresy testu, i seedované). Sada běží s jedním workerem (`playwright.config.ts:23`, `docs/decisions.md`). Seed „neúspěšných pokusů“ jsou řádky vložené přímo do databáze (`succeeded = false`, `attempted_at = now() - 1 minuta`, pokud test case neříká jinak); zbytek jsou skutečné pokusy přes aplikaci. Seed úspěšného pokusu (TC-01-91) je řádek `succeeded = true`, také mladý asi minutu.
- **Nový pokus se pozná podle nového `id`, ne podle počtu řádků.** Aplikace před každým pokusem maže řádky starší než 15 minut všech adres, takže počet řádků po odeslání nemusí stoupnout o jeden (např. v TC-01-87 klesne z pěti na jeden, v TC-01-88 zůstane pět). Test si před odesláním zapamatuje `id` řádků svých adres a po odpovědi hledá nové `id` (u jednoho pokusu jedno, u souběhu deset nových `id` za celou sérii, jednotlivé přírůstky se u souběhu s odpověďmi nepárují). Počty „celkem“ v test casech se čtou po známém smazání starých řádků.
- **Zachycení vzorového požadavku zapíše vlastní pokus.** Přihlášení v prohlížeči při zachycení je neúspěšný pokus, který se počítá do limitu účtu. Hned po zachycení test ověří, že řádků adresy zachycení v `login_attempts` je právě jeden, s `succeeded = false`, a smaže ho (adresa byla ověřena jako prázdná, řádek je jeho). Před měřenou sérií test ještě ověří přesný počet a rozložení připravených pokusů (počet řádků vlastních adres celkem, podle adresy a stavu) proti tomu, co test case v Předpokladech uvádí; nesedí-li, je to pád testu „příprava pokusů nesouhlasí“, ne `BLOKOVÁNO`: výchozí stav už byl ověřen, seed vložil test sám.
- **Přihlášení bez prohlížeče.** Přihlášení je serverová akce Next.js: POST na `/sprava` s hlavičkou `next-action` a tělem `multipart/form-data`. Test nechá jedno přihlášení se špatným heslem proběhnout v prohlížeči z adresy zachycení, zachytí požadavek (adresa, všechny hlavičky včetně `origin`, `next-action`, `content-type` s hranicí, tělo) a pošle jeho kopie mimo prohlížeč (fixtura `request`). Kopii test sestaví znovu: tělo `multipart/form-data` složí s novou hranicí a hlavičky `content-type` i `content-length` nechá spočítat klientem (nekopíruje je). Vymění hodnotu pole s heslem (jméno pole určí builder z těla) a hlavičku `x-forwarded-for`. Hlavička `origin` musí přesně sedět s hostem požadavku včetně portu (např. `http://127.0.0.1:<port>`), jinak aplikace požadavek odmítne jako cizí (`request-guard.ts:8-18`: `new URL(origin).host` proti `x-forwarded-host` nebo `host`). Adresu, kterou aplikace opravdu viděla, test potvrdí novým `id` řádku této adresy (viz výše). Odpověď se vyhodnocuje bez následování přesměrování (`maxRedirects: 0`).
- **Co je odpověď.** Každé odeslání se dokládá vlastní odpovědí serveru. Odpověď je HTTP 200; jiný stav je pád testu. Odpověď s kódem `FOREIGN_REQUEST` nebo `UNEXPECTED` je také pád testu. Tři druhy výsledku: (1) špatné heslo: tělo nese `LOGIN_FAILED`, bez cookie `__Host-session`; (2) zamčeno: tělo nese `LOGIN_LOCKED`, bez cookie `__Host-session`; (3) přihlášení: hlavička `Set-Cookie` s `__Host-session` a hlavička `x-action-redirect`, jejíž část před středníkem je `/sprava` (`app_src/src/app/actions.ts:80-88`; Next.js za cestu připojí typ přesměrování, např. `/sprava;push`, ten test nekontroluje). Stav je i u přihlášení 200: požadavek s hlavičkou `next-action` je „fetch“ akce a Next.js přesměrování předává hlavičkou, ne stavem 303 (ověřeno v Next.js 16.4.5, `app_src/node_modules/next/dist/server/app-render/action-handler.js`, větev `isFetchAction`, řádky 860-864). Přesný tvar těla určuje Next.js a z kódu aplikace se nedá přečíst. Pořadí vyhodnocení: `BLOKOVÁNO: tvar odpovědi serverové akce` je jen výsledek zachyceného vzorového odeslání se špatným heslem, v jehož těle test nenajde `LOGIN_FAILED` (test pak neumí odpovědi číst). V měřené části je odpověď, která není ani přihlášení, ani `LOGIN_FAILED`, ani `LOGIN_LOCKED`, pád testu, ne `BLOKOVÁNO`; regrese aplikace (prázdná odpověď 200, nový chybový kód) se tak nemůže schovat za blokaci. `Set-Cookie` se čte ze syrových hlaviček (`headersArray()`).
- **Hlášky v prohlížeči (kód).** `LOGIN_FAILED` = „Nesprávné heslo.“, `LOGIN_LOCKED` = „Příliš mnoho pokusů. Zkuste to prosím znovu za 15 minut.“ (`app_src/src/texts/cs.ts:447-448`; spec znění nepředepisuje). Zobrazují se v prvku s rolí `alert` (`app_src/src/app/sprava/login-form.tsx:16`).
- **Formulář v prohlížeči (TC-01-82).** `LoginForm` je `useActionState` (`login-form.tsx:10`): hláška `alert` z minulého odeslání zůstává, dokud nedojde nová odpověď, a `LOGIN_FAILED` má pokaždé stejný text. Platí pravidlo pro formuláře správy (`docs/decisions.md`, 2026-12-12): před každým kliknutím test spustí `waitForResponse` na POST právě tohoto odeslání (vzor `submitAndWaitForReply` v `pages/booking-page.ts`), ověří stav 200 a kód v těle a až potom čte hlášku a databázi. Hláška z předchozího pokusu není výsledek.
- **Heslo majitelky.** Správné heslo je fixtura `ownerPassword`; špatné je jedinečný náhodný řetězec o 20 znacích (u souběhu každé jiné). Hesla nejsou v souborech. Test heslo nemění.
- **Řádky `sessions`: porovnávat množiny, ne počty.** Úspěšné přihlášení maže vypršelé cizí řádky (`repository.ts:42`), počet řádků proto může klesnout a stejný počet může skrýt výměnu staré session za novou. Tam, kde test case říká „v přihlášeních není žádný nový řádek“, test před prvním odesláním přečte množinu `token_hash` v `sessions` a po sérii ověří, že v ní není žádná hodnota, která předtím nebyla. Nová hodnota je pád testu a test ji smaže: vznikla jeho požadavkem (sada běží s jedním workerem) a bez cookie by ji jinak nešlo najít podle otisku. Řádek vzniklý úspěšným přihlášením testu se hledá podle otisku jeho cookie (SHA-256 hodnoty cookie, hex, `api.ts:35`) a po testu se smaže; cizí řádky se nemažou.
- **Souběh a jak se vynutí.** `Promise.all` samo neprokáže, že se požadavky na serveru překrývají (stejné upozornění je v `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md`). Test překryv vynutí jiným zámkem než TK-04. Aplikace při každém přihlášení nejdřív maže a vkládá do `login_attempts` (`repository.ts:11-15`; `delete` i `insert` berou na tabulce zámek `ROW EXCLUSIVE`, dokumentace PostgreSQL, Explicit Locking, Context7: `ROW EXCLUSIVE` je v konfliktu se `SHARE`, `SHARE ROW EXCLUSIVE`, `EXCLUSIVE` a `ACCESS EXCLUSIVE`; `delete` ho bere i když nesmaže žádný řádek). Test proto na spojení vlastníka otevře transakci a příkazem `lock table login_attempts in share row exclusive mode` zámek získá (čtení tabulky `select` blokováno není). Pak odešle všech deset kopií (požadavky se spustí bez čekání na jejich odpověď a pole spuštěných slibů se hned předá do `Promise.allSettled`, který se await-uje až po uvolnění zámku; `Promise.all` se nepoužije, aby případné odmítnutí neskončilo neošetřeným odmítnutím slibu). Zámek drží, dokud se v `pg_locks` neobjeví aspoň 2 neudělené žádosti o zámek `RowExclusiveLock` na relaci `login_attempts` (`locktype = 'relation'`, `relation = 'login_attempts'::regclass`, `granted = false`; čeká se přes `expect.poll` na stav databáze, ne pevný čas). Dvě, protože pool aplikace má jen dvě spojení (`app_src/src/db/client.ts:25`): víc čekajících žádostí než dvě nevznikne, ostatní požadavky čekají na volné spojení. Dokud je zámek držený, žádný požadavek nesmí být zodpovězen (jinak je to pád testu). Teprve pak test transakci zruší. Kdyby se do fronty na zámku nezařadily aspoň 2 žádosti do limitu čekání 5 s (pod `connectionTimeoutMillis: 10_000` poolu aplikace, `client.ts:25-26`), je to pád testu se zprávou „aplikace při přihlášení nesáhla na login_attempts“, ne `BLOKOVÁNO`: zámek drží test sám, takže příčina je v aplikaci. Úklid v `finally`: (1) zrušit transakci a ukončit spojení se zámkem, (2) nechat doběhnout všechny kopie (`Promise.allSettled`), i když jedna spadla, (3) teprve potom smazat řádky svých adres. Jinak by pozdní kopie zapsala řádek až po úklidu.
- **Co souběh dokazuje a co ne.** Zámek dokládá překryv aspoň dvou požadavků (dvě čekající žádosti v databázi); že zbylých osm už dorazilo na server, test nedokáže (pool má jen dvě spojení, ostatní čekají dřív), a sada nemá instrumentaci v aplikaci, kterou by příchod požadavků zachytila. AK11 a AK12 to nepotřebují: protože záznam pokusu vzniká před spočítáním (`repository.ts:9-16`) a zůstává neúspěšný až do úspěchu, platí pro jakékoli proložení, že kdo projde kontrolou limitu, vidí při spočítání nejvýš limit, takže projde nejvýš tolik pokusů, kolik limit dovolí. Test proto neověřuje pořadí, jen počty odpovědí. Počet skutečných ověření hesla dokládá počet odpovědí `LOGIN_FAILED` (v aplikaci je jiná cesta k `LOGIN_FAILED` jen po kontrole hesla nebo při chybějícím hesle, `api.ts:44-46, 50`); ostatní jsou `LOGIN_LOCKED`. Test nerozliší regresi „aplikace heslo ověří (vynaloží scrypt), ale vrátí `LOGIN_LOCKED`“: sada nemá instrumentaci, která by počet ověření hesla v aplikaci zaznamenala, a `app_src` se nemění. Dokládá jen odpověď, kterou klient vidí.
- **Pomocníci, které sada zatím nemá (jen pojmenování pro buildera).** Fixtura s přístupem k `login_attempts` (vložení řádků s adresou, věkem a stavem, posun `attempted_at`, nová `id` podle adresy, počty podle adresy, smazání řádků ověřených adres), `sessions` (množina `token_hash`, hledání podle otisku) a k odeslání zachyceného přihlášení z jiné adresy s jiným heslem; page object přihlášení (formulář „Přihlášení“, pole „Heslo“, tlačítko „Přihlásit“, hláška s rolí `alert`, rozpoznání správy podle navigace „Správa“ a tlačítka „Odhlásit“, jako v `docs/test-cases/US-08-prihlaseni-majitelky.md`).

### TC-01-81

- Pět pokusů po sobě, každý až po odpovědi na předchozí. Všech šest řádků adresy A je mladých, aplikace tedy nic nesmaže.

### TC-01-82

- Kontext prohlížeče s hlavičkou `x-forwarded-for` adresy A. Po zachycení odpovědi každého ze šesti odeslání ověřit stav 200 a kód v těle a u šestého i to, že odpověď nenese `Set-Cookie`. Cookie `__Host-session` v prohlížeči se čte z kontextu (`context.cookies()`).

### TC-01-83

- Seed 5 neúspěšných řádků adresy A (mladé asi minutu). Odpověď B: `Set-Cookie`, `x-action-redirect`; řádek `sessions` podle otisku cookie z B.

### TC-01-84

- Čtyři špatná hesla po sobě, pak správné. Hledání řádku `sessions` podle SHA-256 cookie.

### TC-01-85

- Otisk pro databázi je SHA-256 hodnoty cookie (hex), ne hodnota z hlavičky. Pokusy se číslují 1 až 8 (ne podle kroků). Čekané odpovědi: 1 až 4 `LOGIN_FAILED`, 5 přihlášení, 6 `LOGIN_FAILED`, 7 a 8 `LOGIN_LOCKED`. Řádky adresy A po pokusu 8: `succeeded = false` 4 + 3 = 7, `succeeded = true` 1 (všechny mladé, nic se nesmaže).

### TC-01-86

- Pořadí je důležité: dva z původních pěti řádků (jakékoli dva z kroku 1) se posunou na 15 minut 5 sekund starší až po sedmém pokusu a před osmým. Pak osmý pokus vidí v okně 3 původní + pokus 6 + pokus 7 + sebe = 6 > 5: „zamčeno“. Kdyby aplikace nezapočítala pokus 6 nebo pokus 7, viděla by 5 a správné heslo by prošlo. Aplikace při osmém pokusu staré řádky smaže (`repository.ts:13`); test po kroku 6 počítá jen řádky v okně (6) a na smazaných netrvá. Kontrola vzorku podle bodu „Kontrola vzorku“ (řádky „víc než 15 minut“ jsou před odesláním už starší).
- Po kroku 4: 7 řádků `succeeded = false` a žádný `succeeded = true` (nic se zatím nemazalo, všechny řádky jsou mladé).

### TC-01-87

- Pět řádků adresy A se posune na `now() - 15 minut 5 sekund`. Kontrola `now()` před a po odeslání podle bodu „Kontrola vzorku“.

### TC-01-88

- Seed: 1 řádek starý 15 minut 5 sekund, 4 řádky mladé asi minutu. Před odesláním ověřit počet a rozložení. Po odpovědi staré řádky aplikace smaže, test počítá jen řádky v okně: 4 neúspěšné a 1 úspěšný.

### TC-01-89

- Seed: 5 řádků starých 14 minut 55 sekund. Kontrola `now()` před a po odeslání, že žádný řádek nepřešel 15 minut. Po odpovědi: 5 starších + 1 nový, všechny `succeeded = false`.

### TC-01-90

- Seed: čtyři adresy po 5 řádcích (mladé asi minutu). Po odpovědi: vlastní řádky celkem 21 (4 × 5 + adresa N), `succeeded = false`.

### TC-01-91

- Seed: čtyři adresy s 5, 5, 5, 4 neúspěšnými řádky a adresa Z s jedním řádkem `succeeded = true`, vše mladé asi minutu. Pokus z adresy N vidí 19 + sebe = 20 neúspěšných (do limitu účtu nepatří řádek Z). Kdyby aplikace počítala do limitu i úspěšné řádky, viděla by 21 a pokus by odmítla.

### TC-01-92

- Dvacet seedovaných řádků staré 14 minut 55 sekund (v okně) při kroku 1, v kroku 3 se všech 20 posune na 15 minut 5 sekund. Kontrola `now()` před a po odeslání v kroku 1 (řádky těsně pod 15 minutami) i v kroku 4 (řádky víc než 15 minut). Krok 2 nezkoumá počet `sessions`, jen množinu `token_hash`.

### TC-01-93

- Seed 4 řádky adresy A (mladé asi minutu). Deset kopií se špatným heslem (každé jiné) z adresy A, zámek podle bodu „Souběh“. Po kroku 5 adresa A: 14 řádků `succeeded = false`, z toho 10 s novým `id`; po kroku 6: 15 a žádný `succeeded = true`.

### TC-01-94

- Výklad AK12 (rozhodnutí hlavní relace): AK u deseti souběžných pokusů nepíše, jaké heslo mají. Berou se špatná hesla, stejně jako v AK11, protože jen tak dává smysl závěr „každý další pokus s tímto účtem se odmítne i se správným heslem“. Pokus se správným heslem by se přihlásil a jeho řádek by přešel na `succeeded = true` (`api.ts:51`), takže by se přestal počítat; počet pokusů, které projdou kontrolou hesla, by pak horní mezí „nejvýš dva“ omezit nešel a odmítnutí dalších pokusů by záviselo na tom, kolik jich uspělo. Souběžná série se správnými hesly proto v testu není.
- Seed: šest adres po 3 řádcích (mladé asi minutu). Po kroku 4 vlastní řádky celkem 28 (18 + 10 nových), každá adresa C právě jeden. Po kroku 6 celkem 30.
