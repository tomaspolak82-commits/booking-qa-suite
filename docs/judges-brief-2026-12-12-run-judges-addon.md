# Zadání údržby soudců 2026-12-12: doplněk soudců běhu

Text k vložení do okna spuštěného s `$env:QA_JUDGES_UNLOCK = '1'; claude` ve složce `C:\git\projects\booking-qa-suite`, až doběhne brána, která běží teď. Rozhodnutí: `docs/decisions.md`, oddíl „2026-12-12: Doplněk soudců běhu hned po bráně (Tomáš)“.

```
Údržba soudců v booking-qa-suite (okno spuštěné s QA_JUDGES_UNLOCK=1): doplněk soudců běhu. Rozhodnutí Tomáše 2026-12-12 je v docs/decisions.md, oddíl „2026-12-12: Doplněk soudců běhu hned po bráně (Tomáš)“; přečti ho celé a také docs/decisions.md ř. 293 a 301 a oddíl „2026-12-12: Zadání údržby soudců, kratší brána a otisk vstupů po dávkách“. Soudci běhu jsou RUN_JUDGES v scripts/lib/config.mjs: jejich změna zneplatní otisk všech dávek, proto se dělá teď, než se dávky US-02 až 09 znovu uzavřou, a jen jednou.

Rozsah (jen tyto body, každý jako samostatný commit):
1. Knihovna @axe-core/playwright pro TK-07/AK8 a AK9 (podklad docs/test-cases/TK-07-pristupnost.md ř. 372). Nejnovější stabilní verzi ověř přes npm view, API (AxeBuilder, withTags) přes Context7. Jen závislost a případný pomocník pro test-buildera; testy nepiš.
2. Druhý server aplikace v časovém pásmu America/New_York pro TK-05/AK8 (docs/test-cases/TK-05-ukladani-a-zobrazeni-casu.md, TC-05-71 a oddíl Pro automatizaci). Nastavení webServer v playwright.config.ts ověř přes Context7 (Playwright). Druhý server nesmí zpomalit ani rozkolísat běh ostatních testů; když to nejde zaručit, napiš to a bod nedělej.
3. TK-06/AK17: vedlejší databáze ve stavu po migraci 0013_phase6-cancel-source-version (návrh v docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md ř. 159-163, včetně úklidu i při pádu). TK-06/AK22 a AK23: zachytávání console.error aplikace v scripts/app-clock/preload.mjs (návrh tamtéž ř. 197).
4. US-15/AK1: výchozí nastavení ověřitelné na čerstvé databázi (docs/test-cases/US-15-pracovni-doba.md ř. 303, scripts/lib/test-db.mjs).
5. US-17/AK20: přihlášení k databázi pod rolí massage_runtime (docs/test-cases/US-17-poznamky-a-smazani-klienta.md, TC u AK20).
Mimo rozsah: gitleaks (TK-08/AK5) a souběh částí sady; přijdou později zvlášť. Nic jiného neměň.

Postup:
- Na začátku vypiš u každého bodu soubory, které změníš, a označ, které patří do RUN_JUDGES. Bod, který by měnil soudce běhu víc, než popis říká, nejdřív popiš a nech rozhodnout Tomáše.
- Každý bod nejdřív ověř v kódu (app_src jen čti), pak změna, unit testy ve scripts/lib/*.test.mjs, kde dávají smysl.
- Test casy v docs/test-cases/ neměň (doplní je druhé okno projektu po údržbě). Do tests/, pages/, support/, data/ nepiš.

Ověření a konec: npm run test:scripts zelené, npx tsc --noEmit -p . bez chyb, a jednou celá sada npm test (ukaž výsledek; padat smí jen testy se schváleným reportem chyby). Před npm test ověř, že žádné jiné okno nepouští testy nad databází (ListAgents; druhé okno projektu během údržby testy nespouští). Po každém bodu lokální commit anglicky, push ne. Do docs/decisions.md k oddílu „Doplněk soudců běhu hned po bráně (Tomáš)“ připiš „provedeno“ s commity a co se nepovedlo. Tomášovi napiš jako poslední řádek: „Hotovo, okno můžeš zavřít bez uložení (napiš „nic neukládej“). Pusť ve svém terminálu git diff <první commit>^..HEAD -- scripts .claude CLAUDE.md package.json package-lock.json playwright.config.ts, pak npm run approve -- --judges a npm run gate.“
```
