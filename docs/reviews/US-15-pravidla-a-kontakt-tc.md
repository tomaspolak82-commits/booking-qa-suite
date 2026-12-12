# Schválení test casů: US-15-pravidla-a-kontakt

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - vysoká: `support/settings.ts` musí vracet i `maxBookingsPerPhone`, do té doby TC-15-54 až 56 BLOKOVÁNO
  - doslovná hláška `INVALID_INPUT` v TC-15-42 až 60
  - výchozí pravidla v předpokladech TC-15-57 a 59, věta uzávěrky v TC-15-61, technika z těla TC-15-50 do Pro automatizaci
- **Poznámky:**
  - nález v aplikaci (nízká): neplatný kontaktní telefon ukáže hlášku o „povoleném rozsahu“
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-us01-us14-us15.md
Schváleno: db70b236b37c7e8d3cd0e1388cdd12cca2ccace04d0ab4b155758a6f84e84487
