# Schválení test casů: TK-06-uloziste-auditu-a-technicky-log

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - TC-06-86 a 87 říkají v textu, že aplikace zapisuje navíc `level` a `dbCode` (známá odchylka)
  - TC-06-87 s kódem `UNEXPECTED` a textem `cs.ts:387`; úklid pravidla selhání i při pádu
  - TC-06-83 a 85 přiznávají, co se ověřuje jen v kódu
- **Poznámky:**
  - AK17, AK22, AK23 potřebují úpravu soudců (druhá databáze, zachytávání `console.error`), rozhodne Tomáš
  - nález v aplikaci (nízká, domněnka): texty akcí auditu hlídá jen typ
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-tk03-tk05-tk06.md
Schváleno: 67be560c8a873985c503c13bbf685811b18a843c0f46312ec6423d381ad5aacf
