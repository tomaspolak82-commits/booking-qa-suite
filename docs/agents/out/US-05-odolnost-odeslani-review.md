# Review dávky US-05-odolnost-odeslani

Zkontrolované test casy: `docs/test-cases/US-05-odolnost-odeslani.md` (TC-05-28 až TC-05-44) proti `docs/user-stories/US-05-odeslani-rezervace.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| — | Žádné nálezy | — | — | Všech 16 E2E/API test casů splňuje všech 6 bodů kontroly; `TC-05-33` má vrstvu `kód` a odpovídá implementaci v `app_src/`. | — |

## Test casy s vrstvou „kód“ (bez Playwright testu)

- **TC-05-33** (`US-05/AK16`): Výpadek databáze před potvrzením uložení vede k hlášce s telefonem a rezervace se neuloží (`app_src/src/modules/bookings/api.ts:163-212`, `app_src/src/app/actions.ts:63-66`, `app_src/src/app/booking-section.tsx:32`, `app_src/src/app/booking-form.tsx:17,63`).

## Test casy bez výhrad

- **TC-05-28** (`@TC-05-28`, `tests/us-05/booking-submission-resilience.spec.ts:13-40`)
- **TC-05-29** (`@TC-05-29`, `tests/us-05/booking-submission-resilience.spec.ts:45-74`)
- **TC-05-30** (`@TC-05-30`, `tests/us-05/booking-submission-resilience.spec.ts:79-117`)
- **TC-05-31** (`@TC-05-31`, `tests/us-05/booking-submission-resilience.spec.ts:122-158`)
- **TC-05-32** (`@TC-05-32`, `tests/us-05/booking-audit-failure.spec.ts:14-69`)
- **TC-05-34** (`@TC-05-34`, `tests/us-05/booking-repeated-submission.spec.ts:39-93`)
- **TC-05-35** (`@TC-05-35`, `tests/us-05/booking-repeated-submission.spec.ts:99-151`)
- **TC-05-36** (`@TC-05-36`, `tests/us-05/booking-submission-resilience.spec.ts:162-205`)
- **TC-05-37** (`@TC-05-37`, `tests/us-05/booking-repeated-submission.spec.ts:156-213`)
- **TC-05-38** (`@TC-05-38`, `tests/us-05/booking-repeated-submission.spec.ts:219-267`)
- **TC-05-39** (`@TC-05-39`, `tests/us-05/booking-repeated-submission.spec.ts:273-327`)
- **TC-05-40** (`@TC-05-40`, `tests/us-05/booking-without-javascript.spec.ts:15-68`)
- **TC-05-41** (`@TC-05-41`, `tests/us-07/no-cancel-controls.spec.ts:16-40`)
- **TC-05-42** (`@TC-05-42`, `tests/us-07/no-cancel-controls.spec.ts:46-79`)
- **TC-05-43** (`@TC-05-43`, `tests/us-05/booking-without-javascript.spec.ts:73-115`)
- **TC-05-44** (`@TC-05-44`, `tests/us-05/booking-two-forms.spec.ts:16-79`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
