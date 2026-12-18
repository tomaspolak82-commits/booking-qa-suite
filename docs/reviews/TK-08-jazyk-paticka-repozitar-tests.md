# Review testů: TK-08 jazyk, patička, repozitář

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu 5d9b07b. Před review prošly tři běhy 11/11 (`reports/runs/2026-12-13T07-04-09-337Z-_TK-08`, `…07-04-40-418Z…`, `…07-05-12-582Z…`). Dřívější review z 2026-12-12 nemá zapsané nálezy; toto review ho nahrazuje.

Nález 1 je vysoký, opraven. Dále podle `critic.md` opraveny nález 2 a kontrola druhé patičky (z oddílu reviewera „co by testy nechytily“). Opravy udělal `test-builder`; změněné soubory (`pages/page-texts.ts`, `pages/site-page.ts`, `data/tk08-language-footer.ts`) používá jen TK-08.

Po opravách lint `check:done` hlásil dva testy bez `expect` v těle (TC-08-61, 64); `test-builder` přenesl čtyři ověření z `expectFooter` do těla testů beze změny síly. Tři běhy na opravené podobě 11/11: `reports/runs/2026-12-13T07-24-42-758Z-_TK-08`, `…07-25-14-018Z…`, `…07-25-46-488Z…`. Reviewer opravenou podobu znovu nekontroluje. `check:done` hlídá jen automatizované TC-08-61 až 69; záznamy TC-08-70 až 74 jsou otevřené (nález 3).

Otisk vstupů: 461d69ada9bc0736b1aff62abcd559a0fb4d0ac5494b274f4ac2ec0eaec574a5

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-08-69: `PageTexts.read()` nečetl `th`, `option`, `span`, `summary`, `caption`, odstavce mimo `main`, `td`/`li` ani `document.title`; anglický sloupec auditu, volba filtru nebo titulek by prošly. | vysoká | opraveno: čtou se i tyto prvky (data z DB vynechána), titulek dokumentu |
| 2 | Seznam anglických výrazů byl úzký (25). | střední | opraveno: 46 výrazů, hledání po celých slovech; „Audit“ vynechán, protože je to doslovný český text navigace (`cs.ts:63`) |
| 3 | TC-08-70 až 74 nemají záznamy kontrol. | střední | otevřené: TC-08-73, 74 a TC-08-71 kroky 1, 3 až 5 ověřila hlavní relace 2026-12-13 (záznam doplnit do `docs/`); TC-08-70 (ruční průchod), TC-08-71 krok 2 (`app_src/.github/`, agent nesmí číst) a TC-08-72 (hook zakazuje název souboru s tajnými hodnotami) dělá Tomáš |
| 4 | TC-08-68 čte texty dvou prohlížečů postupně; křehké vůči datům měnícím se mezi čteními. | nízká | vědomě neřešeno: `workers: 1` |
| 5 | TC-08-67 ověřuje `lang` regulárním výrazem jen na třech stránkách. | nízká | vědomě neřešeno: test case s tím počítá |
| 6 | „Nesprávné heslo.“ natvrdo ve dvou místech mimo `data/`. | nízká | vědomě neřešeno |
| 7 | Viditelnost patičky neověřuje překrytí. | nízká | vědomě neřešeno: téma TK-07 |
| 8 | TC-08-66 ověřuje na detailu jméno vložené testem. | nízká | vědomě neřešeno: záměr test casu |
| – | Druhá patička uvnitř `main` by `toHaveCount(1)` na roli contentinfo nepoznala. | střední | opraveno: věta patičky na celé stránce právě jednou |

Výsledky kódových kontrol hlavní relace 2026-12-13 (pro záznam TC-08-71, 73, 74):

- TC-08-73: `app_src/src/app/globals.css:7` `--color-*: initial;`, 19 vlastních barev v `@theme` (řádky 8 až 29), písmo `--font-sans` (řádek 32), jediné `font-family: var(--font-sans)` (řádek 52), žádný jiný soubor se styly ani konfigurace Tailwindu.
- TC-08-74: výchozí třídy barev Tailwindu (včetně `bg-white`, `text-black`) 0 nálezů v `app_src/src`; přímé barvy jen uvnitř `@theme`; kontrolní hledání `bg|text|border-berry` 4 nálezy.
- TC-08-71: `app_src/README.md:15` předepisuje gitleaks 8.30.1, nainstalovaná `gitleaks version` 8.30.1; `gitleaks git --redact app_src`: 176 commitů, bez nálezu, exit 0; zkušební složka mimo repozitář s vymyšleným klíčem AWS: 1 nález, exit 1 (složka smazána); aplikace nemá `.gitleaksignore` ani `.gitleaks.toml`. Krok 2 (verze v automatickém ověření) neověřen.

Bez výhrad podle reviewera: TC-08-61 až 66 a 68.

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: f6ac11b6f2771b551e0d41563903395a54dbc6cdb61a572fe7c4a7d6df8f6b27
