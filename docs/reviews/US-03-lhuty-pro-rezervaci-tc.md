# Schválení test casů: US-03-lhuty-pro-rezervaci

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12. Soubor dřív schválil Tomáš; toto schválení platí pro verzi po doplnění mezer.

## Posouzení

- **Změna:** Společné zásady, bod „Dny“: `BLOKOVÁNO` jen tehdy, když prostředí nemá časová data zóny `Europe/Prague`; když data jsou a výpočet dá jiný den nebo posun, je to chyba pomocníka a test spadne. Sjednocuje text s rozhodnutím z review US-04 (729ed83) a se `support/clock-days.ts` (nález 1 review `docs/reviews/US-03-lhuty-pro-rezervaci-tests.md`, 2026-12-12).
- **Druhý názor (kritik Sonnet):** úprava v pořádku, odpovídá `support/clock-days.ts:4, 30, 46, 62`; jinde v souboru nic neodporuje.
- **Verdikt:** test casy a jejich pokrytí AK se nemění, testy už tak pracují; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/tc-gaps-2026-12-12/critic-sonnet.md
Schváleno: 8533097d5627a0edeb06e84acfa349a4c31ae86f7081ff067169b31c1e862773
