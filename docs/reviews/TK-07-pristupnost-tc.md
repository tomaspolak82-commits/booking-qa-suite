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

## Úprava po doplňku soudců běhu (2026-12-12)

- **Změna:** sada má `@axe-core/playwright` (commit 157c621), poznámka „AK8, AK9 potřebují knihovnu“ výše tím padá. TC-07-61 až 65 chtějí plnou kontrolu axe-core se štítky `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` a prázdné `violations` místo pěti náhradních kontrol; AK8 a AK9 jsou tím pokryté celé. Oddíl Pro automatizaci: knihovna, co je porušení (nic se nevypíná, „incomplete“ není porušení, chyba `analyze()` je pád), výpis porušení.
- **Druhý názor (kritik Sonnet):** štítky jsou pro WCAG 2.0 až 2.2 A a AA úplné (ověřeno v dokumentaci axe-core), stránky TC-07-63 odpovídají všem stránkám aplikace. Vědomě neřešeno: věta o „incomplete“ je ve dvou odstavcích.
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/tc-judges-addon-2026-12-12/critic-sonnet.md
Schváleno: 1f9f916431c6761d6cfd1813ee073b899f6fd4ab4ea6b9806a02c74c1d330113
