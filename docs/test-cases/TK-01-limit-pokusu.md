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
- **Jak aplikace počítá (kód, na čem stojí hranice).** Každé přihlášení nejdřív zapíše řádek do `login_attempts` (`succeeded = false`) a smaže řádky starší než 15 minut všech adres (`app_src/src/modules/auth/db/repository.ts:11-16`). Potom spočítá neúspěšné řádky mladší než 15 minut: z adresy a na celém účtu; započítává i právě zapsaný řádek (`repository.ts:18-27`). Zamčeno je při víc než 5 z adresy nebo víc než 20 celkem (`app_src/src/modules/auth/domain/login-limit.ts:3-8`). Zamčený pokus končí kódem `LOGIN_LOCKED` a heslo se nekontroluje; jeho řádek zůstává `succeeded = false` (proto se počítá, AK7). Řádek se přepíše na `succeeded = true` jen po úspěšném přihlášení (`api.ts:38-52`). Okno i čas řádku řídí hodiny databáze (`now()`), ne hodiny serveru; test proto posouvá `attempted_at` v databázi (`docs/decisions.md`, „Řízení času aplikace“, bod 3) a `serverClock` nepoužívá. Hranice 15 minut: řádek se počítá, dokud `attempted_at > now() - 15 minut`, takže test používá věk 14 a 16 minut, ne přesně 15 (při přesných 15 minutách by výsledek závisel na tom, kolik času uteklo mezi příkazem a pokusem).
- **Adresa.** Adresa klienta je první položka hlavičky `x-forwarded-for` (`app_src/src/app/request-guard.ts:22-25`; Next.js čte hlavičku funkcí `headers()`, Context7). Každý test používá jedinečné adresy z rozsahu pro dokumentaci (203.0.113.0/24, 198.51.100.0/24), každou jen pro jednu úlohu; hlavičku bez adresy sada netestuje (`docs/decisions.md`, Technické otázky ze story).
- **Stav před testem a po něm.** Limit účtu 20 počítá neúspěchy všech adres napříč testy. Test proto na začátku smaže všechny řádky `login_attempts` a po sobě je smaže také; sada běží s jedním workerem (`playwright.config.ts:23`, podle `docs/decisions.md`), takže se testy nepřekrývají. Seed „předchozích neúspěchů“ jsou řádky vložené přímo do databáze (`succeeded = false`, `attempted_at = now() - 1 minuta`, pokud test case neříká jinak); zbytek jsou skutečné pokusy přes aplikaci. Řádky `sessions`, které test vytvořil, smaže podle otisku své cookie.
- **Přihlášení bez prohlížeče.** Přihlášení je serverová akce Next.js: POST na `/sprava` s hlavičkou `next-action` a tělem `multipart/form-data`. Test nechá jedno přihlášení se špatným heslem proběhnout v prohlížeči z vlastní adresy zachycení (ta se nepočítá do žádné úlohy a uklidí se), zachytí požadavek (adresa, všechny hlavičky včetně `origin`, `next-action`, `content-type` s hranicí, tělo) a pošle jeho kopie mimo prohlížeč (fixtura `request`). U kopie vymění hodnotu pole s heslem (pole, jehož hodnota je heslo zadané při zachycení; jméno určí builder z těla) a hlavičku `x-forwarded-for`. `origin` ponechá (bez něj aplikace odmítne požadavek, `request-guard.ts:8-18`).
- **Co je odpověď.** Každé odeslání se dokládá vlastní odpovědí serveru. Odpověď je HTTP 200; jiný stav je pád testu, ne `BLOKOVÁNO`. Tři druhy výsledku: (1) špatné heslo: tělo nese `LOGIN_FAILED`, bez `Set-Cookie`; (2) zamčeno: tělo nese `LOGIN_LOCKED`, bez `Set-Cookie`; (3) přihlášení: hlavička `Set-Cookie` s `__Host-session` a hlavička `x-action-redirect` na `/sprava` (`app_src/src/app/actions.ts:80-88`). Přesný tvar těla a hlaviček určuje Next.js a z kódu aplikace se nedá přečíst; test ho ověří na zachyceném odeslání (špatné heslo nese `"code":"LOGIN_FAILED"`), a když tvar nesedí, je výsledek `BLOKOVÁNO: tvar odpovědi serverové akce`. `Set-Cookie` se čte ze syrových hlaviček (`headersArray()`).
- **Hlášky v prohlížeči (kód).** `LOGIN_FAILED` = „Nesprávné heslo.“, `LOGIN_LOCKED` = „Příliš mnoho pokusů. Zkuste to prosím znovu za 15 minut.“ (`app_src/src/texts/cs.ts:447-448`; spec znění nepředepisuje). Zobrazují se v prvku s rolí `alert` (`app_src/src/app/sprava/login-form.tsx:16`).
- **Heslo majitelky.** Správné heslo je fixtura `ownerPassword`; špatné je jedinečný náhodný řetězec o 20 znacích. Hesla nejsou v souborech. Test heslo nemění.
- **Souběh.** Souběžné pokusy se odesílají jedním `Promise.all` z již připravených požadavků (zachycení i seed hotové předem). Protože záznam pokusu vzniká před spočítáním (`repository.ts:9-16`) a zůstává neúspěšný až do úspěchu, platí pro jakékoli proložení: kdo projde kontrolou limitu, vidí při spočítání nejvýš limit, takže projde nejvýš tolik pokusů, kolik limit dovolí. Test proto neověřuje přesné pořadí, jen počty (nejvýš N „špatné heslo“, ostatní „zamčeno“).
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
  1. Majitelka otevře `/sprava` a pětkrát po sobě zadá špatné heslo a klikne na „Přihlásit“; po každém čeká na hlášku s rolí `alert`.
  2. Majitelka zadá správné heslo a klikne na „Přihlásit“.
  3. Test počká na hlášku s rolí `alert` a ověří stav stránky.
  4. Test z kontextu prohlížeče přečte cookie.
