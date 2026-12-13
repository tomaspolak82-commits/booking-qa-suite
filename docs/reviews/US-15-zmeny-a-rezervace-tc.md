# Schválení test casů: US-15-zmeny-a-rezervace

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - doslovné hlášky `TOO_FAR_AHEAD` a `PHONE_LIMIT` (TC-15-75, 76, 79; `cs.ts:434, 442`)
  - TC-15-79 už nežádá „žádné upozornění“, které AK25 nepředepisuje
  - časy ve tvaru 09:15, hodiny serveru v TC-15-75, nejnovější záznam auditu v TC-15-78
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.
- **Úprava 2026-12-12 večer:** TC-15-82 R2 přesunuta na 16:30–17:00; původní data (R1 15:30–16:30, R2 16:00–17:00) by porušila omezení `bookings_no_overlap` (zjištěno prvním během). Mezní případ „rezervace začíná přesně v novém konci“ tím z TC-15-82 vypadl, vědomě neřešeno.

Druhý názor: docs/reviews/gemini-tc-simple-2026-12-12/answer-gemini-us01-us14-us15.md
Schváleno: 9e21fdbbc626d33a1282645cbbfd988e7b95b16a571f4724c91642b84a082b14
