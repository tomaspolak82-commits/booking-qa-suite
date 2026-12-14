# Plán: booking-qa-suite

Stav: schválený Tomášem 2026-12-10 spolu se sadou user stories. Po schválení doplněno: brána `npm run gate` a body 1, 3, 4, 5 z rozboru Fable (`docs/reviews/2026-12-10-hooks-fable.md`), otevřené body fáze 1 z `docs/decisions.md`. Staví se fáze po fázi; každá fáze končí ověřeným výsledkem, ne tvrzením agenta.

## 0. Směr od 2026-12-12 (platí přednostně před oddíly 1 až 9)

Tomáš 2026-12-12: cílem celku je ukázkový, opravdu funkční výrobek pro malou softwarovou firmu: úplná sada testů aplikace, slepé mutační měření přes Claude API a automatizace v n8n s obrannými kroky. Tento repozitář dělá jen první část (testy). Druhý názor Gemini 4 Neon (2026-12-12) je zapracovaný níže; co z něj neplatí, stojí na konci oddílu. Body 1 v oddílu 1 („viděn spadnout na záměrně rozbité aplikaci“) a fáze 6 až 8 v oddílu 7 tímto oddílem končí.

**Pořadí práce**

| Krok | Co | Kdo | Hotovo, když |
|---|---|---|---|
| A Narovnání (hned) | údržba soudců: mutanti pryč ze sady (zadání `docs/judges-brief-2026-12-12-remove-mutants.md`, `docs/decisions.md` „Mutanti z této sady pryč“), nové schválení `docs/strategy.md`; opravy review mřížky US-04 hotové (729ed83) | Claude, údržbu spouští Tomáš | `npm run gate` projde bez mutantů; `check:done` DONE u US-03, US-04 obou dávek a US-05 |
| B Tenký řez (hned po A) | B1 sada běží mimo Windows: založení databáze bez přihlášení účtem Windows (dnes SSPI v `scripts/lib/test-db.mjs`), PostgreSQL ve službě runneru, klon aplikace na zafixovaném commitu; B2 soukromé repo sady na GitHubu, workflow spouštěné na pokyn (`workflow_dispatch`) s pěti reprezentativními testy včetně ALTCHA, výstup `result.json` se stavem a nahraný HTML report; B3 n8n na vlastním serveru (Hostinger): spustí workflow, počká na výsledek, roztřídí stav, upozorní | Claude připraví lokálně; Tomáš schválí založení repa, push, klíč pro čtení repa aplikace a zapnutí workflow | pět běhů po sobě v Actions bez pádu; změřené minuty a doba ALTCHA; n8n doručí upozornění na uměle vyvolané selhání prostředí i na pád testu, každé jinak |
| C Zbytek testů (souběžně s B, lokálně) | dávky US-06, US-08, US-09, pak po schválení US-10 až US-13 a TK-01, TK-02, TK-04 | Claude a buildery | každá dávka: tři běhy, review, `check:done` DONE |
| D Sada v Actions | vrstvy `@smoke`, `@core` a celá sada (864 testů); jádro při pushi, celá sada měsíčně a při zásahu do aplikace (`docs/decisions.md` 2026-12-14), výsledky do přehledu | Claude, zapnutí Tomáš | tři běhy jádra po sobě a jeden běh celé sady zelené mimo schválené chyby; minuty v limitu |
| E booking-qa-evaluator | samostatné soukromé repo, neklonované na PC s agenty sady; postup v `10-projects/booking-qa-suite/README.md` znalostní databáze, oddíl „Náměty pro booking-qa-evaluator“ | po D, vlastní plán | první platné kolo slepé chyby vyhodnocené automaticky |
| F Ukázka pro firmu | jedna stránka s historií běhů, skóre chycených chyb (nová sada proti 45 původním E2E testům, průnik), časem a cenou; pětiminutové demo od upozornění k důkazu | po E | demo projde podle scénáře |

**Hotovo = práce testera dokončená (Tomáš 2026-12-12):** (1) každé AK všech 26 položek (18 user stories, 8 technických kritérií) je v některé dávce, pokryté testem, nebo vědomě odložené či ruční s důvodem; (2) všechny dávky uzavřené přes `check:done`; (3) chyby aplikace popsané v `docs/bugs/`; (4) v GitHub Actions tři běhy jádra po sobě a jeden běh celé sady zelené (krok D; změna 2026-12-14, dřív tři denní běhy celé sady); (5) závěrečná testovací zpráva (pokrytí, chyby, rizika, co se netestovalo). Kroky E a F jsou nadstavba, ne práce testera. Postup ukazuje přehled pokrytí (`docs/coverage.md`).