- **Očekávaný výsledek:** Po pěti neúspěších je u každého hláška „Nesprávné heslo.“. Šestý pokus se správným heslem ukáže hlášku „Příliš mnoho pokusů. Zkuste to prosím znovu za 15 minut.“ Dál je vidět formulář „Přihlášení“, není navigace „Správa“ ani tlačítko „Odhlásit“, cookie `__Host-session` v prohlížeči není.
- **Důkaz:** stav stránky a text hlášky; databáze: počet `sessions` beze změny, adresa A má 6 řádků `login_attempts`, všechny `succeeded = false`

## TC-01-83: Zámek platí jen pro adresu, která překročila limit

- **AK:** TK-01/AK5
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresy A a B; test vloží do `login_attempts` 5 neúspěšných řádků adresy A (seed).
- **Kroky:**
  1. Test pošle z adresy A kopii se správným heslem.
  2. Test pošle z adresy B kopii se správným heslem.
  3. Test přečte řádky `login_attempts` obou adres a řádek `sessions` podle otisku cookie z kroku 2.
- **Očekávaný výsledek:** Z adresy A: „zamčeno“, bez cookie. Z adresy B: přihlášení se povede (cookie `__Host-session`), protože limit 5 se počítá na jednu adresu (AK5, „z jedné IP adresy“); čtyři cizí adresy ani účet 20 nepřekročí.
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
- **Předpoklady:** čistá tabulka; adresa A; zachycené přihlášení. Kód: do limitu se počítají jen neúspěšné řádky mladší než 15 minut, úspěšné pokusy neresetují čítač (`repository.ts:18-27`); spec mlčí (štítek `kód`).
- **Kroky:**
  1. Test pošle z adresy A čtyři kopie se špatným heslem.
  2. Test pošle pátou kopii se správným heslem (přihlášení).
  3. Test pošle šestou kopii se špatným heslem.
  4. Test pošle sedmou kopii se špatným heslem.
  5. Test pošle osmou kopii se správným heslem.
