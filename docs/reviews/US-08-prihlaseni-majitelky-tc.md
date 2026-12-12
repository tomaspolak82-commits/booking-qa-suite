# Schválení test casů: US-08-prihlaseni-majitelky

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12. Soubor dřív schválil Tomáš; toto schválení platí pro verzi po doplnění mezer.

## Posouzení

- **Změna:** zásada „Co je správa viditelná“, TC-08-06, TC-08-08 (Předpoklady a krok 2) a TC-08-13: tlačítko „Odhlásit“ a přehled dnů jsou jen v přehledu `/sprava` (`admin-section.tsx:59-61`), podstránky `/sprava/blokace` a `/sprava/klienti` mají jen navigaci „Správa“ (`blocks-section.tsx:17`, `clients-section.tsx:22`); na podstránce správu dokazuje navigace a nepřítomnost formuláře. Specifikace „Odhlásit“ na každé stránce nepředepisuje, rozhoduje kód. Testy už tak ověřují (mezera z review dávky, nízká).
- **Druhý názor (kritik Sonnet):** citace správné, text odpovídá `pages/owner-admin-page.ts:50-52` a `logout.spec.ts:20-22`; nález 1 (Předpoklady TC-08-08 hledaly tlačítko i na `/sprava/klienti`) opraven.
- **Verdikt:** pokrytí AK se nemění; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/tc-gaps-2026-12-12/critic-sonnet.md
Schváleno: 0dd5d918abfb321187753e57fc76679ad8374be52830ba9121e0a4afb079b15b
