# TK-04: Integrita dat a souběžná odeslání

## Kontext

Dvě rezervace se nesmí překrýt ani tehdy, když dva klienti odešlou formulář ve stejném okamžiku, a ani tehdy, když někdo obejde aplikaci a zapíše data přímo do databáze. Kritérium ověřuje tři věci: ochranu v samotné databázi, že při současném odeslání na stejný čas vznikne jedna rezervace a že při současném odeslání na sousední časy se dodrží mezera mezi masážemi. Běžná pravidla nabídky (kdy se čas nabízí) jsou ve story US-02 a US-04.

## Navázáno na

US-02, US-04, US-05, US-13, US-14

## Akceptační kritéria

- **AK1:** Když se do databáze zapíše (obejitím aplikace) rezervace, která se časově překrývá s existující čekající nebo potvrzenou rezervací, pak databáze zápis odmítne chybou a v tabulce zůstane jen původní rezervace. *(zdroj: R-01/AK6)* *(vrstva: databáze)*
- **AK2:** Když se do databáze zapíše rezervace, která začíná přesně v čase konce existující rezervace, pak zápis projde; zápis, který začíná o 1 minutu před koncem existující rezervace (překryv o 1 minutu), se odmítne. *(zdroj: R-01/AK6, R-01/AK5)* *(vrstva: databáze)*
- **AK3:** Když se do databáze zapíše rezervace na čas, který obsazuje jen zrušená rezervace, pak zápis projde. *(zdroj: R-01/AK6)* *(vrstva: databáze)*
- **AK4:** Když dva klienti odešlou současně rezervaci na stejný čas (každý s vlastním řešením ALTCHA, jiným telefonem a `formToken`), pak se uloží právě jedna rezervace a druhé odeslání se odmítne (rezervace se neuloží). *(zdroj: R-01/AK7)* *(vrstva: API, databáze)*
- **AK5:** Když se na stejný čas odešle současně 20 požadavků, pak se uloží právě jedna rezervace a v tabulce je právě jeden řádek pro tento čas. *(zdroj: R-01/AK7)* *(vrstva: API, databáze)*
- **AK6:** Když se při pauze na přesun 30 minut odešle současně rezervace u klienta 9:00–10:00 a rezervace u nás 10:00–11:00 (mezera 0 minut), pak se uloží právě jedna z nich. *(zdroj: R-01/AK8)* *(vrstva: API, databáze)*
- **AK7:** Když se při pauze u nás 0 minut odešle současně rezervace u nás 9:00–10:00 a rezervace u nás 10:00–11:00, pak se uloží obě (kontrolní případ: mezera 0 je dovolená, souběh ji nezakáže). *(zdroj: R-01/AK8)* *(vrstva: API, databáze)*
- **AK8:** Když se pod účtem aplikace přímo v databázi pokusí smazat služba, která má aspoň jednu rezervaci (i jen zrušenou), pak databáze smazání odmítne chybou a služba i rezervace zůstanou. *(zdroj: R-15/AK2)* *(vrstva: databáze)*
- **AK9:** Když se přímo v databázi zapíše blokace s koncem před začátkem nebo se stejným koncem jako začátkem, pak databáze zápis odmítne chybou a blokace v tabulce nevznikne. *(zdroj: M-5/AK2)* *(vrstva: databáze)*
- **AK10:** Když je rezervace uložena (transakce potvrzena), pak akce odeslání rezervace už nic dalšího z databáze nečte, takže uloženou rezervaci neohlásí klientovi jako chybu kvůli pozdějšímu čtení. *(zdroj: R-11/AK1)* *(vrstva: kód)*

## Mimo rozsah

- Nabídka volných časů a pravidla překryvu, mezer a mřížky z pohledu klienta: US-02, US-04.
- Souběh u limitu na telefon (R-06/AK3) a u limitu na IP adresu (R-18/AK3): US-06, TK-03.
- Souběh potvrzení a zrušení téže rezervace (M-3/AK4, M-3/AK7): US-10.
- Dvojí odeslání téhož formuláře (F-6/AK3): US-05.
- Co dělá mazání služby a vytvoření blokace v aplikaci (hlášky, nabídka): US-14, US-13; zde jen ochrana v databázi (AK8 a AK9).

## Otázky pro zadavatele

Žádné.
