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

- **Blokace v minulosti (nízká, domněnka):** aplikace blokaci minulého dne uloží, ale seznam blokací ukazuje jen ty, které ještě neskončily (`app_src/src/modules/bookings/api.ts:539`), takže ji majitelka nenajde ani neodstraní (M-5/AK1: „Blokaci jde odstranit“). US-13 ověřuje jen uložení; zmizení ze seznamu se jako požadované chování nezapisuje. Upozornili Codex i Gemini.

## 2026-12-10: Otevřené body pro fázi 1 (z druhého názoru Codex a Gemini)

- **Řízení času aplikace:** desítky AK závisí na aktuálním čase (uzávěrka 17:59/18:00, přechody času, 15 min, 1 h, 12 h). `page.clock` v Playwrightu mění jen čas prohlížeče. Fáze 1 musí najít způsob, jak řídit čas serveru (nebo připravit časové údaje přímo v datech); bez něj jsou tyto testy `BLOKOVÁNO`, ne náhradní.
- **ALTCHA v testech:** souběžné AK (15–20 odeslání) potřebují tolik řešení ALTCHA; ověřit dobu řešení a jestli testové prostředí smí mít nižší obtížnost, aniž by se tím změnilo chování pod testem.
- **Vyvolání chyby zápisu auditu:** sedm AK chce selhání auditu uprostřed uložení; aplikační účet databáze to sám neumí. Fáze 1 určí způsob (např. testový účet s právem na dočasnou změnu tabulky) a zapíše ho sem.
- **Migrace nad starými daty:** AK v TK-06 potřebuje izolovanou databázi ve stavu před migrací.
- **Souběh:** testy souběhu musí mít jedinou příčinu odmítnutí a skutečně překryté požadavky; u M-3/AK7 („platí právě jedno pořadí“) se výsledek porovnává s přípustnými pořadími, ne s jedním.
- **Pravidla sady z MIMO položek:** R-20 (nezapisovat do nasazené ukázky) a N-6/AK1 (čekání na výsledek s naměřeným limitem, záznam při pádu, 3 běhy) patří do `CLAUDE.md` a `docs/strategy.md` ve fázi 2.

## 2026-12-10: Schválení fáze 0 a brána (Tomáš)

- Tomáš schválil sadu user stories a `docs/plan.md` (chat 2026-12-10). Otisky zapisuje jeho příkaz `npm run approve -- docs/user-stories`.
- Do plánu doplněna brána `npm run gate` jako tvrdá hranice a body 1, 3, 4, 5 z rozboru Fable. Bod 2 (managed settings, platí pro celé PC) čeká na Tomášův souhlas před fází 4.
- Přehodnotit, kdyby Claude Code na Windows získal sandbox: pak by část kontrol brány mohla přejít do sandboxu.

## 2026-12-10: Technické otázky ze story (rozhodla hlavní relace, Tomášovi se nekladou)

- **Klíč ALTCHA:** bez platného klíče (aspoň 64 znaků) aplikace odmítá všechny rezervace. Příprava testového prostředí (fáze 1) klíč zajistí; když chybí, je výsledek `BLOKOVÁNO`, ne padající testy.
- **Hlavička `x-forwarded-for`:** testy ji posílají vždy s konkrétní adresou (už v plánu, oddíl 3). Chování bez hlavičky (společná adresa „unknown“) sada netestuje.
- **Pole technického logu:** TK-06 AK21 zůstává podle L-2/AK1 (jen kód události, operace, náhodné ID). Aplikace zapisuje navíc `level` a `dbCode`; test na tom nejspíš spadne a při triáži (postup 3) se to vede jako odchylka aplikace od spec k Tomášovu rozhodnutí. Očekávání se podle kódu neupravuje (plán, oddíl 2).