- **Očekávaný výsledek:** Pokus 2 se přihlásí. Pokus 3 je „špatné heslo“ (pátý neúspěch, na limitu). Pokus 4 je „zamčeno“ (šestý neúspěch). Pokus 5 je „zamčeno“, bez `Set-Cookie`.
- **Důkaz:** odpovědi pěti kroků; databáze: adresa A má 4+1+1+1 = 7 řádků `succeeded = false` a 1 řádek `succeeded = true`; počet `sessions` vzrostl jen o řádek z kroku 2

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
  5. Test pošle osmou kopii se správným heslem.
  6. Test znovu spočítá řádky.
- **Očekávaný výsledek:** Pokusy 6 a 7 jsou „zamčeno“. V záznamu je po kroku 4 sedm neúspěšných pokusů adresy A (AK7) a žádný úspěšný. Osmý pokus je také „zamčeno“, adresa zůstává zablokovaná; po kroku 6 je v záznamu osm neúspěšných.
- **Důkaz:** odpovědi; databáze: počet řádků adresy A s `succeeded = false` = 7 po kroku 4 a 8 po kroku 6, bez řádku `succeeded = true`; počet `sessions` beze změny

## TC-01-87: Pokusy starší než 15 minut se do limitu nepočítají

- **AK:** TK-01/AK8
- **Typ:** pozitivní
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresa A; zachycené přihlášení.
- **Kroky:**
  1. Test pošle z adresy A pět kopií se špatným heslem.
  2. Test posune `attempted_at` všech pěti řádků adresy A o 16 minut do minulosti.
  3. Test pošle kopii se správným heslem z adresy A.
  4. Test přečte řádky `login_attempts` adresy A.
- **Očekávaný výsledek:** Pět neúspěchů starších než 15 minut se do limitu nepočítá: přihlášení se správným heslem projde (`Set-Cookie`, `x-action-redirect`) (AK8).
- **Důkaz:** odpověď kroku 3; databáze: existuje řádek `sessions` s otiskem cookie; adresa A má řádek `succeeded = true` (starší pokusy aplikace smazala při dalším pokusu, `repository.ts:13`; test na smazání netrvá, jen to hlásí, pokud k němu došlo)

## TC-01-88: Z pěti neúspěchů se nepočítá jen ten starý

- **AK:** TK-01/AK8
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresa A; zachycené přihlášení; seed: 1 neúspěšný řádek adresy A starý 16 minut a 4 neúspěšné řádky mladé 1 minutu.
- **Kroky:**
  1. Test pošle z adresy A kopii se správným heslem.
  2. Test přečte řádky `login_attempts` adresy A.
- **Očekávaný výsledek:** V okně jsou jen 4 neúspěchy (pátý starší než 15 minut se nepočítá), proto se správné heslo přijme (jako v AK6).
- **Důkaz:** odpověď (`Set-Cookie`); databáze: existuje řádek `sessions` s otiskem cookie, adresa A má 4 mladé neúspěšné řádky a 1 úspěšný

## TC-01-89: Pokusy mladší než 15 minut se do limitu počítají

- **AK:** TK-01/AK8
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresa A; zachycené přihlášení; seed: 5 neúspěšných řádků adresy A starých 14 minut (stále v okně).
- **Kroky:**
  1. Test pošle z adresy A kopii se správným heslem.
  2. Test přečte řádky `login_attempts` adresy A a počet řádků `sessions`.
- **Očekávaný výsledek:** Pokusy staré 14 minut se počítají: přihlášení se odmítne („zamčeno“, bez `Set-Cookie`). Protějšek k TC-01-87 ukazuje, že hranice je kolem 15 minut, ne dřív.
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
- **Důkaz:** odpověď (`LOGIN_LOCKED`); databáze: počet `sessions` beze změny, počet neúspěšných řádků celkem 21, každá ze čtyř seedovaných adres má 5, adresa N 1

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
- **Předpoklady:** čistá tabulka; zachycené přihlášení; seed: 20 neúspěšných řádků ze čtyř adres (5 z každé) starých 14 minut; nové adresy N1 a N2.
- **Kroky:**
  1. Test pošle z adresy N1 kopii se správným heslem.
  2. Test posune `attempted_at` všech 20 seedovaných řádků o další 2 minuty do minulosti (celkem 16 minut).
  3. Test pošle z adresy N2 kopii se správným heslem.
  4. Test přečte řádky `login_attempts` a počet řádků `sessions`.
