# Schválení test casů: TK-07-responzivita-a-uvodni-stranka

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - TC-07-84 vyrábí záznam auditu odesláním klientem, jméno je v řádku jako odkaz (`bookings/api.ts:203-209`)
  - čekání na odpověď serverové akce; doslovné hlášky v TC-07-85
  - vlastní data v předpokladech, 700 px bez podmínky, fotky v TC-07-96
- **Poznámky:**
  - výběr dne zapsaný do kroků jen u TC-07-88; u TC-07-85, 86 a 95 ho určují předpoklady
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-tk07-tk08.md
Schváleno: 86c24015d76437f59a5ed401c2edbfbc883bf5e934db3078fbc2e4dbee3223d1