**Test casy schvaluje Claude (Tomáš 2026-12-12):** Tomáš test casy neschvaluje. Claude je posoudí jako seniorní tester, k hotovým dávkám si vyžádá druhý názor Gemini Neon a podle něj rozhodne o dalších krocích. Test casy se píšou velmi jednoduše a česky, technické poznámky pro buildera patří do oddílu `## Pro automatizaci` v souboru dávky. Mechanismus schválení (dnes `npm run approve`, jen Tomáš) změní údržba soudců.

**Stav běhu pro automatizaci (kontrakt mezi Actions a n8n):** `ok`, `test_fail` (pád testu mimo schválené chyby), `known_bug` (padají jen testy se schválenou chybou), `infra_fail` (dnešní exit 3 BLOKOVÁNO: databáze, server, runner), `build_fail` (aplikace se nesestaví), v evaluatoru navíc `invalid_mutant`. Každý stav s odkazem na report a seznamem padajících testů.

**Obranné kroky (kde a proč):**
- V Actions: kroky odděleně (příprava databáze, build, testy), aby šel stav určit deterministicky, ne čtením logu; `retries` zůstává 0, nestabilní test je výsledek.
- V n8n: opakování jen u `infra_fail` a u volání API (GitHub, Claude) s pauzou, nejvýš 2×; `test_fail` se neopakuje nikdy; hlídač, když se běh do stanovené doby neozve; jiné upozornění pro selhání prostředí a pro pád testu; zápis každého běhu do přehledu.

**Náklady (ověřeno 2026-12-12, docs.github.com Actions billing):** GitHub Free má pro soukromé repo zahrnuto 12 USD měsíčně, při 0,006 USD za minutu Linuxu asi 2 000 minut (přepočet). Spotřebu jednoho běhu změří krok B; denní běhy v kroku D jen tehdy, když se vejdou. n8n běží na už placeném serveru.

**Z druhého názoru Neonu neplatí:** `retries: 2` (schovalo by nestabilitu), veřejné repo kvůli minutám (kurz chce soukromé odevzdání; rozhodne Tomáš podle naměřené spotřeby), zmrazení testů do konce tenkého řezu (testy se píšou lokálně a CI je neblokuje), zjednodušení brány teď (je součást kurzu, po odstranění mutantů klesne na tři běhy celé sady; Tomáš 2026-12-12 dál schválil bránu 1× denně s jednou celou sadou a 10× novými testy, `docs/decisions.md` „Cílová čára…“).

**Rizika kroku B:** klíč pro čtení soukromého repa massage-booking je tajný údaj (před vytvořením vysvětlit a čekat na Tomášovo OK); úprava `scripts/lib/test-db.mjs` a nový workflow jsou změny soudců; ALTCHA na slabším runneru může testy zpomalit (měří B2).

## 1. Cíl

Agentický systém, který pro rezervační systém massage-booking navrhuje, píše, kontroluje a vyhodnocuje automatizované E2E testy (Playwright, TypeScript). Agenti vyrábějí, člověk (Tomáš) rozhoduje o požadavcích, o tom, co je chyba, a o tom, co je hotovo.

Podle čeho se pozná, že systém funguje:

1. Každý test má vazbu na akceptační kritérium a byl viděn spadnout na záměrně rozbité aplikaci.
2. O „hotovo“ rozhodují skripty s výsledkem ano/ne, ne text agenta.
3. Každá ochrana (hook, oprávnění) byla viděna blokovat, včetně pokusu oklikou.
4. Přehled kvality počítá skript a jeho čísla jsou ručně přepočítaná aspoň na jednom souboru.
5. Kontroly s čistým kontextem (reviewer, ověření pokrytí, přehled) našly nastraženou chybu.

## 2. Zásady

