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

## Úprava po doplňku soudců běhu (2026-12-12)

- **Změna:** sada má druhý server v pásmu New York (commit 9b0e9d2), poznámka „AK8 potřebuje druhý server“ výše tím padá. TC-05-71 už není ruční: E2E přes druhý server (`newYorkBaseURL`, `newYorkServerClockUrl`), důkaz pásma serveru z `GET /clock` (`timeZone`), den Z a hodiny jako v TC-05-70, jen na druhém serveru. Opravené zastaralé citace `playwright.config.ts` u TC-05-70 (nález kritika 3).
- **Druhý názor (kritik Sonnet):** citace a tvrzení o druhém serveru sedí, kontrola původu požadavků druhý server pustí.
- **Poznámka pro Tomáše:** story TK-05/AK8 má štítek vrstvy „E2E, ruční“; test case je teď „E2E, databáze“. Story mění jen Tomáš.
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/tc-judges-addon-2026-12-12/critic-sonnet.md
Schváleno: 002e2daec3c5b451dafe72129653e1beb1109b7e9556962d388fefc2bfebaddc
