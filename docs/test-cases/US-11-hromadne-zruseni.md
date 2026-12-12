# Test casy: Hromadné zrušení rezervací ve dnech

Story: US-11

## Rozsah

- US-11/AK1
- US-11/AK2
- US-11/AK3
- US-11/AK4
- US-11/AK5
- US-11/AK18

## Odloženo

- US-11/AK6: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK7: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK8: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK9: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK10: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK11: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK12: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK13: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK14: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK15: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK16: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`
- US-11/AK17: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md`

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy této dávky i pro dávku `docs/test-cases/US-11-hromadne-smazani.md`, která na tyto zásady odkazuje. Dávka navazuje na `docs/test-cases/US-10-potvrzeni-a-zruseni.md` a `docs/test-cases/US-10-smazani-rezervace.md` a přebírá z nich beze změny: přihlášenou majitelku podle US-08, vlastní data a úklid, odpověď serveru čtenou z akce (každé odeslání vlastní odpovědí, HTTP 200; místo hledání podřetězců se čte strukturovaný výsledek, viz „Čtení odpovědí jako strukturovaného výsledku“), zachycení a opakování požadavku, tvar auditu podle akce, vynucení souběhu zámkem podle TK-04 (pool aplikace má 2 spojení, souběh jde doložit jen pro 2 transakce) a vyvolání selhání auditu podle `entity_id`. Tady jsou jen doplňky.

