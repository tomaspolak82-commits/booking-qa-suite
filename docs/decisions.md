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
- `npm run approve -- <soubor nebo složka>` zapíše otisk SHA-256 do `docs/approvals.json`; story schválí jen tehdy, když `check:stories` projde. Spouští ho jen Tomáš. Otisk se počítá z obsahu se sjednocenými konci řádků, aby schválení nezneplatnil převod LF/CRLF v Gitu.

## 2026-12-10: Kde spec mlčí, rozhoduje kód (Tomáš)

- Tomáš si podrobnosti aplikace už nepamatuje a otázky zadavatele delegoval: „koukni do kódu a na základě kódu udělej scénáře“. Platí od teď pro všechny otázky typu „kód dělá X, spec mlčí“.
- Pravidla: (1) spec má přednost; když jí kód odporuje, AK zůstává podle spec a test chybu odhalí. (2) Kde spec mlčí, chování z kódu se bere jako záměr a zapíše se jako AK se štítkem `*(kód: cesta:řádek)*`, aby bylo vidět, že opora není ve spec. (3) Zjevná vada (chování, které uživateli škodí nebo ho mate) se jako požadované chování nezapíše; jde do oddílu Nálezy z kódu níže a při testech do reportu chyb.
- Přehodnotit, kdyby Tomáš nebo jiný zadavatel chování z kódu rozporoval.

## 2026-12-10: Nálezy z kódu

- **Hláška u prázdného jména (nízká):** při prázdném jméně nebo jiné chybě formuláře klient dostane „Zkontrolujte prosím vyplněná pole: jméno nejvýš 100 znaků, poznámka nejvýš 500 znaků.“ (`app_src/src/texts/cs.ts:430`), která neříká, co je špatně. AK ověřuje jen, že rezervace neprojde; znění hlášky test nevyžaduje.

## 2026-12-10: Technické otázky ze story (rozhodla hlavní relace, Tomášovi se nekladou)

- **Klíč ALTCHA:** bez platného klíče (aspoň 64 znaků) aplikace odmítá všechny rezervace. Příprava testového prostředí (fáze 1) klíč zajistí; když chybí, je výsledek `BLOKOVÁNO`, ne padající testy.
- **Hlavička `x-forwarded-for`:** testy ji posílají vždy s konkrétní adresou (už v plánu, oddíl 3). Chování bez hlavičky (společná adresa „unknown“) sada netestuje.
- **Pole technického logu:** TK-06 AK21 zůstává podle L-2/AK1 (jen kód události, operace, náhodné ID). Aplikace zapisuje navíc `level` a `dbCode`; test na tom nejspíš spadne a při triáži (postup 3) se to vede jako odchylka aplikace od spec k Tomášovu rozhodnutí. Očekávání se podle kódu neupravuje (plán, oddíl 2).
