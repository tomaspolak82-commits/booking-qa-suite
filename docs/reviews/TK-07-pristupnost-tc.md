# Schválení test casů: TK-07-pristupnost

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - vysoká: čekání na odpověď serverové akce (TC-07-64, 65, 80)
  - TC-07-68 podle skutečného pořadí Tab a bez předvybraného místa (`booking-section.tsx:61`)
  - chybný telefon se odesílá s časem a jménem (čas je `required`); 1280 px bez posuvníku jen do záznamu (AK13 ho nežádá)
- **Poznámky:**
  - AK8, AK9 potřebují knihovnu `@axe-core/playwright` (úprava soudců, rozhodne Tomáš)
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-tk07-tk08.md
Schváleno: 95466d36f10ff7dd587c75f3d20319dbb083ecbbf9cb83906fe2c1c4131d891a
