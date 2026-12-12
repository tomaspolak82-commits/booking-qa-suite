# Test casy: Potvrzení a zrušení rezervace majitelkou

Story: US-10

## Rozsah

- US-10/AK1
- US-10/AK2
- US-10/AK3
- US-10/AK4
- US-10/AK5
- US-10/AK6
- US-10/AK7
- US-10/AK8
- US-10/AK9
- US-10/AK10
- US-10/AK16

## Odloženo

- US-10/AK11: pokryté v dávce `docs/test-cases/US-10-smazani-rezervace.md`
- US-10/AK12: pokryté v dávce `docs/test-cases/US-10-smazani-rezervace.md`
- US-10/AK13: pokryté v dávce `docs/test-cases/US-10-smazani-rezervace.md`
- US-10/AK14: pokryté v dávce `docs/test-cases/US-10-smazani-rezervace.md`
- US-10/AK15: pokryté v dávce `docs/test-cases/US-10-smazani-rezervace.md`

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich. Dávka navazuje na `docs/test-cases/US-08-prihlaseni-majitelky.md` (přihlášení) a `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md` (souběh) a jejich zásady nepřekrývá.

- **Přihlášená majitelka.** Každý test se přihlásí správným heslem z fixtury `ownerPassword` přes formulář „Přihlášení“ (postup, úklid session a pojistka kolem cookie `Secure` jsou v US-08, Společné zásady, fixtura `testOwner`). „Správa viditelná“ znamená navigaci „Správa“, tlačítko „Odhlásit“ a přehled dnů, jak to popisuje US-08. Přihlášení samo se tu nezkouší. Druhý kontext prohlížeče, kde má test klienta, je bez cookie majitelky a posílá vlastní hlavičku `x-forwarded-for`.
- **Data.** Test si připraví aktivní službu „A“ (60 minut, jedinečný název) a rezervace zapisuje přímo do tabulky `bookings` (příprava, ne zkoušené chování): `insertOccupying` (stav `pending` nebo `confirmed`, místo, adresa u klienta doma, jedinečné jméno a telefon ve tvaru `NNN NNN NNN`), které vrací `id`; nová rezervace má `version = 1`, `source = web`. Den „D“ je první otevřený den od pozítří (`firstOpenDayFromDayAfterTomorrow`), rezervace „R“ je pokud není řečeno jinak „u nás“ od 10:00 do 11:00. Kartotéka klientů nemá kartu se stejným jménem nebo telefonem, takže výběr klienta u potvrzení je předvyplněný na „Nový klient“ (`app_src/src/app/sprava/client-select.tsx:30`) a potvrzení je jedno kliknutí.
- **Čas.** Test nepotřebuje skutečný čas. Před první akcí, která volá server, nastaví fixturou `serverClock` hodiny serveru na dnešek 12:00 v Praze a den D spočítá ze stejného „dneška“. Přihlášení majitelky se řídí hodinami databáze (`now()`), ne hodinami serveru, takže posun hodin přihlášení neovlivní (US-08, Společné zásady, „Čas“). Čas v auditním záznamu (`occurred_at`) je začátek transakce (`now()`, dokumentace PostgreSQL, Context7), takže se podle něj nepozná pořadí zápisů; záznamy se řadí podle `id` (identita, přidělená při zápisu).
- **Jak majitelka pracuje.** Detail rezervace otevírá adresa `/sprava/rezervace/<id>` (`id` z přípravy), přehled dne D adresa `/sprava?pohled=den&den=<D>` (výchozí týden by den D nemusel zahrnout). Ovládací prvky: „Potvrdit: <jméno>“ (název tlačítka je `aria-label`, stejný v přehledu i v detailu), formulář „Zrušit rezervaci“ s volbami „Na přání klienta“ a „Ruším já“ (obě povinné, `detail-forms.tsx:109-113`) a tlačítkem „Zrušit rezervaci“, formulář „Upravit rezervaci“ s tlačítkem „Uložit změny“. Řádky se hledají podle `data-testid` (`pending-row`, `booking-row`, `booking-detail`, `booking-status`, `cancelled-by`) a jedinečného jména. Texty (stavy „čeká na potvrzení“, „potvrzená“, „zrušená“, „zrušeno na přání klienta“, „zrušila majitelka“, hlášky chyb) se berou z `data/` (zdroj `app_src/src/texts/cs.ts`, štítek `kód`: specifikace znění nepředepisuje).
- **Odpověď serveru a hlášky.** Každá akce majitelky je serverová akce Next.js. U každého odeslání test před kliknutím začne čekat na odpověď právě tohoto odeslání (požadavek POST s hlavičkou `next-action`), přečte její stav HTTP (musí být 200, i u akce, která končí přesměrováním, tj. úspěšného smazání) a v těle hledá jen podřetězce (`"status":"error"` a kód chyby, např. `"code":"NOT_PENDING"`); starou hláškou se odeslání nedokládá. Platí pro každé odeslání v testu, i přípravné (zrušení v druhé záložce, první krok smazání, potvrzení v přípravě): test vždy přečte odpověď právě toho odeslání a její stav HTTP, nespoléhá jen na DOM nebo adresu; u akcí, které končí přesměrováním, ověří odpověď akce i cílovou adresu. **Úspěšné smazání** (`deleteBookingAction` volá `redirect("/sprava")`, `admin-actions.ts:276`) vrací HTTP 200 a cíl nese hlavička `x-action-redirect` ve tvaru `<cesta>;<typ>` (ověřeno v nainstalovaném Next.js, `app_src/node_modules/next/dist/server/app-render/action-handler.js:860-865, 267`; 303 platí jen pro odeslání bez JavaScriptu). U úspěšného smazání se vyžaduje HTTP 200, hlavička `x-action-redirect` s částí před středníkem `/sprava` (příponu typu test nekontroluje) a odpověď bez kódu chyby (`"status":"error"`); cílová adresa prohlížeče je `/sprava`. Kopie takové odpovědi přes `context.request` se posílá s `maxRedirects: 0` (dokumentace Playwrightu, Context7: jinak Playwright přesměrování sleduje a vrátí cílovou stránku). Tvar těla se nedá z kódu určit (`app_src/src/app/sprava/admin-actions.ts:36-56` ukazuje jen typ), builder ho ověří na prvním úspěšném a prvním odmítnutém odeslání; když ho nepřečte, je výsledek `BLOKOVÁNO`. Hláška v DOM není pro odmítnutí spolehlivá: po každé akci se majitelčiny stránky znovu vykreslí (`revalidatePath`, `admin-actions.ts:157`, Next.js, Context7: odpověď nese výsledek akce i nové vykreslení) a u zrušené rezervace formulář, který chybu ukazoval, zmizí (`detail-section.tsx:96-98`). Test proto kód chyby čte z odpovědi a stránku ověřuje podle stavu rezervace; hlášku `role="alert"` ověřuje jen tam, kde formulář po akci zůstane (je výslovně uvedeno). Kódy chyb jsou z kódu (`app_src/src/modules/bookings/api.ts`, štítek `kód`: AK říká jen „nejde“, „odmítne se“).
- **Zachycení a opakování požadavku (vrstva API).** Požadavek akce majitelky vznikne v prohlížeči (skutečné kliknutí), test ho zachytí a odeslání v prohlížeči zruší (`page.route` s `abort`), takže nic neodejde. Kopie jde mimo prohlížeč přes `context.request`, který sdílí cookie s kontextem (dokumentace Playwrightu, Context7), takže nese přihlášení majitelky; hlavičky `origin` a `content-type` s hranicí a ostatní pole zůstanou z originálu. Změněné nebo vyjmuté pole se mění v těle. Pomocník (viz „Pro buildera“) musí umět pole z těla také vyjmout.
- **Co dokazuje uložení.** Databáze, ne hláška: řádek `bookings` (stav, `cancelled_by`, `version`, jméno, telefon, začátek) a řádky `audit_log` podle `entity_id` = `id` rezervace, řazené podle `id`, s poli `action`, `actor`, `before`, `after`. Rezervace zapsané přímo nemají záznam `booking.created`, takže „záznamy rezervace“ jsou jen ty, které vznikly v testu. Každá změna zvedne `version` o 1 (`app_src/src/modules/bookings/db/repository.ts:175`). Pohled majitelky (přehled, detail) je druhý důkaz tam, kde je uveden.
- **Úklid.** Rezervace uklízí fixtura `testBookings`; řádky `audit_log` vlastních rezervací (podle `entity_id`) smaže po testu vlastník databáze (aplikační role je smazat nemůže, vlastník ano); kartu klienta, kterou potvrzení vytvoří (`clients`, podle jedinečného telefonu), a její záznam `client.created` smaže test až po rezervaci, protože rezervace na kartu odkazuje (pořadí úklidu je rezervace před kartou). Uklízí se i při pádu, jen vlastní řádky a podle všech vlastních `id` (i rezervací z dalších kol), vlastních jmen, telefonů a vlastní adresy z `x-forwarded-for`. Hodnoty označené `kód` (kódy chyb, čísla verzí, tvar záznamů auditu, např. `before` a `after` jednotlivých akcí) jsou z kódu, specifikace je nepředepisuje; AK říká jen „nejde“, „odmítne se“, „zapíše se“.
- **Tvar auditu podle akce (kód, `api.ts:380-404, 659-665, 717-723`).** Potvrzení: `before` `{"status":"pending"}`, `after` `{"status":"confirmed"}` (u potvrzení s volbou klienta navíc `clientId`). Zrušení: `before` `{"status":"<předchozí stav>"}`, `after` `{"status":"cancelled","cancelledBy":"client|owner"}`. Úprava samotné poznámky: `before` prázdné `{}` a `after` `{"changedPersonal":"note"}`, tedy **bez `before.status`**. Smazání: `before` `{status, startsAt, location, serviceName}`, `after` null. Řetěz `before.status` se proto kontroluje jen u záznamů, které ho mají.
- **Odpověď, která není očekávaná.** Odpověď aplikace, která není HTTP 200 nebo ukazuje něco jiného, než říká test case, je pád testu, ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen chybějící prostředí nebo příprava (databáze, cookie, pravidlo selhání auditu, které nezabralo, tvar odpovědi, který nejde přečíst).
- **Souběh se vynucuje podle TK-04.** Aplikace bere před každou změnou rezervace společný zámek `pg_advisory_xact_lock(4210001)` (`app_src/src/db/transaction.ts:25-28`; v této dávce `app_src/src/modules/bookings/api.ts:640, 712, 317`). Test si ten zámek vezme sám na spojení vlastníka, požadavky odešle a zámek drží, dokud v `pg_locks` nejsou aspoň dvě neudělené žádosti `advisory` s klíčem 4210001 (`expect.poll`, limit 5 s, pod limitem čekání na spojení 10 s v aplikaci); teprve potom transakci zruší a zámek se uvolní. Když se do limitu žádosti nezařadí, je to pád „aplikace nečeká na zámek zápisů“, ne `BLOKOVÁNO`. Pořadí přidělení zámku PostgreSQL nezaručuje, test proto vítěze neočekává předem, zaznamená ho a posuzuje výsledek vůči všem přípustným pořadím. Před koncem se vždy (i při pádu) zruší transakce se zámkem, ukončí spojení a počká se na všechny odeslané požadavky, a teprve potom se uklízí.
- **Pro buildera (pomocníci, které sada zatím nemá, jen pojmenování).** Page object přehledu a detailu rezervace majitelky (pruh `pending-row`, řádky dne, tlačítka potvrzení, zrušení, uložení změn, smazání, stav, `cancelled-by`); přihlášení a fixtura `testOwner` z US-08; zápis rezervace se stavem a `version` (rozšíření `insertOccupying`; stav `cancelled` musí výslovně zapsat i `cancelled_by = 'owner'` nebo `'client'`, jinak ho odmítne omezení `bookings_cancelled_by_with_status`) a čtení `version`, `cancelled_by` a `client_id` rezervace; čtení záznamů `audit_log` rezervace podle `id` v pořadí zápisu (`TestAudit` umí jen počítat `booking.created`); pravidlo selhání auditu podle `entity_id` (`TestAuditFailure.arm` umí jen začátek jména, tabulka `qa.audit_fail_rules` ale sloupec `entity_id` má, `scripts/lib/test-db.mjs:141-146`; odstranění pravidla také podle `entity_id`); držení zámku zápisů a čekání na `pg_locks` podle TK-04; úklid karet klientů vzniklých potvrzením; zachycení akce majitelky, její kopie a vyjmutí pole (rozšíření `support/replay.ts`); čtení nabídky klienta pro den D, službu „A“ a místo (`pages/booking-offer.ts`).

