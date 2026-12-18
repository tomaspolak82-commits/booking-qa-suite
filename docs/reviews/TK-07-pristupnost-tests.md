# Review testů: TK-07 přístupnost

Kontroloval Codex 2026-12-13 podle `docs/agents/reviewer.md` (čistý kontext, jen čtení) nad HEAD cbcf77d, společně s dávkou `TK-07-responzivita-a-uvodni-stranka`; výstup `docs/agents/out/TK-07-review.md`. Testy před review ještě neběžely. Pozor: review i opravy dělá Codex, nezávislost je proto menší než u reviewera od jiného výrobce.

Žádný nález není vysoký. Podle `critic.md` se z obou dávek opravují nálezy 1, 8 (zde) a 9 (v dávce responzivity); ostatní vědomě neřešeny.

Opravy a ověření doplnil Codex (builder), 2026-12-13. Před finálními opravami: `reports/runs/2026-12-13T09-44-41-883Z-_TK-07/record.json`, `reports/runs/2026-12-13T09-46-28-397Z-_TK-07/record.json`, `reports/runs/2026-12-13T09-48-18-062Z-_TK-07/record.json` (každý 50/52). Tyto běhy předcházejí doplnění přímých asercí pro lint.

Po všech opravách a čistém `npx tsc --noEmit -p .`: `reports/runs/2026-12-13T09-52-44-429Z-_TK-07/record.json`, `reports/runs/2026-12-13T09-54-28-549Z-_TK-07/record.json`, `reports/runs/2026-12-13T09-56-13-450Z-_TK-07/record.json` (každý 50/52, dva `failed`, žádný timeout či chybějící test). Jediné zbývající pády jsou TC-07-80 na řádcích 151 a 177, reporty BUG-004 a BUG-005 čekají na schválení. Před původními opravami review trojice běhů neexistuje; první diagnostický běh `2026-12-13T09-41-19-906Z-_TK-07` měl 47/52.

Navíc opraveno čekání na dokončení streamované stránky rušení dnů a průchod vnitřními částmi nativního datumového pole klávesou Tab. Přímé aserce v testech nyní splňují lint; podrobné kontroly pomocníků zůstaly zachované.

Otisk vstupů: eae75072f0630995deeb1f4ac663f097a3a779998736b1a1d78a1f3d92724b6d

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-07-75: příprava vkládala dvě překrývající se rezervace. | střední | opraveno: `prepareClientDay` před `writeThreeStates`; všechny tři stavy a úklid zachovány |
| 2 | TC-07-69 (`pages/tk07-tab-walk.ts:50`) vyřazuje z očekávaného seznamu i pole a tlačítka s `tabindex="-1"`; znepřístupnění klávesnicí projde. | střední | vědomě neřešeno |
| 3 | TC-07-67 (`support/tk07-checks.ts:62`) kontroluje barvu obrysu fokusu, ne to, že se obrys vykresluje, ani úplnost průchodu Tab. | střední | vědomě neřešeno |
| 5 | TC-07-66, 67 (`pages/tk07-look.ts:51`) nepočítají s CSS `opacity` prvku a předků. | střední | vědomě neřešeno |
| 6 | TC-07-72, 73 (`pages/tk07-measure.ts:120`) nekontrolují překrytí řádků uvnitř téhož prvku. | střední | vědomě neřešeno |
| 7 | TC-07-79 (`pages/tk07-measure.ts:147`) kliká na popisek přes `label.click()` v `page.evaluate`, ne skutečným kliknutím. | střední | vědomě neřešeno |
| 8 | TC-07-76: neúspěšný přihlašovací pokus neměl zajištěný úklid. | nízká | opraveno: test žádá fixturu `testOwner`, která uklidí pokus i při pádu |
| K2-25 | `TabWalk.markControls()` (`pages/tk07-tab-walk.ts:50`) vyřazoval z očekávaných prvků každý prvek s `tabindex="-1"`, včetně skutečných ovládacích prvků (`a[href], button, input, select, textarea`). | vysoká | opraveno (Gemini, opravy z kritiky 2): záporný `tabindex` se vynechává jen u neinteraktivních prvků (`element.tabIndex < 0 && !element.matches('a[href], button, input, select, textarea')`); všechny testy `TC-07-69` a `TC-07-67` procházejí bez přeskočených prvků |
| K2-26 | `expectOutlineContrast` (`support/tk07-checks.ts:62-67`) měřil barvu obrysu bez ověření, že se obrys vykresluje a že `Tab` žádný prvek nepřeskočil. | vysoká | opraveno (Gemini, opravy z kritiky 2): `expectOutlineContrast` před výpočtem kontrastu volá `expectVisibleOutlines(walk, label)` (ověřuje `outlineProblem` u každé zastávky a `skippedAndExtra`) a až poté poměr `>= 3 : 1` |

