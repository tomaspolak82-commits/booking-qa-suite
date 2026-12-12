# Schválení test casů: US-01-vyber-sluzby-a-mista

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - cena podle výpisu aplikace „1000 Kč“ bez mezery v tisících (TC-01-03; `booking-section.tsx:47`, `detail-section.tsx:53`)
  - doslovné hlášky `SERVICE_NOT_FOUND`, `INVALID_LOCATION`, `SLOT_TAKEN` (TC-01-05, 08, 11; `cs.ts:431, 440, 446`)
  - předpoklady TC-01-05 bez rozporu
- **Poznámky:**
  - vědomě neřešeno (nízké): předpoklad služby Z v TC-01-14 je jen v Pro automatizaci, přeskok půlnoci v TC-01-13, znění TC-01-12
  - nález v aplikaci (nízká): u odmítnutí kvůli pauze na přesun hláška říká „si mezitím rezervoval někdo jiný“
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-us01-us14-us15.md
Schváleno: e408dba18447bf8fcb418b8ffc014597a81b05dbc88486a5569fcdc2d950ebd3
