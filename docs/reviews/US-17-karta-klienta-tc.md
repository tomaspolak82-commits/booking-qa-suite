# Schválení test casů: US-17-karta-klienta

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - vysoká: čekání na odpověď serverové akce před čtením hlášky a databáze (`useActionState`, `card-forms.tsx:18`)
  - TC-17-03 porovnává všechny řádky `clients`
  - doslovné hlášky v TC-17-06, 08, 10, 11; názvy odkazů podle `cs.ts`
- **Poznámky:**
  - otázka Q1 (AK8, adresa jen z mezer) je rozporem kódu a AK: AK zůstává, test spadne a o chybě rozhodne Tomáš při schválení reportu v `docs/bugs/`
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-us16-us17-us18.md
Schváleno: 4dfc30e5fcf3c7ee275b0a6ae8e1040c73c3fd66c3b762e6fedd361451f58b87