- **Očekávaný výsledek:** Krok 1: „zamčeno“ (20 neúspěchů v okně, s vlastním 21). Krok 3: přihlášení se povede (starší pokusy se nepočítají, v okně jsou jen neúspěšný pokus N1 a vlastní pokus N2, tedy 2 neúspěchy).
- **Důkaz:** obě odpovědi; databáze: po kroku 1 chybí řádek `sessions`, po kroku 3 existuje řádek `sessions` s otiskem cookie z N2 a adresa N2 má řádek `succeeded = true`

## TC-01-93: Deset souběžných špatných pokusů z jedné adresy projde kontrolou hesla nejvýš jednou

- **AK:** TK-01/AK11
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; adresa A; zachycené přihlášení; seed: 4 neúspěšné řádky adresy A (mladé 1 minutu); připraveno 10 kopií se špatným heslem (každé jiné špatné heslo).
- **Kroky:**
  1. Test odešle 10 kopií z adresy A současně (jedním `Promise.all`) a počká na všechny odpovědi.
  2. Test spočítá odpovědi podle druhu (`LOGIN_FAILED`, `LOGIN_LOCKED`).
  3. Test přečte řádky `login_attempts` adresy A.
  4. Test pošle z adresy A kopii se správným heslem.
- **Očekávaný výsledek:** Všechny odpovědi mají stav 200. Heslo se zkontroluje nejvýš u jednoho pokusu: nejvýš jedna odpověď je „špatné heslo“, ostatní (aspoň devět) „zamčeno“ (AK11). V záznamu je z adresy A celkem 14 neúspěšných pokusů (4 seed + 10). Následný pokus se správným heslem je „zamčeno“.
- **Důkaz:** počty druhů odpovědí; databáze: adresa A má 14 řádků `succeeded = false` po kroku 3 a 15 po kroku 4, žádný `succeeded = true`; počet `sessions` beze změny

## TC-01-94: Souběžné pokusy z čistých adres nepřekročí limit účtu

- **AK:** TK-01/AK12
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** čistá tabulka; zachycené přihlášení; seed: 18 neúspěšných řádků ze šesti adres, z každé 3 (mladé 1 minutu); deset dalších čistých adres C1 až C10; připraveno 10 kopií se špatným heslem, každá z jiné adresy C; adresa N11 pro závěrečný pokus.
- **Kroky:**
  1. Test odešle 10 kopií z adres C1 až C10 současně (jedním `Promise.all`) a počká na všechny odpovědi.
  2. Test spočítá odpovědi podle druhu.
  3. Test spočítá neúspěšné řádky celkem a podle adres.
  4. Test pošle z adresy N11 kopii se správným heslem.
  5. Test pošle z adresy C1 kopii se správným heslem.
- **Očekávaný výsledek:** Všechny odpovědi mají stav 200. Heslo se zkontroluje nejvýš u dvou pokusů (limit účtu 20 se nepřekročí): nejvýš dvě odpovědi „špatné heslo“, ostatní (aspoň osm) „zamčeno“ (AK12). Neúspěšných řádků je celkem 28 a každá adresa C má právě jeden. Každý další pokus s tímto účtem se odmítne i se správným heslem: pokusy v krocích 4 a 5 jsou „zamčeno“, bez `Set-Cookie`.
- **Důkaz:** počty druhů odpovědí; databáze: 28 řádků `succeeded = false` po kroku 3, 30 po kroku 5, žádný `succeeded = true`; počet `sessions` beze změny