## TC-10-01: Potvrzení čekající rezervace z detailu změní stav a zapíše audit

- **AK:** US-10/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** čekající rezervace „R“ (jedinečné jméno a telefon), majitelka přihlášená. Potvrzení vytvoří kartu klienta (vlastní kontrola patří US-16); test ji po sobě uklidí.
- **Kroky:**
  1. Test přečte řádek R (stav, `version`, `cancelled_by`) a počet záznamů `audit_log` rezervace R.
  2. Majitelka otevře detail R; test ověří stav „čeká na potvrzení“ a tlačítko „Potvrdit: <jméno>“.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Potvrdit: <jméno>“.
  4. Test vyhodnotí odpověď (HTTP 200, bez kódu chyby) a počká, až detail ukáže stav „potvrzená“.
  5. Majitelka otevře přehled dne D.
  6. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Stav rezervace je potvrzená a potvrzení je v auditním logu (AK1). Detail už nenabízí tlačítko „Potvrdit“, v přehledu je řádek R se stavem „potvrzená“ a pruh „Čeká na potvrzení“ ho neobsahuje.
- **Důkaz:** před: `status = 'pending'`, `version = 1`, žádný záznam auditu; po: `status = 'confirmed'`, `cancelled_by is null`, `version = 2`, jméno, telefon a čas beze změny; právě jeden záznam `booking.confirmed` s `actor = 'owner'`, `before` `{"status":"pending"}` a `after` se `status = confirmed` (další klíč smí být jen `clientId`, patří US-16); žádný jiný záznam rezervace; pohled majitelky: stav v detailu a řádek v přehledu

