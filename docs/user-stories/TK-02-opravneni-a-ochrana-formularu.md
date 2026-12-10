# TK-02: Oprávnění a ochrana formulářů

## Kontext

Všechny operace správy (rezervace, služby, nastavení, kartotéka) smí provést jen přihlášená majitelka a ověřuje to server, ne skryté tlačítko. Formuláře, které mění data, přijmou požadavek jen z vlastního webu, ne z cizí stránky. Kritérium ověřuje obě ochrany přímým voláním operací bez prohlížeče, protože ve vlastním prohlížeči se neoprávněná tlačítka vůbec nezobrazí.

## Navázáno na

US-08, US-10, US-11, US-14, US-15, US-17

## Akceptační kritéria

- **AK1:** Když se bez platného přihlášení (bez cookie) zavolá operace správy pro výpis rezervací, pak server vrátí chybu nebo přihlašovací formulář a žádná data rezervací nevydá, i když se požadavek pošle přímo bez otevření stránky se skrytým tlačítkem. *(zdroj: Z-2, Z-2/AK1)* *(vrstva: API)*
- **AK2:** Když se bez platného přihlášení pošle potvrzení čekající rezervace, pak server vrátí chybu, rezervace zůstane ve stavu `čeká na potvrzení` a nevznikne žádný auditní záznam. *(zdroj: Z-2/AK1)* *(vrstva: API, databáze)*
- **AK3:** Když se pošle operace správy s vymyšlenou, vypršelou nebo po odhlášení neplatnou cookie, pak se chová stejně jako bez přihlášení: chyba a žádná změna. *(zdroj: Z-2)* *(vrstva: API)*
- **AK4:** Když se bez přihlášení pošle zrušení, úprava, smazání, přiřazení klienta, hromadné zrušení dnů nebo hromadné smazání rezervací, pak každá z operací vrátí chybu a rezervace v databázi zůstanou beze změny. *(zdroj: R-10/AK1)* *(vrstva: API, databáze)*
- **AK5:** Když v modulu rezervací přibude nová operace, která mění existující rezervaci, a není zapsaná v seznamu operací vyžadujících přihlášení, pak automatický test selže. *(zdroj: R-10/AK1)* *(vrstva: kód)*
- **AK6:** Když se bez přihlášení pošle přidání, úprava, vypnutí, zapnutí nebo smazání služby, nebo uložení rozvrhu, pravidel či kontaktu, pak server vrátí chybu a služby i nastavení zůstanou beze změny. *(zdroj: M-7/AK3)* *(vrstva: API, databáze)*
- **AK7:** Když se operace z AK6 pošle s hlavičkou Origin cizího webu, pak server vrátí chybu a nic se nezmění, i když je cookie platná. *(zdroj: M-7/AK3, Z-3/AK1)* *(vrstva: API)*
- **AK8:** Když se bez přihlášení zavolá výpis klientů, karta klienta, úprava karty, přidání, úprava nebo smazání poznámky nebo smazání klienta, pak server nevrátí žádná data a nic nezmění. *(zdroj: M-6/AK7)* *(vrstva: API, databáze)*
- **AK9:** Když se operace kartotéky pošle s cizím Origin, pak server nic nevrátí a nic nezmění, i když je cookie platná. *(zdroj: M-6/AK7, Z-3/AK1)* *(vrstva: API)*
- **AK10:** Když klient otevře stránku s nabídkou nebo odešle rezervaci, pak v HTML ani v odpovědi není žádný údaj z karty klienta ani žádná poznámka. *(zdroj: M-6/AK7)* *(vrstva: API)*
- **AK11:** Když se odešle rezervace s hlavičkou Origin cizího webu (např. `https://evil.example`), pak server odešle odmítnutí a rezervace se neuloží. *(zdroj: Z-3, Z-3/AK1)* *(vrstva: API)*
- **AK12:** Když se přihlášení, odhlášení nebo potvrzení rezervace pošle s hlavičkou Origin cizího webu, pak se odmítne a nic se nezmění (nevznikne session, stávající session zůstane platná a rezervace zůstane čekající). *(zdroj: Z-3/AK1)* *(vrstva: API)*
- **AK13:** Když se odeslání, které mění data, pošle s hlavičkou Origin s hodnotou `null`, pak server ho odmítne a nic se nezmění. *(zdroj: Z-3/AK1)* *(vrstva: API)*
- **AK14:** Když se odeslání, které mění data, pošle úplně bez hlavičky Origin, pak server ho odmítne a nic se nezmění. *(zdroj: Z-3/AK1)* *(vrstva: API)*
- **AK15:** Když se odeslání pošle s hlavičkou Origin vlastního webu a platnými údaji, pak se provede (kontrolní případ, že ochrana nebrání běžnému použití). *(zdroj: Z-3/AK1)* *(vrstva: API, E2E)*

## Mimo rozsah

- Přihlášení, odhlášení a vypršení session z pohledu majitelky: US-08. Limit pokusů o přihlášení a příznaky cookie: TK-01.
- Co jednotlivé operace správy dělají (potvrzení, zrušení, smazání, správa služeb a klientů): US-10, US-11, US-14, US-17.
- Ochrana formuláře rezervace proti robotům (ALTCHA, limit na IP): TK-03.
- Zobrazení cizích údajů klientovi mimo kartotéku (R-12): US-02.

## Otázky pro zadavatele

Žádné.