- **Stránka a prvky.** Obě operace jsou na jedné stránce `/sprava/zrusit-dny` (`app_src/src/app/sprava/zrusit-dny/page.tsx`, `cancel-range-section.tsx`): nadpis „Zrušit nebo smazat rezervace“ a pod ním dva formuláře. Formulář „Zrušit rezervace ve dnech“ (`cancel-range-form.tsx`) má pole „První den“ (typ `date`, povinné) a „Poslední den“ (nepovinné, u jednoho dne prázdné), tlačítko „Ukázat rezervace“ a po prvním kroku tlačítko „Zrušit vše“. Formulář „Smazat zrušené rezervace natrvalo“ (`delete-range-form.tsx`) má stejná pole, tlačítko „Ukázat zrušené rezervace“ a po prvním kroku „Smazat natrvalo“. Pole a nadpisy se na stránce opakují, proto se prvky hledají vždy uvnitř formuláře podle jeho přístupného názvu (`aria-labelledby`), seznamy podle `data-testid="affected"` (každý seznam je prvek s rolí `alert`; ve formuláři smazání jsou dva, seznam mazaných a seznam nezrušených, rozliší je nadpis). Texty („Počet rezervací: N“, „Rezervace jsou zrušené. Ozvěte se prosím těmto klientům:“, „V těchto dnech není žádná čekající ani potvrzená rezervace.“ a další) se berou z `data/` (zdroj `app_src/src/texts/cs.ts:161-198`, štítek `kód`: specifikace znění nepředepisuje). Položka seznamu má tvar „<datum a čas>–<konec>, <jméno>, <telefon>“ (`affected-bookings.tsx:13`); test hledá jedinečné jméno a telefon, ne celý řádek.
- **Dva kroky a otisk.** První odeslání („Ukázat …“) nic nemění: server vrátí stav `confirm` se seznamem a otiskem (`api.ts:788-790`, `admin-actions.ts:84`). Otisk je prostý text `JSON.stringify({operation, first, last, bookings: [[id, verze], …]})` bez podpisu (`api.ts:274-276, 789, 835`), seznam je seřazený podle začátku a `id`; test ho čte z odpovědi prvního kroku a podle ní vyhodnocuje (odpověď HTTP 200 s `"status":"confirm"` a `"fingerprint"`). Druhé odeslání („Zrušit vše“, „Smazat natrvalo“) pošle stejná pole `from`, `to` a navíc `confirm` s otiskem. Odpověď druhého kroku nese `"status":"saved"` (provedeno), `"status":"confirm"` (seznam se změnil, nový otisk) nebo `"status":"error"` s kódem. Přesměrování tu není. Tvar těla odpovědi se z kódu nedá určit (`admin-actions.ts:36-56` ukazuje jen typ); builder ho ověří při psaní testu. Položky `affected`, `done` a `kept` nesou `id`, jméno, telefon a časy, ne verzi (`contracts.ts:103`); dvojice `id` a verze jsou jen v otisku.
- **Čtení odpovědí jako strukturovaného výsledku.** Test nehledá podřetězce kdekoli v těle odpovědi, ale z těla odpovědi serverové akce přečte strukturovaný výsledek (`status`, `affected`, `done`, `kept`, `fingerprint`, u chyby `code`, tvar podle `admin-actions.ts:36-56, 83-87, 287-304`) a spáruje ho s konkrétním POST, na který čekal (každé odeslání vlastní odpovědí; odpověď jiného odeslání se nepřipustí). Tvar těla čtecího pomocníka se ladí při psaní testu na platném prvním a druhém kroku. Za běhu je každá odpověď, která není HTTP 200, nebo výsledek, který neodpovídá typu (chybí `status`, `fingerprint` u `confirm` apod.), **pád testu**, nikdy `BLOKOVÁNO`: za běhu nejde rozlišit nečitelný tvar od rozbité odpovědi aplikace (např. HTTP 500). Seznamy se porovnávají přesně: `affected` a `done` podle množiny `id` (a verzí, kde jsou v otisku), `kept` stejně; porovnává se i obsah v UI (jména a telefony položek) a otisk jako přesný text (`id` a verze v poli `bookings`). V test casech psané „odpověď s `"status":"…"`“ znamená tento strukturovaný výsledek.
- **Co operace zasáhne (kód, `api.ts:781-782`, `repository.ts:27-59`).** Dny jsou celé pražské dny od půlnoci do půlnoci: od půlnoci prvního dne do půlnoci dne po posledním dni (`pragueToUtc`, `prague-time.ts:46-50`). Zrušení bere nezrušené rezervace, které se s tím rozmezím dotýkají (začínají před jeho koncem a končí po jeho začátku, `repository.ts:39`), smazání (druhá dávka) jen rezervace, které v rozmezí začínají (`repository.ts:57`). Hranice se v obou případech počítají ostře: rezervace začínající přesně o půlnoci po posledním dni se nezahrne, rezervace končící přesně o půlnoci prvního dne také ne.
- **Blok dnů a cizí data.** Hromadná operace sahá na všechny rezervace dnů, ne jen na vlastní; test proto nejdřív ověří, že je blok dnů prázdný, a jinak skončí `BLOKOVÁNO: v rozsahu dnů jsou cizí rezervace`, protože by hromadná operace změnila cizí data. Každý test case má vlastní blok dnů „W“ o 14 dnech daleko za horizontem rezervací: test case `TC-11-nn` (číslo nn je jedinečné v obou dávkách) má blok od dne 100 + 14·nn od dneška (klientům se tyto dny nenabízejí a bloky se nepřekrývají, ani mezi dávkami). „X“ je první den rozmezí testu a leží ve dni 100 + 14·nn + 3, takže dny X-3 až X+10 patří test casu; „X+1“ je následující kalendářní den atd. Test case s více koly začíná kolo k ve dni X + 4·(k − 1) (kola se tak nekříží a vejdou se do bloku); v kolech se zápisy uklízejí před dalším kolem. Dny „v minulosti“ (US-11/AK6) leží 10 až 20 dní před dneškem. Dny přechodu času a zimní a letní den z TC-11-32 se počítají od dneška, ne z bloku: „jarní den“ je první poslední neděle března a „podzimní den“ první poslední neděle října, který leží nejméně 100 dní po dnešku (pražský čas podle hodin serveru); „zimní den“ je první 10. leden a „letní den“ první 10. červenec ve stejném odstupu. Takový den může ležet v bloku jiného test casu: nevadí to, protože testy běží jeden po druhém a po sobě uklízejí; pozůstatek po pádu ohlásí kontrola prázdnosti jako `BLOKOVÁNO`. Pro tyto dny platí totéž ověření prázdného bloku (den před, den přechodu a dva dny po). Existující pomocník `requireEmptyDays` (`support/empty-days.ts`) kontroluje jen nezrušené rezervace a blokace a jen kolem jednoho dne, proto nestačí: je potřeba nový, který hledá rezervace v jakémkoli stavu v celém rozsahu včetně dne před a po (viz „Pro buildera“). Kontrola prázdnosti musí pokrýt sjednocení všech rozsahů, které test kdy odešle (včetně kopií se změněným rozmezím a kol s jinými dny), zvětšené o sousední den na každé straně (např. odešle-li test rozmezí X−1 až X+2, kontroluje se X−2 až X+3), a to před prvním zápisem, který test provede, včetně termínů pomocných rezervací, které si test zapíše až po zobrazení seznamu. Druhá pojistka: seznam z prvního kroku se před potvrzením porovná s vlastními rezervacemi testu podle přesných `id`. Při jakékoli odchylce se test před potvrzením vždy zastaví (první krok nic nemění). Výsledek je `BLOKOVÁNO: v seznamu je cizí rezervace` jen tehdy, když cizí položku nezávisle doloží databáze (rezervace, kterou si test nezapsal, v ní opravdu je). Chybějící vlastní položka, vlastní položka ze sousedního dne (mimo rozmezí) nebo položka navíc bez cizí rezervace v databázi je **pád testu** (chybný výběr aplikace), ne `BLOKOVÁNO`.
- **Čas.** Hromadné operace nepoužívají hodiny (žádné `now` v `api.ts:770-851`). Test přesto před první akcí, která volá server, nastaví fixturou `serverClock` hodiny serveru na dnešek 12:00 v Praze a dny počítá ze stejného „dneška“ (nezávislost na půlnoci při běhu). Přihlášení majitelky se řídí hodinami databáze (US-08).
- **Data.** Aktivní služba „A“ (60 minut) připravená testem; rezervace zapisuje test přímo do tabulky `bookings` (příprava, ne zkoušené chování) pomocníkem `insertOccupying`. Pro každou jedinečné jméno (ASCII, např. `QA Hromadne <jedinecne>`), jedinečný telefon `NNN NNN NNN`, u „u klienta doma“ jedinečná adresa (5 až 200 znaků), u některých jedinečná poznámka (osobní údaje se hledají podle jedinečného textu). Rezervace, které nejsou zrušené, se nesmějí překrývat (`bookings_no_overlap`, `0005_…sql:6-7`); zrušené se překrývat smějí. Zapsaná zrušená rezervace má `cancelled_by = 'owner'`. Značení: „P“ čekající, „C“ potvrzená, „Z“ zrušená. Časy `HH:MM` jsou pražské.
- **Čtení stavu.** „Test přečte stav“ znamená: pro všechny vlastní rezervace test přečte řádek (existuje, `status`, `cancelled_by`, `version`, začátek jako okamžik) a záznamy `audit_log` podle `entity_id` v pořadí `id` (`action`, `actor`, `before`, `after`). Zápis přímo do tabulky nevytváří žádný záznam auditu, takže „záznamy rezervace“ jsou jen ty, které vznikly operací v testu.
- **Důkaz uložení.** Databáze (stav a audit), ne hláška; pohled majitelky je druhý důkaz: seznam jmen a telefonů na stránce po zrušení a opětovné „Ukázat rezervace“ pro stejné dny.
- **Odpověď, která není očekávaná.** Odpověď, která není HTTP 200, nebo ukazuje jiný stav či kód než test case uvádí, je pád testu, ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen chybějící prostředí nebo příprava (databáze, cookie, cizí data v bloku dnů, pravidlo selhání, které nezabralo). Kódy chyb (`INVALID_INPUT`, `RANGE_ENDS_BEFORE_START`, `UNEXPECTED`) jsou z kódu (`api.ts:777, 780`, `admin-actions.ts:80-82`, `cs.ts:378, 387, 408`, štítek `kód`: AK říká jen „nic se nezruší“).
- **Selhání zápisu auditu.** Pravidlo podle `entity_id` rezervace (US-10, Společné zásady a „Pro buildera“); rezervace, u které záznam selže, musí být v pořadí zpracování (podle začátku, `repository.ts:40`) až za ostatními, aby se ověřilo vrácení už provedených změn. Před použitím test zásah pravidla doloží nezávisle na aplikaci (vložení záznamu `booking.cancelled` s tímto `entity_id` v transakci, kterou vždy vrátí zpět, musí skončit chybou spouštěče „qa: forced audit_log failure“, `scripts/lib/test-db.mjs:150-157`); když chyba nepřijde, je výsledek `BLOKOVÁNO`.
- **Selhání samotné změny řádku.** Aplikace k tomu žádný vstup nemá. Test ho vyvolá dočasným spouštěčem na tabulce `bookings` (vlastník testové databáze smí spouštěče zakládat), který odmítne `UPDATE` (u druhé dávky `DELETE`) řádku s daným `id`. Nezávislý důkaz zásahu: z druhého spojení k databázi (jiného než to, které spouštěč založilo) test v transakci, kterou vždy vrátí zpět, zkusí řádek změnit a čeká chybu spouštěče; bez ní `BLOKOVÁNO`. Spouštěč je omezen výhradně na `id` vlastní rezervace, odstraní se po testu i při pádu, a to dřív než úklid fixtur (rezervací, služeb). Jde o nový druh zásahu do testovací databáze (jen do `booking_qa_test`), který nepokrývá rozhodnutí „Vyvolání chyby zápisu auditu“ v `docs/decisions.md`; Tomáš ho schválil 2026-12-12 („je potřeba vyzkoušet i psaní do db“), viz `docs/decisions.md`. Pomocník sada nemá (viz „Pro buildera“).
- **Úklid.** Rezervace podle všech vlastních `id` a jmen (fixtura `testBookings`), záznamy `audit_log` podle `entity_id` (vlastník databáze), karty klientů nevznikají (potvrzení rezervací v těchto test casech vzniká jen v TC-11-12, kde ji test uklidí). Pravidla selhání auditu a dočasné spouštěče se odstraní vždy. Cizí řádky se nemažou. Při pádu se uklízí i rezervace dalších kol a těch, které vznikly v druhé záložce.
- **Pro buildera (pomocníci, které sada zatím nemá, jen pojmenování).** (1) Page object stránky `/sprava/zrusit-dny` (oba formuláře, pole, tlačítka, počty, seznamy `affected`, hlášky, zúžení podle názvu formuláře). (2) `requireNoBookingsInRange`: rezervace v jakémkoli stavu, které se dotýkají celých pražských dnů od dne před prvním do dne po posledním; vyhodí `BLOKOVÁNO` s výpisem nálezů. (3) Rozšíření `insertOccupying`: konec rezervace jako den a čas jiného dne nebo jako okamžik UTC (konec po půlnoci, např. 23:30 až 00:30 dne po, a obě půlhodiny opakované hodiny v noci podzimního přechodu času, které pražským časem nejde rozlišit). (4) Čtení stavu (viz výše) a nastavení `version` řádku přímo (US-10). (5) Pravidlo selhání auditu podle `entity_id` (US-10). (6) Dočasný spouštěč odmítající `UPDATE` nebo `DELETE` řádku podle `id` s nezávislým důkazem zásahu a úklidem. (7) Zachycení požadavku akce majitelky, jeho kopie a změna nebo vyjmutí pole `from`, `to`, `confirm` (rozšíření `support/replay.ts`). (8) Vyhledání dnů přechodu času (poslední neděle března a října) a 10. ledna a 10. července: první výskyt nejméně 100 dní po dnešku. (9) Držení zámku zápisů a čekání na `pg_locks` podle TK-04.