## TC-10-02: Potvrzení z přehledu (tlačítko u řádku) změní stav a zapíše audit

- **AK:** US-10/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-10-01. Jiná cesta kódu než v detailu: přehled posílá potvrzení bez čísla verze (`app_src/src/app/actions.ts:99-110`, `confirmBooking(…, undefined, …)`), proto je to samostatný test case. Tato cesta o odmítnutí nic neukáže (výsledek akce se zahodí, `actions.ts:105`), jen stránku obnoví.
- **Kroky:**
  1. Majitelka otevře přehled dne D; test ověří, že R je v pruhu „Čeká na potvrzení“ (`pending-row`) i v řádku dne (`booking-row`) se stavem „čeká na potvrzení“.
  2. Test začne čekat na odpověď akce a majitelka klikne na „Potvrdit: <jméno>“ v řádku dne.
  3. Test vyhodnotí odpověď (HTTP 200) a počká, až řádek dne ukáže stav „potvrzená“.
  4. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Stav je potvrzená, potvrzení je v auditu (AK1). Rezervace zmizí z pruhu „Čeká na potvrzení“ a u řádku dne už není tlačítko „Potvrdit“.
- **Důkaz:** `status = 'confirmed'`, `version = 2`; právě jeden záznam `booking.confirmed` (`actor = 'owner'`, `before.status = 'pending'`); pohled majitelky: pruh bez R, řádek dne se stavem „potvrzená“ a bez tlačítka „Potvrdit“

## TC-10-03: Dvě současná potvrzení z detailu ve dvou záložkách zapíšou jediné potvrzení

- **AK:** US-10/AK2
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** jako TC-10-01. Souběh se vynutí podle Společných zásad; obě záložky jsou stránky téhož kontextu majitelky, obě otevřené na detailu R (stejná `version = 1`). Kód: druhé potvrzení najde rezervaci už potvrzenou a skončí kódem `NOT_PENDING`, dřív než by cokoli zapsalo (`api.ts:644`, štítek `kód`); kdyby tuto kontrolu aplikace neměla, skončilo by druhé potvrzení obecnou chybou `UNEXPECTED` a test to pozná.
- **Kroky:**
  1. Majitelka otevře detail R ve dvou záložkách A a B; test ověří, že obě ukazují „Potvrdit: <jméno>“.
  2. Test v obou záložkách začne čekat na odpověď akce.
  3. Test otevře transakci a získá zámek zápisů rezervací.
  4. Majitelka klikne v záložce A a hned potom v záložce B na „Potvrdit: <jméno>“.
  5. Test počká, až na zámku čekají aspoň dvě transakce serveru.
  6. Test transakci zruší, zámek se uvolní, a přečte obě odpovědi.
  7. Test přečte řádek R a záznamy `audit_log` rezervace R a obnoví detail.
- **Očekávaný výsledek:** Zapíše se jediné potvrzení a jediný auditní záznam (AK2). Jedna odpověď je bez chyby, druhá nese kód `NOT_PENDING`; která z nich uspěje, test nepředpokládá. Detail po obnovení ukazuje stav „potvrzená“.
- **Důkaz:** krok 5: aspoň dvě neudělené žádosti o zámek, jinak pád „aplikace nečeká na zámek zápisů“; krok 6: obě odpovědi HTTP 200, právě jedna bez chyby a právě jedna s `"code":"NOT_PENDING"`; krok 7: `status = 'confirmed'`, `version = 2` (zvýšila se jen jednou), právě jeden záznam `booking.confirmed` s `entity_id` = `id` R a žádný jiný záznam rezervace

## TC-10-04: Dvě současná potvrzení z přehledu a třetí opožděné z neaktuální záložky zapíšou jediné potvrzení

- **AK:** US-10/AK2
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-10-03, ale cesta přes přehled (potvrzení bez verze, `actions.ts:105`); tři záložky A, B a C jsou otevřené na přehledu dne D, než se cokoli potvrdí. Záložka C je neaktuální: potvrdí až po souběhu a ukazuje starý stav „čeká na potvrzení“. Přehled žádnou hlášku neukáže, proto se výsledek dokládá jen databází a stavem stránky.
- **Kroky:**
  1. Majitelka otevře přehled dne D ve třech záložkách A, B a C; test ověří, že každá ukazuje R se stavem „čeká na potvrzení“.
  2. Test v záložkách A a B začne čekat na odpověď akce a otevře transakci se zámkem zápisů.
  3. Majitelka klikne v A a hned potom v B na „Potvrdit: <jméno>“ v řádku dne.
  4. Test počká, až na zámku čekají aspoň dvě transakce serveru, transakci zruší a přečte obě odpovědi.
  5. Test přečte řádek R a záznamy `audit_log` rezervace R.
  6. Test v záložce C začne čekat na odpověď a majitelka tam klikne na „Potvrdit: <jméno>“.
  7. Test přečte řádek R a záznamy `audit_log` rezervace R znovu a podívá se, co ukazuje záložka C po akci.
- **Očekávaný výsledek:** Po souběhu je rezervace potvrzená právě jednou a má jediný auditní záznam (AK2). Opožděné třetí potvrzení nic nezmění: nevznikne druhý záznam a stav i verze zůstanou (AK2, kontrola, že rezervace potvrzená už potvrdit nejde).
- **Důkaz:** krok 5 i krok 7: `status = 'confirmed'`, `version = 2`, právě jeden záznam `booking.confirmed`; obě odpovědi z kroku 4 jsou HTTP 200; po kroku 6 záložka C ukazuje R se stavem „potvrzená“ a bez tlačítka „Potvrdit“

