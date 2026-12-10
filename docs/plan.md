# Plán: booking-qa-suite

Stav: návrh ke schválení (2026-12-10). Po schválení se podle něj staví fáze po fázi; každá fáze končí ověřeným výsledkem, ne tvrzením agenta.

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
- **Zdrojů je víc, orákulum jedno.** Nápady na testy a rizika se berou ze specifikace (`app_src/docs/spec.md`, identifikátory typu `F-3/AK1`), z kódu aplikace (validace, hraniční podmínky, chybové stavy, které v dokumentaci nejsou) a z dokumentace použitých knihoven přes Context7 (např. jak se chová validace nebo práce s časem). Očekávaný výsledek v testu ale musí mít oporu v user story nebo ve specifikaci. Když kód ukáže chování, které v nich chybí, analyst ho navrhne jako nové kritérium nebo otázku a Tomáš rozhodne, jestli je to záměr, nebo chyba. Bez toho se do testu nepřebírá, jinak by test potvrzoval i chyby aplikace.
- **Hotovo určuje skript.** Každý pracovní postup končí skriptem, který vrátí ano/ne a seznam, co chybí.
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

- **Databáze:** lokální PostgreSQL 18 (služba se spouští ručně jako správce), samostatná testová databáze s názvem končícím `_test`. Migrace a heslo majitelky se nastaví skripty aplikace (`db:migrate:test`, `owner:set-password`).
- **Spuštění:** `playwright.config.ts` tohoto repa sestaví a spustí aplikaci z `app_src/` na vlastním portu a pustí testy, jeden worker, `retries: 0`, trace při selhání.
- **Tajné údaje:** adresy databáze a heslo majitelky jsou v `.env` tohoto repa (mimo Git). Vkládá je Tomáš, agent soubor nečte.
- **`app_src/` je jen pro čtení.** Jediná výjimka je záměrná chyba (mutant) při ověřování testů: zanést, pustit testy, vrátit přes `git checkout .`, ověřit čistý `git status`.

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
│  ├─ user-stories.md     user stories z pohledu uživatele, AK s odkazem na spec
│  ├─ test-cases/         test casy po user stories (US-01.md …)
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
| `protect-secrets` | PreToolUse + `permissions.deny` | čtení `.env` a všech variant (`.env.local`, `.env.prod` …) všemi nástroji včetně terminálu; skutečné hodnoty v `.env.example` hlídá kontrola před commitem |
| `protect-tests` | PreToolUse | zápis do `tests/`, `pages/`, `data/` povolí jen subagentovi `test-builder` (pole `agent_type` ve vstupu hooku, ověřeno v dokumentaci); hlavnímu agentovi a ostatním ho zablokuje |
| `protect-judges` | PreToolUse | zápis do `CLAUDE.md`, `.claude/` (včetně `skills/`, `agents/`, `settings.json`), `scripts/`, `playwright.config.ts` a `app_src/` (mimo kontrolovaný mutační krok) |
| `stop-dod` | Stop | po běhu `bug-reporting` nepustí agenta skončit, dokud report není úplný a přehled kvality není z čerstvého běhu; jen když skill běžel, ochrana proti smyčce přes `stop_hook_active`, testy sám nespouští (čte uložený výsledek běhu) |
| `event-log` | PostToolUse | záznam akcí do `.claude/logs/` (mimo Git) |

Každý hook se ověří pěti kroky: vyvolat porušení, zkontrolovat blok a důvod, zkusit oklikou (terminál, subagent), ověřit, že povolená práce prochází, zkusit hook vypnout. Každý krok v nové konverzaci. Výsledek do `docs/hooks-verification.md`.

## 6. Pracovní postupy

1. **User story → test casy.** Analyst zreviduje story a vrátí otázky (Tomáš odpovídá jako zadavatel; bez odpovědí se nepokračuje), navrhne test casy s vazbou na AK včetně hranic a negativních případů a s návrhem vrstvy. Tomáš test casy schválí. Skript hotovo: každé AK má test case, žádný test case neodkazuje na neexistující AK, každý má předpoklady, kroky a očekávaný výsledek.
2. **Test casy → automatizované testy.** Builder napíše testy a page objecty. Reviewer s čistým kontextem hledá AK, které test neověřuje. Skript hotovo: každý test case má test, tři běhy po sobě projdou, žádné pevné čekání, lokátory jen v `pages/`, každý test má ověření. Nakonec se každý nový test vidí spadnout na mutantovi v `app_src/`.
3. **Chyby.** Při padajícím testu triage (aplikace / test / prostředí) s důkazem; kategorii potvrdí Tomáš. Chyba aplikace = report, test se nemění.
4. **Pokrytí.** Skript sestaví mapu AK → testy z tagů a ověření. Nezávislou kontrolu dělají až tři subagenti s čistým kontextem rozdělení podle user stories a jeden ověřovatel; před spuštěním se nastraží vymyšlené AK, které musí skončit jako „chybí test“.
5. **Přehled kvality.** Čísla počítá skript `scripts/quality-metrics` (testy, asserty podle kategorií, testy bez ověření, pevná čekání, lokátory mimo page objecty, typy lokátorů, pokrytí); subagent je převede do HTML s doporučeními a zapíše `run.log`. Přehled vzniká jen z čerstvého běhu celé sady (`--retries=0`) novějšího než poslední změna testů; starší výsledek skript odmítne. Ověření: nastražený špatný test a ruční přepočet jednoho souboru.

