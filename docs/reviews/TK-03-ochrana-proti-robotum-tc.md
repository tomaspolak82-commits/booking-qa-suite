# Schválení test casů: TK-03-ochrana-proti-robotum

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - vysoká: TC-03-73 by padal na fotkách stránky (`page.tsx:15`, `booking-section.tsx:39`); kontrola jen uvnitř formuláře a nově i po kliknutí na odeslání
  - Důkaz TC-03-69 jednoznačně, hláška limitu v TC-03-68
- **Poznámky:**
  - přesná hranice 10:00 a 60:00 se vědomě nezkouší (AK ani spec ji neurčují)
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-tk03-tk05-tk06.md
Schváleno: ad5b931043bb8a8eff789f90cad7433e573cdf8e4460e7755b502ca8b56ed2dd