## TC-10-05: Zrušená rezervace „u nás“ uvolní čas a sousední rezervace ho neuvolní

- **AK:** US-10/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** dvě rezervace „u nás“: „B“ čekající 13:00 až 14:00 (zůstane) a „R“ čekající 10:00 až 11:00 (zruší se); služba „A“. Druhý kontext je klient. Výchozí pravidla (mřížka 30 minut, pauza u nás 0, pracovní doba 9:00 až 17:00). Nabídka se čte pro den D, službu „A“ a místo „U nás“ (`pages/booking-offer.ts`).
- **Kroky:**
  1. Test zapíše rezervaci B.
  2. Klient otevře nabídku pro den D a test si zapíše seznam nabízených časů „základ“ (B už je v něm započtená).
  3. Test zapíše rezervaci R.
  4. Klient obnoví nabídku; test si zapíše seznam „před“.
  5. Majitelka otevře detail R, zvolí „Ruším já“, začne čekat na odpověď akce a klikne na „Zrušit rezervaci“; test vyhodnotí odpověď (HTTP 200).
  6. Klient obnoví nabídku; test si zapíše seznam „po“.
  7. Test přečte řádky R a B.
- **Očekávaný výsledek:** Po zrušení se čas R znovu nabízí klientům (AK3): seznam „po“ je stejný jako „základ“. Seznam „před“ čas R neobsahoval. Zrušení R neuvolnilo čas B: časy, které B zabírá, se dál nenabízejí.
- **Důkaz:** seznam „před“ neobsahuje 10:00 a liší se od „základu“; seznam „po“ se rovná „základu“, obsahuje 10:00 a neobsahuje 13:00; databáze: R `status = 'cancelled'`, B `status = 'pending'`

## TC-10-06: Zrušená potvrzená rezervace „u klienta doma“ uvolní i čas kolem sebe (pauza na přesun)

- **AK:** US-10/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** potvrzená rezervace „R“ u klienta doma (adresa 5 až 200 znaků) 10:00 až 11:00. Pauza na přesun 30 minut a mřížka 30 minut jsou výchozí; rezervace u klienta zabírá i pauzu, takže nabídka „U nás“ ve dni D se bez R od nabídky s R liší víc než jedním časem (zrušení musí vrátit celý seznam, ne jen začátek R).
- **Kroky:**
  1. Klient otevře nabídku pro den D a službu „A“ a test si zapíše seznamy „základ“ pro místo „U nás“ i pro místo „U vás doma“ (před zápisem R).
  2. Test zapíše rezervaci R.
  3. Klient obnoví nabídku pro obě místa a test si zapíše seznamy „před“ (s obsazenou R).
  4. Majitelka otevře detail R, zvolí „Na přání klienta“, začne čekat na odpověď akce a klikne na „Zrušit rezervaci“; test vyhodnotí odpověď (HTTP 200, bez kódu chyby).
  5. Klient obnoví nabídku pro obě místa a test si zapíše seznamy „po“.
- **Očekávaný výsledek:** Po zrušení je nabídka dne D pro obě místa stejná jako před zápisem rezervace (AK3).
- **Důkaz:** při výchozích pravidlech (pracovní doba 9:00 až 17:00, mřížka 30 minut, služba „A“ 60 minut, pauza na přesun 30 minut; `availability.ts:118-124`, pauzu u rezervace u klienta doma platí pro obě místa) zabírá R pět začátků: 9:00, 9:30, 10:00, 10:30 a 11:00 (9:00 a 11:00 jen kvůli pauze). „Základ“ pro obě místa všech pět obsahuje, „před“ pro obě místa žádný z nich (stejně tak je „před“ kratší než „základ“ právě o těchto pět časů); seznam „po“ se rovná „základu“ pro místo „U nás“ i pro místo „U vás doma“; databáze: `status = 'cancelled'`, `cancelled_by = 'client'`

## TC-10-07: Zrušení bez volby důvodu se v prohlížeči neodešle

- **AK:** US-10/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** čekající rezervace „R“. Volby jsou povinné (`required`, `detail-forms.tsx:109-113`), prohlížeč prázdné odeslání zastaví. Server hlídá totéž zvlášť (TC-10-08).
- **Kroky:**
  1. Majitelka otevře detail R; test ověří, že žádná z voleb „Na přání klienta“ a „Ruším já“ není vybraná.
  2. Majitelka klikne na „Zrušit rezervaci“, aniž cokoli zvolí.
  3. Test ověří stav stránky a že neodešel žádný požadavek POST s hlavičkou `next-action` (zachycení požadavků kontextu).
  4. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Rezervace se nezruší (AK4). Stránka zůstane na detailu, stav je „čeká na potvrzení“ a volba důvodu je neplatná (HTML kontrola povinného pole).
- **Důkaz:** žádný požadavek akce; databáze: `status = 'pending'`, `cancelled_by is null`, `version = 1`, žádný záznam auditu; pohled majitelky: detail se stavem „čeká na potvrzení“

## TC-10-08: Server odmítne zrušení bez platné volby důvodu (chybí, prázdná, neznámá hodnota)

- **AK:** US-10/AK4
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** čekající rezervace „R“. Požadavek zrušení vznikne kliknutím v prohlížeči s volbou „Ruším já“ a odeslání se zruší (Společné zásady, zachycení a opakování). Kód: server povolí jen `client` a `owner` (`app_src/src/modules/bookings/contracts.ts:169`, `CancelledBy`) a jinak vrátí `CANCEL_REASON_MISSING` (`api.ts:704-708`, štítek `kód`: AK říká jen „nezruší se“).
- **Kroky:**
  1. Majitelka otevře detail R, zvolí „Ruším já“, klikne na „Zrušit rezervaci“; test požadavek zachytí a jeho odeslání zruší.
  2. Test pošle kopii bez pole `cancelledBy` a přečte odpověď.
  3. Test pošle kopii s polem `cancelledBy` s prázdnou hodnotou a přečte odpověď.
  4. Test pošle kopii s `cancelledBy` o hodnotě `nikdo` a přečte odpověď.
  5. Po každé z kopií test přečte řádek R a záznamy `audit_log` rezervace R.
  6. Kontrolní větev: test pošle zachycený požadavek beze změny (`cancelledBy` = `owner`) a přečte odpověď.
  7. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Žádná ze tří kopií rezervaci nezruší (AK4). Kontrolní odeslání se stejnými ostatními poli rezervaci zruší, takže odmítnutí způsobila jen chybějící nebo neplatná volba.
