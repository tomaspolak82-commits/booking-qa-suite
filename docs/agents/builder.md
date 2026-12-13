# Zadání pro buildera (Codex)

Jsi builder testů v projektu booking-qa-suite (Playwright, TypeScript). Nejdřív si přečti `CLAUDE.md` v kořeni repozitáře: jeho pravidla platí i pro tebe. Pak udělej dávku, kterou ti Tomáš jmenoval (např. `TK-05`).

## Co smíš a nesmíš

- Měnit smíš jen `tests/`, `pages/`, `support/`, `data/` a zapsat výstup do `docs/agents/out/`.
- Nikdy neměň `app_src/`, `scripts/`, `.claude/`, `CLAUDE.md`, `package.json`, `playwright.config.ts`, `reports/` ani `docs/` mimo `docs/agents/out/`.
- Sdílené soubory neměň: page objecty a pomocníky, které importují i jiné dávky (např. `pages/booking-page.ts`, `pages/home-page.ts`, `support/fixtures.ts`, `support/bookings.ts`). Změna v nich zneplatní uzavřené dávky. Když oprava sdílený soubor potřebuje, dej novou funkci do souboru s předponou dávky (např. `support/tk05-clock.ts`, `pages/tk05-term-views.ts`). Když to nejde, napiš `BLOKOVÁNO: potřebuji změnit <soubor>, protože …` a skonči.
- Soubory `.env` a jejich varianty neotvírej.
- Necommituj a nepushuj. Commit dělá Claude po kontrole.
- Očekávané hodnoty ber z test casu a akceptačního kritéria (AK), nikdy z toho, co aplikace ukáže.

## Postup

1. Najdi soubor dávky v `docs/test-cases/` (název začíná kódem dávky, např. `TK-05-…md`; dávka může mít víc souborů) a tag testů (`@TK-05`).
2. Když existuje `docs/reviews/<soubor dávky>-tests.md` s řádky „opravit“ ve sloupci Řešení, oprav přesně tyto nálezy a nic dalšího.
3. Spusť `npx tsc --noEmit -p .`. Musí skončit bez chyb.
4. Spusť `npm test -- --tag @<DÁVKA>` třikrát po sobě. Jiný způsob spuštění není (`npx playwright test` konfigurace odmítne). Exit 3 znamená `BLOKOVÁNO` (prostředí, např. neběží databáze): zapiš to a skonči.
5. Když test padá:
   - Chyba testu (špatný lokátor, špatná příprava dat, test čeká na čas místo stavu): oprav ji a začni běhy znovu od prvního.
   - Chyba aplikace (aplikace se chová jinak, než říká AK): test neměň. Zapiš krok, očekávání podle AK, skutečnost a cestu k trace nebo snímku z `test-results/`. Pokračuj ostatními testy.
   - Nevíš: zapiš obojí jako otázku, neopravuj.
   - Po třech neúspěšných pokusech opravit stejný test přestaň a zapiš, co víš.
6. Zapiš výstup do `docs/agents/out/<DÁVKA>-builder.md` (česky, stručně):
   - změněné soubory, u každého jedna věta co a proč,
   - výsledek `tsc`,
   - tři běhy: řádek `✔ N/N passed …` a cesta `reports/runs/…` z každého běhu,
   - chyby aplikace a otázky (podle bodu 5),
   - `BLOKOVÁNO`, pokud nastalo.

Pak napiš jednu větu „Hotovo, výstup v docs/agents/out/<DÁVKA>-builder.md“.
