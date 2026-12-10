# US-04: Začátky masáží a mezery mezi masážemi

Jako klient chci, aby se mi nabízely jen začátky, které do dne rozumně zapadají, abych se nedostal do času, kdy masérka nestihne přijet nebo se připravit.

## Kontext

Masáž smí začínat jen v pravidelných časech (výchozí interval 30 minut, počítaný od začátku pracovní doby dne). Mezi dvěma masážemi musí být mezera: když je aspoň jedna z nich u klienta, je to pauza na přesun (výchozí 30 minut), když jsou obě u nás, je to pauza u nás (výchozí 0). Před první a po poslední masáži dne se mezera nevyžaduje. Klient mezery nevidí, jen se mu určité časy nenabídnou.

## Akceptační kritéria

- **AK1:** Když jsou obě masáže u nás a pauza u nás je 0 (výchozí), pak se po rezervaci 9:00–10:00 nabídne další masáž od 10:00 a odeslání na 10:00 projde. *(zdroj: R-02, R-02/AK1)*
- **AK2:** Když je aspoň jedna masáž u klienta a pauza na přesun je 30 minut, pak mezera 29 minut neprojde a mezera 30 minut projde. *(zdroj: R-02/AK2)*
- **AK3:** Když je pauza na přesun 30 minut, pak platí v obou směrech: po masáži u klienta i před masáží u klienta, a to jak vůči masáži u nás, tak vůči masáži u klienta. *(zdroj: R-02/AK3)*
- **AK4:** Když je masáž u klienta hned na začátku a hned na konci pracovní doby, pak projde, protože před první a po poslední masáži dne se mezera nevyžaduje. *(zdroj: R-02/AK4)*
- **AK5:** Když je pauza u nás 15 minut a interval 30, pak se po masáži u nás 9:00–10:00 další masáž u nás od 10:00 nenabídne a odeslání neprojde; od 10:30 projde. *(zdroj: R-02/AK6)*
- **AK6:** Když existuje blokace od 12:00, pak masáž u klienta končící ve 12:00 projde bez pauzy před blokací. *(zdroj: R-02/AK7)*
- **AK7:** Když je interval začátků 30 minut a den začíná v 9:00, pak se nabízí 9:00 a 9:30; čas 9:15 se nenabízí a odeslání na 9:15 neprojde. *(zdroj: R-03, R-03/AK1)*
- **AK8:** Když pracovní doba dne začíná v 9:15, pak se při intervalu 30 minut nabízí 9:15, 9:45 a další; interval se počítá od začátku pracovní doby tohoto dne. *(zdroj: R-03/AK2)*
- **AK9:** Když existuje rezervace 10:00–10:45 (45minutová služba, pauza 0), pak mřížka zůstane stejná: další nabízený začátek je 11:00, ne 10:45. *(zdroj: R-03/AK4)*
- **AK10:** Když je den přechodu na letní nebo zimní čas (2026-03-29, 2026-10-25), pak se nabízí stejná mřížka v pražském čase jako v jiné dny. *(zdroj: R-16/AK4)*
- **AK11:** Když je pracovní doba toho dne od 0:00 do 24:00, pak se 2026-03-29 nenabídne čas, který v Praze neexistuje (2:00 a 2:30), a 2026-10-25 se nenabídne čas, který se opakuje (2:00 a 2:30). *(zdroj: R-16/AK4)*

## Mimo rozsah

- změna pauz a intervalu v nastavení (0 a 60 minut, interval 15): US-15
- překryv rezervací a blokace jako takové (obsazený čas): US-02
- ruční zápis majitelky s kratší pauzou nebo mimo mřížku (s upozorněním): US-12
- ukládání a zobrazování času (uložení v UTC, letní a zimní čas u rezervací): TK-05

## Otázky pro zadavatele

- **Q1:** Mezera mezi masážemi se v kódu nevyžaduje, když sousední masáž leží v jiném pražském dni (`app_src/src/modules/bookings/domain/availability.ts:120-121`). Specifikace říká jen „před první a po poslední masáži dne se mezera nevyžaduje“ (R-02), takže to odpovídá, ale pro pracovní dobu do 24:00 a od 0:00 to znamená, že masáž končící v 24:00 u klienta a další začínající v 0:00 následujícího dne spolu nemají žádnou pauzu. Návrh: ponechat, je to přímý důsledek R-02.
