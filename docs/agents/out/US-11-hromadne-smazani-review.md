# Review dávky US-11-hromadne-smazani

Zkontrolované test casy: `docs/test-cases/US-11-hromadne-smazani.md` (TC-11-21 až TC-11-50) proti `docs/user-stories/US-11-hromadne-zruseni-a-smazani-dnu.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| 1 | `TC-11-28`: v UI se po kroku 3 ověřuje jen zmizení nadpisu pro 2 nezrušené rezervace, ne absence varování obecně | nízká | `tests/us-11/us11-delete-warning.spec.ts:146` | `await expect(deletePage.keptList(2)).toHaveCount(0);` filtruje podle nadpisu pro přesně 2 rezervace; kdyby UI zobrazilo varování pro 1 rezervaci, lokátor by prošel (odpověď serveru `again.kept` je ale na ř. 143 ověřena na `[]`) | Přidat do `DeleteRangePage` obecný lokátor na varování nebo ověřit nepřítomnost libovolného varování |
| 2 | `TC-11-41`, `TC-11-42`: nezávislý důkaz zásahu pravidla/spouštěče používá `this.db.connect()` místo samostatného spojení pod rolí aplikace | nízká | `support/us11-delete-interference.ts:43,98` | `proveFires` bere spojení z poolu vlastníka DB místo samostatného `pg.Client` pod `massage_runtime` (jako v `support/us11-cancel-data.ts:215,254`) | Použít samostatné spojení pod rolí aplikace (`underRuntimeRole`) vždy s `rollback` |
| 3 | `TC-11-45`: při odpovědi během držení zámku test nekončí hned chybou `aplikace nečeká na zámek zápisů`, ale čeká do vypršení `expect.poll` | nízká | `support/us11-delete-interference.ts:163-167` | `expect.poll(...)` čeká do timeoutu místo okamžitého vyhození chyby při `answered() > 0` podle `US-11-hromadne-smazani.md:533` | Při `answered() > 0` uvnitř `releaseWhenTwoWait` vyhodit ihned chybu `aplikace nečeká na zámek zápisů` |

## Test casy bez výhrad

- **TC-11-21** (`@TC-11-21`, `tests/us-11/us11-delete-choice.spec.ts:11-55`)
- **TC-11-22** (`@TC-11-22`, `tests/us-11/us11-delete-choice.spec.ts:59-90`)
- **TC-11-23** (`@TC-11-23`, `tests/us-11/us11-delete-choice.spec.ts:94-147`)
- **TC-11-24** (`@TC-11-24`, `tests/us-11/us11-delete-choice.spec.ts:151-198`)
- **TC-11-25** (`@TC-11-25`, `tests/us-11/us11-delete-choice.spec.ts:202-243`)
- **TC-11-26** (`@TC-11-26`, `tests/us-11/us11-delete-warning.spec.ts:12-53`)
- **TC-11-27** (`@TC-11-27`, `tests/us-11/us11-delete-warning.spec.ts:57-99`)
- **TC-11-29** (`@TC-11-29`, `tests/us-11/us11-delete-warning.spec.ts:165-193`)
- **TC-11-30** (`@TC-11-30`, `tests/us-11/us11-delete-warning.spec.ts:238-274`)
- **TC-11-31** (`@TC-11-31`, `tests/us-11/us11-delete-confirm.spec.ts:11-74`)
- **TC-11-32** (`@TC-11-32`, `tests/us-11/us11-delete-boundaries.spec.ts:10-53`)
- **TC-11-33** (`@TC-11-33`, `tests/us-11/us11-delete-boundaries.spec.ts:57-94`)
- **TC-11-34** (`@TC-11-34`, `tests/us-11/us11-delete-boundaries.spec.ts:98-139`)
- **TC-11-35** (`@TC-11-35`, `tests/us-11/us11-delete-boundaries.spec.ts:143-186`)
- **TC-11-36** (`@TC-11-36`, `tests/us-11/us11-delete-confirm.spec.ts:78-123`)
- **TC-11-37** (`@TC-11-37`, `tests/us-11/us11-delete-stale.spec.ts:14-61`)
- **TC-11-38** (`@TC-11-38`, `tests/us-11/us11-delete-stale.spec.ts:65-146`)
- **TC-11-39** (`@TC-11-39`, `tests/us-11/us11-delete-stale.spec.ts:150-206`)
- **TC-11-40** (`@TC-11-40`, `tests/us-11/us11-delete-stale.spec.ts:210-262`)
- **TC-11-43** (`@TC-11-43`, `tests/us-11/us11-delete-repeat.spec.ts:12-72`)
- **TC-11-44** (`@TC-11-44`, `tests/us-11/us11-delete-repeat.spec.ts:76-119`)
- **TC-11-46** (`@TC-11-46`, `tests/us-11/us11-delete-choice.spec.ts:247-290`)
- **TC-11-47** (`@TC-11-47`, `tests/us-11/us11-delete-stale.spec.ts:266-311`)
- **TC-11-48** (`@TC-11-48`, `tests/us-11/us11-delete-stale.spec.ts:315-358`)
- **TC-11-49** (`@TC-11-49`, `tests/us-11/us11-delete-stale.spec.ts:362-407`)
- **TC-11-50** (`@TC-11-50`, `tests/us-11/us11-delete-warning.spec.ts:197-234`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
