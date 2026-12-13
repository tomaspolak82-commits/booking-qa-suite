# Zadání pro Gemini: převzetí pipeline po Codexu

Codex došel limit uprostřed `docs/agents/pipeline.md`. Převezmi jeho roli buildera a pokračuj tam, kde skončil.

## Než začneš

1. Přečti `CLAUDE.md`, `docs/agents/builder.md` (platí pro tebe, i když je v nadpisu Codex) a `docs/agents/pipeline.md`. Postup A až E a rozšíření pravidel z `pipeline.md` platí beze změny.
2. Zjisti, kde Codex skončil:
   - `docs/agents/out/pipeline-summary.md`: které dávky jsou DONE, BLOKOVÁNO nebo čekají na schválení BUG;
   - `git log --oneline 93b05b3..HEAD`: které dávky mají commit „Close batch …“;
   - `git status`: necommitnuté změny v `tests/`, `pages/`, `support/`, `data/` patří rozpracované dávce Codexu. Nemaž je ani nevracej. Zjisti, ke které dávce patří (tagy `@TC-…`), a pokračuj s ní od kroku A (překlad, tři běhy).
3. Pokračuj první dávkou ze seznamu v `pipeline.md`, která nemá commit ani řádek DONE v souhrnu.

## Rozdíly proti Codexu

- **Review:** soubory `docs/agents/out/<název>-review.md` už existují, psal je Gemini před úpravami buildera. Použij je v kroku B. Do `docs/reviews/<název>-tests.md` napiš „review: Gemini (stejný model jako builder, menší nezávislost)“.
- **Nové testy TC-02-92 až 95, 98, 99:** review k nim neexistuje. Krok B pro ně nedělej; v souhrnu je zapiš jako „čeká na nezávislé review (Codex po obnovení limitu)“. Dávku TK-02-ochrana-formularu necommituj jako uzavřenou, commitni ji se zprávou `TK-02-ochrana-formularu: add TC-02-92..99, awaiting independent review`.
- **Padající testy:** každý pád z posledních tří běhů roztřiď (chyba testu / aplikace / prostředí) podle `builder.md`. Chyba aplikace = report `docs/bugs/BUG-nnn-…md` přesně podle `docs/bugs/README.md`, test neměň.

## Souhrn

Doplňuj `docs/agents/out/pipeline-summary.md`; u řádků, které jsi zpracoval ty, uveď „(Gemini)“. Na konci napiš „Hotovo, souhrn v docs/agents/out/pipeline-summary.md“.