## TC-11-01: Ukázání jednoho dne vypíše počet a seznam čekajících a potvrzených rezervací a nic nezruší

- **AK:** US-11/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X; rezervace dne X: „P“ čekající 09:00 až 10:00 u nás, „C“ potvrzená 11:00 až 12:00 u klienta doma, „Z“ zrušená 13:00 až 14:00; „N“ čekající dne X+1 10:00 až 11:00 (jiný den). Příprava podle Společných zásad.
- **Kroky:**
  1. Test přečte stav P, C, Z a N.
  2. Majitelka otevře `/sprava/zrusit-dny`; test ověří formulář „Zrušit rezervace ve dnech“, jeho pole „První den“ a „Poslední den“, tlačítko „Ukázat rezervace“ a že tlačítko „Zrušit vše“ ještě není.
  3. Majitelka vyplní „První den“ dnem X, „Poslední den“ nechá prázdné, test začne čekat na odpověď akce a majitelka klikne na „Ukázat rezervace“.
  4. Test vyhodnotí odpověď (HTTP 200, `"status":"confirm"`, otisk) a počká na text „Počet rezervací: 2“.
  5. Test přečte seznam ve formuláři zrušení a stav P, C, Z a N.
  6. Majitelka otevře jinou stránku správy (přehled) a vrátí se na `/sprava/zrusit-dny`; test ověří, že formulář je prázdný, bez seznamu a bez „Zrušit vše“.
  7. Test přečte stav P, C, Z a N.
- **Očekávaný výsledek:** Aplikace ukáže počet čekajících a potvrzených rezervací dne a jejich seznam a zeptá se (tlačítko „Zrušit vše“); do potvrzení se nic nezruší (AK1). Seznam obsahuje jméno a telefon P a C, neobsahuje zrušenou Z ani rezervaci jiného dne N.
- **Důkaz:** krok 4: odpověď HTTP 200 s `"status":"confirm"`, otiskem s operací zrušení, dnem X a právě dvěma rezervacemi (id P a C ve verzi 1); krok 5: počet 2, dvě položky se jménem a telefonem P a C, žádná se jménem Z nebo N; stav beze změny; krok 7: P `pending`, C `confirmed`, Z `cancelled`, N `pending`, všechny `version = 1`, žádný záznam `audit_log` žádné z nich; krok 6: pohled majitelky bez seznamu

## TC-11-02: Požadavek na zrušení bez platného otisku nic nezruší

- **AK:** US-11/AK1
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** jako TC-11-01 (rezervace P, C, Z dne X). Požadavky vznikají v prohlížeči a zachytí se podle US-10 (Společné zásady): požadavek prvního kroku a požadavek druhého kroku („Zrušit vše“, s polem `confirm`), jehož odeslání se v prohlížeči zruší.
- **Kroky:**
  1. Majitelka ukáže rezervace dne X, test počká na „Zrušit vše“, majitelka na něj klikne a odeslání se zruší; test zachytil druhý požadavek a z odpovědi prvního kroku si zapsal otisk.
  2. Test pošle zachycený požadavek s polem `confirm` vyjmutým a přečte odpověď.
  3. Test pošle požadavek s polem `confirm` prázdným a přečte odpověď.
  4. Test pošle požadavek s polem `confirm` o hodnotě `x` a přečte odpověď.
  5. Po každém z kroků 2 až 4 test přečte stav P, C a Z.
  6. Kontrolní větev: test pošle zachycený požadavek beze změny (platný otisk) a přečte odpověď.
  7. Test přečte stav P, C a Z.
