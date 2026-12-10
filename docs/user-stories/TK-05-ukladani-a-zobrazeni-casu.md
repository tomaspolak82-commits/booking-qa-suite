# TK-05: Ukládání a zobrazení času

## Kontext

Časy rezervací se v databázi ukládají ve světovém čase (UTC) a lidem se ukazují v pražském čase (Europe/Prague). Dvakrát za rok se v Česku mění čas a rezervace se kvůli tomu nesmí posunout. Kritérium ověřuje uložení v databázi i zobrazení na obrazovkách klienta a majitelky, včetně dnů přechodu.

Předpoklad testu: test řídí aktuální čas aplikace (ne jen prohlížeče); způsob určí příprava prostředí.

Poznámka k přípravě testů: dny přechodu (poslední neděle v březnu a v říjnu) jsou neděle a výchozí rozvrh má neděli zavřenou. Test proto nejdřív neděli v nastavení otevře, nebo rezervaci zapíše ručně jako majitelka. Klient smí rezervovat nejvýš 90 dní dopředu (výchozí hodnota), jinou vzdálenost zajistí test nastavením nejzazšího termínu nebo ručním zápisem.

## Navázáno na

US-02, US-05, US-09, US-12

## Akceptační kritéria

- **AK1:** Když se v zimním období uloží rezervace na 10:00 pražského času, pak je v databázi uložená jako 09:00 UTC a na obrazovkách se ukáže jako 10:00. *(zdroj: R-16/AK1, R-16)* *(vrstva: databáze, E2E)*
- **AK2:** Když se v letním období uloží rezervace na 10:00 pražského času, pak je v databázi uložená jako 08:00 UTC a na obrazovkách se ukáže jako 10:00. *(zdroj: R-16/AK1, R-16)* *(vrstva: databáze, E2E)*
- **AK3:** Když je rezervace na den přechodu na letní čas (nejbližší budoucí poslední neděle v březnu) a klient zvolil 10:00, pak se na potvrzení i v přehledu majitelky ukáže 10:00. *(zdroj: R-16/AK2)* *(vrstva: E2E)*
- **AK4:** Když je rezervace na den přechodu na zimní čas (nejbližší budoucí poslední neděle v říjnu) a klient zvolil 10:00, pak se na potvrzení i v přehledu majitelky ukáže 10:00. *(zdroj: R-16/AK2)* *(vrstva: E2E)*
- **AK5:** Když se rezervace vytvoří v zimě (např. v únoru) na letní termín (např. 15. června v 10:00), pak se zobrazí v původně zvoleném pražském čase 10:00, ne posunutá o hodinu. *(zdroj: R-16/AK3)* *(vrstva: databáze, E2E)*
- **AK6:** Když se rezervace vytvoří v létě (např. v září) na zimní termín (např. 15. prosince v 10:00), pak se zobrazí v původně zvoleném pražském čase 10:00, ne posunutá o hodinu. *(zdroj: R-16/AK3)* *(vrstva: databáze, E2E)*
- **AK7:** Když přejde čas z letního na zimní nebo naopak a rezervace byla vytvořena před přechodem, pak je její uložený okamžik v UTC beze změny a její pražský čas po přechodu zůstává ten, který klient zvolil. *(zdroj: R-16)* *(vrstva: databáze, API)*
- **AK8:** Když se aplikace spustí s časovým pásmem serveru jiným než Europe/Prague (proměnná prostředí `TZ=America/New_York`, samostatná instance serveru jen pro tento případ) a prohlížeč se otevře s jiným časovým pásmem (např. `timezoneId: 'America/New_York'` v nastavení kontextu prohlížeče), pak se čas rezervace na potvrzení, v přehledu majitelky a v auditním logu přesto zobrazí v pražském čase. *(zdroj: R-16)* *(vrstva: E2E, ruční)*

## Mimo rozsah

- Mřížka nabízených časů ve dnech přechodu a nenabízení neexistujícího či opakovaného času (R-16/AK4): US-04.
- Hranice uzávěrky a nejzazšího termínu v pražském čase v den přechodu (R-05/AK6): US-03.
- Zákaz zápisu neexistujícího či opakovaného času majitelkou (R-07/AK4): US-12.
- Pokrytí celého pražského dne blokací (23 a 25 hodin): US-13.

## Otázky pro zadavatele

Žádné.
