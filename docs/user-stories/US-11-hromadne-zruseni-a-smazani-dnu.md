# US-11: Hromadné zrušení a smazání dnů

Jako majitelka chci jedním krokem zrušit všechny rezervace zvoleného dne nebo více dnů a potom zrušené rezervace i hromadně smazat, abych si při nemoci nemusela rušit každou rezervaci zvlášť a po testování uklidila zbytky.

## Kontext

Když majitelka onemocní, musí zrušit všechny rezervace ve více dnech a klienty obvolat; aplikace jim nic sama nepošle. Hromadně jde navíc smazat jen už zrušené rezervace, čekající a potvrzené se z bezpečnostních důvodů hromadně nemažou nikdy, nejdřív se musí zrušit. Obě operace se nejdřív ukážou jako seznam a provedou se až po potvrzení.

## Akceptační kritéria

- **AK1:** Když majitelka vybere den (např. 12. 11.), pak aplikace ukáže počet a seznam čekajících a potvrzených rezervací toho dne a zeptá se; do potvrzení se nic nezruší. *(zdroj: M-12, M-12/AK1)*
- **AK2:** Když majitelka vybere rozmezí dní (první a poslední den), pak seznam obsahuje čekající a potvrzené rezervace všech dnů v rozmezí. *(zdroj: M-12)*
- **AK3:** Když majitelka zrušení potvrdí, pak jsou všechny rezervace ze seznamu zrušené (zrušila majitelka), každá má vlastní auditní záznam a aplikace vypíše jména a telefony dotčených klientů. *(zdroj: M-12/AK1)*
- **AK4:** Když při hromadném zrušení selže zrušení nebo zápis auditu u jedné rezervace, pak se nezruší žádná z nich. *(zdroj: M-12/AK2)*
- **AK5:** Když se seznam rezervací mezi zobrazením a potvrzením změnil (např. přibyla nová rezervace), pak se nezruší nic a aplikace ukáže nový seznam. *(zdroj: M-12/AK2)*
- **AK6:** Když majitelka vybere den nebo souvislé rozmezí dní (i minulé) na stránce zrušení dnů, pak aplikace ukáže počet a seznam zrušených rezervací, které v těch dnech začínají, a zeptá se. *(zdroj: M-12/AK3)*
- **AK7:** Když ve vybraných dnech zůstaly čekající nebo potvrzené rezervace, pak aplikace k seznamu mazaných přidá varování s jejich počtem a seznamem a s důvodem, že se musí nejdřív zrušit; zrušené ze stejných dnů jde smazat i tak a nezrušené zůstanou. *(zdroj: M-12/AK3)*
- **AK8:** Když majitelka otevře stránku zrušení dnů, pak je u tlačítka smazání viditelně napsáno, že z bezpečnostních důvodů jde smazat jen zrušené rezervace a že čekající nebo potvrzenou je nutné nejdřív zrušit (text na stránce, ne jen ikona s nápovědou). *(zdroj: M-12/AK3)*
- **AK9:** Když majitelka smazání potvrdí, pak jsou všechny zrušené rezervace ze seznamu smazané natrvalo a každá má vlastní záznam `booking.deleted` bez osobních údajů. *(zdroj: M-12/AK3)*
- **AK10:** Když začíná zrušená rezervace přesně o půlnoci dne následujícího po zvoleném rozmezí (00:00), pak se nesmaže; hranice dne se počítají v pražském čase od půlnoci do půlnoci i v den přechodu času. *(zdroj: M-12/AK3)*
- **AK11:** Když začíná zrušená rezervace pozdě poslední den zvoleného rozmezí (např. ve 23:30), pak se smaže. *(zdroj: M-12/AK3)*
- **AK12:** Když ve vybraných dnech není žádná zrušená rezervace, pak se nic nesmaže a aplikace to řekne. *(zdroj: M-12/AK3)*
- **AK13:** Když potvrzení smazání přijde k jinému rozmezí dní, než pro které se zobrazil seznam, nebo se seznam rezervací mezi zobrazením a potvrzením změnil, pak se nesmaže nic a aplikace ukáže nový seznam. *(zdroj: M-12/AK4)*
- **AK14:** Když potvrzení smazání přijde ke stejnému rozmezí a stejným rezervacím (stejná čísla), ale jedna z nich se mezi zobrazením a potvrzením změnila (např. byla upravena), pak se nesmaže nic a aplikace ukáže nový seznam. *(zdroj: M-12/AK4)*
- **AK15:** Když se potvrzení vydané pro hromadné zrušení použije pro smazání, pak se nesmaže nic. *(zdroj: M-12/AK4)*
- **AK16:** Když při hromadném smazání selže smazání nebo zápis auditu u jedné rezervace, pak se nesmaže žádná z nich. *(zdroj: M-12/AK4)*
- **AK17:** Když se totéž potvrzení smazání odešle podruhé, pak se nesmaže nic dalšího a aplikace nespadne. *(zdroj: M-12/AK4)*
- **AK18:** Když majitelka hromadně ruší vybrané dny a rezervace začíná večer před zvoleným rozmezím a končí v jeho prvním dni, pak je v seznamu ke zrušení a po potvrzení se zruší také. *(zdroj: M-12/AK1)* *(kód: app_src/src/modules/bookings/db/repository.ts:39)*

## Mimo rozsah

- zrušení jedné rezervace z detailu a smazání jedné rezervace: US-10
- obsah auditních záznamů bez osobních údajů: TK-06
- uložení a zobrazení pražského času obecně: TK-05
- hromadné smazání čekajících a potvrzených rezervací (nedělá se, viz AK7)

## Otázky pro zadavatele

Žádné.