- **Očekávaný výsledek:** Bez platného potvrzení se nic nezruší (AK1): server znovu žádá o potvrzení. Stejný požadavek s původním otiskem rezervace zruší, takže ostatní pole byla v pořádku a rozhodl otisk.
- **Důkaz:** kroky 2 až 4: odpověď HTTP 200, která výslovně nese `"status":"confirm"` a otisk rovný otisku z prvního kroku (bez kódu chyby, bez `"status":"saved"`); krok 5: P `pending`, C `confirmed`, Z `cancelled`, `version = 1`, žádný záznam `audit_log`; krok 6: odpověď HTTP 200 s `"status":"saved"`; krok 7: P a C `cancelled`, `cancelled_by = 'owner'`, `version = 2`, Z beze změny

## TC-11-03: Dny bez čekajících a potvrzených rezervací nic nezruší a aplikace to řekne

- **AK:** US-11/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W; den X bez jakékoli rezervace a den Y (X+3) jen se zrušenou „Z“ 10:00 až 11:00. Chování je z kódu (`api.ts:788`, `cancel-range-form.tsx:32`, `cs.ts:173`, štítek `kód`): AK1 popisuje jen seznam, prázdný seznam neřeší; kritérium „zeptá se“ zde nemá co potvrdit.
- **Kroky:**
  1. Test přečte stav Z.
  2. Majitelka zvolí jen den X, test začne čekat na odpověď akce a majitelka klikne na „Ukázat rezervace“.
  3. Test vyhodnotí odpověď a text ve formuláři.
  4. Majitelka zvolí jen den Y, test začne čekat na odpověď akce a majitelka klikne na „Ukázat rezervace“.
  5. Test vyhodnotí odpověď a text ve formuláři.
  6. Test přečte stav Z.
- **Očekávaný výsledek:** V obou případech aplikace řekne, že v těchto dnech není žádná čekající ani potvrzená rezervace, nevypíše seznam, nenabídne „Zrušit vše“ a nic nezmění.
- **Důkaz:** kroky 3 a 5: odpověď HTTP 200 s `"status":"saved"` (ne `confirm`, ne `error`) a prázdným seznamem; prvek s rolí `status` s textem „V těchto dnech není žádná čekající ani potvrzená rezervace.“ z `data/`; tlačítko „Zrušit vše“ není; krok 6: Z `cancelled`, `version = 1`, žádný záznam `audit_log`

## TC-11-04: Rozmezí dní vypíše čekající a potvrzené rezervace všech dnů v rozmezí

- **AK:** US-11/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, rozmezí X až X+2 (tři dny); „P1“ čekající dne X 09:00 až 10:00, „C1“ potvrzená dne X+1 11:00 až 12:00, „P2“ čekající dne X+2 15:00 až 16:00, „Z1“ zrušená dne X+1 13:00 až 14:00; mimo rozmezí „Pd“ čekající dne X-1 10:00 až 11:00 a „Pe“ čekající dne X+3 10:00 až 11:00.
- **Kroky:**
  1. Test přečte stav všech rezervací.
  2. Majitelka vyplní „První den“ dnem X a „Poslední den“ dnem X+2, test začne čekat na odpověď akce a majitelka klikne na „Ukázat rezervace“.
  3. Test vyhodnotí odpověď a přečte počet a seznam.
  4. Test přečte stav všech rezervací.
- **Očekávaný výsledek:** Seznam obsahuje čekající a potvrzené rezervace všech tří dnů rozmezí a nic z jiných dnů ani zrušené (AK2); nic se nezruší.
- **Důkaz:** krok 3: odpověď HTTP 200 s `"status":"confirm"` a otiskem se dnem X jako prvním a X+2 jako posledním a právě třemi rezervacemi (P1, C1, P2); „Počet rezervací: 3“; tři položky se jmény a telefony P1, C1, P2 v pořadí podle začátku, žádná se jménem Z1, Pd ani Pe; krok 4: beze změny, žádný záznam `audit_log`

## TC-11-05: Hranice rozmezí: půlnoc prvního dne a půlnoc po posledním dni

- **AK:** US-11/AK2
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, rozmezí X až X+1. Čekající rezervace: „A1“ dne X 00:00 až 01:00 (začíná přesně o půlnoci prvního dne), „A2“ dne X+1 23:00 až 24:00 (poslední hodina posledního dne), „B1“ dne X-1 22:00 až 23:00 (den před rozmezím), „B2“ dne X+2 00:00 až 01:00 (začíná přesně o půlnoci po posledním dni). Rezervace se nepřekrývají. Hranice vychází z toho, že dny jsou pražské dny od půlnoci do půlnoci (specifikace R-16 a R-05/AK6; kód `api.ts:781-782`).
- **Kroky:**
  1. Test přečte stav A1, A2, B1 a B2.
  2. Majitelka zvolí X až X+1, test začne čekat na odpověď akce a majitelka klikne na „Ukázat rezervace“.
  3. Test vyhodnotí odpověď a přečte seznam.
  4. Test přečte stav A1, A2, B1 a B2.
- **Očekávaný výsledek:** Seznam obsahuje A1 a A2, neobsahuje B1 ani B2 (AK2); nic se nezruší.
- **Důkaz:** krok 3: odpověď HTTP 200 s `"status":"confirm"`, otisk s rezervacemi A1 a A2, „Počet rezervací: 2“, položky se jmény A1 a A2 a bez jmen B1 a B2; krok 4: všechny čtyři `pending`, `version = 1`, žádný záznam `audit_log`

## TC-11-06: Rozmezí v den přechodu na letní a zimní čas se počítá od půlnoci do půlnoci pražského času