- **Přesné user stories jsou základ.** Všechno ostatní (test casy, testy, pokrytí) z nich vychází. Story se píšou z pohledu klienta i majitelky a mají i technická kritéria (bezpečnost, ochrana dat, odolnost), ne jen to, co je vidět na obrazovce.
- **Zdrojů je víc, orákulum jedno.** Nápady na testy a rizika se berou ze specifikace (`app_src/docs/spec.md`, identifikátory typu `F-3/AK1`), z kódu aplikace (validace, hraniční podmínky, chybové stavy, které v dokumentaci nejsou) a z dokumentace použitých knihoven přes Context7 (např. jak se chová validace nebo práce s časem). Očekávaný výsledek v testu ale musí mít oporu v user story nebo ve specifikaci. Když kód ukáže chování, které ve specifikaci chybí, bere se jako záměr a zapíše se jako kritérium se štítkem `kód` (Tomáš 2026-12-10: podrobnosti si nepamatuje, rozhoduje kód). Když kód specifikaci odporuje, platí specifikace; zjevná vada se jako kritérium nezapíše, ale jako nález. Tím se omezuje riziko, že test potvrdí chybu aplikace.
- **Hotovo určuje skript.** Každý pracovní postup končí skriptem, který vrátí ano/ne a seznam, co chybí. Dávku uzavírá brána `npm run gate`, kterou pouští Tomáš ve svém terminálu; záznamům a tvrzením agenta brána nevěří (oddíl 3).
- **Co soudí, to agent nezmění.** Testy, skripty hotovo, hooky a nastavení jsou pro agenta, který zrovna pracuje, chráněné hookem a oprávněními.
- **Kontrola v čistém kontextu.** Review dělá subagent, který nevidí, jak práce vznikala. Dostane zadání, výsledek a výstup běhu a hledá, co chybí.
- **BLOKOVÁNO je správný výsledek.** Když neběží databáze nebo aplikace, agent napíše `BLOKOVÁNO: důvod` a skončí. Žádná falešná data, žádné náhradní testy.
- **Bez automatického opakování.** Testy běží s `retries: 0`; stabilitu dokládají tři běhy po sobě.
- **Jedna věc na jednom místě.** Lokátory jen v page objectech, data v `data/`, požadavky v jednom souboru; testy na ně odkazují identifikátorem.
- **Malé kroky, jedna věc najednou.** Začíná se jednou user story a celým řetězcem nad ní; rozšiřuje se, až řetězec funguje. Jedna user story = jedna dávka: po ní kontrola, commit a nová čistá relace (`/clear`). Kroky se nedělají souběžně, kromě nezávislých kontrol.
- **Hlavní relace řídí, subagenti pracují.** Čtení kódu, rešerše, psaní a kontrolu dělají subagenti ve vlastním kontextu a vracejí jen výsledek s odkazy na soubory. Hlavní relace drží plán, rozhodnutí a ověření, aby jí zůstalo co nejmenší kontextové okno.
- **Žádné opisování.** Agenti nevidí jiné projekty ani dřívější práci: automatická paměť Claude Code je v projektu vypnutá (`autoMemoryEnabled: false`, ověřeno v dokumentaci 2026-12-10), čtení mimo repo a čtení původních testů aplikace (`app_src/tests/`) je zakázané oprávněními. Původní testy jsou srovnávací sada pro fázi 7, ne předloha.
- **Byznys kontext před testy.** Před návrhem test casů položí analyst pět otázek ke klíčovým pravidlům a rizikům dané části aplikace. Vysvětlení pro Tomáše na konkrétním příkladu z aplikace se 2–3 variantami, bez žargonu.
- **Data, která se nemění pod rukama.** Testy si data připraví samy (termíny relativně k dnešku, časové pásmo Europe/Prague) a neověřují čísla, která náhodou vidí v databázi.

## 3. Prostředí

Aplikace se spouští lokálně z `app_src/` (klon `C:\git\projects\massage-booking`, zafixovaný commit zapsaný v `docs/decisions.md`). Testy nemíří na nasazenou ukázku ani na produkci.

