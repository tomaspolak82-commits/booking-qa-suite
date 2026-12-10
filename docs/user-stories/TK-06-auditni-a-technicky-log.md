# TK-06: Auditní a technický log

## Kontext

Auditní log je pro majitelku: zapisuje se v téže transakci jako změna, takže se uloží obojí, nebo nic, a neobsahuje osobní údaje klientů. Technický log je pro správce: zapisuje chyby serveru jen s povolenými poli. Kritérium ověřuje, co a kdy se do auditu zapíše, že tabulka auditu zůstane jen pro čtení pro účet aplikace a že do technického logu neuniknou osobní ani tajné údaje. Čitelnost výpisu a filtry jsou ve story US-18.

Předpoklad testu: test s migrací starého auditního záznamu (kritérium o migraci) potřebuje izolovanou databázi ve stavu před touto migrací.

## Navázáno na

US-18, US-05, US-10, US-14, US-15

## Akceptační kritéria

- **AK1:** Když klient odešle platnou rezervaci, pak v databázi přibude právě jedna rezervace a právě jeden auditní záznam o jejím vytvoření (kdo = klient, kdy, co), oba uložené v téže transakci. *(zdroj: L-1/AK1)* *(vrstva: databáze)*
- **AK2:** Když majitelka potvrdí čekající rezervaci, pak auditní záznam obsahuje stav před i po („čeká na potvrzení“ → „potvrzená“) a údaj, že změnu provedla majitelka. *(zdroj: L-1/AK2)* *(vrstva: databáze)*
- **AK3:** Když se změna neuloží (např. odeslání rezervace na obsazený čas), pak nevznikne žádný auditní záznam. *(zdroj: L-1/AK3)* *(vrstva: databáze)*
- **AK4:** Když při ukládání rezervace selže zápis auditního záznamu (simulovaná chyba, např. záznam porušující omezení tabulky), pak se neuloží ani rezervace a klient dostane srozumitelnou hlášku s kontaktním telefonem. *(zdroj: L-1/AK3, R-11/AK1)* *(vrstva: API, databáze, kód)*
- **AK5:** Když majitelka změní službu, aktivuje ji, deaktivuje nebo smaže, nebo změní rozvrh, pravidla či kontakt, pak vznikne v téže transakci auditní záznam se stavem před a po a jen se změněnými hodnotami. *(zdroj: L-1/AK4)* *(vrstva: databáze)*
- **AK6:** Když majitelka uloží formulář nastavení nebo služby beze změny hodnot, pak se počet auditních záznamů nezmění. *(zdroj: L-1/AK4)* *(vrstva: databáze)*
- **AK7:** Když při změně služby, rozvrhu, pravidel nebo kontaktu selže zápis auditního záznamu (simulovaná chyba), pak se změna neuloží a hodnota v databázi zůstane původní. *(zdroj: L-1/AK4)* *(vrstva: databáze, kód)*
- **AK8:** Když klient vytvoří rezervaci „U klienta“, pak auditní záznam o vytvoření obsahuje i místo. *(zdroj: L-1/AK5)* *(vrstva: databáze)*
- **AK9:** Když majitelka změní limit rezervací na telefon z 2 na 3, pak vznikne záznam o změně pravidel jen s hodnotou limitu před a po. *(zdroj: L-1/AK5)* *(vrstva: databáze)*
- **AK10:** Když se provedou akce s rezervací (vytvoření, potvrzení, úprava jména, telefonu, adresy a poznámky, zrušení a smazání), pak žádný auditní záznam `booking.*` neobsahuje jméno, telefon, adresu ani poznámku klienta, ani jako text uvnitř hodnoty. *(zdroj: M-11/AK2)* *(vrstva: databáze)*
- **AK11:** Když majitelka zapíše rezervaci ručně, pak auditní záznam o ní neobsahuje jméno, telefon, adresu ani poznámku klienta, ani jako text uvnitř hodnoty. *(zdroj: M-11/AK2)* *(vrstva: databáze)*
- **AK12:** Když majitelka přiřadí rezervaci ke klientovi (i při potvrzení, i změnou klienta v detailu), pak žádný auditní záznam `booking.*` neobsahuje jméno, telefon, adresu ani poznámku klienta, ani jako text uvnitř hodnoty. *(zdroj: M-11/AK2)* *(vrstva: databáze)*
- **AK13:** Když majitelka hromadně zruší rezervace několika dnů, pak žádný z vytvořených auditních záznamů `booking.*` neobsahuje jméno, telefon, adresu ani poznámku klienta, ani jako text uvnitř hodnoty. *(zdroj: M-11/AK2)* *(vrstva: databáze)*
- **AK14:** Když majitelka hromadně smaže zrušené rezervace, pak žádný z vytvořených auditních záznamů `booking.*` neobsahuje jméno, telefon, adresu ani poznámku klienta, ani jako text uvnitř hodnoty. *(zdroj: M-11/AK2)* *(vrstva: databáze)*
- **AK15:** Když majitelka změní jméno, telefon, adresu nebo poznámku v rezervaci, pak se do auditu zapíše jen informace, že se pole změnilo, bez hodnot před a po. *(zdroj: M-11/AK2)* *(vrstva: databáze)*
- **AK16:** Když se pod účtem aplikace pokusí o `UPDATE` nebo `DELETE` záznam auditního logu, pak databáze operaci odmítne chybou a záznam zůstane. *(zdroj: M-11/AK2)* *(vrstva: databáze)*
- **AK17:** Když se spustí migrace nad databází, která obsahuje starý auditní záznam rezervace se jménem klienta, pak po migraci záznam jméno ani jiný osobní údaj neobsahuje. *(zdroj: M-11/AK2)* *(vrstva: databáze)*
- **AK18:** Když se zkontrolují všechny akce, které kód zapisuje do auditu, pak má každá z nich svůj český text ve výpisu; nová akce bez textu způsobí, že kontrola selže. *(zdroj: M-9/AK1)* *(vrstva: kód)*
- **AK19:** Když se v katalogu databáze zkontrolují indexy tabulky auditního logu, pak existuje index podle data záznamu. *(zdroj: L-3/AK1)* *(vrstva: databáze)*
- **AK20:** Když se v katalogu databáze zkontrolují indexy tabulky auditního logu, pak existuje index podle typu záznamu. *(zdroj: L-3/AK1)* *(vrstva: databáze)*
- **AK21:** Když auditní log obsahuje 200 záznamů a načte se první stránka výpisu, pak dotaz do databáze vrátí nejvýš 51 řádků (50 zobrazených a jeden navíc, který jen zjistí, že existuje další stránka). *(zdroj: L-3/AK1)* *(vrstva: databáze, kód)*
- **AK22:** Když server zapíše chybu, do jejíž zprávy je nastražené jméno, telefon, heslo, token a adresa databáze, pak výstup technického logu obsahuje jen povolená pole (kód události, operaci, náhodné ID) a žádná z nastražených hodnot v něm není. *(zdroj: L-2/AK1, L-2)* *(vrstva: kód)*
- **AK23:** Když operace skončí neočekávanou chybou serveru, pak v technickém logu vznikne záznam jen s povolenými poli (kód události, operace, náhodné ID). *(zdroj: L-2)* *(vrstva: API, kód)*

## Mimo rozsah

- Čitelný český výpis auditu, stránkování, filtry a rozbor „před → po“ pro majitelku: US-18.
- Smazání rezervace a zápis `booking.deleted`, text „smazaná rezervace“ ve výpisu: US-10 a US-18.
- Audit klientů a poznámek bez osobních údajů a textu poznámek (M-6/AK5): US-17.
- Viditelná hranice 50 a 51 záznamů na stránce výpisu (L-3/AK1): US-18. Uložení technického logu u hostingu: provoz, mimo sadu testů.

## Otázky pro zadavatele

Žádné.