- **AK:** US-11/AK2
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** dvě kola, v každém vlastní blok dnů a vlastní čekající rezervace; v 1. kole jarní den S (poslední neděle března, den dlouhý 23 hodin, v noci 2:00 se čas posune na 3:00), ve 2. kole podzimní den A (poslední neděle října, den dlouhý 25 hodin, ve 3:00 se čas vrátí na 2:00). Rozmezí je vždy jen ten den. Všechny časy fixtur se zapisují jako okamžiky UTC (ne pražským časem), „24:00“ je 00:00 dalšího dne. Jarní den S trvá od 23:00 UTC předchozího dne do 22:00 UTC (23 h), podzimní den A od 22:00 UTC předchozího dne do 23:00 UTC (25 h). 1. kolo (UTC, každá 60 minut): „S1“ od 23:00 UTC dne S-1 (00:00 pražského času), „S2“ od 01:00 UTC dne S (03:00 letního času, první hodina po vynechané), „S3“ od 21:00 UTC dne S (23:00, konec přesně o půlnoci; skončí těsně před „Sc“, aby se čekající rezervace nepřekrývaly, `bookings_no_overlap`, `0005_…sql:6-7`), „Sb“ od 21:00 UTC dne S-1 (22:00 pražského času, den před), „Sc“ od 22:00 UTC dne S (00:00 dne S+1, přesně půlnoc po dni). 2. kolo (UTC, každá 60 minut): „A1“ od 22:00 UTC dne A-1 (00:00 letního času), „A2“ od 00:30 UTC dne A (02:30 letního času) a „A3“ od 01:30 UTC dne A (02:30 zimního času; opakovaná hodina), „A4“ od 22:00 UTC dne A (23:00 zimního času, konec 23:00 UTC = půlnoc), „Ab“ od 20:00 UTC dne A-1 (22:00 letního času, den před), „Ac“ od 23:00 UTC dne A (00:00 dne A+1, přesně půlnoc po dni). Hranice musí vyjít podle pražské půlnoci, ne podle pevných 24 hodin od začátku dne (v 1. kole by se do seznamu dostala „Sc“, ve 2. kole by vypadla „A4“) ani podle půlnoci UTC.
- **Kroky:**
  1. Test přečte stav rezervací 1. kola.
  2. Majitelka zvolí jen den S, test začne čekat na odpověď akce a majitelka klikne na „Ukázat rezervace“.
  3. Test vyhodnotí odpověď (HTTP 200 a výsledek `confirm`, jiný stav je pád) a porovná přesný seznam položek ve `affected` i v UI (jména a telefony).
  4. Test přečte stav rezervací 1. kola.
  5. Test uklidí data 1. kola, připraví 2. kolo (jiný blok dnů) a zopakuje kroky 1 až 4 pro den A.
- **Očekávaný výsledek:** V každém kole seznam obsahuje právě rezervace, které se dotýkají pražského dne od půlnoci do půlnoci (zrušení bere i ty, co do dne zasahují, `repository.ts:39`; zde všechny vybrané v dni začínají; AK2, R-05/AK6), v den přechodu času stejně jako v jiný den; nic se nezruší.
- **Důkaz:** 1. kolo: HTTP 200 a výsledek `confirm`, `affected` i seznam v UI přesně S1, S2, S3 (ne víc, ne méně, bez „Sb“ a „Sc“), otisk s právě těmito `id` ve verzi 1, „Počet rezervací: 3“; 2. kolo: HTTP 200 a `confirm`, `affected` i UI přesně A1, A2, A3, A4 (bez „Ab“ a „Ac“), „Počet rezervací: 4“; po každém kole všechny rezervace `pending`, `version = 1`, žádný záznam `audit_log`

## TC-11-07: Neplatné rozmezí nic nezruší a vrátí chybu

- **AK:** US-11/AK2
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** blok dnů W, den X; čekající „P“ dne X 10:00 až 11:00 a čekající „Pd“ dne X-1 10:00 až 11:00 (nesprávný výklad s prohozenými dny by obě vypsal). Odeslaná rozmezí jsou X (kontrolní větev) a X až X-1 (a neplatná pole), takže kontrola cizích dat pokrývá X-2 až X+1 a termíny P i Pd se zapisují až po ní. Požadavek prvního kroku vznikne v prohlížeči a zachytí se podle US-10, pole `from` a `to` se v kopiích mění. Tělo chyby je z kódu (`api.ts:777, 780`, `contracts.ts:192`, `cs.ts:378, 408`, štítek `kód`: AK2 neříká, co se stane s neplatným rozmezím, jen že seznam obsahuje dny „v rozmezí“). Zod 4 odmítá i neexistující den kalendáře (dokumentace Zod, Context7; `z.iso.date()` v `app_src/package.json` verze ^4.6.7; přesnou instalovanou verzi test nezkoumá).
- **Kroky:**
  1. Majitelka ukáže rezervace dne X, test zachytil požadavek prvního kroku a přečte stav P a Pd.
  2. Test pošle kopii s `from` = X a `to` = X-1 (poslední den před prvním) a přečte odpověď.
  3. Test pošle kopii s polem `from` prázdným.
  4. Test pošle kopii s `from` = „neplatne“.
  5. Test pošle kopii s `from` = neexistující den kalendáře (30. únor libovolného roku).
  6. Test pošle kopii s `from` = X a `to` = „zitra“.
  7. Po každém z kroků 2 až 6 test přečte stav P a Pd.
  8. Kontrolní větev: test pošle kopii beze změny a přečte odpověď.
- **Očekávaný výsledek:** Neplatné rozmezí nic nezruší ani nevypíše seznam a aplikace vrátí chybu; platný požadavek vrátí seznam.
- **Důkaz:** krok 2: odpověď HTTP 200 s `"status":"error"` a `"code":"RANGE_ENDS_BEFORE_START"`; kroky 3 až 6: `"status":"error"` a `"code":"INVALID_INPUT"`; žádná odpověď nenese `"status":"confirm"` ani `"status":"saved"`; krok 7: P a Pd `pending`, `version = 1`, žádný záznam `audit_log`; krok 8: `"status":"confirm"` s otiskem jen s P

## TC-11-08: Potvrzení zruší všechny rezervace ze seznamu, každá dostane vlastní audit a aplikace vypíše jména a telefony

- **AK:** US-11/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, rozmezí X až X+2; „P1“ čekající dne X 09:00 až 10:00 u nás, „C1“ potvrzená dne X+1 11:00 až 12:00 u klienta doma s adresou a poznámkou, „P2“ čekající dne X+2 15:00 až 16:00; neovlivněné: „Z1“ zrušená dne X+1 13:00 až 14:00 a „Pe“ čekající dne X+3 10:00 až 11:00.
- **Kroky:**
  1. Test přečte stav všech pěti rezervací.
  2. Majitelka zvolí X až X+2 a ukáže rezervace; test vyhodnotí odpověď prvního kroku (HTTP 200, `"status":"confirm"`, otisk se třemi rezervacemi).
  3. Test začne čekat na odpověď akce a majitelka klikne na „Zrušit vše“.
  4. Test vyhodnotí odpověď a přečte text formuláře.
  5. Test přečte stav všech pěti rezervací.
  6. Majitelka znovu zvolí X až X+2 a klikne na „Ukázat rezervace“; test vyhodnotí odpověď.
