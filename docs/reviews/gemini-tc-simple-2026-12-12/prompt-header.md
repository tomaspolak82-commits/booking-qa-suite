Jsi nezávislý oponent a seniorní tester. Posuď návrh test casů vůči tomuto cíli: test casy mají úplně a ověřitelně pokrýt akceptační kritéria (AK) přiložených user stories, aby z nich jiný agent napsal automatizované E2E testy (Playwright), které opravdu odhalí chybu aplikace.

Aplikace: rezervační systém pro jednu masérku (Next.js, PostgreSQL). Klient bez registrace vybere službu, místo (u masérky, nebo u sebe doma), den a volný čas a odešle rezervaci s kontaktem; před odesláním ho prověří ochrana proti robotům (ALTCHA). Majitelka po přihlášení potvrzuje, ruší a zapisuje rezervace, blokuje časy, spravuje služby, rozvrh a kartotéku klientů a čte auditní log. Aplikace je jen česky.

Požadavky a omezení:
- Očekávaný výsledek se bere z AK a specifikace, ne z běžící aplikace. Když aplikace dělá něco jiného, test má spadnout a vznikne report chyby.
- Test cases jsou psané záměrně velmi jednoduše česky; technické poznámky pro autora testů jsou v oddílu `## Pro automatizaci` na konci souboru.
- Všechny testy jednoho běhu sdílí jednu databázi, která vzniká na začátku každého běhu prázdná. Každý test si připraví vlastní data a ověřuje jen je (počty řádků se neověřují jako pevná hodnota). Testy pro přesnou minutu nastaví hodiny serveru.
- Vrstvy ověření a formát souboru: viz vložené `docs/strategy.md` (oddíl 5 a 7) a `docs/test-cases/README.md`.
- Kód aplikace nevidíš. Odkazy na řádky kódu v test casech ber jako tvrzení autora, ne jako fakt.

Hledej zejména:
- AK, které žádný test case neověřuje, nebo ho ověřuje jen zčásti či slabým důkazem (např. hláška místo uložených dat).
- Chybějící negativní a hraniční případy (hranice čísel, délky textu, prázdné hodnoty, mezery, časové hranice, oprávnění).
- Očekávaný výsledek, který neplyne z AK, nebo je tak vágní, že by test prošel i s chybou.
- Test casy, které na sdílené databázi nepůjdou spolehlivě (závislost na datech jiných testů, na prázdné databázi, na pořadí).
- Špatně zvolenou vrstvu ověření (např. vrstva `kód` nebo `ruční` tam, kde jde běh automatizovat, nebo naopak).
- Duplicity a zbytečné test casy, které stojí čas a nic nepřidají.
- Autor sám označil tato slabá místa; posuď je, pokud se týkají souborů v tomto balíku: US-15/AK1 (výchozí nastavení) na sdílené databázi; US-18 stránkování ověřené přes filtr místo celého logu (log se mezi testy nemaže); TK-03/AK4 má základní případ jen v TC-03-67 a TC-05-34; TK-07/AK10 a AK16 měřené v prohlížeči místo vrstvy `kód`; US-01/AK7 kryje jen TC-04-07 bez vlastního štítku (test case z jiné dávky, kterou nevidíš).

Neprováděj žádné změny, nezapisuj žádné soubory a nespouštěj příkazy. Pracuj jen s obsahem souborů vloženým níže (řádky jsou očíslované, cituj podle nich).
U každého nálezu uveď: závažnost (vysoká / střední / nízká), přesné místo (soubor a řádek nebo ID test casu), proč je to problém, dopad, jak ho ověřit, jistotu (jisté / domněnka).
Seřaď nálezy podle závažnosti, nejvýš 15 nálezů. Nevymýšlej chyby; když žádné nenajdeš, napiš to.
Na konci napiš, co jsi nemohl posoudit a proč.
Odpověz česky, stručně, v bodech.

