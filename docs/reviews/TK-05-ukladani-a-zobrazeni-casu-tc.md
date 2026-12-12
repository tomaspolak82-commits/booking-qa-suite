# Schválení test casů: TK-05-ukladani-a-zobrazeni-casu

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - čas v auditu se čte jen z řádku „začátek“, ne ze sloupce „Kdy“ (`audit-section.tsx:167, 173-178`)
  - TC-05-71 má jednoznačný den Z v zimním období
  - zastaralá poznámka o `testOwner` pryč
- **Poznámky:**
  - AK8 potřebuje druhý server v pásmu New York (úprava soudců, rozhodne Tomáš)
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-tk03-tk05-tk06.md
Schváleno: 1dc0e3725cf3f3e36dae365dbd6822321679e24af15ea41aab366f1f2714090d
