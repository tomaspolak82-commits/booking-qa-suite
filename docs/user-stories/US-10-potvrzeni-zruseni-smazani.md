# US-10: Potvrzení, zrušení a smazání rezervace

Jako majitelka chci rezervaci z detailu potvrdit, zrušit nebo smazat, abych měla přehled o tom, co platí, a uvolnila čas, když klient termín nechce nebo když přijde zlomyslná či testovací rezervace.

## Kontext

Klient rezervaci odešle přes web a majitelka mu zavolá. Pokud se domluví, rezervaci potvrdí; pokud ne, nebo když klient termín zruší telefonem, rezervaci zruší (klient přes web nic neruší). Smazání je jen pro zlomyslné, nesmyslné nebo testovací rezervace, běžný konec rezervace je zrušení. Každá změna se zapisuje do auditního logu.

## Akceptační kritéria

- **AK1:** Když majitelka potvrdí čekající rezervaci, pak se stav změní na potvrzená a potvrzení se zapíše do auditního logu. *(zdroj: M-3, M-3/AK1)*
- **AK2:** Když dvě potvrzení téže čekající rezervace přijdou současně (např. ve dvou záložkách), pak se zapíše jediné potvrzení a jediný auditní záznam. *(zdroj: M-3/AK4)*
- **AK3:** Když majitelka zruší rezervaci z detailu, pak se její čas znovu nabízí klientům. *(zdroj: M-3/AK2)*
- **AK4:** Když majitelka odešle zrušení bez volby „Na přání klienta“ nebo „Ruším já“, pak se rezervace nezruší. *(zdroj: M-3/AK5)*
- **AK5:** Když majitelka zruší rezervaci s volbou „Na přání klienta“, pak se uloží stav zrušená, údaj, že zrušil klient, a auditní záznam. *(zdroj: M-3/AK5)*
- **AK6:** Když majitelka zruší rezervaci s volbou „Ruším já“, pak se uloží stav zrušená, údaj, že zrušila majitelka, a auditní záznam. *(zdroj: M-3/AK5)*
- **AK7:** Když při zrušení rezervace selže zápis auditu, pak rezervace zůstane nezrušená. *(zdroj: M-3/AK5)*
- **AK8:** Když je rezervace zrušená, pak ji nejde potvrdit. *(zdroj: M-3/AK5)*
- **AK9:** Když je rezervace zrušená, pak ji nejde upravit. *(zdroj: M-3/AK5)*
- **AK10:** Když přijdou současně potvrzení, zrušení, úprava a smazání téže rezervace, pak platí právě jedno pořadí a výsledek i auditní záznamy odpovídají tomuto pořadí; nikdy nevznikne potvrzená zrušená rezervace. *(zdroj: M-3/AK7)*
- **AK11:** Když majitelka u rezervace zvolí smazání a potvrdí otázku, pak rezervace zmizí natrvalo, její čas se znovu nabízí a zapíše se auditní záznam `booking.deleted` s datem a časem bez osobních údajů (např. „Smazána rezervace 12. 11. 10:00“). *(zdroj: M-11, M-11/AK1)*
- **AK12:** Když při smazání rezervace selže zápis auditu, pak rezervace zůstane a nesmaže se. *(zdroj: M-11/AK1)*
- **AK13:** Když se rezervace mezi otázkou na smazání a potvrzením změní (např. majitelka ji ve druhé záložce upraví), pak zastaralé potvrzení rezervaci nesmaže bez nové kontroly. *(zdroj: M-11, M-11/AK1)*
- **AK14:** Když majitelka otevře výpis auditu po smazání rezervace, pak je u záznamů smazané rezervace místo jména napsáno „smazaná rezervace“. *(zdroj: M-11/AK1)*
- **AK15:** Když se po smazání rezervace znovu odešle původní formulář klienta, pak se bere jako nové odeslání se všemi kontrolami včetně ALTCHA (nevrátí smazanou rezervaci). *(zdroj: M-11/AK3)*
- **AK16:** Když majitelka zruší rezervaci, která už je zrušená, pak se druhé zrušení odmítne a nezapíše se další auditní záznam. *(zdroj: M-3/AK5)* *(kód: app_src/src/modules/bookings/api.ts:715)*

## Mimo rozsah

- úprava rezervace a její kontroly, snímek služby: US-12
- hromadné zrušení a smazání dnů: US-11
- přiřazení klienta kartotéky při potvrzení: US-16
- obsah auditních záznamů bez osobních údajů a nemožnost změnit audit: TK-06
- čtení auditního logu majitelkou: US-18

## Otázky pro zadavatele

Žádné.
