# Schválení test casů: US-17-poznamky-a-smazani-klienta

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - vysoká: čekání na odpověď serverové akce (TC-17-53, 54, 61, 62, 69)
  - TC-17-61 a 62 ověřují novou otázku s jiným otiskem; TC-17-55 jednoznačně
  - doslovné hlášky v TC-17-54, 63 až 69; data ručního zápisu v TC-17-67; lidský jazyk v těle
- **Poznámky:**
  - neověřeno před stavbou: přihlášení pod rolí `massage_runtime` (TC-17-63, 64), jinak BLOKOVÁNO
  - nález v aplikaci (nízká až střední, AK24): po vítězném smazání ukáže přidání poznámky „Vyberte prosím klienta z nabídky.“
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-us16-us17-us18.md
Schváleno: a0832260ae5cf15da616916915df46abd9b4f00283916d9760ba9f0fa29787cd
