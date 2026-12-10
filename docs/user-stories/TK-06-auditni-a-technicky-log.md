# TK-06: Auditní a technický log

## Kontext

Auditní log je pro majitelku: zapisuje se v téže transakci jako změna, takže se uloží obojí, nebo nic, a neobsahuje osobní údaje klientů. Technický log je pro správce: zapisuje chyby serveru jen s povolenými poli. Kritérium ověřuje, co a kdy se do auditu zapíše, že tabulka auditu zůstane jen pro čtení pro účet aplikace a že do technického logu neuniknou osobní ani tajné údaje. Čitelnost výpisu a filtry jsou ve story US-18.

## Navázáno na

US-18, US-05, US-10, US-14, US-15

## Akceptační kritéria

- **AK1:** Když klient odešle platnou rezervaci, pak v databázi přibude právě jedna rezervace a právě jeden auditní záznam o jejím vytvoření (kdo = klient, kdy, co), oba uložené v téže transakci. *(zdroj: L-1/AK1)* *(vrstva: databáze)*
- **AK2:** Když majitelka potvrdí čekající rezervaci, pak auditní záznam obsahuje stav před i po („čeká na potvrzení“ → „potvrzená“) a údaj, že změnu provedla majitelka. *(zdroj: L-1/AK2)* *(vrstva: databáze)*
- **AK3:** Když se změna neuloží (např. odeslání rezervace na obsazený čas), pak nevznikne žádný auditní záznam. *(zdroj: L-1/AK3)* *(vrstva: databáze)*
- **AK4:** Když při ukládání rezervace selže zápis auditního záznamu (simulovaná chyba, např. záznam porušující omezení tabulky), pak se neuloží ani rezervace a klient dostane srozumitelnou hlášku s kontaktem. *(zdroj: L-1/AK3)* *(vrstva: databáze, kód)*
- **AK5:** Když majitelka změní službu, aktivuje ji, deaktivuje nebo smaže, nebo změní rozvrh, pravidla či kontakt, pak vznikne v téže transakci auditní záznam se stavem před a po a jen se změněnými hodnotami. *(zdroj: L-1/AK4)* *(vrstva: databáze)*
- **AK6:** Když majitelka uloží formulář nastavení nebo služby beze změny hodnot, pak se počet auditních záznamů nezmění. *(zdroj: L-1/AK4)* *(vrstva: databáze)*
- **AK7:** Když při změně služby, rozvrhu, pravidel nebo kontaktu selže zápis auditního záznamu (simulovaná chyba), pak se změna neuloží a hodnota v databázi zůstane původní. *(zdroj: L-1/AK4)* *(vrstva: databáze, kód)*
- **AK8:** Když klient vytvoří rezervaci „U klienta“, pak auditní záznam o vytvoření obsahuje i místo. *(zdroj: L-1/AK5)* *(vrstva: databáze)*
- **AK9:** Když majitelka změní limit rezervací na telefon z 2 na 3, pak vznikne záznam o změně pravidel jen s hodnotou limitu před a po. *(zdroj: L-1/AK5)* *(vrstva: databáze)*
- **AK10:** Když se provedou všechny akce s rezervacemi (vytvoření, potvrzení, úprava jména, telefonu, adresy a poznámky, zrušení, smazání), pak žádný auditní záznam `booking.*` neobsahuje jméno, telefon, adresu ani poznámku klienta, ani jako text uvnitř hodnoty. *(zdroj: M-11/AK2)* *(vrstva: databáze)*
- **AK11:** Když majitelka změní jméno, telefon, adresu nebo poznámku v rezervaci, pak se do auditu zapíše jen informace, že se pole změnilo, bez hodnot před a po. *(zdroj: M-11/AK2)* *(vrstva: databáze)*
- **AK12:** Když se pod účtem aplikace pokusí o `UPDATE` nebo `DELETE` záznam auditního logu, pak databáze operaci odmítne chybou a záznam zůstane. *(zdroj: M-11/AK2)* *(vrstva: databáze)*
- **AK13:** Když se spustí migrace nad databází, která obsahuje starý auditní záznam rezervace se jménem klienta, pak po migraci záznam jméno ani jiný osobní údaj neobsahuje. *(zdroj: M-11/AK2)* *(vrstva: databáze)*
- **AK14:** Když server zapíše chybu, do jejíž zprávy je nastražené jméno, telefon, heslo, token a adresa databáze, pak výstup technického logu obsahuje jen povolená pole (kód události, operaci, náhodné ID) a žádná z nastražených hodnot v něm není. *(zdroj: L-2/AK1, L-2)* *(vrstva: kód)*
- **AK15:** Když operace skončí neočekávanou chybou serveru, pak v technickém logu vznikne záznam (kód události, operace, náhodné ID) a klient v odpovědi nedostane text chyby ani technické údaje. *(zdroj: L-2)* *(vrstva: API, kód)*

## Mimo rozsah

- Čitelný český výpis auditu, stránkování, filtry a rozbor „před → po“ pro majitelku: US-18.
- Smazání rezervace a zápis `booking.deleted`, text „smazaná rezervace“ ve výpisu: US-10 a US-18.
- Audit klientů a poznámek bez osobních údajů a textu poznámek (M-6/AK5): US-17.
- Index tabulky auditu v databázi (L-3/AK1) a uložení technického logu u hostingu: US-18 a provoz.

## Otázky pro zadavatele

- **Q1:** Technický log kromě povolených polí uvedených ve specifikaci (kód události, operace, náhodné ID) vypisuje i `level` a `dbCode` (pětimístný kód chyby databáze, např. 23505), viz `app_src/src/shared/log.ts:14-28`. Specifikace L-2/AK1 tato dvě pole nezmiňuje. Návrh: doplnit do specifikace jako povolená pole (neobsahují osobní údaje) a test AK14 nechat akceptovat přesně pole `level`, `event`, `operation`, `dbCode` a `id`.
