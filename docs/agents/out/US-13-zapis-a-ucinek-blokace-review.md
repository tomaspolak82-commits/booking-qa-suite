# Review dávky US-13-zapis-a-ucinek-blokace

Zkontrolované test casy: `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-01 až TC-13-20, TC-13-32) proti `docs/user-stories/US-13-blokovani-hodin-a-dnu.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| — | Žádné nálezy | — | — | Všech 21 test casů splňuje všech 6 bodů kontroly. | — |

## Test casy bez výhrad

- **TC-13-01** (`@TC-13-01`, `tests/us-13/us13-offer-effect.spec.ts:24-55`)
- **TC-13-02** (`@TC-13-02`, `tests/us-13/us13-submission.spec.ts:17-90`)
- **TC-13-03** (`@TC-13-03`, `tests/us-13/us13-offer-effect.spec.ts:60-84`)
- **TC-13-04** (`@TC-13-04`, `tests/us-13/us13-input-checks.spec.ts:17-49`)
- **TC-13-05** (`@TC-13-05`, `tests/us-13/us13-input-checks.spec.ts:54-101`)
- **TC-13-06** (`@TC-13-06`, `tests/us-13/us13-offer-effect.spec.ts:89-120`)
- **TC-13-07** (`@TC-13-07`, `tests/us-13/us13-offer-effect.spec.ts:125-153`)
- **TC-13-08** (`@TC-13-08`, `tests/us-13/us13-offer-effect.spec.ts:158-185`)
- **TC-13-09** (`@TC-13-09`, `tests/us-13/us13-submission.spec.ts:95-130`)
- **TC-13-10** (`@TC-13-10`, `tests/us-13/us13-remove-audit-overlap.spec.ts:16-63`)
- **TC-13-11** (`@TC-13-11`, `tests/us-13/us13-offer-effect.spec.ts:190-226`)
- **TC-13-12** (`@TC-13-12`, `tests/us-13/us13-offer-effect.spec.ts:231-261`)
- **TC-13-13** (`@TC-13-13`, `tests/us-13/us13-remove-audit-overlap.spec.ts:68-124`)
- **TC-13-14** (`@TC-13-14`, `tests/us-13/us13-input-checks.spec.ts:106-136`)
- **TC-13-15** (`@TC-13-15`, `tests/us-13/us13-remove-audit-overlap.spec.ts:129-155`)
- **TC-13-16** (`@TC-13-16`, `tests/us-13/us13-remove-audit-overlap.spec.ts:160-194`)
- **TC-13-17** (`@TC-13-17`, `tests/us-13/us13-remove-audit-overlap.spec.ts:199-235`)
- **TC-13-18** (`@TC-13-18`, `tests/us-13/us13-input-checks.spec.ts:141-187`)
- **TC-13-19** (`@TC-13-19`, `tests/us-13/us13-input-checks.spec.ts:192-232`)
- **TC-13-20** (`@TC-13-20`, `tests/us-13/us13-input-checks.spec.ts:237-276`)
- **TC-13-32** (`@TC-13-32`, `tests/us-13/us13-submission.spec.ts:135-173`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
