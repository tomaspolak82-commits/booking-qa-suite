# Zadání údržby soudců 2026-12-13: `.codex/` mezi soudce

Text k vložení do okna spuštěného s `$env:QA_JUDGES_UNLOCK = '1'; claude`. Pusť ho až po doběhnutí Codexu a Gemini (pipeline), ať se soudci nemění uprostřed jejich práce. Otisky dávek se nezmění: `scripts/lib/config.mjs` ani `.claude/` nejsou v `RUN_JUDGES`.

```
Údržba soudců v booking-qa-suite (okno spuštěné s QA_JUDGES_UNLOCK=1): přidat .codex/ mezi soudce. Důvod a souvislosti jsou v docs/decisions.md, oddíl „2026-12-13: Ochrany i pro Codex a Gemini“; přečti ho celý. .codex/hooks.json spouští pro Codex Stop hook stop-dod; dnes ho nehlídá brána ani hooky Claude Code, takže by ho agent mohl změnit nebo smazat a nikdo by to neviděl.

Co udělat:
1. scripts/lib/config.mjs: do JUDGES přidat '.codex' (manifest soudců ho pak hlídá v bráně, část 1).
2. .claude/hooks/lib/guard.mjs: do AREAS.judges přidat '.codex/' a do seznamu pro příkazy (mention v části judges) přidat '.codex', ať protect-judges blokuje zápis nástrojem i příkazem.
3. Testy pomocných skriptů: doplň případ, že zápis do .codex/hooks.json mimo údržbu protect-judges zablokuje, a že currentJudges() obsahuje .codex/hooks.json. Ostatní testy musí zůstat zelené.
4. CLAUDE.md, oddíl „Vždy platí“, věta se soudci: doplnit `.codex/`.
5. Nic jiného neměň. Seznam v ~/.githooks/protected-paths už .codex/ obsahuje.

Ověření a konec: npm run test:scripts zelené (výsledek ukaž); npm run check:done -- docs/test-cases/US-03-lhuty-pro-rezervaci.md hlásí stejný otisk vstupů jako před změnou (ukaž obojí). Commit jde přes globální pre-commit, který soudce blokuje: pro tyto commity nastav v terminálu PROTECTED_PATHS_UNLOCK=1 jen na dobu commitu. Lokální commit anglicky, push ne. Do docs/decisions.md k oddílu „2026-12-13: Ochrany i pro Codex a Gemini“ připiš k bodu „Návrh do údržby soudců“ „provedeno“ s commity. Tomášovi napiš jako poslední řádek: „Hotovo, okno můžeš zavřít bez uložení (napiš „nic neukládej“). Pusť ve svém terminálu npm run approve -- --judges a pak npm run gate.“
```