- **Databáze:** lokální PostgreSQL 18 (služba se spouští ručně jako správce), samostatná testová databáze s názvem končícím `_test`. Přípravu dělá jeden skript tohoto repa, který před prvním zápisem ověří, že všechny adresy míří na databázi `_test`, a teprve pak pustí migrace (`db:migrate:test`), nastavení hesla majitelky a přípravu dat. Pojistka je nutná: skript aplikace `owner:set-password` používá `DATABASE_URL` a název databáze nekontroluje (ověřeno v kódu 2026-12-10).
- **Data a limity:** každý test si připraví vlastní volný termín a stav; běžné scénáře mají vlastní adresu klienta (hlavička `x-forwarded-for`, jako to dělá aplikace), aby je nezastavil limit 10 rezervací za hodinu. Limit sám testuje samostatný test.
- **Spuštění:** testy se pouštějí jen chráněným spouštěcím skriptem. Ten sestaví a spustí aplikaci z `app_src/` (jeden worker, `retries: 0`, trace při selhání) a uloží záznam běhu: otisk vstupů (testy, page objecty, data, `support/`, konfigurace, commit aplikace) a seznam očekávaných, provedených a přeskočených testů. Skripty hotovo a přehled kvality přijmou jen záznam, jehož otisk sedí na aktuální stav a ve kterém nic nebylo přeskočeno. `playwright.config.ts` má `forbidOnly: true`.
- **Brána `npm run gate` (tvrdá hranice).** Hooky zastaví omyl, ne obcházení: na nativních Windows není sandbox a zápis přes terminál nebo skript hook spolehlivě nezastaví. Proto dávku uzavírá brána, kterou pouští Tomáš ve svém terminálu, ne agent. Kontroluje: (1) otisky soudců (`scripts/`, `.claude/` včetně `settings.local.json`, `CLAUDE.md`, `package.json`, `playwright.config.ts`, `docs/approvals.json`) proti manifestu schválenému Tomášem, ne proti HEAD, včetně souborů ignorovaných Gitem; (2) lint testů a `support/`: zakázané `skip`/`only`/`fixme` i podmíněné, `expect.soft`, `try/catch` kolem ověření, změny timeoutů a `retries`, importy `fs`, `child_process`, `process.env`; (3) čistý `app_src/` na zafixovaném commitu; (4) celou sadu 3× s pevnými argumenty, porovnání `--list` s provedenými testy, 0 přeskočených. Samotný `git status` ji nenahradí: nevidí ignorované soubory ani změnu, kterou agent commitnul.
- **Důkazy vázané na otisk.** Tři zelené běhy i spadnutí na mutantovi platí jen pro konkrétní otisk testu a jeho page objectů a dat; po změně testu se důkaz opakuje.
- **Tajné údaje:** žádné nejsou uložené (Tomáš 2026-12-10, `docs/decisions.md`: Databáze bez uložených hesel). Správce databáze se přihlašuje účtem Windows; hesla testových rolí, heslo majitelky a klíč ALTCHA vznikají při každém běhu, žijí jen v paměti a po běhu neplatí. Testy dostanou jen hodnoty, které potřebují.
- **`app_src/` je jen pro čtení.** Jediná výjimka je záměrná chyba (mutant) při ověřování testů a dělá ji skript `scripts/mutate.mjs`, ne agent. Postup skriptu: ověřit čistý `git status` v `app_src/` na zafixovaném commitu (jinak stop), použít popsanou změnu jednoho souboru, pustit testy, vrátit jen ten soubor (`git checkout -- <soubor>`), znovu ověřit čistý stav a zelený běh. Ke každému mutantovi se zapíše AK, změna, který ověřovací řádek měl spadnout a který spadl. Když spadne všechno (aplikace neběží), je to `BLOKOVÁNO`, ne důkaz.

## 4. Struktura repa

```text
booking-qa-suite/
├─ CLAUDE.md              pravidla platná vždy (krátce)
├─ .claude/
│  ├─ settings.json       oprávnění a hooky
│  ├─ hooks/              skripty hooků (Node.js)
│  ├─ skills/             postupy, každý ve vlastní složce
│  └─ agents/             subagenti
├─ docs/
│  ├─ plan.md             tento plán
│  ├─ strategy.md         testovací strategie: rozsah, rizika, vrstvy, lokátory
│  ├─ user-stories/       jedna story na soubor (klient, majitelka) + technická kritéria, AK s odkazem na spec
│  ├─ test-cases/         test casy po user stories (US-01.md …)
│  ├─ approvals.json      otisky schválených story a test casů (zapisuje jen Tomášův příkaz)
│  ├─ coverage.md         pokrytí AK testy (generuje skript)
│  ├─ mutations.md        výsledky záměrných chyb
│  └─ decisions.md        rozhodnutí
├─ tests/                 testy, tagy @US-01 a @F-3/AK1
├─ pages/                 page objecty, jediné místo s lokátory
├─ data/                  testovací data
├─ support/               pomocné funkce (příprava dat, přihlášení majitelky)
├─ scripts/               skripty hotovo, pokrytí, metriky kvality
├─ reports/               přehled kvality, přehled chyb, run.log
├─ playwright.config.ts
└─ package.json
```

