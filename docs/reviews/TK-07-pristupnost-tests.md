# Review testů: TK-07 přístupnost

Kontroloval Codex 2026-12-13 podle `docs/agents/reviewer.md` (čistý kontext, jen čtení) nad HEAD cbcf77d, společně s dávkou `TK-07-responzivita-a-uvodni-stranka`; výstup `docs/agents/out/TK-07-review.md`. Testy před review ještě neběžely. Pozor: review i opravy dělá Codex, nezávislost je proto menší než u reviewera od jiného výrobce.

Žádný nález není vysoký. Podle `critic.md` se z obou dávek opravují nálezy 1, 8 (zde) a 9 (v dávce responzivity); ostatní vědomě neřešeny.

BĚHY_PO_OPRAVĚ (doplní Claude)

Otisk vstupů: (doplní Claude po opravě)

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-07-75 (`tests/tk-07/state-without-colour.spec.ts:21`): `prepareOwnerData` vloží na den D rezervaci 9:00–10:00 (`support/tk07-fixtures.ts:122`) a `writeThreeStates` další nezrušenou na stejný čas (`:137`); omezení `bookings_no_overlap` to zakáže, test spadne na přípravě dat. | střední | opravit: připravit den jen přes `prepareClientDay` a pak `writeThreeStates`; ověření všech tří stavů i úklid zůstanou |
| 2 | TC-07-69 (`pages/tk07-tab-walk.ts:50`) vyřazuje z očekávaného seznamu i pole a tlačítka s `tabindex="-1"`; znepřístupnění klávesnicí projde. | střední | vědomě neřešeno |
| 3 | TC-07-67 (`support/tk07-checks.ts:62`) kontroluje barvu obrysu fokusu, ne to, že se obrys vykresluje, ani úplnost průchodu Tab. | střední | vědomě neřešeno |
| 5 | TC-07-66, 67 (`pages/tk07-look.ts:51`) nepočítají s CSS `opacity` prvku a předků. | střední | vědomě neřešeno |
| 6 | TC-07-72, 73 (`pages/tk07-measure.ts:120`) nekontrolují překrytí řádků uvnitř téhož prvku. | střední | vědomě neřešeno |
| 7 | TC-07-79 (`pages/tk07-measure.ts:147`) kliká na popisek přes `label.click()` v `page.evaluate`, ne skutečným kliknutím. | střední | vědomě neřešeno |
| 8 | TC-07-76 (`tests/tk-07/state-without-colour.spec.ts:45`) pošle špatné heslo, ale nežádá fixturu `testOwner`, takže neúspěšný pokus v `login_attempts` neuklidí; zbylý řádek pak dá `BLOKOVÁNO` v TK-01. | nízká | opravit: vyžádat v testu fixturu `testOwner`, aby její úklid smazal pokus i při pádu |

Kontroly kódu: TC-07-66, 67 (vrstva `E2E, kód`) zdrojová část splněna (deklarované barvy a výpočty), viz `docs/agents/out/TK-07-review.md`. TC-07-74, 78 jsou ruční (bez testu).
