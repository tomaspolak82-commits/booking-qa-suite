# Review testů: TK-02 oprávnění správy (v2)

Kontrolor: Gemini (krok 2 v `docs/agents/gemini-final.md`, pouze čtení kódu a test casů). Zkontrolovány všechny test casy `TC-02-61` až `TC-02-80` včetně `TC-02-71` (vrstva „kód“) a opravených pomocných souborů.

## Specifické prověrky (`gemini-final.md`, část A)

1. **`pages/tk02-perm-owner.ts`, `decodeCp1252Utf8` (ř. 19–41, 100–105): v pořádku (s nízkým nálezem #1)**
   - **Důkaz, že dvojí kódování vzniká v nástroji (Chromium CDP / Playwright), ne v aplikaci:**
     - Aplikace sama posílá validní UTF-8: `app_src/src/texts/cs.ts` obsahuje čisté UTF-8 řetězce (např. `"Správa rezervací"`), `app_src/src/app/sprava/page.tsx:9` je standardní RSC `<h1>{texts.admin.heading}</h1>` a `app_src/src/app/actions.ts:99-110` (`confirmAction`) pouze volá `revalidatePath("/sprava")`.
     - Přímé HTTP volání téže akce přes Playwright `APIRequestContext` v `support/tk02-http.ts:86-88` (`(await response.body()).toString('utf8')`) **bez** `decodeCp1252Utf8` vrací čisté UTF-8 (`"Správa rezervací"`), což ověřuje `TC-02-64` v `tests/tk-02/perm-confirm.spec.ts:55` → `support/tk02-perm-checks.ts:35`. Dvojí kódování tedy vzniká výhradně v Chromium CDP / Playwright `page.waitForResponse()` při čtení `response.body()` pro `Content-Type: text/x-component` bez `charset=`.
   - **Riziko tichého návratu `raw`:** `decodeCp1252Utf8` se volá výhradně v `sendReadingAnswer` (`pages/tk02-perm-owner.ts:104`), které používá jen `confirmFromBar` pro `sampleAnswer` v `TC-02-64` (`tests/tk-02/perm-confirm.spec.ts:49-52`), nikdy pro `refused` ani `control` odpovědi (ty čte `APIRequestContext` v `support/tk02-http.ts`). Kdyby `decodeCp1252Utf8` selhala a vrátila `raw` s dvojím kódováním (`"SprÃ¡va..."`), `TC-02-64` na ř. 50 spadne s `BLOKOVÁNO`. Chybu aplikace funkce neschová.

2. **`tests/tk-02/perm-owner-pages.spec.ts:56-60`, `normalizeRsc`: v pořádku**
   - **Co Next.js vkládá do klíčů `$L14`/`$L17`:** V `app_src/node_modules/next/dist/server/app-render/app-render.js:200-201, 330-334, 1482-1488` Next.js pro každý požadavek generuje náhodné 21znakové `requestId` pomocí `nanoid()` a tvoří z něj React `key` pro `<Viewport>` (`requestId + 'v'`) a `<Metadata>` (`requestId + 'm'`).
   - **Proč normalizace neschová únik dat:** Regulární výraz `replace(/(\["\$","\$L\d+",")[0-9A-Za-z_-]{21}[vm]"/g, '$1BOUNDARY"')` nahrazuje výhradně 3. prvek (React `key`) elementu `$L<n>` končící na `v` nebo `m`. Nedotýká se `props` (4. prvek), dětí ani žádného dalšího obsahu RSC payloadu. Jakýkoli rozdíl v datech nebo existenci rezervace by porovnání `normalizeRsc` spolehlivě odhalilo.

## Tabulka nálezů

| # | Nález | Závažnost | Soubor:řádek | Důkaz | Návrh opravy |
|---|---|---|---|---|---|
| 1 | `decodeCp1252Utf8` při neúspěchu potichu vrátí `raw` místo selhání | nízká | `pages/tk02-perm-owner.ts:35,40` | Pokud by přišlo nečekané kódování mimo CP1252 nebo `\uFFFD`, funkce vrátí `raw`; v praxi jen pro `sampleAnswer` v `TC-02-64` (ř. 50 hned ověřuje `"Správa rezervací"`). | Ponechat nebo při `\uFFFD` vyhodit jasnou chybu `BLOKOVÁNO` (volitelné). |
| 2 | `TC-02-62` a `TC-02-77` v kontrolní větvi padají na známé chybě aplikace (HTTP 200 místo 404) | nízká *(chyba aplikace)* | `tests/tk-02/perm-owner-pages.spec.ts:67`, `tests/tk-02/perm-audit-and-card-pages.spec.ts:99` | Zapsáno v `docs/bugs/BUG-010-unknown-owner-detail-returns-200.md`. Testy správně drží očekávání podle TC (`404`). | Testy neměnit; čeká na schválení `BUG-010` Tomášem. |

*(Žádné nálezy závažnosti `vysoká` ani `střední` v testech, lokátorech, datech, úklidu ani síle assercí nebyly zjištěny.)*

## Kontroly kódu: `TC-02-71` (vrstva „kód“)

Ověřeno čtením `scripts/gate.mjs`, `scripts/lib/owner-guard.mjs`, `scripts/lib/owner-guard.test.mjs`, `data/tk02-http-actions.ts` a `app_src/src/modules/*/api.ts`:

| Krok TC-02-71 | Soubor:řádek | Co tam je | Výsledek |
|---|---|---|---|
| 1. Brána pustí kontrolu nad moduly rezervací, klientů, služeb, nastavení a auditu | `scripts/gate.mjs:75-77`, `scripts/lib/owner-guard.mjs:359-376` | Část 2 brány volá `checkOwnerGuard()`, která projde všechny moduly `app_src/src/modules/*/api.ts` (`audit`, `auth`, `bookings`, `clients`, `protection`, `services`, `settings`). | splněno |
| 2. Kontrola vypíše všechny funkce, které modul zveřejňuje | `scripts/lib/owner-guard.mjs:193-250, 283` | `valueExports(ast)` přes `@babel/parser` extrahuje všechny hodnotové exporty modulu a zakáže `export *`. | splněno |
| 3. Kontrola ověří, že každá funkce je buď v seznamu operací s přihlášením, nebo v seznamu veřejných a vnitřních funkcí | `scripts/lib/owner-guard.mjs:24-60, 285-302` | `checkModuleSource` ověří každý export proti `MODULE_LISTS[name].owner` a `MODULE_LISTS[name].public`, zakáže výskyt v obou i přebytečný záznam bez exportu. Navíc `checkActionSources` (`:329-353`) hlídá všechny serverové akce proti `data/tk02-http-actions.ts`. | splněno |
| 4. Kontrola ověří, že každá operace ze seznamu s přihlášením ověřuje přihlášení | `scripts/lib/owner-guard.mjs:131-173, 255-277, 290-293` a `app_src/src/modules/*/api.ts` | `guardOfExport` vyžaduje volání `requireOwner` z `@/modules/auth` (s kontrolou zastínění). V `app_src`: `audit/api.ts:31`, `bookings/api.ts:306..932` (17 funkcí), `clients/api.ts:51..199` (8 funkcí), `services/api.ts:46..106` (5 funkcí), `settings/api.ts:103,168,190` (3 funkce) volají `await requireOwner(sessionToken)`. | splněno |
| 5. Unit testy skriptu ověří, že nezařazená funkce a operace bez ověření přihlášení kontrolu shodí | `scripts/lib/owner-guard.test.mjs:24-34, 43-60, 74-99, 118-137` | Unit testy ověřují pád při nezařazeném exportu, chybějícím `requireOwner`, lokálním zastínění `requireOwner`, `export *`, neexportované položce seznamu, chybějící serverové akci v `TK02_HTTP_ACTIONS` i přímém importu `@/db`. | splněno |

## Test casy bez výhrad

`TC-02-61`, `TC-02-62` *(kontrolní 404 padá na BUG-010)*, `TC-02-63`, `TC-02-64`, `TC-02-65`, `TC-02-66`, `TC-02-67`, `TC-02-68`, `TC-02-69`, `TC-02-70`, `TC-02-71` (vrstva „kód“), `TC-02-72`, `TC-02-73`, `TC-02-74`, `TC-02-75`, `TC-02-76`, `TC-02-77` *(kontrolní 404 padá na BUG-010)*, `TC-02-78`, `TC-02-79`, `TC-02-80`.

## Co nebylo čteno nebo ověřeno

- Testy ani skripty nebyly spouštěny (`npm test`, `npm run test:scripts`, `npm run gate` nespouštěny v souladu s read-only rolí).
- Nebyly otevírány soubory `.env*`.

Hotovo, výstup v docs/agents/out/TK-02-opravneni-spravy-review-v2.md
