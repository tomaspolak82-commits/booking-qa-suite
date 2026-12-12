# Schválení test casů: US-05-odolnost-odeslani

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12. Soubor dřív schválil Tomáš; toto schválení platí pro verzi po doplnění mezer.

## Posouzení

- **Změna:** TC-05-37 a TC-05-44 už neodkazují na odstraněné mutanty (nález 5 review `docs/reviews/US-05-odolnost-odeslani-tests.md`, 2026-12-12). TC-05-37 nově zdůvodňuje, proč test dokládá výsledek opakovaného odeslání a ne sílu zámku (`form_token` je v databázi `unique`, chybějící zámek při překryvu skončí chybou a test spadne); měření patří do booking-qa-evaluator. TC-05-44 zdůvodňuje riziko kódem (`api.ts:175-176`).
- **Druhý názor (kritik Sonnet):** citace správné, nová věta odpovídá kódu i testu (`booking-repeated-submission.spec.ts:189-200`); nález 4 (odkaz na booking-qa-evaluator bez místa k dohledání) opraven odkazem na oddíl v `docs/decisions.md`.
- **Verdikt:** kroky, očekávání a důkazy se nemění, testy už tak pracují; `check:tc` formát bez výhrad. Otázka Q1 je zodpovězená (Tomáš 2026-12-11).

Druhý názor: docs/reviews/tc-gaps-2026-12-12/critic-sonnet.md
Schváleno: f5873af5b34793d7db5a2b08c3f308362422a9984b85c3d584d716a387bb1c99
