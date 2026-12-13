# Review dávky US-11-hromadne-zruseni

Zkontrolované test casy: `docs/test-cases/US-11-hromadne-zruseni.md` (TC-11-01 až TC-11-17) proti `docs/user-stories/US-11-hromadne-zruseni-a-smazani-dnu.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| — | Žádné nálezy | — | — | Všech 17 test casů splňuje všech 6 bodů kontroly. | — |

## Test casy bez výhrad

- **TC-11-01** (`@TC-11-01`, `tests/us-11/us11-cancel-list.spec.ts:11-49`)
- **TC-11-02** (`@TC-11-02`, `tests/us-11/us11-cancel-requests.spec.ts:10-49`)
- **TC-11-03** (`@TC-11-03`, `tests/us-11/us11-cancel-list.spec.ts:53-84`)
- **TC-11-04** (`@TC-11-04`, `tests/us-11/us11-cancel-list.spec.ts:88-116`)
- **TC-11-05** (`@TC-11-05`, `tests/us-11/us11-cancel-list.spec.ts:120-148`)
- **TC-11-06** (`@TC-11-06`, `tests/us-11/us11-cancel-list.spec.ts:152-219`)
- **TC-11-07** (`@TC-11-07`, `tests/us-11/us11-cancel-requests.spec.ts:53-99`)
- **TC-11-08** (`@TC-11-08`, `tests/us-11/us11-cancel-confirm.spec.ts:11-60`)
- **TC-11-09** (`@TC-11-09`, `tests/us-11/us11-cancel-rollback.spec.ts:11-52`)
- **TC-11-10** (`@TC-11-10`, `tests/us-11/us11-cancel-rollback.spec.ts:56-138`)
- **TC-11-11** (`@TC-11-11`, `tests/us-11/us11-cancel-stale.spec.ts:13-53`)
- **TC-11-12** (`@TC-11-12`, `tests/us-11/us11-cancel-stale.spec.ts:57-206`)
- **TC-11-13** (`@TC-11-13`, `tests/us-11/us11-cancel-confirm.spec.ts:64-100`)
- **TC-11-14** (`@TC-11-14`, `tests/us-11/us11-cancel-confirm.spec.ts:104-138`)
- **TC-11-15** (`@TC-11-15`, `tests/us-11/us11-cancel-confirm.spec.ts:142-204`)
- **TC-11-16** (`@TC-11-16`, `tests/us-11/us11-cancel-stale.spec.ts:210-245`)
- **TC-11-17** (`@TC-11-17`, `tests/us-11/us11-cancel-stale.spec.ts:249-289`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