## 5. Agentická vrstva

### Subagenti

| Subagent | Co dělá | Smí | Nesmí |
|---|---|---|---|
| `test-analyst` | review user story, rizika z kódu aplikace a z dokumentace knihoven (Context7), otázky na zadavatele, návrh test casů | číst vše kromě `app_src/tests/`, Context7, zapisovat jen `docs/` | spouštět příkazy, měnit testy |
| `test-builder` | testy, page objecty a data ze schválených test casů | zapisovat `tests/`, `pages/`, `data/`, `support/`, spouštět testy | měnit `docs/`, skripty hotovo, `.claude/`, `app_src/` |
| `test-reviewer` | nezávislé review s čistým kontextem: které AK test neověřuje, slabé asserty, lokátory | jen číst a spouštět testy | zapisovat cokoli |
| `quality-reporter` | přehled kvality a pokrytí, zápis do `run.log` | číst vše, spouštět skripty metrik, zapisovat jen `reports/` | měnit testy, jiné úkoly |

Formát souborů (`tools`, `disallowedTools`, `skills`, `model`) je ověřený v dokumentaci Claude Code (2026-12-10).

### Skilly

| Skill | Postup |
|---|---|
| `locator-rules` | pořadí lokátorů, lokátory jen v `pages/`, co dělat, když prvek vhodný lokátor nemá (nahlásit, nevymýšlet) |
| `playwright-test-writer` | psaní testu, rozhodovací strom při pádu (lokátor / časování / chyba aplikace: test neopravovat) |
| `us-review` | review user story, otázky místo domýšlení |
| `us-to-tc` | user story na test casy + skript hotovo |
| `tc-to-at` | test casy na automatizované testy + skript hotovo |
| `bug-reporting` | triage padajících testů, report chyb do HTML, hotovo hlídá hook Stop |
| `coverage-check` | ověření pokrytí AK testy, nastražená mezera |

Návrhy skillů a agentů od Gemini slouží jako koncept; každý se přepíše na tento projekt a vyzkouší zadáním, které skill nejmenuje. Pravidla pro psaní: `description` česky s klíčovými slovy, jak je Tomáš píše v zadání; ve skillu hlavně co a jak udělat (vzor), zákazy jen tam, kde nestačí; po každé úpravě kontrola, že se nezměnil význam pravidla. Převzatý cizí skill se před použitím přečte celý (příkazy jako `npm install -g` narazí na hooky). `CLAUDE.md` začíná byznys smyslem aplikace a jejími hlavními částmi, ne zákazy.

### Hooky a oprávnění

| Ochrana | Událost | Co hlídá |
|---|---|---|
| `protect-secrets` | PreToolUse + `permissions.deny` | čtení souborů `.env` a všech variant (`.env.local`, `.env.prod` …) všemi nástroji včetně terminálu; sada sama žádný takový soubor nemá, hook chrání před cizím (např. v `app_src/`) |
| `protect-tests` | PreToolUse | zápis do `tests/`, `pages/`, `data/`, `support/` a `mutants/` povolí jen subagentovi `test-builder` (pole `agent_type` ve vstupu hooku, ověřeno v dokumentaci); hlavnímu agentovi a ostatním ho zablokuje. Builder nezapisuje jinam, analyst jen do `docs/` |
| `protect-judges` | PreToolUse | zápis do `CLAUDE.md`, `.claude/` (včetně `skills/`, `agents/`, `settings.json`), `scripts/`, `package.json`, `playwright.config.ts`, `docs/approvals.json`, `app_src/` (mimo kontrolovaný mutační krok) a `reports/`; soudce mění jen hlavní relace v údržbě (`QA_JUDGES_UNLOCK=1`, `docs/decisions.md`, Fáze 4) |
| `protect-shell` | PreToolUse | subagent smí v terminálu jen přesné příkazy sady |
| `config-guard` | ConfigChange | zablokuje načtení změněného nastavení projektu a skillů mimo údržbu a uživatelského nastavení, které vypíná hooky |
| `stop-dod` | Stop | když je rozpracovaná triage (padající test v posledním záznamu běhu), nepustí agenta skončit, dokud report chyb není úplný; nezáleží na tom, jestli agent skill použil. Ochrana proti smyčce přes `stop_hook_active`, testy sám nespouští (čte záznam běhu). Podmínku čerstvého přehledu kvality přidá fáze 6 |
| `event-log` | PostToolUse | záznam akcí do `.claude/logs/` (mimo Git) |

