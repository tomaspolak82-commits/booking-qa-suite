# Schválení test casů: US-16-prirazeni-rezervace-ke-klientovi

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - předpoklady TC-16-13 bez rozporu
  - TC-16-05 nově ověřuje i výběr klienta a potvrzení v detailu (`detail-forms.tsx:22-49`)
  - TC-16-09 zkouší shodu telefonu v jiném zápisu (`phone.ts:4-7`); doslovné hlášky v TC-16-05, 06, 12; TC-16-15 podle kódu
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-us16-us17-us18.md
Schváleno: 311569c4de624512f55fabc886a8d6be01d07b80e8d2d3ae658c7852e1829b5f
