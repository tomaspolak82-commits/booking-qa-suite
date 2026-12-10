# US-04: Začátky masáží a mezery mezi masážemi

Jako klient chci, aby se mi nabízely jen začátky, které do dne rozumně zapadají, abych se nedostal do času, kdy masérka nestihne přijet nebo se připravit.

## Kontext

Masáž smí začínat jen v pravidelných časech (výchozí interval 30 minut, počítaný od začátku pracovní doby dne). Mezi dvěma masážemi musí být mezera: když je aspoň jedna z nich u klienta, je to pauza na přesun (výchozí 30 minut), když jsou obě u nás, je to pauza u nás (výchozí 0). Před první a po poslední masáži dne se mezera nevyžaduje. Klient mezery nevidí, jen se mu určité časy nenabídnou.

Předpoklad testu: test řídí aktuální čas aplikace (ne jen prohlížeče); způsob určí příprava prostředí.

## Akceptační kritéria

- **AK1:** Když jsou obě masáže u nás a pauza u nás je 0 (výchozí), pak se po rezervaci 9:00–10:00 nabídne další masáž od 10:00 a odeslání na 10:00 projde. *(zdroj: R-02, R-02/AK1)*
- **AK2:** Když je aspoň jedna masáž u klienta a pauza na přesun je 30 minut, pak nový začátek zůstává v mřížce začátků a liší se jen konec sousední rezervace (ta se připraví přímo v testovacích datech): mezera 29 minut neprojde a mezera 30 minut projde, takže se kladná a záporná varianta liší jen touto jednou minutou. *(zdroj: R-02/AK2)*
- **AK3:** Když je pauza na přesun 30 minut a existuje 60minutová masáž u klienta 9:00–10:00, pak masáž u nás začínající v 10:00 neprojde (chybí pauza) a v 10:30 projde. *(zdroj: R-02/AK3)*
- **AK4:** Když je pauza na přesun 30 minut a existuje 60minutová masáž u nás 9:00–10:00, pak masáž u klienta začínající v 10:00 neprojde (chybí pauza) a v 10:30 projde. *(zdroj: R-02/AK3)*
- **AK5:** Když je masáž u klienta hned na začátku a hned na konci pracovní doby, pak projde, protože před první a po poslední masáži dne se mezera nevyžaduje. *(zdroj: R-02/AK4)*
- **AK6:** Když je pauza u nás 15 minut a interval 30, pak se po masáži u nás 9:00–10:00 další masáž u nás od 10:00 nenabídne a odeslání neprojde; od 10:30 projde. *(zdroj: R-02/AK6)*
- **AK7:** Když existuje blokace od 12:00, pak masáž u klienta končící ve 12:00 projde bez pauzy před blokací. *(zdroj: R-02/AK7)*
- **AK8:** Když je interval začátků 30 minut a den začíná v 9:00, pak se nabízí 9:00 a 9:30; čas 9:15 se nenabízí a odeslání na 9:15 neprojde. *(zdroj: R-03, R-03/AK1)*
- **AK9:** Když pracovní doba dne začíná v 9:15, pak se při intervalu 30 minut nabízí 9:15, 9:45 a další; interval se počítá od začátku pracovní doby tohoto dne. *(zdroj: R-03/AK2)*
- **AK10:** Když existuje rezervace 10:00–10:45 (45minutová služba, pauza 0), pak mřížka zůstane stejná: další nabízený začátek je 11:00, ne 10:45. *(zdroj: R-03/AK4)*
- **AK11:** Když je nejbližší budoucí den přechodu na letní čas (poslední neděle v březnu) nebo na zimní čas (poslední neděle v říjnu), pak se v ten den nabízí stejná mřížka v pražském čase jako v jiné dny. *(zdroj: R-16/AK4)*
- **AK12:** Když je pracovní doba v nejbližší budoucí den přechodu na letní čas (poslední neděle v březnu) od 0:00 do 24:00, pak se nenabídne čas, který v Praze neexistuje (2:00 a 2:30); v nejbližší budoucí den přechodu na zimní čas (poslední neděle v říjnu) se při téže pracovní době nenabídne čas, který se opakuje (2:00 a 2:30). *(zdroj: R-16/AK4)*

## Mimo rozsah

- změna pauz a intervalu v nastavení (0 a 60 minut, interval 15): US-15
- překryv rezervací a blokace jako takové (obsazený čas): US-02
- ruční zápis majitelky s kratší pauzou nebo mimo mřížku (s upozorněním): US-12
- ukládání a zobrazování času (uložení v UTC, letní a zimní čas u rezervací): TK-05

## Otázky pro zadavatele

Žádné.
