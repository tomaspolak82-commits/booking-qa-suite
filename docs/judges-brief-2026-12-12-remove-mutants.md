# Zadání údržby soudců 2026-12-12: odstranit mutanty ze sady

Text k vložení do okna spuštěného s `$env:QA_JUDGES_UNLOCK = '1'; claude` (Tomáš ho dostal v chatu 2026-12-12; po `/clear` ho druhá relace dá znovu z tohoto souboru). Adresu druhého okna nahraď jménem, které ukáže `ListAgents` (dnes „Zadání okna s odemčenými soudci [36b34f]“, po `/clear` se může změnit).

```
Údržba soudců v booking-qa-suite (okno spuštěné s QA_JUDGES_UNLOCK=1): odstranit mutanty ze sady. Rozhodnutí Tomáše 2026-12-12 je v docs/decisions.md, oddíl „Mutanti z této sady pryč“, a v docs/plan.md, oddíl 0; přečti obojí celé. Tato fáze dělá jen testy, mutační měření bude výhradně v samostatném repu booking-qa-evaluator. Všechny mutanty, skript mutací a výsledky jsou už zkopírované v C:\git\archived\booking-qa-suite-mutants (commit 6912ade), proto se v sadě smí smazat.

Co udělat:
1. CLAUDE.md: odebrat řádek „Důkaz, že test něco ověřuje: npm run mutate …“, „mutanti“ z popisu scripts/ a mutants/ ze seznamu měněných složek. Doplnit, že že test něco ověřuje, dokládá nezávislé review test-reviewer a stabilitu tři běhy po sobě.
2. .claude/skills/playwright-test-writer/SKILL.md: odebrat krok 6 (mutant), mutanta ze shrnutí, z popisu skillu a z věty „po každé změně se opakují tři běhy i mutant“.
3. .claude/agents/test-builder.md a test-reviewer.md: odebrat mutanty (popis, povolené složky, příkaz npm run mutate, výstup, bod 5 revieweru). Do zadání revieweru místo bodu 5 dát: „věrohodné chyby v aplikaci, které by testy nechytily, s místem v app_src“.
4. Hooky (.claude/hooks/lib/guard.mjs, triage.mjs, protect-shell.mjs, protect-tests.mjs, stop-dod.mjs): odebrat výjimky a pravidla pro mutants/, npm run mutate a mutační krok v app_src; app_src zůstává jen pro čtení bez výjimky.
5. check:done (scripts/check-batch-done.mjs, scripts/lib/batch.mjs a testy): odebrat část s mutanty a pravidlo o přesměrovaném mutantovi; dávka je hotová po třech bězích na aktuálních vstupech, lintu a review s otiskem vstupů.
6. Brána: odebrat část 5 (mutanti) a hlášení odebraných/změněných mutantů (scripts/lib/gate-mutants.mjs), úpravy v gate-runs/run-suite jen pro mutanty, QA_GATE_LEAN, pokud slouží jen mutantům. Ověř, že ostatní části brány zůstaly.
7. Smazat: package.json skript mutate, scripts/mutate.mjs, scripts/lib/mutant.mjs, scripts/lib/mutant.test.mjs, scripts/lib/gate-mutants.mjs (a jejich testy), složku mutants/ celou (i necommitnuté soubory) a reports/mutations/. Odkazy na smazané soubory nikde nesmí zůstat (prohledej repo na „mutant“, „mutate“, „expectFail“ mimo docs/).
8. docs/strategy.md a docs/plan.md už upravila druhá relace (commity 1047faf, e202cec), neměň je.

Koordinace: druhé okno projektu je Claude Code session <JMÉNO Z LISTAGENTS> (SendMessage, nástroj načti přes ToolSearch „select:SendMessage,ListAgents“; když adresa nefunguje, najdi ji přes ListAgents). Sdílíte pracovní strom: necommitnuté soubory v tests/, pages/, support/, data/ jsou jeho rozpracované testy, necommituj je (git add jen na své soubory, nikdy git add -A ani git add .). Testy nad databází (npm test) nespouštěj, dokud ti druhé okno nepošle „Databáze volná“; nejdřív mu pošli „Chci databázi“. npm run test:scripts bez databáze pouštět smíš.

Ověření a konec: npm run test:scripts zelené, tsc testového kódu bez chyb, check:done na docs/test-cases/US-03-lhuty-pro-rezervaci.md proběhne bez části s mutanty (výsledek ukaž), po každém bodu lokální commit anglicky, push ne. Do docs/decisions.md k oddílu „Mutanti z této sady pryč“ připiš „provedeno“ s commity. Pak pošli druhému oknu zprávu se seznamem commitů a výsledky ověření. Tomášovi napiš jako poslední řádek: „Hotovo, okno můžeš zavřít bez uložení (napiš „nic neukládej“). Pusť ve svém terminálu npm run approve -- --judges, npm run approve -- docs/strategy.md a pak npm run gate.“
```