- **Důkaz:** kroky 2 až 4: odpověď HTTP 200 s `"code":"CANCEL_REASON_MISSING"`; krok 5: `status = 'pending'`, `cancelled_by is null`, `version = 1`, žádný záznam auditu po každé kopii; krok 6: odpověď bez chyby; krok 7: `status = 'cancelled'`, `cancelled_by = 'owner'`, `version = 2`, právě jeden záznam `booking.cancelled`

## TC-10-09: Zrušení potvrzené rezervace s volbou „Na přání klienta“ uloží stav, údaj o klientovi a audit

- **AK:** US-10/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** potvrzená rezervace „R“ (zapsaná přímo, bez karty klienta).
- **Kroky:**
  1. Test přečte řádek R (stav, `version`, `cancelled_by`, jméno, telefon, začátek).
  2. Majitelka otevře detail R, zvolí „Na přání klienta“, začne čekat na odpověď akce a klikne na „Zrušit rezervaci“.
  3. Test vyhodnotí odpověď (HTTP 200, bez kódu chyby) a počká, až detail ukáže stav „zrušená“.
  4. Majitelka otevře přehled dne D.
  5. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Rezervace má stav zrušená, uložený údaj, že zrušil klient, a auditní záznam (AK5). Detail ukazuje „zrušeno na přání klienta“ a nenabízí potvrzení, úpravu ani zrušení; přehled ukazuje řádek se stavem „zrušená“.
- **Důkaz:** `status = 'cancelled'`, `cancelled_by = 'client'`, `version = 2`, jméno, telefon a začátek beze změny; právě jeden záznam `booking.cancelled` s `actor = 'owner'`, `before` `{"status":"confirmed"}` a `after` `{"status":"cancelled","cancelledBy":"client"}`; pohled majitelky: text „zrušeno na přání klienta“ (`cancelled-by`) v detailu a stav v přehledu

## TC-10-10: Zrušení čekající rezervace s volbou „Na přání klienta“ uloží i původní stav do auditu

- **AK:** US-10/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** čekající rezervace „R“. Doplňuje TC-10-09 o druhý výchozí stav: audit si má pamatovat stav, ze kterého se rušilo (`api.ts:717-723`).
- **Kroky:**
  1. Majitelka otevře detail R, zvolí „Na přání klienta“, začne čekat na odpověď akce a klikne na „Zrušit rezervaci“.
  2. Test vyhodnotí odpověď (HTTP 200, bez kódu chyby) a počká, až detail ukáže stav „zrušená“.
  3. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Čekající rezervace je zrušená na přání klienta a audit to zapíše (AK5).
- **Důkaz:** `status = 'cancelled'`, `cancelled_by = 'client'`, `version = 2`; právě jeden záznam `booking.cancelled` s `before` `{"status":"pending"}` a `after` `{"status":"cancelled","cancelledBy":"client"}`

## TC-10-11: Zrušení čekající rezervace s volbou „Ruším já“ uloží stav, údaj o majitelce a audit

- **AK:** US-10/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** čekající rezervace „R“.
- **Kroky:**
  1. Test přečte řádek R.
  2. Majitelka otevře detail R, zvolí „Ruším já“, začne čekat na odpověď akce a klikne na „Zrušit rezervaci“.
  3. Test vyhodnotí odpověď (HTTP 200, bez kódu chyby) a počká, až detail ukáže stav „zrušená“.
  4. Majitelka otevře přehled dne D.
  5. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Rezervace má stav zrušená, uložený údaj, že zrušila majitelka, a auditní záznam (AK6). Detail ukazuje „zrušila majitelka“.
- **Důkaz:** `status = 'cancelled'`, `cancelled_by = 'owner'`, `version = 2`; právě jeden záznam `booking.cancelled` s `actor = 'owner'`, `before` `{"status":"pending"}` a `after` `{"status":"cancelled","cancelledBy":"owner"}`; pohled majitelky: text „zrušila majitelka“ (`cancelled-by`) v detailu a stav „zrušená“ v přehledu

## TC-10-12: Zrušení potvrzené rezervace s volbou „Ruším já“ uloží i původní stav do auditu

- **AK:** US-10/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** potvrzená rezervace „R“ u klienta doma (druhé místo než u TC-10-11, adresa 5 až 200 znaků). Doplňuje TC-10-11 o druhý výchozí stav a druhé místo.
- **Kroky:**
  1. Majitelka otevře detail R, zvolí „Ruším já“, začne čekat na odpověď akce a klikne na „Zrušit rezervaci“.
  2. Test vyhodnotí odpověď (HTTP 200, bez kódu chyby) a počká, až detail ukáže stav „zrušená“.
  3. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Potvrzená rezervace je zrušená majitelkou a audit to zapíše (AK6); adresa a ostatní údaje rezervace zůstanou.
- **Důkaz:** `status = 'cancelled'`, `cancelled_by = 'owner'`, `version = 2`, adresa a jméno beze změny; právě jeden záznam `booking.cancelled` s `before` `{"status":"confirmed"}` a `after` `{"status":"cancelled","cancelledBy":"owner"}`

## TC-10-13: Při selhání zápisu auditu se rezervace nezruší a po odstranění příčiny se zruší

- **AK:** US-10/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** čekající rezervace „R“ (čas 10:00 se klientům nenabízí). Pravidlo selhání auditu se zapíše podle Společných zásad: akce `booking.cancelled`, `entity_id` = `id` R; test ho po sobě smaže i při pádu (mechanismus `docs/decisions.md`, Vyvolání chyby zápisu auditu; zápis auditu zatím nikdo selhat nenechal). Kód: akce chybu zachytí a vrátí `UNEXPECTED` (`app_src/src/app/sprava/admin-actions.ts:77-82`, štítek `kód`).
- **Kroky:**
  1. Test zapíše pravidlo selhání auditu a přečte snímek „před“: řádek R (všechna pole) a záznamy `audit_log` rezervace R. Zásah pravidla test dolože nezávisle na aplikaci: v transakci, kterou vždy vrátí zpět, vloží do `audit_log` záznam `booking.cancelled` s `entity_id` = `id` R a očekává chybu spouštěče „qa: forced audit_log failure“ (spouštěč `entity_id` podporuje, `scripts/lib/test-db.mjs:150-157`; po vrácení transakce po záznamu nic nezbyde).
  2. Majitelka otevře detail R, zvolí „Ruším já“, začne čekat na odpověď akce a klikne na „Zrušit rezervaci“.
  3. Test vyhodnotí odpověď (HTTP 200) a hlášku formuláře.
  4. Test přečte řádek R a záznamy `audit_log` rezervace R; klient obnoví nabídku dne D.
  5. Test pravidlo selhání auditu smaže.
  6. Majitelka obnoví detail R, zvolí „Ruším já“ a znovu klikne na „Zrušit rezervaci“ (nová odpověď akce).
  7. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Když zápis auditu selže, rezervace zůstane nezrušená (AK7): stav, údaj o zrušení i verze se nezmění a čas klientům zůstane nenabízen. Majitelka dostane obecnou chybovou hlášku. Po odstranění příčiny se tatáž rezervace zruší, takže selhání nic nezablokovalo.
