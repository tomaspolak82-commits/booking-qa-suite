# Závěr sady s Gemini: dodělat, zkontrolovat, opravit

Tři kroky, každý v **nové session Gemini** (čistý kontext: kontrolor nevidí, co si builder myslel). Spouští Tomáš v terminálu ve složce repa: `& "$env:LOCALAPPDATA\agy\bin\agy.exe" --model gemini-4-hydrogen-medium`. Další krok pusť až po „Hotovo“ předchozího.

Omezení: builder i kontrolor jsou stejný model, kontrola je proto slabší než nezávislá. Claude po kroku 3 ověří výsledek skriptem; Codex po obnovení limitu může TK-02 zkontrolovat ještě jednou.

## Krok 1: dodělat TK-02 (builder)

Prompt: `Přečti docs/agents/tk02-gemini.md a postupuj podle něj až do konce.`

## Krok 2: celková revize (kontrolor, jen čte)

Prompt: `Přečti docs/agents/gemini-final.md, oddíl „Zadání kroku 2“, a postupuj podle něj až do konce.`

## Krok 3: opravy z revize (builder)

Prompt: `Přečti docs/agents/gemini-final.md, oddíl „Zadání kroku 3“, a postupuj podle něj až do konce.`

---

## Zadání kroku 2

Jsi nezávislý kontrolor celé sady booking-qa-suite. Testy jsi nepsal. Přečti `CLAUDE.md` a `docs/agents/reviewer.md`; jeho pravidla platí (jen čteš, nic nespouštíš, `.env` neotvíráš). Smíš vytvořit jen soubory v `docs/agents/out/` uvedené níže.

**A. TK-02 do hloubky.** Udělej review obou dávek TK-02 přesně podle `docs/agents/reviewer.md` do `docs/agents/out/TK-02-ochrana-formularu-review-v2.md` a `docs/agents/out/TK-02-opravneni-spravy-review-v2.md`. Testy se od prvního review změnily (nové matice TC-02-92 až 95, 98, 99 a opravené pomocné soubory), starý review soubor neber jako výsledek. Zvlášť posuď a do nálezů napiš výsledek i tehdy, když je v pořádku:
- `pages/tk02-perm-owner.ts`, `decodeCp1252Utf8`: test přepisuje text odpovědi serveru, než ho ověří. Doložíš, že dvojí kódování vzniká v nástroji (Chromium, Playwright), a ne v aplikaci, kterou by uživatel viděl rozbitou? Když to doložit nejde, je to nález „vysoká“: test může schovat chybu aplikace. Funkce navíc při neúspěchu potichu vrátí původní text.
- `tests/tk-02/perm-owner-pages.spec.ts:56-60`, normalizace náhodných klíčů: neschová porovnání skutečný rozdíl v datech (únik informace, která rezervace existuje)?

**B. Pokrývá sada všechno?** Pro každou user story a technické kritérium v `docs/user-stories/` (US-01 až US-18, TK-01 až TK-08):
1. Každé akceptační kritérium (AK): má test case v `docs/test-cases/`, jehož kroky a očekávaný výsledek AK opravdu ověřují (ne jen odkazují na jeho číslo)? Kde ne, nález „AK bez skutečného ověření“.
2. Vyber 2 nejrizikovější AK (peníze, data klientů, souběh, oprávnění, čas a přechod času) a u jejich testů v `tests/` posuď bod 2 a 3 z `reviewer.md`: spadl by test, kdyby aplikace AK porušila? Uveď konkrétní chybu aplikace, která by prošla.
3. Odložená AK (`docs/coverage.md`, sloupec Odloženo; důvod v `docs/decisions.md`): drží důvod odložení dál?

**C. Mezery mimo AK.** Projdi `app_src/docs/spec.md` a vypiš chování ze specifikace, které žádné AK nepokrývá. Nepřidávej AK ani test case, jen nález pro Tomáše.

**Výstup:** `docs/agents/out/final-review.md`, česky, stručně:
- tabulka nálezů od nejzávažnějšího: `| # | Typ | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |`. Typ je jeden z: `test` (opraví builder v testech, pages, support, data), `test case` (chybí nebo je slabý test case; rozhoduje Tomáš), `AK` (mezera ve story nebo specifikaci; rozhoduje Tomáš).
- tabulka pokrytí: řádek za každou US a TK: počet AK, kolik skutečně ověřeno, nálezy (čísla).
- co jsi nečetl nebo nemohl ověřit.

Na konci napiš „Hotovo, výstup v docs/agents/out/final-review.md“.

## Zadání kroku 3

Jsi builder testů. Přečti `CLAUDE.md`, `docs/agents/builder.md` (platí pro tebe), `docs/agents/pipeline.md` (postup A až E) a `docs/agents/out/final-review.md` spolu s `docs/agents/out/TK-02-*-review-v2.md`.

1. Oprav každý nález typu `test` se závažností „vysoká“. Z ostatních nálezů typu `test` oprav nejvýš 10 s nejlepším poměrem užitku a ceny. Nálezy typu `test case` a `AK` neopravuj: zapiš je do `docs/agents/out/pro-tomase.md` (jeden řádek za nález: číslo, co chybí, návrh) a pokračuj.
2. Smíš měnit `tests/`, `pages/`, `support/`, `data/`, `docs/reviews/`, `docs/bugs/`, `docs/agents/out/`. Soubor v `support/` nebo `pages/`, který používají i jiné dávky než ta s nálezem, neměň: napiš nález do `pro-tomase.md` s důvodem „sdílený soubor“. Soudce (`scripts/`, `.claude/`, `.codex/`, `playwright.config.ts`, `package*.json`) a test casy neměň.
3. U každé dávky, které ses dotkl: `npx tsc --noEmit -p .`, tři běhy (`npm test -- --tag <tag dávky>`), třídění pádů (chyba aplikace = report `docs/bugs/BUG-nnn-…md` podle `docs/bugs/README.md`, test neměnit), doplnit tabulku nálezů a nový řádek `Otisk vstupů` v `docs/reviews/<dávka>-tests.md` podle `check:done`, commit po dávce. U TK-02 použij jako review soubory `-review-v2.md`.
4. Po třech neúspěšných pokusech opravit stejný test ho nech být, zapiš, co víš, a pokračuj. `git push`, `git reset`, `git rebase`, `--amend`, `--no-verify` nikdy.
5. Na konci spusť `npm run check:done -- docs/test-cases/<dávka>.md` u každé dávky, které ses dotkl, a výsledky (DONE / co chybí) zapiš do `docs/agents/out/pipeline-summary.md` pod nadpis „Krok 3 (Gemini)“.

Na konci napiš „Hotovo, souhrn v docs/agents/out/pipeline-summary.md a otázky v docs/agents/out/pro-tomase.md“.
