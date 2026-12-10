# US-03: Lhůty pro rezervaci

Jako klient chci vědět, na které dny si ještě můžu masáž rezervovat, abych neposílal rezervaci, kterou majitelka nestihne zařídit.

## Kontext

Majitelka potřebuje čas na přípravu, proto se rezervuje nejpozději den předem do 18:00 (hodina je nastavitelná) a nejdál 90 dní dopředu (také nastavitelné). Na dnešek se rezervovat nedá nikdy. Lhůty se počítají podle kalendářního dne v pražském čase, ne podle pracovních dnů ani podle času serveru.

## Akceptační kritéria

- **AK1:** Když klient dnes v 17:59 odešle rezervaci na zítřek, pak projde. *(zdroj: R-05, R-05/AK1)*
- **AK2:** Když klient dnes v 18:00 odešle rezervaci na zítřek, pak neprojde. *(zdroj: R-05/AK2)*
- **AK3:** Když klient odešle rezervaci na dnešek, pak neprojde v žádnou hodinu. *(zdroj: R-05/AK3)*
- **AK4:** Když klient odešle rezervaci na den „dnes + 90 dní“, pak projde; na den „dnes + 91 dní“ neprojde. *(zdroj: R-05/AK4)*
- **AK5:** Když je odeslání v neděli v 17:59 a termín je v pondělí, pak projde; v neděli v 18:00 neprojde. Víkend a zavřené dny uzávěrku neposouvají. *(zdroj: R-05/AK7)*
- **AK6:** Když se odeslání provede v den přechodu na letní čas (2026-03-29) a hraniční čas je 17:59 a 18:00 pražského času, pak 17:59 projde a 18:00 neprojde. *(zdroj: R-05/AK6)*
- **AK7:** Když je v Praze 00:30 (v UTC je to ještě předchozí den), pak se „dnešek“ počítá podle pražského dne: termín na tento pražský den neprojde, termín na následující pražský den projde, pokud není po uzávěrce. *(zdroj: R-05/AK6)*
- **AK8:** Když je den „dnes + 90 dní“ zavřený, pak se nenabídne žádný čas; den „dnes + 91 dní“ se nenabídne ani tak. *(zdroj: R-05/AK8)*

## Mimo rozsah

- změna hodiny uzávěrky a nejzazšího termínu v nastavení (30 dní, 12:00): US-15
- ruční zápis a úprava majitelkou po uzávěrce (s upozorněním): US-12
- samotný výpočet volných časů dne: US-02 a US-04

## Otázky pro zadavatele

- **Q1:** Seznam dnů k výběru obsahuje i zítřek po uzávěrce (po 18:00 je v nabídce, ale ukáže „V tento den není volný termín.“; `app_src/src/modules/bookings/domain/availability.ts:47-50`, `:56`). Specifikace říká jen, že rezervace po uzávěrce neprojde (R-05/AK2), o seznamu dnů mlčí. Návrh: ponechat; klient uvidí obecnou větu bez důvodu.
- **Q2:** Odeslání po uzávěrce nebo na nepovolený den vrací vlastní hlášky („Na tento den už rezervaci přijmout nemůžeme. Vyberte prosím pozdější den.“, „Tak daleko dopředu zatím rezervace nepřijímáme. Vyberte prosím dřívější den.“; `app_src/src/texts/cs.ts:441-442`). Specifikace texty neurčuje. Návrh: v AK nepsat přesné znění, jen „neprojde“; texty nechat jako provizorní.
