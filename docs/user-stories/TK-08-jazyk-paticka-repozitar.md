# TK-08: Jazyk, patička a repozitář

## Kontext

Drobná, ale důležitá pravidla celé aplikace: každá stránka má patičku „Ukázkový projekt – rezervace nejsou skutečné.“, aplikace je jen česky, v repozitáři nejsou hesla ani klíče a vzhled používá vlastní téma místo výchozí palety Tailwindu. Kritérium ověřuje tato pravidla jednoduchými kontrolami nad stránkami a nad kódem.

## Navázáno na

US-01, US-05, US-08

## Akceptační kritéria

- **AK1:** Když se otevře stránka klienta (úvodní stránka, potvrzení po odeslání, chybová stránka „Stránka nenalezena“), pak je v patičce věta „Ukázkový projekt – rezervace nejsou skutečné.“. *(zdroj: R-19)* *(vrstva: E2E)*
- **AK2:** Když se otevře přihlašovací stránka správy a kterákoli stránka správy po přihlášení, pak je v patičce věta „Ukázkový projekt – rezervace nejsou skutečné.“ právě jednou. *(zdroj: R-19)* *(vrstva: E2E)*
- **AK3:** Když se otevře kterákoli stránka, pak má dokument jazyk `cs` a prohlížeč s anglickým nastavením jazyka (Accept-Language en-US) ukáže stejné české texty. *(zdroj: N-4)* *(vrstva: E2E)*
- **AK4:** Když se projdou stránky klienta i správy, pak v nich není viditelný anglický text (nadpisy, popisky, tlačítka, hlášky). *(zdroj: N-4)* *(vrstva: E2E, ruční)*
- **AK5:** Když se v repozitáři spustí skenování hesel a klíčů (gitleaks v pevně zvolené verzi) lokálně i v automatickém ověření při nahrání, pak nenajde žádné heslo, klíč ani token. *(zdroj: Z-4)* *(vrstva: kód)*
- **AK6:** Když se vypíšou soubory sledované v repozitáři, pak mezi nimi není žádný soubor s lokálními tajnými hodnotami (např. `.env.local`). *(zdroj: Z-4)* *(vrstva: kód)*
- **AK7:** Když se zkontroluje kód vzhledu, pak je výchozí paleta Tailwindu vypnutá a v kódu jsou jen barvy, písma a mezery z vlastního tématu (žádná třída výchozí barvy typu `bg-blue-500`). *(zdroj: N-3/AK1)* *(vrstva: kód)*

## Mimo rozsah

- Výtvarný vkus (vzhled bez typického AI stylu, N-3) nejde ověřit testem; ověřitelná je jen kontrola vlastního tématu (AK7).
- Všechny texty v jednom souboru (zásada architektury): není požadavek z této skupiny.
- Přístupnost, kontrast a responzivita: TK-07.

## Otázky pro zadavatele

- **Q1:** Formuláře správy mají pole s atributem `required` (např. `app_src/src/app/sprava/nastaveni/rules-form.tsx:36`), takže při prázdném poli ukáže prohlížeč vlastní bublinu v jazyce prohlížeče, ne v češtině z aplikace. Specifikace N-4 říká „Jen čeština“, o bublinách prohlížeče mlčí. Návrh: v testech ověřovat jen texty aplikace; bubliny prohlížeče nezahrnout (jazyk závisí na prohlížeči majitelky).
