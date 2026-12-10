# US-01: Výběr služby a místa masáže

Jako klient chci na úvodní stránce vybrat službu a místo, kde masáž proběhne, abych dostal nabídku časů, která odpovídá tomu, co chci.

## Kontext

Klient přijde na úvodní stránku bez přihlášení. Vidí nabízené služby (název, popis, délka, cena) a vybere, jestli masáž proběhne u masérky („U nás“), nebo u něj doma („U vás doma (přijedeme za vámi)“). Teprve po výběru místa se mu ukážou volné časy, protože podle místa se liší pauzy mezi masážemi. Vypnutá služba se mu nenabízí.

## Akceptační kritéria

- **AK1:** Když klient otevře úvodní stránku a existuje aktivní služba, pak stránka u ní ukáže název, popis, délku a cenu. *(zdroj: F-1, F-1/AK1)*
- **AK2:** Když klient odešle rezervaci služby, jejíž cena nebo délka se liší od hodnot, které přišly s formulářem, pak se uloží a zobrazí délka a cena služby z evidence služeb, ne hodnoty z formuláře. *(zdroj: F-1/AK1)*
- **AK3:** Když majitelka službu vypne, pak se klientům na úvodní stránce nenabízí. *(zdroj: R-15/AK1)*
- **AK4:** Když klient odešle formulář ze stránky načtené před vypnutím služby, pak odeslání neprojde, rezervace se neuloží a už existující rezervace na tuto službu zůstanou beze změny. *(zdroj: R-15/AK1)*
- **AK5:** Když klient vybírá místo, pak nabídka obsahuje právě dvě volby: „U nás“ a „U vás doma (přijedeme za vámi)“. *(zdroj: F-2, F-2/AK1)*
- **AK6:** Když klient ještě nevybral místo, pak se žádné časy nezobrazí. *(zdroj: F-2/AK1)*
- **AK7:** Když v den existuje masáž u nás 9:00–10:00 a pauza na přesun je 30 minut, pak se klientovi, který zvolí „U vás doma“, nabídne nejdříve 10:30. *(zdroj: F-2/AK1)*
- **AK8:** Když klient odešle rezervaci bez vybraného místa nebo s místem, které neexistuje, pak odeslání neprojde a rezervace se neuloží. *(zdroj: F-2/AK2)*
- **AK9:** Když klient odešle rezervaci s místem „U vás doma“, pak uložená rezervace má místo „u klienta“. *(zdroj: F-2/AK2)*
- **AK10:** Když klient odešle rezervaci s místem „U nás“, pak uložená rezervace má místo „u nás“. *(zdroj: F-2/AK2)*
- **AK11:** Když je čas nabídnutý pro místo „U nás“ a klient ho odešle s místem „U vás doma“, kde pauza na přesun nestačí, pak odeslání neprojde. *(zdroj: F-2/AK2)*

## Mimo rozsah

- výběr dne a samotné časy (otevírací doba, mřížka, obsazenost): US-02
- lhůty pro rezervaci (uzávěrka, nejzazší termín): US-03
- výpočet mezer a začátků masáží: US-04
- správa služeb majitelkou (přidání, úprava, vypnutí, smazání, deaktivace u opakovaného odeslání): US-14

## Otázky pro zadavatele

- **Q1:** Když je v adrese stránky neznámá nebo chybná hodnota, kód ji tiše nahradí: službu první aktivní službou (`app_src/src/app/booking-section.tsx:24`), den prvním nabízeným dnem (`app_src/src/modules/bookings/api.ts:144`) a v přehledu majitelky pohled a datum týdnem a dneškem (`app_src/src/modules/bookings/api.ts:573`). Specifikace o tom mlčí. Návrh: je to v pořádku, do user stories nezapisovat.
- **Q2:** Když není aktivní žádná služba, stránka ukáže „Momentálně nenabízíme žádnou službu.“ (`app_src/src/app/booking-section.tsx:21`, `app_src/src/texts/cs.ts:41`). Specifikace říká jen, že se neaktivní služba nenabízí. Návrh: ponechat a doplnit do specifikace jako samostatné kritérium F-1.
