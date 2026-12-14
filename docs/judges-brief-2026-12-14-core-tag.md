# Zadání údržby soudců: povolit značku `@core` (2026-12-14)

**Proč:** Tomáš 2026-12-14 schválil jádro `@core` (148 testů, `docs/core-selection.md`); test-builder značky přidal. `npm test -- --tag @core` ale skončí `tag @core is not allowed`, protože povolené značky jsou pevně v soudcích. Bez této změny jádro nejde spustit ani lokálně, ani v Actions.

**Změny (jen přidat `core` vedle `smoke`):**

1. `scripts/lib/run-suite.mjs:13`
   - před: `export const TAG_PATTERN = /^@(US|TK)-\d{2}(\/AK\d+)?$|^@TC-\d{2}-\d{2}$|^@smoke$/;`
   - po: `export const TAG_PATTERN = /^@(US|TK)-\d{2}(\/AK\d+)?$|^@TC-\d{2}-\d{2}$|^@smoke$|^@core$/;`
   - a na řádku 72 v hlášce doplnit `@core`: `(e.g. @US-01, @US-01/AK1, @TC-05-01, @smoke, @core)`
2. `scripts/lib/gate-runs.test.mjs:56-57`: název testu „…story, criterion, test case, smoke and core tags…“ a do pole `'@core'`.
3. `.claude/hooks/lib/guard.mjs:186` (povolené příkazy test-buildera):
   - před: `|TC-\d{2}-\d{2}|smoke))?$/,`
   - po: `|TC-\d{2}-\d{2}|smoke|core))?$/,`
4. `scripts/run-tests.mjs:3` (komentář): `(or @US-01/AK1, @TK-03, @smoke, @core)`.

**Postup (Tomáš, údržbové okno):**

1. Odemknout údržbu soudců (`QA_JUDGES_UNLOCK=1`, jako při údržbě 2026-12-12).
2. Udělat změny 1 až 4.
3. `npm run test:scripts`: projde (hotovo = všechny testy skriptů zelené).
4. `npm run approve -- --judges`: nový manifest soudců.
5. Commit s `PROTECTED_PATHS_UNLOCK=1`.
6. Ověření: `npm test -- --tag @core` spustí 148 testů (ne „not allowed“).

**Důsledek:** změna soudců mění otisk vstupů všech dávek. Potom Claude pustí celou sadu třikrát (asi 75 minut), skriptem ověří, že se v testech změnily jen značky `@core`, doplní otisky do review dávek a `check:done` všech dávek. Proto nejdřív tahle údržba, pak běhy (opačně by se běhy musely opakovat).
