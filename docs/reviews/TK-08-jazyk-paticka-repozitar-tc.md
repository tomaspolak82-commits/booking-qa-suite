# Schválení test casů: TK-08-jazyk-paticka-repozitar

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - TC-08-74 hledá barvy zapsané přímo jen mimo blok `@theme` (`globals.css:8-29`)
  - TC-08-72 s přesnými vzory názvů a kontrolou `.env.example` Tomášem
  - platné jméno v TC-08-69, „Načítám…“ podle `cs.ts:7`
- **Poznámky:**
  - otázka Q1 (AK7 hlídá jen barvy) rozhodnutá Claudem podle dokumentace Tailwindu; Tomáš ji může v bráně odmítnout
  - AK5 potřebuje binárku gitleaks (úprava soudců)
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-tk07-tk08.md
Schváleno: 50e4ed564be35fe36f495eb00ebb2b44585a1225ca20e4004c3a3164551f513e
