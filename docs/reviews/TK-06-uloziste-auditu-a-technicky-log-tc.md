# Schválení test casů: TK-06-uloziste-auditu-a-technicky-log

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - TC-06-86 a 87 říkají v textu, že aplikace zapisuje navíc `level` a `dbCode` (známá odchylka)
  - TC-06-87 s kódem `UNEXPECTED` a textem `cs.ts:387`; úklid pravidla selhání i při pádu
  - TC-06-83 a 85 přiznávají, co se ověřuje jen v kódu
- **Poznámky:**
  - AK17, AK22, AK23 potřebují úpravu soudců (druhá databáze, zachytávání `console.error`), rozhodne Tomáš
  - nález v aplikaci (nízká, domněnka): texty akcí auditu hlídá jen typ
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

## Úprava po doplňku soudců běhu (2026-12-12)

- **Změna:** sada má vedlejší databázi a čtení chybového výstupu serveru (commit 9f03f07), poznámka „AK17, AK22, AK23 potřebují úpravu soudců“ výše tím padá pro AK17 a AK23. TC-06-82: poznámky ke službě `side-db` (`reset` na `0013_phase6-cancel-source-version`, `migrate`, `drop`, úklid, `BLOKOVÁNO` při chybějící službě) a pokyn změřit dobu a prodloužit limit testu (nález kritika 2). TC-06-87: skutečný řádek technického logu za běhu přes `/log` (vrstva API), `lost` ≠ 0 je `BLOKOVÁNO`. TC-06-86 zůstává kontrolou kódu.
- **Druhý názor (kritik Sonnet):** adresy služby, úklid a tvar `/log` sedí. Vědomě neřešeno: formulace „řádky patří tomuto testu“ (ostatní řádky se podle polí neposuzují); nález údržby o výpisu Next.js s `params` zatím bez test casu (otevřený bod pro analytika TK-06 v `docs/decisions.md`).
- **Poznámka pro Tomáše:** story TK-06/AK23 má štítek vrstvy „API, kód“; test case je teď „API“. Story mění jen Tomáš.
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; `check:tc` formát bez výhrad.

- **Změna 2026-12-13 (Claude):** v oddílu „Pro automatizaci“ u TC-06-82 padá požadavek na `test.setTimeout`: kontrola testů sady ho zakazuje a naměřená doba je 0,8 až 1,1 s (`docs/agents/out/TK-06-builder.md`). Kroky, očekávání ani AK se nemění; schváleno znovu s novým otiskem.

Druhý názor: docs/reviews/tc-judges-addon-2026-12-12/critic-sonnet.md
Schváleno: 1650857e31ec60f6af1d045643ac8e36ea2a61a54c32ca0357bc9f1c4313d37f
