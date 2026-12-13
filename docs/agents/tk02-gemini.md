# Zadání pro Gemini: dokončit dávky TK-02

Jsi builder testů v booking-qa-suite. Codex dávky TK-02 rozpracoval a zastavil se na pomocných souborech, které mu zadání nedovolilo měnit. Ty je smíš změnit podle pravidel níže.

## Než začneš

1. Přečti `CLAUDE.md`, `docs/agents/builder.md` (platí pro tebe, i když je v nadpisu Codex) a `docs/agents/pipeline.md` (postup A až E).
2. Přečti `docs/agents/out/TK-02-builder.md`, `docs/reviews/TK-02-ochrana-formularu-tests.md` a `docs/reviews/TK-02-opravneni-spravy-tests.md`: co Codex udělal, co padá a proč.
3. **Ověřovací krok, nejdřív:** spusť `npm test -- --tag @TC-02-81`. Když test nedoběhne kvůli prostředí (databáze, přihlášení PostgreSQL, sandbox; exit 3 = BLOKOVÁNO), zapiš `BLOKOVÁNO: <důvod a výpis>` do `docs/agents/out/pipeline-summary.md` a skonči. Nic jiného nezkoušej.

## Co smíš měnit

- `support/tk02-perm-env.ts`, `support/tk02-http.ts` a všechny `support/tk02-*`, `pages/tk02-*`, `tests/tk-02/*`: používají je jen testy TK-02, smíš je opravit.
- `support/us18-audit.ts` **neměň**: používá ho US-18, která je uzavřená, a změna by ji znovu otevřela. Co TK-02 z něj potřebuje jinak, napiš do nového souboru `support/tk02-audit.ts` a importuj odtud.
- Jiné soubory v `support/`, `pages/`, `data/` ani soudce (`scripts/`, `.claude/`, `.codex/`, `playwright.config.ts`, `package*.json`, test casy) neměň. Git commit soudce stejně odmítne.

## Postup

1. Oprav pomocné soubory tak, aby testy dělaly, co říká test case (vložení cookie, čtení chybového rámce a RSC odpovědi, SQL NULL). Očekávané výsledky ber z test casu a akceptačního kritéria, ne z toho, co aplikace vrací.
2. Pak postup A až E z `pipeline.md` pro `TK-02-opravneni-spravy` a `TK-02-ochrana-formularu` (tag `@TK-02`): `npx tsc --noEmit -p .`, tři běhy, třídění pádů (chyba testu opravit, chyba aplikace = report `docs/bugs/BUG-nnn-…md` podle `docs/bugs/README.md`, test neměnit), zápis `docs/reviews/<název>-tests.md` s otiskem z `check:done`, commit po dávce.
3. **Review (krok B) nedělej**: testy po tobě zkontroluje nová session Gemini (krok 2 v `docs/agents/gemini-final.md`). Do `docs/reviews/<název>-tests.md` napiš „review: čeká (krok 2 v docs/agents/gemini-final.md)“.
4. Po třech neúspěšných pokusech opravit stejný test ho nech být, zapiš, co víš, a pokračuj.
5. `git push`, `git reset`, `git rebase`, `--amend`, `--no-verify` nikdy.

## Konec

Doplň do `docs/agents/out/pipeline-summary.md` řádky obou dávek TK-02 s „(Gemini)“: výsledky tří běhů (cesty `reports/runs/…`), nové reporty chyb, co zůstalo otevřené. Na konci napiš „Hotovo, souhrn v docs/agents/out/pipeline-summary.md“.