Kontroly kódu: TC-07-66, 67 (vrstva `E2E, kód`) zdrojová část splněna (deklarované barvy a výpočty), viz `docs/agents/out/TK-07-review.md`. TC-07-74, 78 jsou ruční (bez testu).

Důvod ponechání nálezů 2, 3, 5, 6 a 7: limit tří oprav nevysokých nálezů podle pipeline byl využit pro 1, 8 a 9; ty opravují blokující přípravu, úklid a falešně pozitivní hraniční kontrast. Rozšíření modelu vykreslení, textových řádků a klávesnicové dostupnosti ponechává toto review jako známá omezení.

Závěrečný `check:done`: lint čistý, aktuální review uznáno, zbývají pouze dvě chybějící schválení BUG-004 a BUG-005.

Po opravách z kritiky 2 (#25, #26) tři po sobě jdoucí běhy celé TK-07, pokaždé **50/52 passed, 2 failed** (oba schválené `BUG-004` a `BUG-005` v `TC-07-80`), 0 skipped, 0 missing:

- `reports/runs/2026-12-14T06-38-23-667Z-_TK-07/record.json`
- `reports/runs/2026-12-14T06-40-33-338Z-_TK-07/record.json`
- `reports/runs/2026-12-14T06-42-43-909Z-_TK-07/record.json`

Otisk vstupů: 5a9dc2408cd62283005c91506ced4fc9c642d8c1e280e671bd124e75ed054a7b

## 2026-12-14: Smazání duplicitní části TC-07-80 (hláška o telefonu)

První část TC-07-80 (hláška o telefonu) je smazaná jako podmnožina části 1 testu TC-07-76 (Tomáš schválil, `docs/decisions.md` 2026-12-14); TC-07-76 nese i značky `@TK-07/AK15` a `@TC-07-80`. Nezávislé review `test-reviewer` (čistý kontext) porovnalo smazaný test z `git show HEAD` se zbylým a test casem:

| Nález | Závažnost | Jak naloženo |
|---|---|---|
| TC-07-76 neměl značku `@TC-07-80`, `--tag @TC-07-80` by hlášku o telefonu nespustil | střední | značka doplněna |
| Test case chce text každé hlášky v záznamu běhu, smazaný test ho vypisoval | nízká | `console.log` hlášky doplněn do TC-07-76 |

Tři běhy po opravě, pokaždé 49/51; oba pády jsou schválené chyby BUG-004 (řádek 122) a BUG-005 (řádek 148), jen posunuté o smazaný test nad nimi (dřív 151 a 177):

- `reports/runs/2026-12-14T13-00-15-143Z-_TK-07/record.json`
- `reports/runs/2026-12-14T13-01-57-851Z-_TK-07/record.json`
- `reports/runs/2026-12-14T13-03-43-278Z-_TK-07/record.json`

Otisk vstupů: e251dbb7d5a00554e2f6d9b8cc474df9e25815506a141cd2387105df04c1260f

## 2026-12-16: Běhy po značkách `@core`

Od posledního zápisu přibyly v testech značky `@core` a opravil se `TC-07-68` (`tests/tk-07/keyboard.spec.ts`): test čekal, že D2 leží v nabídce dnů hned po D, což ve středu neplatí (mezi pátkem a pondělím je víkend). Šipka dolů se teď stiskne tolikrát, kolik položek dělí D od D2. Nezávislé review `test-reviewer`: žádné oslabené ověření; test case (krok 3 a technická poznámka) stále předpokládá D2 hned po D (střední, čeká na Tomáše).

Tři po sobě jdoucí běhy `--tag @TK-07`, pokaždé 49 prošlo a 2 spadly (`TC-07-80`, `BUG-004` a `BUG-005`):

- `reports/runs/2026-12-16T13-58-54-772Z-_TK-07/record.json`
- `reports/runs/2026-12-16T14-00-38-765Z-_TK-07/record.json`
- `reports/runs/2026-12-16T14-02-22-185Z-_TK-07/record.json`

Otisk vstupů: 056fd97406863b1e0a3a289933ca01f3e0444e40b6abf635e44ccfa9a5429df4

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Změny sdílených page objectů TK-07 jsou bez výhrad.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 74bbb68445b2a882dc13d271403e1ee6e8eda554749ddffe87bfb8467b814b70
