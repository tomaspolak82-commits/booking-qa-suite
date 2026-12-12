# Schválení test casů: US-14-sprava-sluzeb

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - doslovná hláška `INVALID_INPUT` v TC-14-04, 06, 08, 10, 16, 17 (`cs.ts:378`)
  - TC-14-11 ověřuje rezervaci v detailu, ne v týdenním přehledu (`detail-section.tsx:40-46`)
  - odkaz `admin-actions.ts:86`
- **Poznámky:**
  - vědomě neřešeno (nízké): krok 1 TC-14-01 jen jako příprava, znak „−1“ v TC-14-06 (Pro automatizaci uvádí `-1`)
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-us01-us14-us15.md
Schváleno: 7e8f358617a35252b72a599d3d558d902598d46cda5e7001a4f4e4c8a014aa50
