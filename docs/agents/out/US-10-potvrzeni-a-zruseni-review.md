# Review dávky US-10-potvrzeni-a-zruseni

Zkontrolované test casy: `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (TC-10-01 až TC-10-20, TC-10-32, TC-10-33) proti `docs/user-stories/US-10-potvrzeni-zruseni-smazani.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| — | Žádné nálezy | — | — | Všech 22 test casů splňuje všech 6 bodů kontroly. | — |

## Test casy bez výhrad

- **TC-10-01** (`@TC-10-01`, `tests/us-10/us10-confirm-confirm.spec.ts:11-59`)
- **TC-10-02** (`@TC-10-02`, `tests/us-10/us10-confirm-confirm.spec.ts:64-93`)
- **TC-10-03** (`@TC-10-03`, `tests/us-10/us10-confirm-confirm-twice.spec.ts:14-50`)
- **TC-10-04** (`@TC-10-04`, `tests/us-10/us10-confirm-confirm-twice.spec.ts:55-90`)
- **TC-10-05** (`@TC-10-05`, `tests/us-10/us10-confirm-cancel-frees-time.spec.ts:13-57`)
- **TC-10-06** (`@TC-10-06`, `tests/us-10/us10-confirm-cancel-frees-time.spec.ts:62-104`)
- **TC-10-07** (`@TC-10-07`, `tests/us-10/us10-confirm-cancel-reason.spec.ts:13-39`)
- **TC-10-08** (`@TC-10-08`, `tests/us-10/us10-confirm-cancel-reason.spec.ts:44-84`)
- **TC-10-09** (`@TC-10-09`, `tests/us-10/us10-confirm-cancel-saved.spec.ts:11-57`)
- **TC-10-10** (`@TC-10-10`, `tests/us-10/us10-confirm-cancel-saved.spec.ts:62-88`)
- **TC-10-11** (`@TC-10-11`, `tests/us-10/us10-confirm-cancel-saved.spec.ts:92-125`)
- **TC-10-12** (`@TC-10-12`, `tests/us-10/us10-confirm-cancel-saved.spec.ts:130-170`)
- **TC-10-13** (`@TC-10-13`, `tests/us-10/us10-confirm-cancel-audit-failure.spec.ts:13-55`)
- **TC-10-14** (`@TC-10-14`, `tests/us-10/us10-confirm-cancelled-stays.spec.ts:15-48`)
- **TC-10-15** (`@TC-10-15`, `tests/us-10/us10-confirm-cancelled-stays.spec.ts:53-99`)
- **TC-10-16** (`@TC-10-16`, `tests/us-10/us10-confirm-cancelled-stays.spec.ts:103-135`)
- **TC-10-17** (`@TC-10-17`, `tests/us-10/us10-confirm-cancelled-stays.spec.ts:140-179`)
- **TC-10-18** (`@TC-10-18`, `tests/us-10/us10-confirm-operations-at-once.spec.ts:32-162`)
- **TC-10-19** (`@TC-10-19`, `tests/us-10/us10-confirm-operations-at-once.spec.ts:168-244`)
- **TC-10-20** (`@TC-10-20`, `tests/us-10/us10-confirm-cancel-twice.spec.ts:10-47`)
- **TC-10-32** (`@TC-10-32`, `tests/us-10/us10-confirm-cancelled-stays.spec.ts:184-231`)
- **TC-10-33** (`@TC-10-33`, `tests/us-10/us10-confirm-operations-at-once.spec.ts:250-274`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
