# US-02: Nabídka volných časů v den

Jako klient chci po výběru služby, místa a dne vidět jen volné časy jako velká tlačítka, abych si bez zbytečného hledání vybral termín, který opravdu jde rezervovat.

## Kontext

Klient vybere službu, místo a den, který je od zítřka do nejzazšího termínu. Aplikace mu ukáže jen časy, kdy masáž celá vyjde do pracovní doby a nepřekrývá se s jinou rezervací ani s blokací majitelky. Obsazené časy se vůbec nezobrazují a klient se z nabídky nedozví nic o cizích rezervacích. Když v den volný čas není, dostane jen krátkou větu bez důvodu.

## Akceptační kritéria

- **AK1:** Když klient vybere službu a den (od zítřka do nejzazšího termínu), pak se zobrazí jen volné časy pro tuto službu jako tlačítka a obsazené ani nedostupné časy se nezobrazí. *(zdroj: F-3, F-3/AK1)*
- **AK2:** Když existuje rezervace ve stavu `čeká na potvrzení`, pak se její čas jinému klientovi nenabídne a odeslání na tento čas neprojde. *(zdroj: R-01, R-01/AK1)*
- **AK3:** Když existuje potvrzená rezervace, pak její čas obsadí stejně jako čekající: nenabídne se a odeslání na něj neprojde. *(zdroj: R-01/AK2)*
- **AK4:** Když majitelka zablokuje úsek dne, pak se tento čas nenabídne a odeslání na něj neprojde. *(zdroj: R-01/AK3)*
- **AK5:** Když majitelka rezervaci zruší, pak se její čas znovu nabízí. *(zdroj: R-01/AK4)*
- **AK6:** Když jedna rezervace končí v 10:00 a další má začínat v 10:00, pak se nepřekrývají a při pauze 0 projdou obě; když se překrývají o 1 minutu, odeslání neprojde. *(zdroj: R-01/AK5)*
- **AK7:** Když byla rezervace zrušena, pak neobsazuje ani mezeru za sebou: znovu se nabízí i čas, který blokovala její pauza. *(zdroj: R-01/AK9)*
- **AK8:** Když si klient prohlíží nabídku nebo odešle rezervaci, pak stránka (včetně skrytých dat v ní) ani odpověď aplikace na odeslání neobsahují jméno, telefon, adresu, poznámku, službu ani čas cizí rezervace nebo blokace a obsazený čas v nich není ani skrytý; ověřuje se na jednoznačných testovacích údajích a obsazený čas se nekryje s žádným volným časem dne. *(zdroj: R-12, R-12/AK1)*
- **AK9:** Když ve zvoleném dni není žádný volný čas, pak stránka ukáže jen větu „V tento den není volný termín“ bez důvodu a bez dalších údajů. *(zdroj: R-12/AK2)*
- **AK10:** Když klient odešle rezervaci na čas, který je mezitím obsazený nebo nedostupný, pak hláška neobsahuje žádné údaje cizí rezervace ani blokace. *(zdroj: R-12/AK2)*
- **AK11:** Když má služba délku 60 minut a pracovní doba dne je 9:00–17:00, pak začátek v 16:00 projde a začátek v 16:30 neprojde. *(zdroj: R-04, R-04/AK1)*
- **AK12:** Když je začátek přesně v 9:00 (začátek pracovní doby), pak projde; čas před začátkem pracovní doby se nenabízí a odeslání na něj neprojde. *(zdroj: R-04/AK2)*
- **AK13:** Když je den zavřený, pak se nenabídne žádný čas. *(zdroj: R-04/AK3)*
- **AK14:** Když je služba delší než pracovní doba dne, nebo když má den celodenní blokaci, pak se nenabídne žádný čas. *(zdroj: R-04/AK4)*

## Mimo rozsah

- výběr služby a místa: US-01
- uzávěrka a nejzazší termín (kdy je den vůbec k dispozici): US-03
- mřížka začátků a mezery mezi masážemi: US-04
- vytváření a rušení blokací a rezervací majitelkou: US-13, US-10
- změna pracovní doby a nastavení: US-15

## Otázky pro zadavatele

- **Q1:** Výběr dne je v kódu seznam všech dnů od zítřka do nejzazšího termínu, tedy i dnů, na které se rezervovat nedá: zavřených dnů a zítřka po uzávěrce (`app_src/src/modules/bookings/domain/availability.ts:47-56`, `app_src/src/app/booking-section.tsx:77`). Takový den ukáže jen větu „V tento den není volný termín“. Specifikace říká jen, že klient vybírá den od zítřka do nejzazšího termínu (F-3/AK1) a že rezervace po uzávěrce neprojde (R-05/AK2). Návrh: ponechat (klient nevidí, proč den není k dispozici, což odpovídá R-12) a v testech to brát jako správné.
