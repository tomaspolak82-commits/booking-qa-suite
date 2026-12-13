# Opravy z kritiky (Gemini, builder)

Spouští Tomáš **až po doběhnutí brány** (změna v `tests/`, `pages/`, `support/`, `data/` během brány ji rozbije), v nové session Gemini ve složce repa:

```powershell
& "$env:LOCALAPPDATA\agy\bin\agy.exe" --model gemini-4-hydrogen-medium
```

Prompt: `Přečti docs/agents/gemini-critic-fixes.md, oddíl „Zadání“, a postupuj podle něj až do konce.`

Výběr nálezů udělal Claude a ověřil je v kódu (2026-12-13): všechny vysoké a tři další s nejlepším poměrem užitku a ceny. Zbytek kritiky je vědomě neřešený (zdvojení v `support/`, `pages/`, `data/` je přestavba sdílených souborů, ne oprava).

---

## Zadání

Jsi builder testů. Přečti `CLAUDE.md`, `docs/agents/builder.md` (platí pro tebe) a `docs/agents/out/critic-gemini.md`. Oprav přesně tyto čtyři nálezy z tabulky „B–D“ a pád z brány v bodě 5, nic jiného:

1. **Nález #1 (vysoká), `tests/us-17/delete-client-race.spec.ts`, TC-17-65 až TC-17-67.** Ve větvi, kdy smazání klienta prohraje (`else` po `end === 'deleted'`), test ověřuje jen kód odpovědi akce, ne hlášku, kterou majitelka uvidí. AK21 až AK23 v `docs/user-stories/US-17-karta-klienta-a-poznamky.md` chtějí, aby se u prohrané operace objevila srozumitelná hláška a nikdy technická chyba. Doplň ve větvi `else` ověření viditelné hlášky na kartě klienta (`card.deleteAlert` v `pages/owner-client-card-page.ts`) s textem `clientTexts.errors.hasBookings` z `data/client-texts.ts`; skutečný text hlášky ověř v `app_src/` a když se liší, je to chyba aplikace, ne nová hodnota do testu. V obou větvích doplň, že karta klienta nezobrazuje `clientTexts.errors.unexpected` (dnes se to ověřuje jen na `detail`). Platí pro všechny části všech tří testů (řádky 78–84, 106–112, 157–163, 185–191, 251–257, 281–287).
2. **Nález #2 (střední), `support/tk02-perm-pages.ts:75`.** `markersOf[page.name] ?? []` potichu vynechá kontrolu stránky, která nemá záznam. Nahraď tak, aby chybějící záznam vyhodil chybu začínající `BLOKOVÁNO:` s názvem stránky.
3. **Nález #3 (střední), `support/tk02-origin-effects.ts:11`.** `field()` vrací `''` pro chybějící pole. Pro pole, která kontrola účinku potřebuje (povinná pro danou akci), přidej do `problems` záznam „chybí pole <název>“ místo prázdné hodnoty; u polí, která akce posílat nemusí, nech výchozí hodnotu a napiš k tomu krátký komentář proč.
4. **Nález #10 (nízká), `tests/us-18/audit-entry-contents.spec.ts:233`.** `row.before ?? {}` nerozliší `null` a `{}`. Zjisti v `app_src/` a v test casu, co má být uložené, a porovnávej přímo tuto hodnotu.

5. **Pád v bráně 13. 12. (chyba testu, rozbor Claude), `tests/us-18/audit-list.spec.ts`, TC-18-01 (ř. 85) a TC-18-07 (ř. 188).** V celé sadě oba testy padají třikrát po sobě, v běhu jen US-18 procházejí. Příčina: test zapíše své záznamy auditu přes `auditSeed.write({ agoMinutes: 1 až 3 })`, tedy s časem `date_trunc('minute', now()) - N minut` (`support/us18-audit.ts:79`). Testy, které v celé sadě běží těsně před ním, zapíší za poslední 2 až 3 minuty víc než 50 skutečných záznamů, ty jsou novější, a záznamy testu proto spadnou z první stránky výpisu (snímek `test-results/2026-12-13T17-13-44-250Z-gate-3/us-18-audit-list-an-entry--12bea--the-client-of-that-booking-chromium/error-context.md`: 50 řádků z 18:35 až 18:37, žádný z testu). Aplikace se chová podle AK (nejnovější nahoře), chyba je v přípravě dat. Oprava: záznamy testu musí být novější než cokoli, co v databázi už je, a mezi sebou v pořadí, které test ověřuje. Doplň do `support/us18-audit.ts` novou nepovinnou volbu (např. přesný čas `now()` bez zaokrouhlení na minutu, nebo okamžik odvozený od nejnovějšího `occurred_at` v `audit_log`), stávající chování `agoMinutes` neměň (soubor importuje i TK-02). Nesmí vzniknout záznamy v budoucnosti, které by zůstaly nahoře pro další testy. Použij ji v TC-18-01 a TC-18-07. Ověření v testu (sloupec Kdy, pořadí řádků) neoslabuj. Projdi i ostatní testy v `tests/us-18/`, které předpokládají, že jejich záznam je na první stránce bez filtru, a oprav je stejně. Ověření: kromě tří běhů `@US-18` pusť jednou celou sadu (`npm test`) a doložit, že TC-18-01 a TC-18-07 v ní prošly.

Pravidla: smíš měnit jen soubory jmenované výše (u bodu 5 i další testy v `tests/us-18/`, které mají stejnou příčinu). Soudce (`scripts/`, `.claude/`, `.codex/`, `playwright.config.ts`, `package*.json`), test casy a `app_src/` neměň. `git push`, `git reset`, `git rebase`, `--amend`, `--no-verify` nikdy. Po třech neúspěšných pokusech opravit stejný test ho nech být a zapiš, co víš.

Ověření a uzavření, u každé dotčené dávky (`US-17-poznamky-a-smazani-klienta`, `TK-02-opravneni-spravy`, `TK-02-ochrana-formularu`, `US-18-vypis-a-obsah-zaznamu`; tagy `@US-17`, `@TK-02`, `@US-18`):
- `npx tsc --noEmit -p .`;
- tři běhy po sobě (`npm test -- --tag <tag dávky>`, po jednom, testy sdílí databázi);
- pád testu: chyba aplikace = report `docs/bugs/BUG-nnn-…md` podle `docs/bugs/README.md` a test neměnit; chyba testu = opravit;
- doplnit tabulku nálezů a nový řádek `Otisk vstupů` v `docs/reviews/<dávka>-tests.md` podle `check:done`;
- `npm run check:done -- docs/test-cases/<dávka>.md` musí vrátit DONE;
- commit po dávce.

Výsledek (co je opraveno, běhy, DONE, commity, nové BUG) zapiš do `docs/agents/out/pipeline-summary.md` pod nadpis „Opravy z kritiky (Gemini)“. Na konci napiš „Hotovo, souhrn v docs/agents/out/pipeline-summary.md“.
