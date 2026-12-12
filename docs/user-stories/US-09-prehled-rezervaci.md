# US-09: Přehled rezervací a lišta čekajících

Jako majitelka chci mít přehled rezervací po dnech a týdnech a nahoře vidět všechny rezervace čekající na potvrzení, abych na žádnou nezapomněla a věděla, co mě čeká.

## Kontext

Klient rezervaci odešle přes web a ta čeká, dokud ji majitelka po telefonu nepotvrdí. Majitelka po otevření správy hned potřebuje vidět, co čeká na její rozhodnutí, a pak se podívat, jak vypadá den nebo týden. Žádná rezervace se sama nezruší, ani když na ni majitelka dlouho nesáhne.

## Akceptační kritéria

- **AK1:** Když jsou v systému čekající rezervace v různých týdnech a majitelka se dívá na jiný týden, pak lišta nad přehledem ukáže všechny čekající rezervace bez ohledu na zobrazený týden, nejstarší termín první, každou s tlačítkem Potvrdit. *(zdroj: M-1, M-1/AK1)*
- **AK2:** Když majitelka potvrdí čekající rezervaci tlačítkem Potvrdit v liště, pak rezervace z lišty zmizí. *(zdroj: M-1/AK1)*
- **AK3:** Když žádná rezervace nečeká na potvrzení, pak lišta ukáže text „Žádná rezervace nečeká na potvrzení“. *(zdroj: M-1/AK1)*
- **AK4:** Když majitelka otevře správu, pak vidí seznam rezervací a u každé její stav vyjádřený textem (čeká na potvrzení, potvrzená, zrušená). *(zdroj: M-2/AK1)*
- **AK5:** Když majitelka přepíná mezi denním a týdenním přehledem, pak jsou stavy rezervací rozlišené barvou a zároveň vždy napsané textem. *(zdroj: M-2, M-2/AK2)*
- **AK6:** Když majitelka otevře týdenní přehled, pak vidí dny od pondělí do neděle. *(zdroj: M-2/AK3)*
- **AK7:** Když majitelka v týdenním přehledu klikne na předchozí nebo další týden, pak se přehled posune o týden. *(zdroj: M-2/AK3)*
- **AK8:** Když majitelka v denním přehledu klikne na předchozí nebo další den, pak se přehled posune o den. *(zdroj: M-2/AK3)*
- **AK9:** Když jsou v zobrazeném týdnu rezervace ve stavech čeká na potvrzení, potvrzená a zrušená a také blokace, pak přehled ukáže všechny tři stavy (barvou i textem) i blokace. *(zdroj: M-2/AK3)*
- **AK10:** Když majitelka zobrazí týden přechodu na letní čas (týden se 29. 3. 2026) nebo na zimní čas (týden s 25. 10. 2026), pak jsou časy rezervací ukázané v pražském čase, tedy tak, jak je klient zvolil. *(zdroj: M-2/AK3)*
- **AK11:** Když čekající rezervace nebyla potvrzena a její čas už proběhl, pak zůstane ve stavu čeká na potvrzení, nezruší se sama a je dál v liště čekajících. *(zdroj: R-17, R-17/AK1)*
- **AK12:** Když majitelka otevře přehled s neznámým zobrazením nebo neplatným datem v adrese, pak se každá z obou hodnot nahradí zvlášť: neznámé zobrazení týdenním, neplatné nebo chybějící datum dneškem, a platná hodnota zůstane. Neznámé zobrazení s neplatným datem tedy ukáže týden dneška, neznámé zobrazení s platným datem týden toho data a denní zobrazení s neplatným datem dnešní den. *(zdroj: M-2/AK3)* *(kód: app_src/src/modules/bookings/api.ts:573)*

## Mimo rozsah

- samotné potvrzení, zrušení a smazání rezervace včetně souběhu: US-10
- výběr klienta z kartotéky při potvrzení: US-16
- zápis a úprava rezervace majitelkou: US-12
- ověření, že operace bez přihlášení nic nezmění: TK-02
- šířka obrazovky 360 px a přístupnost přehledu: TK-07

## Otázky pro zadavatele

Žádné.