Doplňky podle rozboru Fable:

- Ochranné PreToolUse hooky mají `onFailure: "block"` (hook, který spadne, chybí nebo vyprší, akci zablokuje; vyžaduje Claude Code 2.1.295+, ověřeno v dokumentaci 2026-12-10). Na Stop hook volba nepůsobí.
- Matcher ochran kryje i `NotebookEdit`, `PowerShell` a nástroje MCP, ne jen `Edit`, `Write`, `Bash`.
- Subagenti smějí v terminálu jen přesné příkazy spouštěcího skriptu (allowlist v hooku); hlavní relace má heuristický blocklist. Tvrdá hranice je brána (oddíl 3).
- Hook `ConfigChange` blokuje načtení změněného nastavení (např. `disableAllHooks` v `settings.local.json`).
- `npm run approve` odmítne běh bez terminálu (TTY) a chce opsané potvrzení; brána vypíše nová schválení.
- Managed settings se nepoužijí (Tomáš 2026-12-11, `docs/decisions.md`, oddíl Fáze 3): platily by pro celé PC a pro cvičný projekt jsou přehnané. Vnořené `claude -p` a vypnutí hooků s pozdějším vrácením nastavení zůstávají vědomě nekryté; podpis manifestu odpadá. Brána ve fázi 4 navíc znovu pouští mutanty dávek změněných od posledního úspěšného běhu.

Každý hook se ověří pěti kroky: vyvolat porušení, zkontrolovat blok a důvod, zkusit oklikou (terminál, subagent), ověřit, že povolená práce prochází, zkusit hook vypnout. Každý krok v nové konverzaci. Výsledek do `docs/hooks-verification.md`.

## 6. Pracovní postupy

Schválení: Tomáš schvaluje story a test casy příkazem, který sám spustí v terminálu (`npm run approve -- <soubor>`); příkaz zapíše otisk souboru do `docs/approvals.json`. Skripty hotovo pracují jen se schválenou verzí: když agent schválený soubor změní, otisk nesedí a další krok vyžaduje nové schválení.

0. **Tvorba user stories (celá aplikace, dělají agenti).** Cíl: úplná sada user stories, která pokrývá všechny základní činnosti klienta i majitelky, s technickými kritérii zvlášť. Tomáš story nepíše; dostane hotovou sadu ke schválení a jen otázky, které umí rozhodnout jen zadavatel (rozpor kódu a specifikace, chybějící pravidlo). Postup:
   1. *Soupis činností.* Subagent přiřadí každý identifikátor specifikace (195 položek: klient F, správa M, pravidla R, nefunkční N, bezpečnost Z, logy L) právě jedné činnosti uživatele nebo do technických kritérií, nebo ho označí „mimo rozsah testů“ s důvodem. Skript ověří, že žádný identifikátor nechybí a žádný není přiřazený dvakrát.
   2. *Psaní story.* Až tři subagenti souběžně, rozdělení podle skupin činností. Každý píše z pohledu uživatele (Jako … chci … abych …, kontext, AK ve tvaru „Když … pak …“, mimo rozsah, zdroj = identifikátory specifikace). Technická kritéria (bezpečnost, ochrana dat, odolnost, logy) jdou do samostatných položek navázaných na story, s navrženou vrstvou ověření. Každý čte i svou část kódu aplikace a chování, které ve specifikaci není, zapíše jako otázku, ne jako AK.
   3. *Kontrola.* Skript ověří pokrytí identifikátorů a povinná pole. Pak nezávislý kontrolor s čistým kontextem (silnější model) hledá: AK, které nejde ověřit, domyšlená pravidla bez opory, rozpory se specifikací, chybějící negativní a hraniční případy, technické detaily v uživatelském textu. Předem se do kopie specifikace nastraží jedno vymyšlené pravidlo, které kontrola musí najít jako nepokryté.
   4. *Schválení.* Tomáš dostane krátký souhrn (seznam story, počty, otázky k rozhodnutí) a sadu schválí.
