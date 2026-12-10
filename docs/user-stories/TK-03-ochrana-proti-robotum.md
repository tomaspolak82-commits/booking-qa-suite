# TK-03: Ochrana proti robotům

## Kontext

Formulář rezervace chrání ALTCHA (ověření, které vyřeší prohlížeč sám bez hádanky pro seniora) a omezení počtu uložených rezervací z jedné IP adresy. Kritérium ověřuje, že server odmítne odeslání bez platného řešení, že jedno řešení stačí na nejvýš jednu rezervaci a že z jedné adresy se za hodinu uloží nejvýš 10 rezervací. Že se ALTCHA vyřeší sama a ukazuje „Ověřujeme…“ je ve story US-05.

Předpoklad testu: test řídí aktuální čas aplikace (ne jen prohlížeče); způsob určí příprava prostředí.

## Navázáno na

US-05, US-06

## Akceptační kritéria

- **AK1:** Když se formulář rezervace odešle bez pole ALTCHA, pak server odešle odmítnutí a rezervace se neuloží. *(zdroj: R-18/AK1)* *(vrstva: API, databáze)*
- **AK2:** Když se formulář odešle s pozměněným řešením ALTCHA (neplatný podpis nebo nesprávný výsledek výpočtu), pak server ho odmítne a rezervace se neuloží. *(zdroj: R-18/AK1)* *(vrstva: API, databáze)*
- **AK3:** Když se formulář odešle s řešením, jehož platnost už uplynula, pak server ho odmítne a rezervace se neuloží. *(zdroj: R-18/AK1)* *(vrstva: API, databáze)*
- **AK4:** Když se formulář odešle s řešením, které už jednou posloužilo k odeslání jiné rezervace, pak server ho odmítne a druhá rezervace se neuloží. *(zdroj: R-18/AK1)* *(vrstva: API, databáze)*
- **AK5:** Když dvě odeslání s týmž řešením ALTCHA ale různým `formToken` dorazí současně, pak se uloží právě jedna rezervace. *(zdroj: R-18/AK2)* *(vrstva: API, databáze)*
- **AK6:** Když se stejné řešení ALTCHA pošle podruhé v jinak zapsaném požadavku (např. jiné pořadí polí nebo jiný zápis téhož řešení) než poprvé, pak se uloží jen jedna rezervace a druhé odeslání se odmítne. *(zdroj: R-18/AK2)* *(vrstva: API, databáze)*
- **AK7:** Když se jedno řešení ALTCHA použije nejdřív pro rezervaci na jeden čas a potom pro nový formulář (jiný `formToken`) na jiný volný čas a s jiným telefonem, pak se uloží jen první a druhé odeslání se odmítne; opakování téhož formuláře (stejný `formToken`) do tohoto AK nepatří. *(zdroj: R-18/AK2)* *(vrstva: API, databáze)*
- **AK8:** Když se z jedné IP adresy během hodiny uloží 10 rezervací (každé s novým řešením ALTCHA), pak se jedenácté odeslání odmítne s hláškou obsahující kontakt na majitelku a rezervace se neuloží. *(zdroj: R-18/AK3)* *(vrstva: API, databáze)*
- **AK9:** Když od uložení první z deseti rezervací z jedné IP adresy uplyne hodina, pak další odeslání z této adresy projde. *(zdroj: R-18/AK3)* *(vrstva: API, databáze)*
- **AK10:** Když z jedné IP adresy proběhnou odmítnutá odeslání (obsazený čas, limit na telefon, chyba ve formuláři) a uloží se 9 rezervací, pak desáté platné odeslání z téže adresy projde, protože odmítnutá odeslání se do limitu nepočítají. *(zdroj: R-18/AK3)* *(vrstva: API)*
- **AK11:** Když z jedné IP adresy dorazí současně 15 platných odeslání (každé s vlastním řešením ALTCHA, na různé časy a telefony), pak se uloží nejvýš 10 rezervací. *(zdroj: R-18/AK3)* *(vrstva: API, databáze)*
- **AK12:** Když z jedné IP adresy už bylo uloženo 10 rezervací, pak odeslání z jiné IP adresy projde. *(zdroj: R-18/AK3)* *(vrstva: API)*
- **AK13:** Když klient vyplní a odešle formulář rezervace, pak nemusí řešit žádnou hádanku, obrázky ani zaškrtávání pole „nejsem robot“: stránka žádný takový prvek neobsahuje. *(zdroj: R-18)* *(vrstva: E2E, ruční)*

## Mimo rozsah

- ALTCHA, která se vyřeší sama a ukáže „Ověřujeme…“ (F-5): US-05.
- Opakované odeslání téhož formuláře po výpadku, které vrátí uloženou rezervaci i při spotřebovaném ALTCHA (R-11/AK2): US-05.
- Limit rezervací na jeden telefon (R-06): US-06.
- Rezervace zapsané majitelkou, které jsou bez ALTCHA a bez limitu na IP (M-4/AK1): US-12.

## Otázky pro zadavatele

Žádné.