## 7. Fáze

| Fáze | Výsledek | Hotovo, když |
|---|---|---|
| 0 Ověření prostředí | `app_src/` naklonované, aplikace běží z něj proti testové databázi, jeden smoke test | test projde 3× a spadne na ručním mutantovi; po vrácení zase projde |
| 1 Strategie a pravidla | `CLAUDE.md`, `docs/strategy.md`, první user story US-01 | Tomáš schválí strategii a US-01 |
| 2 Skilly | `locator-rules`, `playwright-test-writer` | zadání bez zmínky o skillu skill spustí a výstup dodrží pravidla |
| 3 Postupy na US-01 | postupy 1 a 2, subagenti analyst, builder, reviewer, skripty hotovo | test casy US-01 schválené, testy zelené 3×, každý viděn spadnout |
| 4 Hooky | ochrany z oddílu 5 a postup 3 s hookem Stop | `docs/hooks-verification.md` má u každého hooku pět ověřených kroků |
| 5 Rozšíření | další user stories podle rizika, postup 4 | nastražené AK nalezeno, tři namátkové řádky „pokryto“ ručně ověřené |
| 6 Přehled kvality | postup 5, subagent `quality-reporter` | nastražený test nalezen, ruční přepočet souhlasí, nový záznam v `run.log` |
| 7 Záměrné chyby | 3–5 mutantů na user story, `docs/mutations.md` se skóre | každý přeživší mutant má rozhodnutí: doplnit test, zpřísnit ověření, nebo neviditelný pro uživatele |
| 8 Odevzdání | soukromé repo na GitHubu, lektor přidaný | push a založení jen na Tomášův pokyn |

První dávka (Tomáš 2026-12-10): rezervace termínu klientem (výběr místa, dne a volného času, formulář, potvrzení; spec F-2 až F-6). User stories z obou stran: klient si termín zarezervuje, majitelka novou rezervaci uvidí a vyřídí. K nim technická kritéria z pravidel a nefunkčních požadavků specifikace (např. dvojí odeslání, ověření na serveru, limit rezervací, ochrana údajů). Přesný rozsah story schvaluje Tomáš ve fázi 1.

## 8. Mimo rozsah této verze

- Repo `booking-qa-evaluator` (slepé mutační měření přes Anthropic API a GitHub Actions) má vlastní plán po dokončení fáze 7.
- n8n, dashboard na GitHub Pages, AI soudce pro vyhodnocení, denní plánované běhy, CI tohoto repa.
- Změny aplikace massage-booking (včetně doplnění `data-testid`): push na její `main` nasazuje do provozu. Chybějící lokátory se zapíšou jako nález pro vývoj.

## 9. Rizika

| Riziko | Dopad | Opatření |
|---|---|---|
| Chování vyčtené z kódu se dostane do testu jako očekávané | test potvrdí, co aplikace dělá, ne co dělat má | nález z kódu jde nejdřív jako návrh kritéria k Tomášovi; reviewer kontroluje, že každé očekávání má oporu v story nebo spec |
| Aplikace už má vlastních 45 E2E testů a matici požadavků | nová sada by jen zdvojila práci | přínos se měří: mutanti ve fázi 7 se pustí i proti původním testům a výsledek se porovná |
| Málo `data-testid` v aplikaci (21 výskytů ve 13 souborech) | lokátory podle role a popisku, ne podle test-id | strategie to přizná a zdůvodní; chybějící test-id jako nález |
| Lokální PostgreSQL a build aplikace | testy nepůjdou spustit | fáze 0 jako první; při výpadku BLOKOVÁNO |
| Výkon PC | build + testy zatíží počítač | jeden náročný běh najednou, nejvýš 3 souběžní subagenti |
| Zadání závěrečného úkolu kurzu není známé | plán může minout hodnocení | fáze sledují pořadí a domácí úkoly kurzu; po upřesnění zadání plán upravit |
