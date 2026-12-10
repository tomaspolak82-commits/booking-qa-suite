# US-12: Ruční zápis a úprava rezervace

Jako majitelka chci zapsat rezervaci, kterou jsem s klientem domluvila třeba po telefonu, a později ji upravit, abych měla v systému všechno na jednom místě i v případech, které klient přes web nezvládne.

## Kontext

Majitelka zapisuje rezervace domluvené mimo web a opravuje existující. Smí přitom porušit pravidla, která platí pro klienty přes web (mřížka začátků, pracovní doba, uzávěrka, pauza), ale aplikace ji na každé porušení upozorní a uloží až po jejím potvrzení. Dvě rezervace na stejný čas ani rezervace přes blokaci nepustí aplikace nikdy. Rezervace si drží službu tak, jak vypadala při vzniku. Předpoklad testu: test řídí aktuální čas aplikace (ne jen prohlížeče); způsob určí příprava prostředí.

## Akceptační kritéria

- **AK1:** Když majitelka zapíše rezervaci (služba, místo, den, čas po 5 minutách, jméno, telefon, adresa u klienta, poznámka) bez porušení pravidel, pak se uloží rovnou jako potvrzená bez upozornění, s auditním záznamem, že ji zapsala majitelka, a bez ALTCHA. *(zdroj: M-4, M-4/AK1)*
- **AK2:** Když majitelka zapíše rezervaci s telefonem o 8 číslicích, nebo u místa „U klienta“ s prázdnou adresou, pak se rezervace neuloží. *(zdroj: M-4/AK1)*
- **AK3:** Když majitelka zapíše rezervaci s telefonem 8 číslic, 10 číslic, s předvolbou `00420…`, s předvolbou `+421…`, s první číslicí 0 nebo s písmeny, pak se každá z těchto rezervací neuloží (stejná kontrola jako u klienta). *(zdroj: M-4/AK1, R-08/AK1)*
- **AK4:** Když majitelka zapíše rezervaci u místa „U klienta“ s prázdnou adresou, adresou jen z mezer, adresou o 4 znacích nebo o 201 znacích, pak se každá z těchto rezervací neuloží; adresa o 200 znacích se uloží. *(zdroj: M-4/AK1, R-09/AK1)*
- **AK5:** Když majitelka zapíše rezervaci s časem, který není na 5minutovém kroku (např. 9:03), pak se rezervace neuloží. *(zdroj: M-4/AK1)*
- **AK6:** Když majitelka odešle týž formulář ručního zápisu dvakrát (dvojklik), pak se uloží jediná rezervace. *(zdroj: M-4/AK1)*
- **AK7:** Když majitelka zapíše čas mimo mřížku (9:15 při intervalu 30 minut), pak se rezervace neuloží hned, aplikace vyjmenuje porušené pravidlo a uloží ji až po potvrzení. *(zdroj: R-07, R-07/AK1)*
- **AK8:** Když majitelka zapíše rezervaci na dnešek (např. dnes v 14:00), pak aplikace upozorní na porušené pravidlo (dnešek) a uloží rezervaci až po potvrzení. *(zdroj: R-07/AK1)*
- **AK9:** Když majitelka zapíše rezervaci na zítřek po uzávěrce (při výchozí uzávěrce zápis dnes v 18:00 na zítřejší 10:00), pak aplikace upozorní na porušené pravidlo (uzávěrka) a uloží rezervaci až po potvrzení. *(zdroj: R-07/AK1)*
- **AK10:** Když majitelka zapíše rezervaci na den „dnes + 91 dní“ (při výchozím nejzazším termínu 90 dní), pak aplikace upozorní na porušené pravidlo (nejzazší termín) a uloží rezervaci až po potvrzení. *(zdroj: R-07/AK1)*
- **AK11:** Když majitelka zapíše rezervaci na zavřený den (např. sobotu při výchozím rozvrhu), pak aplikace upozorní na porušené pravidlo (zavřený den) a uloží rezervaci až po potvrzení. *(zdroj: R-07/AK1)*
- **AK12:** Když majitelka zapíše rezervaci, která zčásti leží mimo pracovní dobu (60minutová služba od 16:30 při pracovní době do 17:00), pak aplikace upozorní na porušené pravidlo (pracovní doba) a uloží rezervaci až po potvrzení. *(zdroj: R-07/AK1)*
- **AK13:** Když majitelka zapíše rezervaci s kratší pauzou, než je nastavená (masáž u klienta 10:00–11:00 a další u klienta od 11:15 při pauze na přesun 30 minut), pak aplikace upozorní na porušené pravidlo (pauza) a uloží rezervaci až po potvrzení. *(zdroj: R-07/AK1)*
- **AK14:** Když majitelka při úpravě rezervace přesune začátek mimo mřížku (9:15 při intervalu 30 minut), pak aplikace upozorní na porušené pravidlo a uloží úpravu až po potvrzení. *(zdroj: R-07/AK1)*
- **AK15:** Když majitelka při úpravě přesune rezervaci na dnešek, pak aplikace upozorní na porušené pravidlo (dnešek) a uloží úpravu až po potvrzení. *(zdroj: R-07/AK1)*
- **AK16:** Když majitelka při úpravě přesune rezervaci na zítřek po uzávěrce (úprava dnes v 18:00 na zítřejší 10:00), pak aplikace upozorní na porušené pravidlo (uzávěrka) a uloží úpravu až po potvrzení. *(zdroj: R-07/AK1)*
- **AK17:** Když majitelka při úpravě přesune rezervaci na den „dnes + 91 dní“, pak aplikace upozorní na porušené pravidlo (nejzazší termín) a uloží úpravu až po potvrzení. *(zdroj: R-07/AK1)*
- **AK18:** Když majitelka při úpravě přesune rezervaci na zavřený den (např. sobotu), pak aplikace upozorní na porušené pravidlo (zavřený den) a uloží úpravu až po potvrzení. *(zdroj: R-07/AK1)*
- **AK19:** Když majitelka při úpravě přesune rezervaci zčásti mimo pracovní dobu (60minutová služba od 16:30 při pracovní době do 17:00), pak aplikace upozorní na porušené pravidlo (pracovní doba) a uloží úpravu až po potvrzení. *(zdroj: R-07/AK1)*
- **AK20:** Když majitelka při úpravě zkrátí pauzu mezi rezervacemi pod nastavenou hodnotu (masáž u klienta 10:00–11:00 a upravená u klienta od 11:15 při pauze na přesun 30 minut), pak aplikace upozorní na porušené pravidlo (pauza) a uloží úpravu až po potvrzení. *(zdroj: R-07/AK1)*
- **AK21:** Když majitelka zapíše na telefon, který už má 2 budoucí rezervace přes web, další rezervaci, pak se uloží bez ohledu na limit rezervací na telefon. *(zdroj: R-07)*
- **AK22:** Když majitelka upraví telefon existující rezervace na číslo, které už vyčerpalo limit rezervací přes web (2 budoucí rezervace), pak se změna uloží, protože operace majitelky limit nekontrolují. *(zdroj: R-06/AK5)*
- **AK23:** Když majitelka zapíše rezervaci a z téhož připojení už během poslední hodiny přišlo 10 rezervací, pak se rezervace přesto uloží. *(zdroj: M-4/AK1)*
- **AK24:** Když se ručně zapsaná nebo upravená rezervace překrývá s jinou čekající nebo potvrzenou rezervací, nebo s blokací, pak se neuloží ani po potvrzení upozornění. *(zdroj: R-07/AK2)*
- **AK25:** Když mezi zobrazením upozornění a jeho potvrzením přibude rezervace, která zapisovaný čas překryje, pak se neuloží nic. *(zdroj: R-07/AK3)*
- **AK26:** Když se mezi zobrazením upozornění a jeho potvrzením změní seznam porušení (jiná pravidla nebo jiné odeslané hodnoty), pak aplikace upozornění ukáže znovu a neuloží nic. *(zdroj: R-07/AK3)*
- **AK27:** Když majitelka zapíše čas, který v Praze neexistuje (v den přechodu na letní čas, poslední neděle v březnu, v 02:30) nebo se opakuje (v den přechodu na zimní čas, poslední neděle v říjnu, v 02:30), pak se rezervace neuloží ani po potvrzení upozornění. *(zdroj: R-07/AK4)*
- **AK28:** Když majitelka upraví rezervaci z detailu a uloží ji, pak se úprava zapíše do auditního logu. *(zdroj: M-3/AK3)*
- **AK29:** Když majitelka při úpravě změní službu, pak rezervace dostane nový snímek služby (název, délka, cena) a audit zapíše název, délku a cenu služby před a po. *(zdroj: M-3/AK6)*
- **AK30:** Když majitelka uloží úpravu rezervace beze změny služby, pak se původní snímek služby nezmění. *(zdroj: M-3/AK6)*
- **AK31:** Když majitelka uloží úpravu rezervace, v níž nic nezměnila, pak se nezapíše auditní záznam. *(zdroj: M-3/AK6)*
- **AK32:** Když majitelka uloží úpravu z formuláře otevřeného před tím, než se rezervace změnila, pak se nic nepřepíše a aplikace ukáže aktuální stav rezervace. *(zdroj: M-3/AK8)*
- **AK33:** Když majitelka posune rezervaci 10:00–11:00 o 30 minut na 10:30, pak se uloží bez chyby překryvu, protože rezervace nekoliduje sama se sebou. *(zdroj: M-3/AK9)*
- **AK34:** Když majitelka po vzniku rezervace upraví službu (název, délku nebo cenu), pak se existující rezervace v přehledu majitelky ani na potvrzení nezmění a drží původní název, délku a cenu. *(zdroj: R-13, R-13/AK1)*
- **AK35:** Když majitelka zapíše rezervaci na termín v minulosti, pak ji aplikace upozorní a po jejím potvrzení se rezervace v minulosti uloží. *(zdroj: R-07/AK1)* *(kód: app_src/src/modules/bookings/domain/availability.ts:55)*

## Mimo rozsah

- potvrzení, zrušení a smazání rezervace: US-10
- výběr nebo založení klienta kartotéky při zápisu: US-16
- správa služeb: US-14
- zápis rezervace klientem přes web a limity a ALTCHA tam: US-05, US-06, TK-03
- překryv zachycený databází (jen hodnoty z databáze): TK-04

## Otázky pro zadavatele

Žádné.