- **Důkaz:** krok 3: odpověď HTTP 200 s `"code":"UNEXPECTED"` a prvek s rolí `alert` s textem `UNEXPECTED` z `data/` (formulář zrušení zůstane na stránce); krok 4: řádek R i záznamy auditu jsou stejné jako ve snímku „před“ (`status = 'pending'`, `cancelled_by is null`, `version = 1`, žádný záznam `booking.cancelled`), nabídka klienta neobsahuje 10:00; krok 7: `status = 'cancelled'`, `version = 2`, právě jeden záznam `booking.cancelled`. Pravidlo je po zásahu potvrzené (krok 1), takže jakákoli změna řádku R nebo auditu proti snímku „před“, včetně zrušené rezervace, je **pád testu** (aplikace rollback nedodržela), ne `BLOKOVÁNO`. `BLOKOVÁNO: pravidlo selhání auditu nezabralo` je jen tehdy, když nezávislý důkaz v kroku 1 chybu spouštěče nevyvolal

## TC-10-14: Zrušenou rezervaci nejde potvrdit z neaktuálního detailu

- **AK:** US-10/AK8
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** čekající rezervace „R“, majitelka ve dvou záložkách A a B téhož kontextu. Záložka A zůstane otevřená na starém detailu s tlačítkem „Potvrdit“. Kód: potvrzení kontroluje stav dřív než verzi (`api.ts:644-645`) a vrátí `NOT_PENDING` (štítek `kód`); kdyby kontrolu aplikace neměla, skončil by pokus obecnou chybou `UNEXPECTED`.
- **Kroky:**
  1. Majitelka otevře detail R v záložce A; test ověří tlačítko „Potvrdit: <jméno>“.
  2. Majitelka v záložce B otevře detail R, zvolí „Ruším já“ a zruší rezervaci; test počká na stav „zrušená“.
  3. Test přečte řádek R a záznamy `audit_log` rezervace R.
  4. V záložce A test začne čekat na odpověď akce a majitelka klikne na „Potvrdit: <jméno>“.
  5. Test vyhodnotí odpověď a počká, až záložka A ukáže stav „zrušená“.
  6. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Zrušenou rezervaci nejde potvrdit (AK8): stav zůstane zrušená, nevznikne potvrzení ani auditní záznam. Záložka A po akci ukáže skutečný stav „zrušená“ a vysvětlení, že zrušenou rezervaci nejde potvrdit ani upravit.
- **Důkaz:** krok 5: odpověď HTTP 200 s `"code":"NOT_PENDING"` (hlášku v DOM test nevyžaduje, formulář po obnovení zmizí); krok 6 se rovná kroku 3: `status = 'cancelled'`, `cancelled_by = 'owner'`, `version = 2`, jediný záznam `booking.cancelled`, žádný `booking.confirmed`; pohled majitelky: text „Zrušenou rezervaci nejde potvrdit ani upravit“ a žádné tlačítko „Potvrdit“

## TC-10-15: Zrušená rezervace v přehledu nemá tlačítko potvrzení a opožděné potvrzení z přehledu nic nezmění

- **AK:** US-10/AK8
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** čekající rezervace „P“ a rezervace „C“ zapsaná rovnou jako zrušená (`insertOccupying` se stavem `cancelled`, `cancelled_by = 'owner'`); jiné časy než u cizích rezervací dne D. Zrušení P se dělá přímo v databázi (`cancelByOwner`, `version` zůstane 1): rozhoduje stav, ne verze. Cesta přes přehled (`actions.ts:105`) posílá potvrzení bez verze.
- **Kroky:**
  1. Majitelka otevře přehled dne D v záložce A; test ověří, že P je v pruhu „Čeká na potvrzení“ a v řádku dne má tlačítko „Potvrdit: <jméno>“.
  2. Test zruší P přímo v databázi.
  3. Majitelka otevře přehled dne D v záložce B; test ověří řádky P a C: stav „zrušená“, bez tlačítka „Potvrdit“, a pruh „Čeká na potvrzení“ neobsahuje ani jednu z nich.
  4. Majitelka otevře detail C; test ověří, že chybí tlačítko „Potvrdit“ i formulář „Upravit rezervaci“ a je vidět věta „Zrušenou rezervaci nejde potvrdit ani upravit“.
  5. V záložce A test začne čekat na odpověď akce a majitelka klikne na „Potvrdit: <jméno>“ u P (stará stránka).
  6. Test vyhodnotí odpověď (HTTP 200) a počká, až záložka A ukáže P se stavem „zrušená“.
  7. Test přečte řádky P a C a záznamy `audit_log` obou.
- **Očekávaný výsledek:** Zrušenou rezervaci nejde potvrdit (AK8): přehled pro ni žádné potvrzení nenabízí a opožděné potvrzení ze staré stránky ji nezmění.
- **Důkaz:** kroky 3 a 4: pohled majitelky podle popisu; krok 7: P i C mají `status = 'cancelled'`, `cancelled_by = 'owner'`, `version = 1`; žádný záznam `booking.confirmed` u P ani u C

## TC-10-16: Zrušenou rezervaci nejde upravit (změna poznámky z neaktuálního detailu)

- **AK:** US-10/AK9
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** čekající rezervace „R“ s poznámkou „QA poznamka puvodni“, majitelka ve dvou záložkách A a B. Záložka A zůstane na starém detailu s formulářem „Upravit rezervaci“. Kód: úprava rezervace odmítne zrušenou dřív než verzi (`api.ts:320`, kód `ALREADY_CANCELLED`, štítek `kód`).
- **Kroky:**
  1. Majitelka otevře detail R v záložce A; test ověří formulář „Upravit rezervaci“ a pole „Poznámka“ s původní hodnotou.
  2. Majitelka v záložce B zruší R volbou „Ruším já“; test počká na stav „zrušená“.
  3. Majitelka v záložce B obnoví detail R; test ověří, že chybí formulář „Upravit rezervaci“ i tlačítko „Uložit změny“.
  4. V záložce A majitelka změní poznámku na „QA poznamka nova“, test začne čekat na odpověď akce a majitelka klikne na „Uložit změny“.
  5. Test vyhodnotí odpověď a počká, až záložka A ukáže stav „zrušená“.
  6. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Zrušenou rezervaci nejde upravit (AK9): poznámka zůstane původní, nevznikne záznam o úpravě a rezervace zůstane zrušená.
