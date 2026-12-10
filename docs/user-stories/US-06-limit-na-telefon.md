# US-06: Omezení počtu rezervací na telefon

Jako klient chci, aby na jeden telefon šlo přes web zarezervovat jen omezené množství termínů, abych věděl, že si nikdo cizí nemůže zablokovat všechny volné časy.

## Kontext

Aby jedna osoba (nebo robot) nezabrala všechny termíny, smí být na jeden telefon přes web nejvýš 2 budoucí rezervace ve stavu `čeká na potvrzení` nebo `potvrzená` (limit je nastavitelný). Telefon se porovnává podle čísla, ne podle způsobu zápisu. Rezervace zapsané majitelkou se do limitu nepočítají. Když klient limit překročí, rezervace neprojde.

Předpoklad testu: test řídí aktuální čas aplikace (ne jen prohlížeče); způsob určí příprava prostředí.

## Akceptační kritéria

- **AK1:** Když je limit 2 a na stejný telefon už jsou dvě budoucí rezervace (čekající nebo potvrzené), pak třetí budoucí rezervace na volný čas neprojde. *(zdroj: R-06, R-06/AK1)*
- **AK2:** Když je jedna z dřívějších rezervací na stejný telefon zrušená, pak se do limitu nepočítá a další rezervace projde. *(zdroj: R-06/AK1)*
- **AK3:** Když je dřívější rezervace minulá nebo právě probíhá (její začátek není později než okamžik odeslání), pak se do limitu nepočítá. *(zdroj: R-06/AK1)*
- **AK4:** Když klient zadá telefon jako `+420 777 123 456` a existující rezervace je na `777123456`, pak se jedná o stejné číslo a počítají se společně. *(zdroj: R-06/AK2)*
- **AK5:** Když dva klienti současně odešlou rezervaci na stejný telefon, každý na jiný volný čas, a do limitu zbývá místo jen pro jednu, pak se uloží právě jedna; jediný důvod odmítnutí druhé je limit na telefon, ne obsazený čas. *(zdroj: R-06/AK3)*
- **AK6:** Když jsou na telefon rezervace zapsané majitelkou, pak se do limitu nepočítají, ani když je majitelka později upraví. *(zdroj: R-06/AK5)*
- **AK7:** Když klient narazí na limit, pak rezervace neprojde a hláška neprozradí jméno, čas ani službu jiných rezervací na toto číslo. *(zdroj: R-06/AK1)*
- **AK8:** Když klient narazí na limit, pak hláška obsahuje kontaktní telefon majitelky. *(zdroj: R-06/AK1)* *(kód: app_src/src/app/booking-form.tsx:63)*

## Mimo rozsah

- nastavení limitu (1 až 10, změna se projeví u dalšího odeslání, zápis do auditu, snížení pod stávající počet): US-15
- ruční zápis majitelkou bez kontroly limitu: US-12
- limit odeslání z jedné IP adresy: TK-03

## Otázky pro zadavatele

Žádné.