1. **User story → test casy.** Analyst zreviduje story a vrátí otázky (Tomáš odpovídá jako zadavatel; bez odpovědí se nepokračuje), navrhne test casy s vazbou na AK včetně hranic a negativních případů. Každý test case má vrstvu (E2E, kontrola přes API nebo databázi, ruční kontrola) a požadovaný důkaz; např. „server neuloží adresu u místa U nás“ nedokáže kontrola skrytého pole, jen kontrola uložených dat. Tomáš test casy schválí. Skript hotovo: každé AK má test case, žádný test case neodkazuje na neexistující AK, každý má předpoklady, kroky, očekávaný výsledek, vrstvu a důkaz; story i test casy jsou schválené.
2. **Test casy → automatizované testy.** Builder napíše testy a page objecty pro test casy s automatizovanou vrstvou. Reviewer s čistým kontextem hledá AK, které test neověřuje. Skript hotovo: každý automatizovaný test case má test, tři běhy po sobě projdou (nebo test padá na potvrzené známé chybě, bod 3), žádné pevné čekání, lokátory jen v `pages/`, každý test má ověření, záznam běhu sedí na aktuální stav. Nakonec se každý nový test vidí spadnout na mutantovi v `app_src/` na očekávaném ověřovacím řádku.
3. **Chyby.** Při padajícím testu triage (aplikace / test / prostředí) s důkazem; kategorii potvrdí Tomáš. Chyba aplikace = report s odkazem na AK a důkaz, test se nemění a zůstane označený jako známá chyba s číslem reportu. Dávka jde uzavřít i s evidovanou chybou aplikace: verdikt testu („aplikace nesplňuje AK“) je oddělený od převzetí práce na testu.
4. **Pokrytí.** Skript sestaví mapu AK → testy z tagů a ověření. Nezávislou kontrolu dělají až tři subagenti s čistým kontextem rozdělení podle user stories a jeden ověřovatel. Před spuštěním se nastraží dvě chyby: vymyšlené AK, které musí skončit jako „chybí test“, a test se správným tagem, ze kterého je odebrané jedno podstatné ověření (např. telefon na potvrzení u F-6/AK2), který musí skončit jako „částečně“.
5. **Přehled kvality.** Čísla počítá skript `scripts/quality-metrics` (testy, asserty podle kategorií, testy bez ověření, pevná čekání, lokátory mimo page objecty, typy lokátorů, pokrytí); subagent je převede do HTML s doporučeními a zapíše `run.log`. Přehled vzniká jen z čerstvého běhu celé sady (`--retries=0`), jehož otisk vstupů sedí na aktuální stav a ve kterém nic nebylo přeskočeno; jiný záznam skript odmítne. Ověření: nastražený špatný test a ruční přepočet jednoho souboru.

## 7. Fáze

| Fáze | Výsledek | Hotovo, když |
|---|---|---|
| 0 User stories | `app_src/` naklonované, vypnutá paměť, postup 0, sada v `docs/user-stories/`, příkaz `approve` | skript: každý identifikátor specifikace přiřazený; nastražené pravidlo nalezeno; Tomáš sadu schválí. Dokud není schválená, dál se nejde (Tomáš 2026-12-10) |
| 1 Prostředí | skript přípravy databáze, spouštěcí skript s pevnými argumenty a záznamem běhu, `scripts/mutate.mjs`, brána `npm run gate` s lintem a manifestem, `approve` s kontrolou TTY, smoke test US-01 AK1 (úvodní stránka ukáže aktivní službu), `protect-secrets`; rozhodnutí v `docs/decisions.md`: jak řídit čas serveru, ALTCHA v testech, jak vyvolat chybu zápisu auditu | špatný název databáze skript odmítne před prvním zápisem; smoke test projde 3× za sebou na stejných datech, spadne na mutantovi ze `mutate.mjs` a po vrácení zase projde; brána projde na čistém stavu a selže na nastraženém `test.skip` a na změně v `scripts/` provedené přes node; tři otevřené body mají zapsaný způsob, nebo `BLOKOVÁNO` s důvodem |
| 2 Strategie a pravidla, skilly | `CLAUDE.md`, `docs/strategy.md`, `locator-rules`, `playwright-test-writer` | Tomáš schválí strategii; zadání bez zmínky o skillu skill spustí a výstup dodrží pravidla |
| 3 Postupy na první story (nácvik) | postupy 1 a 2, subagenti analyst, builder, reviewer, skripty hotovo | test casy schválené, testy zelené 3× nebo padají na evidované chybě, každý viděn spadnout na očekávaném řádku |
| 4 Hooky | ochrany z oddílu 5 včetně doplňků Fable a postup 3 s hookem Stop; brána znovu pouští mutanty změněných dávek; uzavření první story zopakované s ochranami | `docs/hooks-verification.md` má u každého hooku pět ověřených kroků a výsledek útoků z tabulky v rozboru Fable; přejmenovaný skript hooku skončí blokem; pokus skončit rozpracovanou triage bez skillu hook zastaví |
| 5 Rozšíření | další story podle rizika, jedna dávka po druhé, postup 4 | obě nastražené chyby nalezeny, tři namátkové řádky „pokryto“ ručně ověřené |
| 6 Přehled kvality | postup 5, subagent `quality-reporter`, hook Stop rozšířený o čerstvost přehledu | nastražený test nalezen, ruční přepočet souhlasí, nový záznam v `run.log` |
| 7 Záměrné chyby | zrušeno v tomto repu (Tomáš 2026-12-12): mutační měření dělá jen booking-qa-evaluator, nezávisle na téhle sadě | — |
| 8 Odevzdání | soukromé repo na GitHubu, lektor přidaný | push a založení jen na Tomášův pokyn |