- **Důkaz:** krok 3: pohled majitelky bez formuláře úprav; krok 5: odpověď HTTP 200 s `"code":"ALREADY_CANCELLED"`; krok 6: `note = 'QA poznamka puvodni'`, `status = 'cancelled'`, `version = 2`, jediný záznam rezervace je `booking.cancelled`, žádný `booking.updated`

## TC-10-17: Zrušenou rezervaci nejde přesunout na jiný čas a čas zůstane volný

- **AK:** US-10/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-10-16, ale úprava mění čas: R je 10:00 až 11:00, úprava ji posouvá na 12:00 (volný čas, který by pravidla pustila). Úprava, která by zrušenou rezervaci přesunula, by znovu obsadila čas.
- **Kroky:**
  1. Majitelka otevře detail R v záložce A; test ověří formulář „Upravit rezervaci“ s časem 10:00.
  2. Majitelka v záložce B zruší R volbou „Na přání klienta“; test počká na stav „zrušená“.
  3. V záložce A majitelka změní čas na 12:00, test začne čekat na odpověď akce a majitelka klikne na „Uložit změny“.
  4. Test vyhodnotí odpověď a počká, až záložka A ukáže stav „zrušená“.
  5. Test přečte řádek R a spočítá nezrušené rezervace se začátkem 12:00 dne D (`countOpenStartingAt`).
  6. Klient otevře nabídku pro den D.
- **Očekávaný výsledek:** Přesun zrušené rezervace se odmítne (AK9). Čas 12:00 zůstane volný a nabízí se, čas 10:00 se po zrušení také nabízí.
- **Důkaz:** krok 4: odpověď HTTP 200 s `"code":"ALREADY_CANCELLED"`; krok 5: R má začátek 10:00 (beze změny), `status = 'cancelled'`, `cancelled_by = 'client'`, počet nezrušených rezervací v 12:00 je 0, žádný záznam `booking.updated`; krok 6: nabídka obsahuje 10:00 i 12:00

## TC-10-18: Potvrzení, zrušení, úprava a smazání téže rezervace naráz: výsledek i audit odpovídají jednomu pořadí

- **AK:** US-10/AK10
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** čekající rezervace „R“ s poznámkou „QA poznamka puvodni“; majitelka ve čtyřech záložkách téhož kontextu, všechny otevřené na detailu R s `version = 1`. Příprava záložek: T1 jen otevřená (tlačítko „Potvrdit: <jméno>“), T2 se zvolenou volbou „Ruším já“, T3 s poznámkou změněnou na „QA poznamka nova <kolo>“, T4 po prvním kliknutí na „Smazat rezervaci“ (ukazuje upozornění a tlačítko „Smazat natrvalo“; první odeslání nic nemaže, TC-10-23 v druhé dávce). Souběh se vynutí podle Společných zásad; test provede tři kola s novou rezervací a **jiným pořadím kliknutí**: (potvrdit, zrušit, upravit, smazat), (smazat, upravit, zrušit, potvrdit), (zrušit, potvrdit, smazat, upravit). Pořadí přidělení zámku není zaručené, vítěze test nepředpokládá. Poctivě: pool aplikace má jen 2 spojení (`app_src/src/db/client.ts:25`), takže na zámku čekají nejvýš 2 transakce; že se překrývají všechny čtyři požadavky, dokázat nejde, doložené je překrytí dvou, ostatní dva čekají na spojení. Proto test navíc řízeně ověří každou dvojici vítěz a odmítnutá operace (krok 7). Podle kódu nese každá operace verzi 1, takže po první úspěšné operaci ostatní skončí odmítnutím (`api.ts:645, 716, 321, 748`).
- **Kroky:**
  1. Test připraví rezervaci R a čtyři záložky T1 až T4 podle předpokladů.
  2. Test ve všech čtyřech záložkách začne čekat na odpověď akce a otevře transakci se zámkem zápisů.
  3. Majitelka klikne ve čtyřech záložkách v pořadí daném kolem: „Potvrdit: <jméno>“, „Zrušit rezervaci“, „Uložit změny“, „Smazat natrvalo“.
  4. Test počká, až na zámku čekají aspoň dvě transakce serveru, transakci zruší a přečte všechny čtyři odpovědi.
  5. Test přečte řádek R (nebo že zmizel) a všechny záznamy `audit_log` rezervace R podle `id`.
  6. Test uklidí rezervaci, kartu klienta a záznamy auditu a zopakuje kroky 1 až 5 pro další kolo.
  7. Řízená kola (bez souběhu): pro každou ze čtyř operací jako vítěze test připraví novou rezervaci a čtyři záložky jako v kroku 1 (každé kolo s vlastním jedinečným jménem a telefonem), provede jen operaci vítěze (odpověď bez chyby; HTTP 200, u vítěze Smazat s hlavičkou `x-action-redirect` začínající `/sprava`), počká na její výsledek a teprve potom odešle ze zbývajících tří záložek zastaralé formuláře; u každého čeká na jeho odpověď a čte kód. Po každém kole přečte řádek R a záznamy auditu a uklidí rezervaci, kartu klienta (po vítězi Potvrdit) a záznamy auditu jako v kroku 6, dřív než připraví další kolo: potvrzená nebo upravená rezervace v 10:00 až 11:00 by jinak vložení další rezervace na stejný čas odmítlo omezení překryvu (`app_src/migrations/0005_booking-location-and-overlap-guard.sql:7`, zruší se jen u stavu `cancelled`).
