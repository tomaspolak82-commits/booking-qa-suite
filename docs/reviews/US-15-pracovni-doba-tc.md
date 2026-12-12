# Schválení test casů: US-15-pracovni-doba

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Druhý názor (Gemini 4 Neon):** nálezy ověřené v kódu a zapracované (c46480c); co neplatilo nebo bylo rozhodnuté dřív, je v `docs/decisions.md`, oddíl „Druhý názor Gemini 4 Neon na test casy v jednoduchém stylu“.
- **Posouzení před schválením** (subagent podle jednotného seznamu, nálezy ověřil Claude; `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“). Opraveno (8242085, 2d87455):
  - vysoká: uložení rozvrhu bere rezervace z celé databáze (`bookings/api.ts:561`), TC-15-02, 03, 04, 07 proto bez takových rezervací, jinak BLOKOVÁNO
  - doslovné hlášky u neplatných dnů a `INVALID_INPUT` (`cs.ts:267-271, 378`)
  - odkaz `schedule-form.tsx:51, 61`
- **Poznámky:**
  - TC-15-01 dokládá AK1 jen nepřímo (čerstvá databáze potřebuje soudce, zapsáno v `docs/decisions.md`)
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; odložená AK mají důvod; `check:tc` formát bez výhrad.

## Úprava po doplňku soudců běhu (2026-12-12)

- **Změna:** příprava databáze ukládá kopii nastavení čerstvé databáze (commit 1712176), poznámka „TC-15-01 dokládá AK1 jen nepřímo“ výše tím padá. TC-15-01 čte kopii `qa.fresh_weekly_schedule` a `qa.fresh_booking_rules` (AK1 přímo), pak aktuální nastavení a stránku; chybějící kopie je `BLOKOVÁNO`.
- **Druhý názor (kritik Sonnet):** nález 1 (rozpor „před spuštěním“ a „po spuštění“) opraven na „kopie čerstvé databáze“ s poznámkou, že aplikace při startu do nastavení nic nezapisuje.
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/tc-judges-addon-2026-12-12/critic-sonnet.md
Schváleno: 663eaa2efba6b98ca96b2c4851ccef2db62f009316e2392bb8a435215a2f726d
