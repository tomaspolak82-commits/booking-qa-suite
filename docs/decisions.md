# Rozhodnutí

## 2026-12-10: Aplikace pod testem

- `app_src/` je klon `C:\git\projects\massage-booking` zafixovaný na commitu `2566264` (2026-12-07, poslední funkční stav před pauzou projektu). Git ho ignoruje (`.gitignore`). Obnova: `git clone C:/git/projects/massage-booking app_src` a `git -C app_src switch --detach 2566264`.
- Přehodnotit, až se aplikace znovu vyvíjí: nový commit zapsat sem a story zkontrolovat proti změnám spec.

## 2026-12-10: Agenti neopisují (fáze 0)

- `.claude/settings.json`: `autoMemoryEnabled: false` (agenti nevidí paměť z jiných projektů) a `claudeMdExcludes` na `app_src/**`, aby se do kontextu nenačetla pravidla projektu massage-booking (`app_src/CLAUDE.md` by se jinak načetl při čtení souborů aplikace; ověřeno v dokumentaci Claude Code 2026-12-10).
- Zakázané čtení: `app_src/tests/**` (původní testy jsou srovnávací sada pro fázi 7), `app_src/docs/plany/**` (plány fází včetně matice požadavků), `app_src/scripts/check-requirements.mjs` a `app_src/.github/**`. Zákaz Read platí pro nástroje souborů a běžné příkazy terminálu, ne pro skript, který soubory otevírá sám (dokumentace Claude Code); úplnou ochranu řeší hooky ve fázi 4. Ověřeno 2026-12-10: čtení `app_src/tests/...` skončilo odmítnutím.

## 2026-12-10: Formát user stories a kontrola

- Formát popisuje `docs/user-stories/README.md`. Soupis `inventory.md` přiřazuje každý ze 195 identifikátorů specifikace právě jedné položce (US = story klienta nebo majitelky, TK = technické kritérium) nebo `MIMO` s důvodem.
- Kontrolu dělá `npm run check:stories` (`scripts/check-stories.mjs`): úplnost přiřazení, povinné oddíly, tvar AK „Když …, pak …“, zdroj u každého AK, každý přiřazený identifikátor citovaný aspoň jedním AK, vrstva u TK. Úsudkové chyby (domyšlená pravidla, rozpory) hledá nezávislý kontrolor.
- `npm run approve -- <soubor nebo složka>` zapíše otisk SHA-256 do `docs/approvals.json`; story schválí jen tehdy, když `check:stories` projde. Spouští ho jen Tomáš.
