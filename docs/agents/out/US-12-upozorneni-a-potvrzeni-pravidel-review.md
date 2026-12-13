# Review dávky US-12-upozorneni-a-potvrzeni-pravidel

Zkontrolované test casy: `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md` (TC-12-41 až TC-12-62) proti `docs/user-stories/US-12-rucni-zapis-a-uprava.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| — | Žádné nálezy | — | — | Všech 22 test casů splňuje všech 6 bodů kontroly. | — |

## Test casy bez výhrad

- **TC-12-41** (`@TC-12-41`, `tests/us-12/us12-warn-rules.spec.ts:19-88`)
- **TC-12-42** (`@TC-12-42`, `tests/us-12/us12-warn-rules.spec.ts:92-130`)
- **TC-12-43** (`@TC-12-43`, `tests/us-12/us12-warn-rules.spec.ts:134-193`)
- **TC-12-44** (`@TC-12-44`, `tests/us-12/us12-warn-rules.spec.ts:197-247`)
- **TC-12-45** (`@TC-12-45`, `tests/us-12/us12-warn-rules.spec.ts:251-289`)
- **TC-12-46** (`@TC-12-46`, `tests/us-12/us12-warn-rules-hours-pause.spec.ts:30-90`)
- **TC-12-47** (`@TC-12-47`, `tests/us-12/us12-warn-rules-hours-pause.spec.ts:94-178`)
- **TC-12-48** (`@TC-12-48`, `tests/us-12/us12-warn-rules-hours-pause.spec.ts:182-224`)
- **TC-12-49** (`@TC-12-49`, `tests/us-12/us12-warn-overlap-write.spec.ts:31-73`)
- **TC-12-50** (`@TC-12-50`, `tests/us-12/us12-warn-overlap-write.spec.ts:77-133`)
- **TC-12-51** (`@TC-12-51`, `tests/us-12/us12-warn-overlap-edit.spec.ts:16-61`)
- **TC-12-52** (`@TC-12-52`, `tests/us-12/us12-warn-overlap-write.spec.ts:137-174`)
- **TC-12-53** (`@TC-12-53`, `tests/us-12/us12-warn-overlap-write.spec.ts:178-227`)
- **TC-12-54** (`@TC-12-54`, `tests/us-12/us12-warn-overlap-edit.spec.ts:65-115`)
- **TC-12-55** (`@TC-12-55`, `tests/us-12/us12-warn-changed-values.spec.ts:16-87`)
- **TC-12-56** (`@TC-12-56`, `tests/us-12/us12-warn-changed-values.spec.ts:91-200`)
- **TC-12-57** (`@TC-12-57`, `tests/us-12/us12-warn-clock-change.spec.ts:22-123`)
- **TC-12-58** (`@TC-12-58`, `tests/us-12/us12-warn-clock-change.spec.ts:127-220`)
- **TC-12-59** (`@TC-12-59`, `tests/us-12/us12-warn-rules-hours-pause.spec.ts:228-277`)
- **TC-12-60** (`@TC-12-60`, `tests/us-12/us12-warn-changed-values-edit.spec.ts:14-91`)
- **TC-12-61** (`@TC-12-61`, `tests/us-12/us12-warn-rules-hours-pause.spec.ts:281-325`)
- **TC-12-62** (`@TC-12-62`, `tests/us-12/us12-warn-clock-change.spec.ts:224-253`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
