# Zadání údržby soudců: brána 4b nespustila žádný test (2026-12-18)

**Co se stalo:** brána z 18. 12. prošla částmi 1 až 4 (tři běhy celé sady, pokaždé 845/861, 16 pádů jsou známé chyby aplikace). V části 4b (desetinásobné opakování nových a změněných testů) skončila `GATE BLOKOVÁNO: no test ran`. Záznam: `reports/runs/2026-12-18T09-36-16-387Z-gate-repeat/record.json` (`startedAt` = `finishedAt`, 0 testů).

**Příčina (ověřeno):** `scripts/lib/run-suite.mjs` předával Playwrightu každý test jako argument `tests/<soubor>:<řádek>`. 780 testů = 33 763 znaků, Windows dovolí na příkazové řádce nejvýš 32 767. Node proces vůbec nespustil (`ENAMETOOLONG`) a nic o tom nevypsal. Pokus v dočasné složce: 30 000 znaků projde, 33 774 skončí `ENAMETOOLONG`. Poslední prošlá brána (12. 12.) opakovala méně testů, proto se to neprojevilo.

## Oprava (`judges-brief-2026-12-18-gate-repeat.patch`, 2 soubory)

| Soubor | Změna |
|---|---|
| `scripts/lib/run-suite.mjs` | Brána zapíše vybrané testy do souboru `test-list.txt` ve složce běhu a předá ho volbou `--test-list` (Playwright 1.65). Délka příkazu už nezávisí na počtu testů. Když se Playwright nespustí, vypíše proč a důvod se zapíše do `reportErrors`. |
| `scripts/lib/gate-runs.test.mjs` | Test, že seznam má tvar `soubor › describe › název` a sestaví se z výpisu i z reportu. |

Seznam vybírá testy podle souboru a názvu, ne podle řádku. Kontroly brány (`missing`, `extra`) zůstávají, takže kdyby seznam vybral jiné testy, brána neprojde.

**Ověřeno:** seznam sestavený opravenou funkcí ze 780 testů neúspěšného běhu dal v `playwright test --list --repeat-each 10` přes skutečné `tests/` přesně 7 800 položek: 780 různých testů, žádný nechybí, žádný nepřebývá (13 řádků v cyklech deklaruje víc testů, všechny jsou vybrané). `node --check` opraveného souboru prošel, `git apply --check` na repozitáři prošel.
**Neověřeno:** `npm run test:scripts` s patchem (hook nedovolí instalovat balíčky ani do dočasné kopie) a skutečný běh 4b.

## Postup (Tomáš, ve svém PowerShellu, po jednom kroku)

1. `git apply --index docs/judges-brief-2026-12-18-gate-repeat.patch`
2. `npm run test:scripts`: všechny testy zelené, mezi nimi „the repeat run selects tests by a test list“.
3. `npm run approve -- --judges`
4. Commit s `PROTECTED_PATHS_UNLOCK=1`.
5. `npm run gate` znovu (celá, asi 5 h: tři běhy celé sady a 7 800 opakování).