- **Očekávaný výsledek:** Všechny rezervace ze seznamu jsou zrušené, zrušila je majitelka, každá má vlastní auditní záznam a aplikace vypíše jména a telefony dotčených klientů (AK3). Zrušená Z1 a rezervace mimo rozmezí zůstanou beze změny.
- **Důkaz:** krok 4: odpověď HTTP 200 s `"status":"saved"`; text „Rezervace jsou zrušené. Ozvěte se prosím těmto klientům:“, „Počet rezervací: 3“ a tři položky se jménem a telefonem P1, C1, P2 (telefon v uloženém tvaru `NNN NNN NNN`); krok 5: P1, C1, P2 `status = 'cancelled'`, `cancelled_by = 'owner'`, `version = 2`, jméno, telefon a čas beze změny; pro každou z nich právě jeden záznam `booking.cancelled` s `actor = 'owner'`, `before` `{"status":"pending"}` (u C1 `confirmed`), `after` `{"status":"cancelled","cancelledBy":"owner"}`, bez jména, telefonu, adresy a poznámky; Z1 beze změny (`version = 1`, `cancelled_by` původní, žádný záznam); Pe `pending`, `version = 1`, žádný záznam; krok 6: odpověď `"status":"saved"` (prázdný seznam) a text, že v dnech není žádná čekající ani potvrzená rezervace

## TC-11-09: Při selhání zápisu auditu u jedné rezervace se nezruší žádná

- **AK:** US-11/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X; čekající „P1“ 09:00 až 10:00, potvrzená „C1“ 11:00 až 12:00, čekající „P3“ 14:00 až 15:00 (v pořadí zpracování poslední); pravidlo selhání auditu pro akci `booking.cancelled` a `entity_id` = `id` P3 (Společné zásady); nezávislý důkaz zásahu pravidla. Kód: zrušení a audit jedné rezervace jsou v jedné transakci s ostatními, chyba se zachytí v akci a vrátí `UNEXPECTED` (`api.ts:792-801`, `admin-actions.ts:77-82`, štítek `kód`). Zápis auditu zatím nikdo selhat nenechal.
- **Kroky:**
  1. Test zapíše pravidlo, doloží zásah a přečte stav P1, C1 a P3.
  2. Majitelka ukáže rezervace dne X; test vyhodnotí odpověď (HTTP 200, `"status":"confirm"`, tři rezervace).
  3. Test začne čekat na odpověď akce a majitelka klikne na „Zrušit vše“.
  4. Test vyhodnotí odpověď a hlášku formuláře.
  5. Test přečte stav P1, C1 a P3.
  6. Test pravidlo smaže.
  7. Majitelka znovu ukáže rezervace dne X a klikne na „Zrušit vše“; test vyhodnotí obě odpovědi.
  8. Test přečte stav P1, C1 a P3.
- **Očekávaný výsledek:** Když zápis auditu u jedné rezervace selže, nezruší se žádná z nich (AK4): ani P1 a C1, které byly v pořadí dřív. Majitelka dostane obecnou chybovou hlášku. Po odstranění příčiny se všechny tři zruší.
- **Důkaz:** krok 4: odpověď HTTP 200 s `"status":"error"` a `"code":"UNEXPECTED"`, prvek s rolí `alert` s textem `UNEXPECTED` z `data/` (`cs.ts:387`); tlačítko „Zrušit vše“ už není; krok 5: P1 a P3 `pending`, C1 `confirmed`, `cancelled_by is null`, `version = 1`, žádný záznam `booking.cancelled` žádné z nich; jakákoli změna proti kroku 1 je **pád testu** (aplikace vrácení nedodržela), ne `BLOKOVÁNO`; `BLOKOVÁNO: pravidlo selhání auditu nezabralo` je jen tehdy, když nezávislý důkaz v kroku 1 chybu spouštěče nevyvolal; krok 8: všechny tři `cancelled`, `cancelled_by = 'owner'`, `version = 2`, právě jeden záznam `booking.cancelled` u každé

## TC-11-10: Při selhání samotného zrušení u jedné rezervace se nezruší žádná

- **AK:** US-11/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-11-09, ale bez pravidla auditu: dočasný spouštěč odmítne `UPDATE` řádku P3 (Společné zásady, „Selhání samotné změny řádku“; pomocník sada nemá). Kód: když se zrušení nepovede, výjimka vrátí celou transakci a akce vrátí `UNEXPECTED` (`api.ts:793`, `admin-actions.ts:77-82`, štítek `kód`).
- **Kroky:**
  1. Test založí spouštěč omezený na `id` P3, doloží zásah z druhého spojení (změna řádku P3 v transakci vrácené zpět skončí chybou) a přečte stav P1, C1 a P3. Jde o nový druh zásahu do testovací databáze, schválený Tomášem (Společné zásady).
  2. Majitelka ukáže rezervace dne X; test vyhodnotí odpověď (`"status":"confirm"`, tři rezervace).
  3. Test začne čekat na odpověď akce a majitelka klikne na „Zrušit vše“.
  4. Test vyhodnotí odpověď a hlášku formuláře.
  5. Test přečte stav P1, C1 a P3 a záznamy `audit_log`.
  6. Test spouštěč odstraní, majitelka znovu ukáže rezervace a klikne na „Zrušit vše“; test vyhodnotí obě odpovědi.
  7. Test přečte stav P1, C1 a P3.
- **Očekávaný výsledek:** Když selže zrušení jedné rezervace, nezruší se žádná z nich (AK4). Po odstranění příčiny se všechny zruší.
- **Důkaz:** krok 4: odpověď HTTP 200 s `"status":"error"` a `"code":"UNEXPECTED"`, `alert` s textem `UNEXPECTED`; krok 5: P1 a P3 `pending`, C1 `confirmed`, `version = 1`, žádný záznam `booking.cancelled`; jakákoli změna proti kroku 1 je pád testu; chybějící zásah spouštěče v kroku 1 je `BLOKOVÁNO`; krok 7: všechny tři `cancelled`, `version = 2`, právě jeden záznam `booking.cancelled` u každé

## TC-11-11: Rezervace, která přibyla mezi zobrazením a potvrzením, zruší se nic a aplikace ukáže nový seznam

