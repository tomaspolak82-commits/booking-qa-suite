# Schválení test casů: US-06-limit-na-telefon

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12. Soubor dřív schválil Tomáš; toto schválení platí pro verzi po doplnění mezer.

## Posouzení

- **Změna:** text sjednocený s kódem a s tím, co testy už dělají (mezery z prvních běhů a review dávky, `docs/decisions.md`, oddíl „Review dávek US-02 až 05…“):
  - TC-06-18 krok 2 a Důkaz: druhý ruční zápis na týž telefon nejdřív vrátí výběr klienta (`needs_client`, stav `confirm`); majitelka zvolí „Nový klient“ a odešle znovu (`api.ts:462-466`, `admin-actions.ts:223-226`), střední
  - TC-06-10 krok 3: novou nabídku smí test otevřít adresou `/?misto=studio&sluzba=…&den=…`, aby se devět odeslání vešlo do limitu testu, nízká
- **Druhý názor (kritik Sonnet):** TC-06-18 přesně odpovídá `owner-bookings.spec.ts:177-190`; nález 2 (citace jen typu a komentáře) opraven na `booking-section.tsx:22-29`. Vědomě neřešeno: krok 5 TC-06-10 neříká, že i kontrolní odeslání jde odkazem; „otevře novou nabídku“ tomu neodporuje.
- **Verdikt:** pokrytí AK se nemění; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/tc-gaps-2026-12-12/critic-sonnet.md
Schváleno: 5d791beb402fd126879562d4e344948d9d20b9cefbd3316fceab69cdca5e3132
