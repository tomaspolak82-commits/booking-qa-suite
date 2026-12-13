# Review dávky US-10-smazani-rezervace

Zkontrolované test casy: `docs/test-cases/US-10-smazani-rezervace.md` (TC-10-21 až TC-10-31, TC-10-34) proti `docs/user-stories/US-10-potvrzeni-zruseni-smazani.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| 1 | Text stavu `'zrušená'` je zapsán přímo v testu místo konstanty z `data/` | nízká | `tests/us-10/us10-delete-audit-log.spec.ts:37` | `await expect(detail.status).toHaveText('zrušená');` | Použít konstantu `overviewTexts.status.cancelled` z `data/overview.ts` (nebo `us10Texts.status.cancelled` z `data/us10-confirm.ts`) |

## Test casy bez výhrad

- **TC-10-21** (`@TC-10-21`, `tests/us-10/us10-delete-confirm-and-audit.spec.ts:21-91`)
- **TC-10-22** (`@TC-10-22`, `tests/us-10/us10-delete-confirm-and-audit.spec.ts:96-171`)
- **TC-10-23** (`@TC-10-23`, `tests/us-10/us10-delete-confirm-and-audit.spec.ts:176-217`)
- **TC-10-24** (`@TC-10-24`, `tests/us-10/us10-delete-forged-requests.spec.ts:17-85`)
- **TC-10-25** (`@TC-10-25`, `tests/us-10/us10-delete-audit-failure.spec.ts:17-76`)
- **TC-10-26** (`@TC-10-26`, `tests/us-10/us10-delete-stale-confirmation.spec.ts:14-73`)
- **TC-10-27** (`@TC-10-27`, `tests/us-10/us10-delete-forged-requests.spec.ts:90-144`)
- **TC-10-28** (`@TC-10-28`, `tests/us-10/us10-delete-stale-confirmation.spec.ts:80-156`)
- **TC-10-30** (`@TC-10-30`, `tests/us-10/us10-delete-resubmit.spec.ts:21-77`)
- **TC-10-31** (`@TC-10-31`, `tests/us-10/us10-delete-resubmit.spec.ts:82-160`)
- **TC-10-34** (`@TC-10-34`, `tests/us-10/us10-delete-resubmit.spec.ts:165-235`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