User stories pokrývají celou aplikaci z pohledu klienta i majitelky (fáze 0). Automatizuje se pak po jedné story. První automatizovaná story (Tomáš 2026-12-10) je rezervace termínu klientem; nácvik ve fázi 3 jen na jejím jádru (platná rezervace „U nás“ až po uložení ve stavu „čeká na potvrzení“ a obrazovku potvrzení; uložení doloží pohled majitelky nebo kontrola dat), zbytek ve fázi 5. Neautomatizovaná AK se v pokrytí vedou jako odložená.

## 8. Mimo rozsah této verze

- Repo `booking-qa-evaluator` (slepé mutační měření přes Anthropic API a GitHub Actions) má vlastní plán po dokončení sady testů. Záměr (Tomáš 2026-12-12): testy této sady běží každý den automaticky a jednou za tři dny vloží Claude přes API do kopie aplikace náhodnou chybu; tahle sada o mutantech nic neví a nic se s ní nepropojuje kromě spuštění testů.
- n8n, dashboard na GitHub Pages, AI soudce pro vyhodnocení, denní plánované běhy, CI tohoto repa.
- Změny aplikace massage-booking (včetně doplnění `data-testid`): push na její `main` nasazuje do provozu. Chybějící lokátory se zapíšou jako nález pro vývoj.

## 9. Rizika

| Riziko | Dopad | Opatření |
|---|---|---|
| Chování vyčtené z kódu se dostane do testu jako očekávané | test potvrdí, co aplikace dělá, ne co dělat má | kritérium z kódu jen tam, kde spec mlčí, se štítkem `kód`; při rozporu platí spec; zjevná vada jde jako nález; reviewer kontroluje, že každé očekávání má oporu v spec nebo ve štítku `kód` |
| Aplikace už má vlastních 45 E2E testů a matici požadavků | nová sada by jen zdvojila práci | přínos se měří v booking-qa-evaluator: jeho chyby se pustí i proti původním testům a výsledek se porovná |
| Málo `data-testid` v aplikaci (21 výskytů ve 13 souborech) | lokátory podle role a popisku, ne podle test-id | strategie to přizná a zdůvodní; chybějící test-id jako nález |
| Lokální PostgreSQL a build aplikace | testy nepůjdou spustit | fáze 1 hned po user stories; při výpadku BLOKOVÁNO |
| User stories od agentů domyslí pravidla nebo něco vynechají | chybný základ pro všechny testy | skript na pokrytí identifikátorů specifikace, nezávislý kontrolor, nastražené pravidlo, Tomášovo schválení |
| Agent oslabí nebo obejde testy (na Windows bez sandboxu) | zelené testy, které nic neověřují | brána `npm run gate` pouštěná Tomášem, lint, manifest otisků, důkazy vázané na otisk testu |
| Zadání závěrečného úkolu kurzu není známé | plán může minout hodnocení | fáze sledují pořadí a domácí úkoly kurzu; po upřesnění zadání plán upravit |
