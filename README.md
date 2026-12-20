# booking-qa-suite

Automatizovaná E2E testovací sada (Playwright + TypeScript) pro rezervační systém [massage-booking](https://github.com/tomaspolak82-commits/massage-booking), kde testy navrhují, píšou a kontrolují AI agenti pod pevnými pravidly, hooky a deterministickými skripty-soudci, zatímco člověk řídí priority, schvaluje požadavky a rozhoduje o chybách.

**Cíl:** sadu nejen napsat, ale i změřit, jak dobře chyby opravdu odhaluje. Samostatný projekt [booking-qa-evaluator](https://github.com/tomaspolak82-commits/booking-qa-evaluator) vkládá do kopie aplikace chybu, o které testy předem nevědí (mutační testování), a vyhodnocuje, jestli ji sada chytí. Po prvních 10 kolech chytilo jádro sady 8 z 10 chyb ([výsledky měření](https://tomaspolak82-commits.github.io/booking-qa-evaluator/)). Viz [plán projektu](#plán-projektu).

**Proč převážně E2E testy:** sada testuje hotovou aplikaci zvenku jako samostatný QA tým. Kód aplikace (`app_src/`) je pro ni jen pro čtení a unit testy patří k jejímu vlastnímu vývoji. Cílem není učebnicová pyramida testů, ale ukázat řízení AI agentů při testování a v dalším kroku mutačním testováním porovnat účinnost této sady s původními testy aplikace. Co bych v běžném projektu rozdělil jinak, shrnuje oddíl [Co bych v reálném projektu udělal jinak](#co-bych-v-reálném-projektu-udělal-jinak).

![Testy](https://img.shields.io/badge/testy-861-0ea5e9)
![Pokrytí AK](https://img.shields.io/badge/pokrytí%20AK-407%2F414%20(98%20%25)-22c55e)
![Opakování](https://img.shields.io/badge/opakování-0-64748b)
![Nalezené chyby](https://img.shields.io/badge/nalezené%20chyby-11-f59e0b)

[![Otevřít dashboard výsledků](https://img.shields.io/badge/Dashboard%20výsledků-Otevřít%20živě-0ea5e9?style=for-the-badge)](https://tomaspolak82-commits.github.io/booking-qa-suite/)

**[Otevřít interaktivní přehled výsledků testů (GitHub Pages)](https://tomaspolak82-commits.github.io/booking-qa-suite/)** *(lokální výstup je také v [`site/index.html`](site/index.html))*

[![Náhled přehledu výsledků testů: souhrnná čísla a trend běhů](docs/dashboard-screenshots/overview-1440.png)](https://tomaspolak82-commits.github.io/booking-qa-suite/)

## Jeden projekt ve třech repozitářích

| Část | Co to je | Vyzkoušet |
|---|---|---|
| [massage-booking](https://github.com/tomaspolak82-commits/massage-booking) | rezervační systém postavený s AI, aplikace pod testem | [nasazená ukázka](https://massage-booking-psi.vercel.app) |
| **booking-qa-suite** (tady jste) | 861 automatických E2E testů v Playwrightu, které píšou AI agenti pod pevnými pravidly | [přehled výsledků testů](https://tomaspolak82-commits.github.io/booking-qa-suite/) |
| [booking-qa-evaluator](https://github.com/tomaspolak82-commits/booking-qa-evaluator) | slepé měření, jestli testy najdou chybu, o které předem nevědí: zatím chytily 8 z 10 | [výsledky měření](https://tomaspolak82-commits.github.io/booking-qa-evaluator/) |

---

## Proč tento projekt vznikl

Cílem je ukázat v praxi, jak lze řídit AI agenty při tvorbě spolehlivé testovací sady bez toho, aby agenti „ohýbali“ testy k zelenému výsledku:

- **Jasné rozdělení rolí:** agenti analyzují specifikaci, navrhují testovací scénáře, píšou objekty stránek a testy a provádějí nezávislou kontrolu; člověk schvaluje požadavky, rozhoduje sporné případy a spouští finální bránu.
- **Strojově ověřitelné „hotovo“:** žádný krok nekončí slovním tvrzením agenta. Každá dávka musí projít kontrolními skripty, nezávislým review a opakovanými běhy.

Dalším cílem je mutační testování: změřit, jak dobře sada chyby opravdu odhaluje. Dělá to samostatný projekt [booking-qa-evaluator](https://github.com/tomaspolak82-commits/booking-qa-evaluator): v GitHub Actions vloží do kopie aplikace chybu, kterou vymyslí jiný model AI, než který píše testy, a vyhodnotí, jestli ji sada chytila. Prvních 10 kol proběhlo v prosinci 2026, jádro sady chytilo 8 z 10 chyb ([výsledky měření](https://tomaspolak82-commits.github.io/booking-qa-evaluator/)). Srovnání s původními testy aplikace na stejných chybách je odložené do druhé verze měření.

## Plán projektu

| Krok | Co | Stav |
|---|---|---|
| 1. Testovací sada | user stories, test casy a automatizované testy pro celou aplikaci, reporty chyb, přehled výsledků | hotovo |
| 2. Testy v GitHub Actions | jádro `@core` při každém pushi, celá sada jednou měsíčně a při každé změně aplikace | připravuje se |
| 3. Automatické mutační testy | samostatný projekt [booking-qa-evaluator](https://github.com/tomaspolak82-commits/booking-qa-evaluator): AI vloží do kopie aplikace chybu, o které testy předem nevědí, a měří se, jestli ji sada chytí; srovnání s původními testy aplikace ve druhé verzi | běží: 10 kol spuštěných ručně, automatické spouštění se připravuje |
| 4. Ukázka výsledků | jedna stránka s historií kol a počtem chycených chyb | hotovo: [výsledky měření](https://tomaspolak82-commits.github.io/booking-qa-evaluator/) |

Podrobný plán je v [`docs/plan.md`](docs/plan.md).

## Jak postupujeme

```mermaid
flowchart LR
    US["User stories a AK<br/>(docs/user-stories/)"] --> TC["Test casy<br/>(docs/test-cases/)"]
    TC --> AT["Automatizované testy<br/>(tests/, pages/)"]
    AT --> REV["Nezávislá kontrola<br/>(čistý kontext)"]
    REV --> RUN3["3 běhy po sobě<br/>(bez opakování)"]
    RUN3 --> GATE["Brána a schválení<br/>(npm run gate)"]
    GATE -->|pád = chyba aplikace| BUG["Záznam v docs/bugs/<br/>(test zůstává beze změny)"]
    GATE -->|vše ověřeno| DONE["Uzavřená dávka<br/>(hotovo)"]
```

## Čím se sada liší

- **Soudci chránění před změnou:** skripty v [`scripts/`](scripts/), konfigurace v [`.claude/`](.claude/), [`CLAUDE.md`](CLAUDE.md), [`package.json`](package.json) a [`playwright.config.ts`](playwright.config.ts) jsou pro agenty uzamčené hooky a manifestem otisků. Agent nemůže zmírnit kontrolu ani vypnout statickou kontrolu kódu.
- **Žádné tiché náhrady:** pokud chybí data, lokátor nebo neběží prostředí, test nebo skript hlásí `BLOKOVÁNO` a skončí. Výchozí hodnoty ani potlačené chyby (`catch`) nejsou povolené.
- **Chyba aplikace = nález, ne úprava testu:** když test odhalí odchylku od akceptačního kritéria, test se neupravuje na zelenou. Vznikne záznam v [`docs/bugs/`](docs/bugs/) a test dál padá jako evidovaná známá chyba.
- **Bez automatického opakování (`retries: 0`):** stabilita se neřeší opakováním selhaného testu, ale třemi po sobě jdoucími běhy bez jediného opakování.

### Slovníček pojmů

- **Soudci:** soubory, které ověřují, zda práce AI splňuje pravidla (kontrolní skripty, nastavení Playwrightu, pravidla pro agenty, hooky). Mění je jen člověk. Seznam: [`scripts/lib/config.mjs`](scripts/lib/config.mjs) (`JUDGES`).
- **Manifest soudců:** seznam kontrolních otisků (SHA-256) všech soudců v [`docs/judges-manifest.json`](docs/judges-manifest.json), podle kterého se pozná jakákoli úprava. Vzniká jen příkazem `npm run approve -- --judges` v terminálu člověka.
- **Brána:** závěrečná kontrola `npm run gate` (asi 5 hodin), kterou spouští jen člověk. Kromě testů porovná soudce s manifestem, takže neschválenou změnu kontrol odhalí i po lokálním commitu.
- **Hooky:** skripty, které Claude Code spouští před každou akcí agenta a které mohou akci zastavit ([`.claude/hooks/`](.claude/hooks/)). Slouží jako prevence omylu za běhu; konečnou kontrolou je brána.
- **Schválení:** podpis člověka pod user stories a test casy, uložený jako otisk v [`docs/approvals.json`](docs/approvals.json). Když se schválený text změní, schválení propadne.
- **Údržba soudců:** jediný povolený způsob, jak soudce změnit. Člověk odemkne ochranu (`QA_JUDGES_UNLOCK=1`), změnu provede, znovu podepíše manifest a ochranu zamkne.

## Nástroje a role

| Kdo | Role |
|---|---|
| Člověk | zadavatel: schvaluje user stories, rozhoduje, co je chyba aplikace, spouští bránu a schvaluje změny kontrol |
| Claude Code (Claude Opus) | orchestrátor: plán, rozhodnutí, rozdělení práce, ověření výstupů ostatních agentů skripty a čtením kódu |
| Subagenti Claude Code | analytik test casů, autor testů a nezávislý kontrolor, každý s vlastními oprávněními |
| Codex (OpenAI) a Gemini (Google) | druhý názor na test casy a rozhodnutí, nezávislá kritika celé sady; v závěrečné fázi také README, přehled výsledků a dokumentace aplikace |

Codex a Gemini pracovaly podle zadání, která připravil Claude; člověk jim zadání předával a spouštěl je ručně. Psaní README, přehledu výsledků a dokumentace aplikace převzaly v závěrečné fázi po vyčerpání limitu předplatného Claude, do té doby sloužily jen jako druhý názor. Hooky Claude Code se na jiné nástroje nevztahují (rozhodnutí 2026-12-13 v `docs/decisions.md`). Změnu soudců u nich hlídal globální Git hook `pre-commit` a kontrola manifestu v bráně. Jejich výstupy pak Claude ověřoval zvlášť: kontroloval rozdíly v souborech, čísla proti zdrojovým souborům a to, že opakované sestavení přehledu výsledků dá stejný výstup.

## Výsledky v číslech

Zdroje: [`docs/coverage.md`](docs/coverage.md), [`docs/test-report.md`](docs/test-report.md), [`docs/core-selection.md`](docs/core-selection.md), [`docs/decisions.md`](docs/decisions.md).

| Metrika | Hodnota | Poznámka |
|---|---:|---|
| Akceptační kritéria (AK) | 414 | 18 user stories + 8 technických kritérií ze specifikace |
| Uzavřená kritéria | 407 (98 %) | 42 ze 42 dávek uzavřeno (`RESULT: DONE`), 7 AK vědomě odloženo |
| Test casy | 736 | 720 automatizovaných (všech 720 má test) + 16 ověřených kontrolou kódu |
| Automatizované testy | 861 | Aktuální počet v `tests/` |
| Vrstvy testů | 1 / 148 / 861 | `@smoke` (1) / `@core` (148) / celá sada (861) |
| Poslední běh celé sady | 845 / 861 prošlo | Brána 18. 12. 2026: 3 běhy po sobě, pokaždé stejných 16 pádů, všechny jsou známé chyby aplikace |
| Opakování nových testů | 7 800 / 7 800 prošlo | Tatáž brána: 780 nových nebo změněných testů, každý 10× |
| Nalezené chyby aplikace | 11 | 5 středních, 6 nízkých — přehled v [`docs/bugs/`](docs/bugs/) |

### Jak test casy ověřují výsledek

Všechny automatizované testy běží v Playwrightu, ale ne všechny přes prohlížeč. Pole `Vrstva` v každém test casu ([`docs/test-cases/`](docs/test-cases/)) určuje, na jaké úrovni se výsledek ověřuje (nezaměňovat s vrstvami běhu `@smoke` / `@core` / celá sada výše):

| Vrstva | Test casy | Co to znamená |
|---|---:|---|
| E2E | 601 | klikání v prohlížeči, často s kontrolou uložených dat v databázi |
| API | 88 | HTTP požadavek přímo na server bez prohlížeče, výsledek v odpovědi a v databázi |
| databáze | 31 | přímá kontrola pravidel a dat v databázi |
| kód | 12 | kontrola zdrojového kódu aplikace, např. že každá akce správy ověřuje přihlášení |
| ruční | 4 | ruční ověření člověkem |

### Nalezené chyby aplikace

| ID | Závažnost | Stručný popis | Záznam |
|---|---|---|---|
| BUG-001 | střední | Bez JavaScriptu stránka ukáže jen „Načítám…“, chybí výběr rezervace i telefon majitelky. | [BUG-001](docs/bugs/BUG-001-booking-section-hidden-without-javascript.md) |
| BUG-002 | střední | Adresa jen z mezer na kartě klienta smaže uloženou adresu, místo aby se neuložila. | [BUG-002](docs/bugs/BUG-002-address-of-spaces-only-clears-client-address.md) |
| BUG-007 | střední | Audit změny služby vynechá nezměněnou délku a cenu služby. | [BUG-007](docs/bugs/BUG-007-service-change-audit-omits-unchanged-snapshot-values.md) |
| BUG-008 | střední | Úprava rezervace přijme neexistující pražský čas při přechodu na letní čas (`02:30`). | [BUG-008](docs/bugs/BUG-008-edit-accepts-nonexistent-prague-time.md) |
| BUG-011 | střední | Prohrané smazání klienta při souběhu nezobrazí hlášku odmítnutí. | [BUG-011](docs/bugs/BUG-011-delete-client-race-hides-error-message.md) |
| BUG-003 | nízká | Záznam chyby v technickém logu má navíc pole `level` a `dbCode`. | [BUG-003](docs/bugs/BUG-003-technical-log-has-extra-fields.md) |
| BUG-004 | nízká | Hláška pro jméno z mezer nevysvětluje, že jméno chybí. | [BUG-004](docs/bugs/BUG-004-empty-name-message-does-not-explain-missing-name.md) |
| BUG-005 | nízká | Hláška neplatné délky služby nepojmenuje délku ani povolené hodnoty. | [BUG-005](docs/bugs/BUG-005-service-duration-message-does-not-name-the-field.md) |
| BUG-006 | nízká | Po odchodu a návratu zůstávají formuláře dnů vyplněné. | [BUG-006](docs/bugs/BUG-006-day-forms-keep-state-after-navigation.md) |
| BUG-009 | nízká | Opakované potvrzení z druhé záložky nezobrazí hlášku odmítnutí. | [BUG-009](docs/bugs/BUG-009-repeated-confirmation-has-no-visible-refusal-message.md) |
| BUG-010 | nízká | Neexistující detail rezervace nebo karta klienta po přihlášení nevrátí HTTP 404. | [BUG-010](docs/bugs/BUG-010-unknown-owner-detail-returns-200.md) |

## Známá omezení

- **Celá sada běží jen lokálně.** V GitHub Actions lze zatím ručně spouštět jen jádro `@core` ([`.github/workflows/e2e-core.yml`](.github/workflows/e2e-core.yml)); čísla v přehledu výsledků pocházejí z posledního lokálního běhu.
- **Rychlá kontrola `@smoke` má zatím jeden test.** Běžný provoz hlídá jádro `@core` (148 testů).
- **Testy psali a kontrolovali převážně AI agenti.** Ruční namátková kontrola testů člověkem zatím neproběhla.
- **Zdvojený kód v pomocných souborech** (`support/`, `pages/`, `data/`) je vědomý technický dluh, popsaný v [testovací zprávě](docs/test-report.md).

## Kdy které testy běží

Testy jsou rozdělené podle rizika do tří vrstev:

| Vrstva | Co obsahuje | Kdy běží |
|---|---|---|
| Rychlá kontrola (`@smoke`) | 1 test (`tests/smoke/home-shows-active-service.spec.ts`): aplikace se spustí, databáze funguje a hlavní cesta zobrazí aktivní službu | při každé změně testů jako rychlá pojistka prostředí |
| Jádro (`@core`) | 148 testů na hlavní rizika ([`docs/core-selection.md`](docs/core-selection.md)): zdvojená rezervace, správný čas a přechod času, únik cizích dat, přístup do správy bez přihlášení, průchod objednávky | v běžném provozu: při změně testů a v každém kole mutačního testu |
| Celá sada | všech 861 testů | jednou měsíčně a vždy kompletně při jakémkoli zásahu do aplikace |

Aplikace pod testem se nemění, slouží jen k testování. Celá sada je proto pojistka pro případ, že se do aplikace zasáhne; běžný provoz hlídá jádro. V reálném projektu, kde se aplikace mění denně, by celá sada běžela při každém sloučení do `main` nebo každou noc a část kontrol by se přesunula do rychlejších testů nižší vrstvy (unit, API).

## Struktura repozitáře

```text
booking-qa-suite/
├─ CLAUDE.md              pravidla pro agenty a práce se sadou
├─ docs/                  dokumentace, rozcestník v docs/README.md
│  ├─ user-stories/       schválené user stories (US-01–US-18) a technická kritéria (TK-01–TK-08)
│  ├─ test-cases/         42 dávek test casů
│  ├─ bugs/               11 schválených reportů chyb aplikace
│  ├─ coverage.md         přehled pokrytí AK (generuje npm run coverage)
│  ├─ test-report.md      závěrečná testovací zpráva
│  ├─ core-selection.md   výběr 148 testů jádra (@core)
│  ├─ strategy.md         testovací strategie (rozsah, rizika, vrstvy, lokátory)
│  ├─ plan.md             plán fází projektu
│  └─ decisions.md        architektonická a QA rozhodnutí
├─ tests/                 861 E2E testů (Playwright, rozdělené po US/TK)
├─ pages/                 objekty stránek — jediné místo s lokátory
├─ data/                  testovací data
├─ support/               pomocné přípravy (čistá DB pro každý běh, hodiny serveru, ALTCHA)
├─ scripts/               spouštěč testů, kontrola kódu, kontrola dávek, brána (npm run gate)
├─ tools/dashboard/       generátor statického přehledu výsledků (node tools/dashboard/build.mjs)
├─ site/                  vygenerovaný přehled pro GitHub Pages (index.html + data.json)
├─ .github/workflows/     automatické nasazení přehledu na GitHub Pages
└─ reports/               záznamy běhů (v .gitignore) a otisk poslední brány
```

## Jak spustit lokálně

Testy běží výhradně lokálně proti naklonované testované aplikaci v `app_src/` (mimo Git, zafixovaná na commitu `2566264`) a lokální testové databázi PostgreSQL `booking_qa_test` (nikdy proti nasazené ukázce).

```bash
# 1. Instalace závislostí
npm install

# 2. Příprava lokální testovací databáze PostgreSQL
npm run db:install
npm run db:setup

# 3. Spuštění testů (přímé `npx playwright test` konfigurace odmítne)
npm test -- --tag @smoke
npm test -- --tag @core
npm test

# 4. Kontroly dokumentace a skriptů (bez spuštění aplikace)
npm run check:stories
npm run test:scripts

# 5. Přegenerování statického přehledu výsledků (bez npm, bez externích závislostí)
node tools/dashboard/build.mjs

# 6. Test odkazu #core na přehledu (adresa končící #core otevře mapu pokrytí s filtrem @core)
node --test tools/dashboard/core-link.test.mjs
```

## Technologie

- **Testování:** Playwright (`1.65.2`), TypeScript (`7.0.2`), `@axe-core/playwright` (`4.14.1`)
- **Prostředí a databáze:** Node.js (`type: module`), PostgreSQL 18 (`pg`), lokální skript pro posun serverových hodin (`NODE_OPTIONS`)
- **Kontrola kvality a AST:** `@babel/parser`, `node --test`
- **Přehled výsledků:** čisté HTML, CSS a JavaScript bez externích knihoven (generuje Node.js skript)

## Co se netestuje

- nasazená ukázka aplikace a provoz, testy běží jen lokálně;
- rychlost a zátěž (sleduje se jen to, že odpověď přijde v rozumném čase);
- porovnávání vzhledu podle snímků obrazovky, protože termíny na stránce se každý den mění;
- jiné prohlížeče než Chromium;
- e-maily a SMS, aplikace je neposílá.

Kód aplikace sada nemění. Kde aplikaci chybí značky pro testy (`data-testid`), test najde prvek podle role a popisku, jak ho vidí uživatel.

## Co bych v reálném projektu udělal jinak

1. **Méně E2E testů, víc rychlých testů.** 861 automatizovaných testů na malou aplikaci je záměrně široké pokrytí, aby byl vidět celý postup. V běžném projektu bych část kontrol přesunul do rychlejších vrstev testů. Do unit testů přímo v aplikaci patří výpočet nabízených dnů a časů (US-03, US-04), ukládání hesla (TK-01) a podoba záznamu v auditním logu. Do API a integračních testů patří oprávnění ke správě (TK-02) a pravidla databáze. E2E testy by zůstaly na hlavní cesty uživatele: objednávku, přihlášení majitelky a práci s rezervacemi.
2. **Testy v CI od začátku.** Celá sada by běžela v GitHub Actions paralelně ve více částech, každá s vlastní databází. Dnes běží na jednom počítači a testy jdou jeden po druhém.
3. **Domluva s vývojem.** Požádal bych o stabilní atributy `data-testid` v aplikaci.
4. **Úklid v pomocném kódu.** Sjednotil bych opakující se pomocný kód v `support/` a `pages/`.
