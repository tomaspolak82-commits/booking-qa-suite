# BUG-003: Záznam chyby v technickém logu obsahuje navíc pole `level` a `dbCode`, která AK23 nepovoluje

- **AK:** TK-06/AK23
- **Test:** tk-06/technical-log.spec.ts › an unexpected error of the server leaves one record in the technical log with only the allowed fields
  - **Pád:** řádek 78
- **Závažnost:** nízká
- **Kroky:**
  1. Test připraví selhání zápisu auditu a ověří, že selhání opravdu nastává.
  2. Klient odešle platnou rezervaci.
  3. Test přečte nové řádky technického logu (chybový výstup serveru).
- **Očekávání podle AK:** TK-06/AK23: neočekávaná chyba serveru zanechá v technickém logu právě jeden záznam jen s poli `event`, `operation` a `id`.
- **Skutečnost:** záznam je právě jeden a neobsahuje osobní údaje, ale má navíc pole `level: 'error'` a `dbCode: 'P0001'`; seznam polí se liší (`toEqual`, řádek 78). Ostatní kontroly testu (odpověď `UNEXPECTED`, rezervace ani audit se neuloží, v logu nejsou osobní hodnoty) prošly. Příčina v kódu: `app_src/src/shared/log.ts:16` pole zapisuje. Stejný rozdíl našla kontrola kódu TC-06-86 (`docs/agents/out/TK-06-code-checks.md`, „nesplněno“ kvůli polím `level` a `dbCode`). Předpověděno v review TK-06 (`docs/agents/out/TK-06-review.md`).
- **Důkaz:** `reports/runs/2026-12-13T08-44-17-365Z-_TK-06/record.json`, `reports/runs/2026-12-13T08-45-00-937Z-_TK-06/record.json`, `reports/runs/2026-12-13T08-45-43-546Z-_TK-06/record.json` (ve všech třech `failed` na řádku 78; stejně i dřívější běhy `…08-18-47-226Z…`, `…08-19-27-864Z…`, `…08-20-06-775Z…`); trace `test-results/2026-12-13T08-45-43-546Z-_TK-06/tk-06-technical-log-an-une-f91bd-ith-only-the-allowed-fields-chromium/trace.zip`.