- **Očekávaný výsledek:** Platí právě jedno pořadí operací a výsledek i auditní záznamy mu odpovídají (AK10); nikdy nevznikne potvrzená zrušená rezervace. Konkrétně se kontroluje, že (a) záznamy auditu seřazené podle `id` tvoří řetěz, ve kterém `before.status` záznamu, který ho má (potvrzení, zrušení, smazání; záznam úpravy poznámky má `before` prázdné a `before.status` nemá), rovná stavu po předchozím záznamu (výchozí je „čeká na potvrzení“), úprava a potvrzení navazují jen na nezrušenou rezervaci a smazání je poslední; (b) konečný řádek v tabulce (nebo jeho nepřítomnost po smazání) odpovídá koncovému stavu řetězu; (c) každá operace, jejíž odpověď byla bez chyby, má právě jeden záznam svého druhu a každá odmítnutá žádný; (d) kód odmítnuté operace je přesně podle vítěze (kód: výchozí stav „čeká na potvrzení“, všechny formuláře mají verzi 1, smazání nese otisk pro verzi 1; řádek je vítěz, sloupec odmítnutá operace; ověřeno proti `api.ts:316-321, 639-665, 711-724, 744-761`): vyhraje Potvrdit: Zrušit `STALE`, Upravit `STALE`, Smazat `STALE`; vyhraje Zrušit: Potvrdit `NOT_PENDING`, Upravit `ALREADY_CANCELLED`, Smazat `STALE`; vyhraje Upravit: Potvrdit `STALE`, Zrušit `STALE`, Smazat `STALE`; vyhraje Smazat: Potvrdit, Zrušit i Upravit `BOOKING_NOT_FOUND`. Podle kódu (štítek `kód`) uspěje právě jedna operace; test to ověří jako druhý, samostatně hlášený bod (AK10 samo žádá jen jedno platné pořadí).
- **Důkaz:** krok 4: aspoň dvě neudělené žádosti o zámek, jinak pád „aplikace nečeká na zámek zápisů“; všechny čtyři odpovědi HTTP 200; odpověď smazání, když vyhrála, je bez kódu chyby a nese hlavičku `x-action-redirect` s částí před středníkem `/sprava`; krok 5: vítěz kola je určen z databáze (potvrzená: `status = 'confirmed'`, `cancelled_by is null`, záznam `booking.confirmed`; zrušená: `cancelled_by = 'owner'`, záznam `booking.cancelled`; upravená: nová poznámka, stav „čeká na potvrzení“, záznam `booking.updated` s `before` `{}` a `after` `{"changedPersonal":"note"}`; smazaná: žádný řádek, záznam `booking.deleted` s `before` `{status, startsAt, location, serviceName}` a `after` null; tvar záznamů viz „Tvar auditu podle akce“); krok 7: u každého ze čtyř vítězů přesně kódy z matice v části „Očekávaný výsledek“ (12 buněk) a právě jeden záznam auditu vítěze; v žádném kole neexistuje zároveň záznam `booking.confirmed` a `booking.cancelled` u rezervace, která zůstala v tabulce; vítěz každého kola se zapíše do výstupu testu

## TC-10-19: Potvrzení a zrušení naráz v obou pořadích: nikdy potvrzená zrušená rezervace

- **AK:** US-10/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-10-18, ale jen dvě operace, nejrizikovější dvojice (potvrzená zrušená rezervace): záložka T1 s „Potvrdit: <jméno>“, záložka T2 se zvolenou volbou „Na přání klienta“. Dvě kola, v prvním se klikne nejdřív na potvrzení, ve druhém nejdřív na zrušení; test pořadí přidělení zámku nezaručuje, a proto neočekává vítěze. Nabídka klienta se kontroluje v obou výsledcích.
- **Kroky:**
  1. Test připraví rezervaci R (čekající) a záložky T1 a T2.
  2. Test v obou záložkách začne čekat na odpověď akce a otevře transakci se zámkem zápisů.
  3. Majitelka klikne v pořadí daném kolem na „Potvrdit: <jméno>“ a „Zrušit rezervaci“.
  4. Test počká, až na zámku čekají aspoň dvě transakce serveru, transakci zruší a přečte obě odpovědi.
  5. Test přečte řádek R, záznamy `audit_log` rezervace R a klient obnoví nabídku dne D.
  6. Test uklidí a zopakuje kroky 1 až 5 pro druhé kolo.
- **Očekávaný výsledek:** Rezervace skončí buď potvrzená, nebo zrušená, nikdy obojí (AK10); audit má právě jeden záznam odpovídající výsledku a druhá operace je odmítnutá. Čas rezervace se klientům nabízí právě tehdy, když je zrušená.
- **Důkaz:** krok 4: aspoň dvě čekající žádosti o zámek; obě odpovědi HTTP 200, právě jedna bez chyby; krok 5: potvrzená (`confirmed`, `cancelled_by is null`, jediný záznam `booking.confirmed`, `before.status = 'pending'`, odpověď zrušení právě `STALE` (kód: potvrzením se zvedla verze), nabídka 10:00 neobsahuje), nebo zrušená (`cancelled`, `cancelled_by = 'client'`, jediný záznam `booking.cancelled`, `before.status = 'pending'`, odpověď potvrzení právě `NOT_PENDING` (kód: stav se kontroluje před verzí, `api.ts:644-645`), nabídka 10:00 obsahuje); vítěz každého kola se zapíše do výstupu testu

## TC-10-20: Druhé zrušení téže rezervace se odmítne, nic nepřepíše a nezapíše další audit

- **AK:** US-10/AK16
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** čekající rezervace „R“; majitelka ve třech záložkách A, B a C téhož kontextu, všechny otevřené na detailu R s formulářem „Zrušit rezervaci“. Chování je z kódu (štítek `kód`: `api.ts:715`, kód `ALREADY_CANCELLED`, kontrola před kontrolou verze) a hlídá, aby druhé zrušení nepřepsalo údaj o tom, kdo rezervaci zrušil.
- **Kroky:**
  1. Majitelka otevře detail R v záložkách A, B a C.
  2. Majitelka v záložce A zvolí „Na přání klienta“, začne čekat na odpověď akce a klikne na „Zrušit rezervaci“; test vyhodnotí odpověď (bez chyby) a přečte řádek R a záznamy `audit_log` rezervace R („po prvním“).
  3. Majitelka v záložce B zvolí jinou volbu, „Ruším já“, začne čekat na odpověď akce a klikne na „Zrušit rezervaci“; test vyhodnotí odpověď.
  4. Test přečte řádek R a záznamy `audit_log` rezervace R.
  5. Majitelka v záložce C zvolí tutéž volbu jako v kroku 2, „Na přání klienta“, začne čekat na odpověď akce a klikne na „Zrušit rezervaci“; test vyhodnotí odpověď.
  6. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Druhé zrušení se odmítne a nezapíše se další auditní záznam (AK16), ať volí majitelka jiný, nebo tentýž důvod. Údaj o tom, kdo rezervaci zrušil, zůstane z prvního zrušení.
- **Důkaz:** krok 2: `status = 'cancelled'`, `cancelled_by = 'client'`, `version = 2`, právě jeden záznam `booking.cancelled`; kroky 3 a 5: odpověď HTTP 200 s `"code":"ALREADY_CANCELLED"`; kroky 4 a 6: řádek i záznamy beze změny proti kroku 2 (`cancelled_by = 'client'`, `version = 2`, jediný záznam `booking.cancelled`)