- **AK:** US-11/AK5
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X; čekající „P1“ 09:00 až 10:00 a potvrzená „C1“ 11:00 až 12:00; „P2“ čekající 14:00 až 15:00 si test zapíše až po zobrazení seznamu (jako by přibyla nová rezervace).
- **Kroky:**
  1. Majitelka ukáže rezervace dne X; test vyhodnotí odpověď (`"status":"confirm"`, otisk A se dvěma rezervacemi), ověří, že seznam obsahuje právě P1 a C1, a zapíše si otisk.
  2. Test zapíše P2 přímo do databáze a přečte stav P1, C1 a P2.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Zrušit vše“ (starý otisk A).
  4. Test vyhodnotí odpověď a přečte seznam na stránce.
  5. Test přečte stav P1, C1 a P2.
  6. Test začne čekat na odpověď akce a majitelka klikne na nové „Zrušit vše“.
  7. Test vyhodnotí odpověď a přečte stav P1, C1 a P2.
- **Očekávaný výsledek:** Zastaralé potvrzení nic nezruší a aplikace ukáže nový seznam se třemi rezervacemi (AK5); majitelka musí potvrdit znovu, a až tehdy se zruší všechny tři.
- **Důkaz:** krok 4: odpověď HTTP 200 s výsledkem `confirm`, bez kódu chyby, s otiskem B jiným než A; pole `bookings` otisku B je přesně dvojice `id` a verze P1, C1 a P2 (všechny verze 1, pořadí podle začátku), `affected` obsahuje přesně tyto tři `id` a seznam v UI přesně jména a telefony P1, C1, P2; „Počet rezervací: 3“; krok 5: P1 a P2 `pending`, C1 `confirmed`, `version = 1`, žádný záznam `audit_log`; krok 7: odpověď `"status":"saved"`, všechny tři `cancelled`, `cancelled_by = 'owner'`, `version = 2`, právě jeden záznam `booking.cancelled` u každé

## TC-11-12: Změna nebo zmizení rezervace ze seznamu ve druhé záložce: potvrzení nic nezruší

- **AK:** US-11/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** tři kola, v každém nový blok dnů, den X a dvě rezervace „P“ čekající 09:00 až 10:00 a „C“ potvrzená 11:00 až 12:00; majitelka ve dvou záložkách A a B téhož kontextu. V záložce A je po „Ukázat rezervace“ seznam s „Zrušit vše“. Ve druhé záložce B se provede: 1. kolo potvrzení P z detailu rezervace (tlačítko „Potvrdit: <jméno>“ na detailu, `confirmFromDetailAction`, `admin-actions.ts:159-165`, `detail-forms.tsx:35-44`; stejné tlačítko v přehledu `/sprava` volá `confirmAction`, která nevrací žádný výsledek a chyby spolkne, `actions.ts:99-110`, proto se tam nepoužije; vznikne karta klienta, kterou test po sobě uklidí; stav P se změní, ale P zůstane v seznamu), 2. kolo změna poznámky C („Uložit změny“; rezervace zůstane v seznamu, změní se její verze), 3. kolo zrušení C („Ruším já“; C ze seznamu vypadne). Změna jen verze (kolo 2) je cílem: seznam stejných rezervací, ale v jiné verzi, se musí brát jako změněný (specifikace M-12/AK4: „v jejich verzích“).
- **Kroky:**
  1. V záložce A majitelka ukáže rezervace dne X; test zapíše otisk A.
  2. V záložce B majitelka provede změnu kola, test u každého odeslání v B (potvrzení z detailu, uložení změn, zrušení) počká na jeho vlastní odpověď, ověří HTTP 200 a `"status":"saved"` a pak počká, až se změna v B ukáže.
  3. Test přečte stav P a C.
  4. V záložce A test začne čekat na odpověď akce a majitelka klikne na „Zrušit vše“.
  5. Test vyhodnotí odpověď a přečte seznam.
  6. Test přečte stav P a C.
  7. V záložce A test začne čekat na odpověď akce a majitelka klikne na nové „Zrušit vše“; test vyhodnotí odpověď a přečte stav P a C.
  8. Test uklidí a zopakuje kroky 1 až 7 pro další kolo.
- **Očekávaný výsledek:** Zastaralé potvrzení nic nezruší (AK5) a aplikace ukáže nový seznam: v 1. a 2. kole se dvěma rezervacemi, ve 3. kole jen s P. Po novém potvrzení se zruší rezervace z nového seznamu.
- **Důkaz:** krok 5: odpověď HTTP 200 s výsledkem `confirm`, otiskem jiným než A; přesné dvojice `id` a verze v otisku, přesná množina `id` v `affected` a přesná jména a telefony v UI: 1. kolo P ve verzi 2 a C ve verzi 1, 2. kolo P ve verzi 1 a C ve verzi 2, 3. kolo jen P ve verzi 1; „Počet rezervací: 2“, ve 3. kole „1“; krok 6: žádná rezervace se nezměnila proti kroku 3 a nevznikl žádný záznam `booking.cancelled` (ve 3. kole jediný záznam `booking.cancelled` u C, vznikl ze záložky B, a P zůstává `pending`); krok 7: odpověď `"status":"saved"`, rezervace z nového seznamu `cancelled`, `cancelled_by = 'owner'`, v každém kole právě jeden záznam `booking.cancelled` u každé zrušené (C ve 3. kole jen ten ze záložky B)

## TC-11-13: Změna, která seznam nemění, potvrzení nezablokuje

- **AK:** US-11/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, rozmezí X až X+1; „P1“ čekající dne X 09:00 až 10:00, „P2“ čekající dne X+1 10:00 až 11:00. Po zobrazení seznamu si test zapíše: „Q1“ čekající dne X-2 10:00 až 11:00 a „Q2“ čekající dne X+3 10:00 až 11:00 (mimo rozmezí) a „Z“ zrušenou dne X 13:00 až 14:00 (zrušená do seznamu nepatří). Doplňuje TC-11-11: ukazuje, že se zastaralost pozná podle seznamu, ne podle jakékoli změny v tabulce. Kontrola cizích dat pokrývá X-3 až X+4 a termíny Q1, Q2 a Z se kontrolují před prvním zápisem testu, i když se zapisují až po zobrazení seznamu.
- **Kroky:**
  1. Majitelka ukáže rezervace X až X+1; test vyhodnotí odpověď a zapíše otisk A.
  2. Test zapíše Q1, Q2 a Z přímo do databáze a přečte stav všech pěti rezervací.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Zrušit vše“.
  4. Test vyhodnotí odpověď a přečte text formuláře.
  5. Test přečte stav všech pěti rezervací.
