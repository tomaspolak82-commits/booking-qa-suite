# US-03: Lhůty pro rezervaci

Jako klient chci vědět, na které dny si ještě můžu masáž rezervovat, abych neposílal rezervaci, kterou majitelka nestihne zařídit.

## Kontext

Majitelka potřebuje čas na přípravu, proto se rezervuje nejpozději den předem do 18:00 (hodina je nastavitelná) a nejdál 90 dní dopředu (také nastavitelné). Na dnešek se rezervovat nedá nikdy. Lhůty se počítají podle kalendářního dne v pražském čase, ne podle pracovních dnů ani podle času v jiném místě světa.

Předpoklad testu: test řídí aktuální čas aplikace (ne jen prohlížeče); způsob určí příprava prostředí.

## Akceptační kritéria

- **AK1:** Když klient dnes v 17:59 odešle rezervaci na zítřek, pak projde. *(zdroj: R-05, R-05/AK1)*
- **AK2:** Když klient dnes v 18:00 odešle rezervaci na zítřek, pak neprojde. *(zdroj: R-05/AK2)*
- **AK3:** Když klient odešle rezervaci na dnešek, pak neprojde v žádnou hodinu. *(zdroj: R-05/AK3)*
- **AK4:** Když klient odešle rezervaci na den „dnes + 90 dní“, pak projde; na den „dnes + 91 dní“ neprojde. *(zdroj: R-05/AK4)*
- **AK5:** Když je odeslání v neděli v 17:59 a termín je v pondělí, pak projde; v neděli v 18:00 neprojde. Víkend a zavřené dny uzávěrku neposouvají. *(zdroj: R-05/AK7)*
- **AK6:** Když klient odešle rezervaci v nejbližší budoucí den přechodu na letní čas (poslední neděle v březnu) v 17:59 pražského času a cílem rezervace je následující den (pondělí), pak projde; v 18:00 neprojde. *(zdroj: R-05/AK6)*
- **AK7:** Když klient odešle rezervaci v nejbližší budoucí den přechodu na zimní čas (poslední neděle v říjnu) v 17:59 pražského času a cílem rezervace je následující den (pondělí), pak projde; v 18:00 neprojde. *(zdroj: R-05/AK6)*
- **AK8:** Když mezi dnem odeslání a dnem „dnes + 90 dní“ leží přechod na letní nebo zimní čas (čas aplikace se nastaví před nejbližší přechod), pak rezervace na den „dnes + 90 dní“ projde a na „dnes + 91 dní“ neprojde; dny se počítají kalendářně v pražském čase, ne po 24 hodinách. *(zdroj: R-05/AK4, R-05/AK6)*
- **AK9:** Když je v Praze 00:30 (jinde ve světě je ještě předchozí den), pak se „dnešek“ počítá podle pražského dne: termín na tento pražský den neprojde, termín na následující pražský den projde, pokud není po uzávěrce. *(zdroj: R-05/AK6)*
- **AK10:** Když je den „dnes + 90 dní“ zavřený, pak se nenabídne žádný čas; den „dnes + 91 dní“ se nenabídne ani tak. *(zdroj: R-05/AK8)*

## Mimo rozsah

- změna hodiny uzávěrky a nejzazšího termínu v nastavení (30 dní, 12:00): US-15
- ruční zápis a úprava majitelkou po uzávěrce (s upozorněním): US-12
- samotný výpočet volných časů dne: US-02 a US-04

## Otázky pro zadavatele

Žádné.
