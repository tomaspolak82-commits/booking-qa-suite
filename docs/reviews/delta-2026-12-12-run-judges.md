# Potvrzení review dávek US-02 až US-09 po doplňku soudců běhu (2026-12-12)

Kontrolor: subagent `test-reviewer` (Sonnet, čistý kontext), 2026-12-12 večer. Zadání: posoudit, jestli změny od posledních review (031496a pro US-02 až 05 a US-07, 69e12c6 pro US-06, 08, 09) mění, co testy těchto dávek ověřují nebo jak spolehlivě. Testy nespouštěl, četl diffy, importy a kód. Klíčová tvrzení ověřila hlavní relace (`git diff --stat 69e12c6 HEAD -- pages support data` je prázdný, diff `support/fixtures.ts`).

## Co se změnilo

- **Testy US-02 až 05 a 07:** žádný existující test se nezměnil; přibyl jen `tests/us-04/block-with-studio-pause.spec.ts` (TC-04-40) s vlastním review `docs/reviews/US-04-mezery-mezi-masazemi-tc-04-40-tests.md`.
- **Testy US-06, 08, 09:** test kód, page objecty, data ani support beze změny.
- **Jediná sdílená změna:** `support/fixtures.ts` přidal fixturu `testOwner`; vytvoří se jen v testu, který o ni požádá, v testech US-02 až 05 a 07 se nevyskytuje. Nové soubory `pages/`, `support/`, `data/` od 031496a importují jen testy US-06, 08, 09.
- **Soudci běhu** (údržba schválená Tomášem 2026-12-12): hlavní aplikace dál na portu 3100, `TZ: 'UTC'`, stejná databáze a hodiny. Druhý server v pásmu New York a vedlejší databázi používají jen TK-05/AK8 a TK-06/AK17. Zachytávání chybového výstupu v `scripts/app-clock/preload.mjs` volá původní zápis beze změny. Otisk vstupů nově zahrnuje `scripts/app-clock`, `scripts/lib/test-db.mjs` a `scripts/run-services`, proto se změnil i u dávek s nezměněnými testy.
- **Test casy:** změny od 031496a (zpřesnění BLOKOVÁNO v US-03, odůvodnění TC-05-36, 37 bez mutantů, TC-09-04, TC-06-18, stránky správy v US-08) odpovídají kódu testů.

## Výsledek

Předchozí review platí pro HEAD u všech dávek US-02 až US-09. Žádný nález vysoké ani střední závažnosti.

Nález (nízká, vědomě neřešen): `support/fixtures.ts:10` a `support/owner.ts:15`, každý spec načítá `owner.ts`, který importuje skript z `app_src`; chybějící soubor by shodil test viditelně, ověření neoslabuje.

Tři běhy na aktuálních vstupech: `reports/runs/2026-12-12T19-03-30-304Z-_US-02` až `2026-12-12T19-28-47-276Z-_US-09` (US-05 a US-07 zvlášť), všechny prošly kromě dvou pádů US-05 na známé chybě BUG-001.
