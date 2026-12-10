# US-12: Ruční zápis a úprava rezervace

Jako majitelka chci zapsat rezervaci, kterou jsem s klientem domluvila třeba po telefonu, a později ji upravit, abych měla v systému všechno na jednom místě i v případech, které klient přes web nezvládne.

## Kontext

Majitelka zapisuje rezervace domluvené mimo web a opravuje existující. Smí přitom porušit pravidla, která platí pro klienty přes web (mřížka začátků, pracovní doba, uzávěrka, pauza), ale aplikace ji na každé porušení upozorní a uloží až po jejím potvrzení. Dvě rezervace na stejný čas ani rezervace přes blokaci nepustí aplikace nikdy. Rezervace si drží službu tak, jak vypadala při vzniku.

## Akceptační kritéria

- **AK1:** Když majitelka zapíše rezervaci (služba, místo, den, čas po 5 minutách, jméno, telefon, adresa u klienta, poznámka) bez porušení pravidel, pak se uloží rovnou jako potvrzená bez upozornění, s auditním záznamem, že ji zapsala majitelka, a bez ALTCHA. *(zdroj: M-4, M-4/AK1)*
- **AK2:** Když majitelka zapíše rezervaci s telefonem o 8 číslicích, nebo u místa „U klienta“ s prázdnou adresou, pak se rezervace neuloží. *(zdroj: M-4/AK1)*
- **AK3:** Když majitelka zapíše rezervaci s časem, který není na 5minutovém kroku (např. 9:03), pak se rezervace neuloží. *(zdroj: M-4/AK1)*
- **AK4:** Když majitelka odešle týž formulář ručního zápisu dvakrát (dvojklik), pak se uloží jediná rezervace. *(zdroj: M-4/AK1)*
- **AK5:** Když majitelka zapíše čas mimo mřížku (9:15 při intervalu 30 minut), pak se rezervace neuloží hned, aplikace vyjmenuje porušené pravidlo a uloží ji až po potvrzení. *(zdroj: R-07, R-07/AK1)*
- **AK6:** Když majitelka zapíše nebo upraví rezervaci na dnešek, po uzávěrce, za nejzazší termín (dnes + 91 dní při výchozím nastavení), v zavřený den, mimo pracovní dobu nebo s kratší pauzou, než je nastavená, pak aplikace vyjmenuje všechna porušená pravidla a uloží až po potvrzení. *(zdroj: R-07/AK1)*
- **AK7:** Když majitelka zapíše na telefon, který už má 2 budoucí rezervace přes web, další rezervaci, pak se uloží bez ohledu na limit rezervací na telefon. *(zdroj: R-07)*
- **AK8:** Když majitelka zapíše rezervaci a z téhož připojení už během poslední hodiny přišlo 10 rezervací, pak se rezervace přesto uloží. *(zdroj: M-4/AK1)*
- **AK9:** Když se ručně zapsaná nebo upravená rezervace překrývá s jinou čekající nebo potvrzenou rezervací, nebo s blokací, pak se neuloží ani po potvrzení upozornění. *(zdroj: R-07/AK2)*
- **AK10:** Když mezi zobrazením upozornění a jeho potvrzením přibude rezervace, která zapisovaný čas překryje, pak se neuloží nic. *(zdroj: R-07/AK3)*
- **AK11:** Když se mezi zobrazením upozornění a jeho potvrzením změní seznam porušení (jiná pravidla nebo jiné odeslané hodnoty), pak aplikace upozornění ukáže znovu a neuloží nic. *(zdroj: R-07/AK3)*
- **AK12:** Když majitelka zapíše čas, který v Praze neexistuje (2026-03-29 v 02:30) nebo se opakuje (2026-10-25 v 02:30), pak se rezervace neuloží ani po potvrzení upozornění. *(zdroj: R-07/AK4)*
- **AK13:** Když majitelka upraví rezervaci z detailu a uloží ji, pak se úprava zapíše do auditního logu. *(zdroj: M-3/AK3)*
- **AK14:** Když majitelka při úpravě změní službu, pak rezervace dostane nový snímek služby (název, délka, cena) a audit zapíše název, délku a cenu služby před a po. *(zdroj: M-3/AK6)*
- **AK15:** Když majitelka uloží úpravu rezervace beze změny služby, pak se původní snímek služby nezmění. *(zdroj: M-3/AK6)*
- **AK16:** Když majitelka uloží úpravu rezervace, v níž nic nezměnila, pak se nezapíše auditní záznam. *(zdroj: M-3/AK6)*
- **AK17:** Když majitelka uloží úpravu z formuláře otevřeného před tím, než se rezervace změnila, pak se nic nepřepíše a aplikace ukáže aktuální stav rezervace. *(zdroj: M-3/AK8)*
- **AK18:** Když majitelka posune rezervaci 10:00–11:00 o 30 minut na 10:30, pak se uloží bez chyby překryvu, protože rezervace nekoliduje sama se sebou. *(zdroj: M-3/AK9)*
- **AK19:** Když majitelka po vzniku rezervace upraví službu (název, délku nebo cenu), pak se existující rezervace v přehledu majitelky ani na potvrzení nezmění a drží původní název, délku a cenu. *(zdroj: R-13, R-13/AK1)*

## Mimo rozsah

- potvrzení, zrušení a smazání rezervace: US-10
- výběr nebo založení klienta kartotéky při zápisu: US-16
- správa služeb: US-14
- zápis rezervace klientem přes web a limity a ALTCHA tam: US-05, US-06, TK-03
- překryv zachycený databází (jen hodnoty z databáze): TK-04

## Otázky pro zadavatele

- **Q1:** Kód nabízí jako porušení BOOKING_CLOSED i termín v minulosti („Termín je dnes, v minulosti nebo zítra po uzávěrce“, `app_src/src/texts/cs.ts:417`), takže i rezervaci do minulosti jde po potvrzení uložit. Specifikace R-07/AK1 jmenuje „dnešek nebo po uzávěrce“ a o minulosti mlčí. Návrh: potvrdit, že majitelka smí po upozornění zapsat i minulý termín (dodatečný zápis), a doplnit to do R-07/AK1.
