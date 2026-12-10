# US-17: Karta klienta, poznámky a smazání klienta

Jako majitelka chci mít kartotéku klientů s kontakty, historií rezervací a soukromými poznámkami k masážím, abych si před další masáží pamatovala, co se masírovalo a na co si dát pozor.

## Kontext

Kartotéka je seznam klientů, z něhož se otevírá karta jednoho klienta. Poznámky vidí jen majitelka a do auditního logu se jejich text nezapisuje. Klient v kartotéce vzniká jen potvrzením rezervace, ručním zápisem nebo volbou „Nový klient“ v detailu potvrzené rezervace; smazat jde jen klienta, který nemá žádnou rezervaci.

## Akceptační kritéria

- **AK1:** Když majitelka otevře seznam klientů, pak vidí všechny klienty abecedně podle jména s telefonem, každého s odkazem na jeho kartu; seznam nemá hledání ani stránkování. *(zdroj: M-6/AK3)*
- **AK2:** Když majitelka hledá způsob, jak klienta založit samostatně, pak žádný není; klient vznikne jen potvrzením rezervace, ručním zápisem nebo volbou „Nový klient“ v detailu potvrzené rezervace. *(zdroj: M-6/AK3)*
- **AK3:** Když majitelka upraví na kartě jméno a telefon (např. `777 123 456`), pak se kontakty uloží; telefon o 8 číslicích nebo prázdné jméno se neuloží. *(zdroj: M-6/AK4)*
- **AK4:** Když majitelka zadá na kartě telefon o 10 číslicích, s předvolbou `00420…`, s předvolbou `+421…`, s první číslicí 0 nebo s písmeny, pak se každý z těchto telefonů neuloží (stejná kontrola jako u klienta). *(zdroj: M-6/AK4, R-08/AK1)*
- **AK5:** Když majitelka zadá na kartě jméno o 100 znacích, pak se uloží; jméno o 101 znacích se neuloží. *(zdroj: M-6/AK4, R-09/AK1)*
- **AK6:** Když majitelka zadá na kartě adresu o 5 znacích nebo o 200 znacích bez mezer na okrajích, pak se uloží. *(zdroj: M-6/AK4)*
- **AK7:** Když majitelka zadá na kartě adresu o 4 nebo 201 znacích, pak se neuloží. *(zdroj: M-6/AK4)*
- **AK8:** Když majitelka zadá na kartě adresu `  abcd  ` (po odstranění mezer na okrajích 4 znaky) nebo adresu jen z mezer, pak se neuloží. *(zdroj: M-6/AK4)*
- **AK9:** Když majitelka na kartě vymaže pole adresy a uloží, pak se adresa odstraní. *(zdroj: M-6/AK4)*
- **AK10:** Když majitelka odešle úpravu karty ze zastaralého formuláře (karta se mezitím změnila), pak se úprava neuloží. *(zdroj: M-6/AK4)*
- **AK11:** Když majitelka otevře kartu klienta, pak historie ukáže všechny rezervace klienta ve všech stavech, nejnovější první, každou s odkazem na detail. *(zdroj: M-6/AK4)*
- **AK12:** Když majitelka začne přidávat poznámku, pak je datum masáže předvyplněné dnešním dnem. *(zdroj: M-6/AK5)*
- **AK13:** Když majitelka přidá poznámku o 2 000 znacích, pak se uloží; poznámka o 2 001 znacích nebo prázdná se neuloží. *(zdroj: M-6/AK5)*
- **AK14:** Když majitelka přidá poznámku o 1 znaku, pak se uloží. *(zdroj: M-6/AK5)*
- **AK15:** Když majitelka přidá poznámku, pak se uloží bez vazby na rezervaci. *(zdroj: M-6/AK5)*
- **AK16:** Když majitelka poznámku upraví nebo smaže, pak se změna na kartě projeví a poznámky jsou na kartě seřazené od nejnovější. *(zdroj: M-6/AK5)*
- **AK17:** Když majitelka přidá, upraví nebo smaže poznámku nebo upraví kartu klienta, pak žádný auditní záznam klienta ani poznámky neobsahuje text poznámky ani kontakty klienta (ověřeno v databázi). *(zdroj: M-6/AK5)*
- **AK18:** Když majitelka u klienta bez jakékoli rezervace (ani zrušené) vybere smazání, pak aplikace ukáže otázku s počtem jeho poznámek; po potvrzení se smaže karta i poznámky a zapíše se jeden záznam `client.deleted` s počtem poznámek, bez osobních údajů a bez textu poznámek. *(zdroj: M-6/AK8)*
- **AK19:** Když se karta nebo poznámka klienta změní mezi zobrazením otázky a potvrzením smazání, pak se nesmaže nic a otázka se ukáže znovu. *(zdroj: M-6/AK8)*
- **AK20:** Když má klient aspoň jednu rezervaci (i zrušenou), pak ho smazat nejde, ani přímo v databázi pod účtem aplikace. *(zdroj: M-6/AK3, M-6/AK8)*
- **AK21:** Když se smazání klienta potká současně s přiřazením rezervace tomuto klientovi, pak vyhraje jedna operace a u druhé se objeví srozumitelná hláška, nikdy technická chyba. *(zdroj: M-6/AK8)*
- **AK22:** Když se smazání klienta potká současně s potvrzením rezervace přiřazené tomuto klientovi, pak vyhraje jedna operace a u druhé se objeví srozumitelná hláška, nikdy technická chyba. *(zdroj: M-6/AK8)*
- **AK23:** Když se smazání klienta potká současně s ručním zápisem rezervace pro tohoto klienta, pak vyhraje jedna operace a u druhé se objeví srozumitelná hláška, nikdy technická chyba. *(zdroj: M-6/AK8)*
- **AK24:** Když se smazání klienta potká současně s přidáním poznámky k tomuto klientovi, pak vyhraje jedna operace a u druhé se objeví srozumitelná hláška, nikdy technická chyba. *(zdroj: M-6/AK8)*
- **AK25:** Když při smazání klienta selže zápis auditu, pak karta i poznámky zůstanou. *(zdroj: M-6/AK8)*
- **AK26:** Když majitelka otevře seznam klientů, pak jsou klienti bez rezervací označeni „bez rezervací“. *(zdroj: M-6/AK9)*
- **AK27:** Když majitelka otevře výpis auditu, pak je u záznamů smazaného klienta napsáno „smazaný klient“. *(zdroj: M-6/AK9)*
- **AK28:** Když majitelka na kartě zadá telefon v jiném zápisu (např. `+420777123456`), pak se uloží a na kartě se ukáže ve tvaru `777 123 456`. *(zdroj: M-6/AK4)* *(kód: app_src/src/modules/clients/api.ts:101)*

## Mimo rozsah

- přiřazení rezervace ke klientovi při potvrzení a v detailu: US-16
- filtr auditu podle klienta a čtení auditního logu: US-18
- oprávnění kartotéky (bez přihlášení nic nevrátí): TK-02
- obsah auditních záznamů obecně: TK-06

## Otázky pro zadavatele

Žádné.