- **Očekávaný výsledek:** Seznam se nezměnil, proto potvrzení proběhne: zruší se P1 a P2, ostatní zůstanou (AK3, AK5).
- **Důkaz:** krok 4: odpověď HTTP 200 s `"status":"saved"` (ne `confirm`), text „Počet rezervací: 2“ s položkami P1 a P2; krok 5: P1 a P2 `cancelled`, `cancelled_by = 'owner'`, `version = 2`, jeden záznam `booking.cancelled` u každé; Q1 a Q2 `pending`, `version = 1`, Z `cancelled` s původní verzí, žádný záznam `audit_log` těchto tří

## TC-11-14: Rezervace z předchozího večera, která končí v prvním dni rozmezí, je v seznamu a po potvrzení se zruší

- **AK:** US-11/AK18
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X (jen jeden den); potvrzená „E“ začínající dne X-1 v 23:30 a končící dne X v 00:30 (60 minut, zapsáno s koncem po půlnoci); čekající „P“ dne X 09:00 až 10:00; čekající „F“ dne X-1 21:00 až 22:00 (končí před rozmezím). Chování je z kódu (`app_src/src/modules/bookings/db/repository.ts:39`, štítek `kód` u AK18): rezervace se bere, když se s rozmezím dotýká.
- **Kroky:**
  1. Test přečte stav E, P a F.
  2. Majitelka ukáže rezervace dne X; test vyhodnotí odpověď a přečte seznam.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Zrušit vše“.
  4. Test vyhodnotí odpověď a přečte text formuláře.
  5. Test přečte stav E, P a F.
- **Očekávaný výsledek:** Seznam ke zrušení obsahuje E i P a po potvrzení jsou obě zrušené (AK18); F, která skončila před rozmezím, zůstane.
- **Důkaz:** krok 2: odpověď HTTP 200 s `"status":"confirm"`, otiskem s E a P, „Počet rezervací: 2“, položky se jmény E a P a bez F; krok 4: `"status":"saved"`, v seznamu zrušených jména a telefony E a P; krok 5: E a P `cancelled`, `cancelled_by = 'owner'`, `version = 2`, u každé právě jeden záznam `booking.cancelled` (`before.status` E je `confirmed`, P `pending`); F `pending`, `version = 1`, žádný záznam

## TC-11-15: Rezervace dotýkající se rozmezí: konec přesně o půlnoci se nezahrne, začátek v posledním dni končící po půlnoci ano

- **AK:** US-11/AK18
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** dvě kola, v každém nový blok dnů, rozmezí X až X+1 a čekající „P“ dne X 10:00 až 11:00. 1. kolo (rezervace těsně mimo): „G“ potvrzená dne X-1 23:00 až 24:00 (končí přesně o půlnoci prvního dne), „I“ čekající dne X+2 00:00 až 01:00 (začíná přesně o půlnoci po posledním dni). 2. kolo (rezervace přesahující konec): „H“ čekající dne X+1 23:30, končící dne X+2 v 00:30 (začíná v posledním dni; končí v následujícím). Kód bere rezervaci, která začíná před koncem rozmezí a končí po jeho začátku (`repository.ts:39`, štítek `kód`); AK18 určuje přesah z večera před rozmezím, ostatní hranice jsou z téhož pravidla.
- **Kroky:**
  1. Test přečte stav rezervací kola.
  2. Majitelka ukáže rezervace X až X+1; test vyhodnotí odpověď a přečte seznam.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Zrušit vše“.
  4. Test vyhodnotí odpověď.
  5. Test přečte stav rezervací kola.
  6. Test uklidí a zopakuje kroky 1 až 5 pro druhé kolo.
- **Očekávaný výsledek:** 1. kolo: zruší se jen P; G ani I se nezruší (nedotýkají se rozmezí). 2. kolo: zruší se P i H.
- **Důkaz:** 1. kolo: seznam jen s P, „Počet rezervací: 1“, odpověď druhého kroku HTTP 200 s výsledkem `saved` a `done` přesně s P, P `cancelled`, `cancelled_by = 'owner'`, `version = 2` a právě jeden záznam `booking.cancelled`; G a I `confirmed` / `pending`, `version = 1`, žádný záznam; 2. kolo: seznam s P a H, „Počet rezervací: 2“, obě `cancelled`, `cancelled_by = 'owner'`, `version = 2`, u každé právě jeden záznam `booking.cancelled`

## TC-11-16: Když před potvrzením zmizí poslední položka seznamu, nic se nezruší a aplikace to řekne

- **AK:** US-11/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X; jediná čekající „P“ 09:00 až 10:00; majitelka ve dvou záložkách A a B. Kód: když při potvrzení už není žádná čekající ani potvrzená rezervace, server otisk nezkoumá a vrátí prázdné `saved` (`api.ts:788`, štítek `kód`: AK5 říká „ukáže nový seznam“, nový seznam je tu prázdný).
- **Kroky:**
  1. V záložce A majitelka ukáže rezervace dne X; test vyhodnotí odpověď (`confirm`, otisk jen s P) a přečte stav P.
  2. V záložce B majitelka zruší P („Ruším já“); test počká na odpověď tohoto odeslání (HTTP 200, bez chyby) a na změnu v B.
  3. Test přečte stav P a záznamy `audit_log`.
  4. V záložce A test začne čekat na odpověď akce a majitelka klikne na „Zrušit vše“.
  5. Test vyhodnotí odpověď a přečte text formuláře.
  6. Test přečte stav P a záznamy `audit_log`.
- **Očekávaný výsledek:** Seznam se změnil, proto zastaralé potvrzení nic nezruší (AK5); aplikace ukáže, že v dnech už žádná čekající ani potvrzená rezervace není.
- **Důkaz:** krok 5: odpověď HTTP 200 s výsledkem `saved` a prázdným `done` (ne `confirm`, ne `error`), prvek s rolí `status` s textem „V těchto dnech není žádná čekající ani potvrzená rezervace.“ z `data/`, žádný seznam; kroky 3 a 6: P `cancelled`, `cancelled_by = 'owner'`, `version = 2`, právě jeden záznam `booking.cancelled` (ze záložky B), po kroku 4 se nic nepřidalo
