# Schválení test casů: US-15-pracovni-doba

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - vysoká: uložení rozvrhu bere rezervace z celé databáze (`bookings/api.ts:561`), TC-15-02, 03, 04, 07 proto bez takových rezervací, jinak BLOKOVÁNO
  - doslovné hlášky u neplatných dnů a `INVALID_INPUT` (`cs.ts:267-271, 378`)
  - odkaz `schedule-form.tsx:51, 61`
- **Poznámky:**
  - TC-15-01 dokládá AK1 jen nepřímo (čerstvá databáze potřebuje soudce, zapsáno v `docs/decisions.md`)
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-us01-us14-us15.md
Schváleno: 551e86f16f6ecc0bf6ac3b032d3ea3d83b63857ddb49c2b5c78eaa5cd8e301c2
