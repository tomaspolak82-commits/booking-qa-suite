# US-14: Správa služeb

Jako majitelka chci přidávat, upravovat, vypínat a mazat služby v číselníku, abych klientům nabízela jen to, co aktuálně dělám, a nepřišla o historii už rezervovaných služeb.

## Kontext

Služba má název, popis, délku, cenu (jen informace) a příznak, zda se nabízí klientům. Změny se projeví hned v nabídce na webu. Službu, kterou si už někdo rezervoval (i když rezervaci pak zrušil), nelze smazat, jen vypnout; služba, kterou nikdo nerezervoval, smazat jde.

## Akceptační kritéria

- **AK1:** Když majitelka přidá službu (název, popis, délka, cena), pak se nová služba hned nabízí klientům. *(zdroj: M-7, M-7/AK1)*
- **AK2:** Když majitelka upraví službu (např. změní cenu), pak se úprava hned projeví v nabídce klientům. *(zdroj: M-7/AK2)*
- **AK3:** Když majitelka zadá délku služby 15 nebo 240 minut, pak se uloží; délka 10, 245 nebo 17 minut (mimo rozsah nebo mimo krok 5 minut) se neuloží. *(zdroj: M-7/AK2)*
- **AK4:** Když majitelka zadá cenu 0 nebo 20 000 Kč, pak se uloží; cena −1 nebo 20 001 se neuloží. *(zdroj: M-7/AK2)*
- **AK5:** Když majitelka zadá název o 80 znacích, pak se uloží; název o 81 znacích, prázdný název nebo název jen z mezer se neuloží. *(zdroj: M-7/AK2)*
- **AK6:** Když majitelka zadá popis o 500 znacích, pak se uloží; popis o 501 znacích, prázdný popis nebo popis jen z mezer se neuloží. *(zdroj: M-7/AK2)*
- **AK7:** Když majitelka službu vypne, pak se klientům přestane nabízet, ale existující rezervace na ni zůstanou. *(zdroj: R-15)*
- **AK8:** Když majitelka vypnutou službu znovu zapne, pak se klientům opět nabízí. *(zdroj: M-7/AK4)*
- **AK9:** Když se majitelka pokusí smazat službu, která má jakoukoli rezervaci (i zrušenou), pak se služba nesmaže a aplikace jí řekne, že ji jde jen vypnout. *(zdroj: R-15, R-15/AK2)*
- **AK10:** Když majitelka smaže službu, která nemá žádnou rezervaci, pak služba zmizí z číselníku. *(zdroj: R-15/AK2)*
- **AK11:** Když se úprava nebo nová služba neuloží (např. délka 17 minut), pak formulář ukáže chybovou hlášku a hodnoty, které majitelka odeslala, ne původní hodnoty služby. *(zdroj: M-7/AK5)*

## Mimo rozsah

- oprávnění (jen přihlášená majitelka, cizí Origin) a smazání služby s rezervací přímo v databázi: TK-02
- zápis změn služby do auditního logu: TK-06
- výběr služby klientem na webu a odeslání na deaktivovanou službu ze staré stránky: US-01
- snímek služby v existující rezervaci: US-12

## Otázky pro zadavatele

- **Q1:** Kód smaže službu bez rezervací hned po kliknutí na „Smazat“, bez otázky (`app_src/src/app/sprava/sluzby/service-actions.tsx:27`). Mazání rezervace a klienta se před provedením ptá (M-11, M-6/AK8), u služby specifikace M-7 ani R-15 otázku nežádá. Návrh: potvrdit, že mazání služby bez rezervací se nemusí potvrzovat, protože se nic neztratí kromě textů služby; jinak doplnit otázku do M-7.
