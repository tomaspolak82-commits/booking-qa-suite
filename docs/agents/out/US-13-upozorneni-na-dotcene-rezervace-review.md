# Review dávky US-13-upozorneni-na-dotcene-rezervace

Zkontrolované test casy: `docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md` (TC-13-21 až TC-13-31, TC-13-33, TC-13-34) proti `docs/user-stories/US-13-blokovani-hodin-a-dnu.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| — | Žádné nálezy | — | — | Všech 13 test casů (včetně 4 variant TC-13-24) splňuje všech 6 bodů kontroly. | — |

## Test casy bez výhrad

- **TC-13-21** (`@TC-13-21`, `tests/us-13/us13-notice-over-bookings.spec.ts:13-64`)
- **TC-13-22** (`@TC-13-22`, `tests/us-13/us13-notice-confirmation-code.spec.ts:13-102`)
- **TC-13-23** (`@TC-13-23`, `tests/us-13/us13-notice-changed-before-confirm.spec.ts:14-71`)
- **TC-13-24** (`@TC-13-24`, `tests/us-13/us13-notice-changed-before-confirm.spec.ts:75-206`)
- **TC-13-25** (`@TC-13-25`, `tests/us-13/us13-notice-which-bookings.spec.ts:13-69`)
- **TC-13-26** (`@TC-13-26`, `tests/us-13/us13-notice-which-bookings.spec.ts:73-135`)
- **TC-13-27** (`@TC-13-27`, `tests/us-13/us13-notice-which-bookings.spec.ts:139-188`)
- **TC-13-28** (`@TC-13-28`, `tests/us-13/us13-notice-changed-before-confirm.spec.ts:210-266`)
- **TC-13-29** (`@TC-13-29`, `tests/us-13/us13-notice-changed-before-confirm.spec.ts:270-333`)
- **TC-13-30** (`@TC-13-30`, `tests/us-13/us13-notice-over-bookings.spec.ts:68-107`)
- **TC-13-31** (`@TC-13-31`, `tests/us-13/us13-notice-over-bookings.spec.ts:111-153`)
- **TC-13-33** (`@TC-13-33`, `tests/us-13/us13-notice-over-bookings.spec.ts:157-206`)
- **TC-13-34** (`@TC-13-34`, `tests/us-13/us13-notice-changed-before-confirm.spec.ts:337-395`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
