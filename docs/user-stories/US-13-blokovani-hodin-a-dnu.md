# US-13: Blokování hodin a dnů

Jako majitelka chci zablokovat část dne nebo celý den, kdy nepracuji, abych v ten čas nedostávala rezervace a zároveň věděla, které už domluvené rezervace blokace zasáhne.

## Kontext

Majitelka blokuje dovolenou, lékaře nebo jiný čas mimo rozvrh. Blokovaný čas se klientům nenabídne. Blokaci smí zadat i přes rezervace, které už existují; aplikace ji nejdřív upozorní a vypíše dotčené klienty, nic sama neruší a klienty musí obvolat majitelka.

## Akceptační kritéria

- **AK1:** Když majitelka zablokuje úsek dne 13:00–15:00 (od–do po 5 minutách), pak se klientům čas v tomto úseku nenabídne a odeslání rezervace na něj neprojde. *(zdroj: M-5, M-5/AK1)*
- **AK2:** Když majitelka zablokuje úsek dne s časem, který není na 5minutovém kroku (např. 13:03–15:00), pak se blokace neuloží. *(zdroj: M-5/AK1)*
- **AK3:** Když majitelka zablokuje celý den, pak se klientům v tomto dni nenabídne žádný čas; i v den přechodu času (23 nebo 25 hodin) pokryje blokace celý pražský den. *(zdroj: M-5/AK1)*
- **AK4:** Když majitelka blokaci odstraní, pak se čas znovu nabízí klientům. *(zdroj: M-5/AK1)*
- **AK5:** Když se blokace překrývají (např. 13:00–15:00 a 14:00–16:00) a majitelka odstraní jen jednu, pak zůstane čas, který kryje druhá blokace, klientům nenabízený; po odstranění obou se čas znovu nabízí. *(zdroj: M-5/AK1, M-5/AK2)*
- **AK6:** Když majitelka blokaci vytvoří nebo odstraní, pak se každá z těchto akcí zapíše do auditního logu. *(zdroj: M-5/AK1)*
- **AK7:** Když majitelka zadá blokaci s koncem dřív než začátek (15:00–13:00) nebo se stejným koncem jako začátek (13:00–13:00), pak se blokace neuloží. *(zdroj: M-5/AK2)*
- **AK8:** Když majitelka zadá blokaci, která se překrývá s jinou blokací, pak se uloží. *(zdroj: M-5/AK2)*
- **AK9:** Když blokace zasahuje do čekající nebo potvrzené rezervace, pak aplikace před uložením upozorní a vypíše dotčené rezervace (jméno, čas, telefon); po potvrzení se blokace uloží a rezervace zůstanou beze změny. *(zdroj: R-14, R-14/AK1)*
- **AK10:** Když mezi zobrazením upozornění na dotčené rezervace a potvrzením blokace v jejím rozsahu přibude další čekající nebo potvrzená rezervace, pak potvrzení blokaci potichu neuloží a majitelka dostane nový seznam dotčených rezervací. *(zdroj: R-14/AK1)*
- **AK11:** Když blokace začíná přesně v čase, kdy končí rezervace (rezervace 10:00–11:00, blokace od 11:00), pak ji aplikace do seznamu dotčených rezervací nezařadí. *(zdroj: R-14/AK1)*
- **AK12:** Když dotčená rezervace je zrušená, pak ji aplikace do seznamu dotčených rezervací nezařadí. *(zdroj: R-14/AK1)*
- **AK13:** Když blokace nezasahuje do žádné čekající ani potvrzené rezervace, pak se uloží bez upozornění. *(zdroj: R-14/AK1)*
- **AK14:** Když majitelka zablokuje den nebo úsek v minulosti, pak se blokace uloží. *(zdroj: M-5/AK1)* *(kód: app_src/src/modules/bookings/api.ts:539)*

## Mimo rozsah

- zrušení všech rezervací dne při nemoci: US-11
- změna rozvrhu a upozornění na rezervace mimo nový rozvrh: US-15
- obsazování času blokací při tvorbě rezervace klientem (R-01/AK3): US-02
- blokace s koncem před začátkem nebo se stejným koncem přímo v databázi: TK-04

## Otázky pro zadavatele

Žádné.
