# US-16: Přiřazení rezervace ke klientovi

Jako majitelka chci při potvrzení nebo ručním zápisu rezervace sama rozhodnout, ke kterému klientovi v kartotéce patří, abych nezaložila duplicitní kartu a historie klienta byla správná.

## Kontext

Klient se podle telefonu nepozná: rezervaci k němu přiřazuje vždy majitelka. Při potvrzení čekající rezervace nebo při ručním zápisu vybírá z nabídky: nový klient, klienti se stejným telefonem nebo jménem a ostatní. Přiřazení lze později opravit v detailu potvrzené rezervace.

## Akceptační kritéria

- **AK1:** Když majitelka potvrdí čekající rezervaci v liště nebo v detailu, pak je v nabídce „Nový klient“, nahoře klienti se stejným telefonem nebo jménem a pod nimi všichni ostatní klienti abecedně. *(zdroj: M-6, M-6/AK1)*
- **AK2:** Když pro potvrzovanou rezervaci neexistuje žádný klient se stejným telefonem nebo jménem, pak je předvybraný „Nový klient“. *(zdroj: M-6/AK1)*
- **AK3:** Když pro potvrzovanou rezervaci existuje klient se stejným telefonem nebo jménem, pak není nic předvybráno a majitelka musí klienta zvolit, aby potvrzení proběhlo. *(zdroj: M-6/AK1)*
- **AK4:** Když majitelka potvrdí rezervaci, pak se potvrzení, založení nebo přiřazení klienta a auditní záznam uloží buď všechno, nebo nic: když selže jedna část, neuloží se nic. *(zdroj: M-6/AK1)*
- **AK5:** Když se tatáž rezervace potvrdí opakovaně nebo souběžně (i s jinou volbou klienta), pak se nezaloží druhý klient a přiřazení se nezmění. *(zdroj: M-6/AK1)*
- **AK6:** Když existuje klient se stejným telefonem jako rezervace, pak se rezervace přesto nepřiřadí sama a bez volby majitelky zůstane bez klienta. *(zdroj: M-6/AK2)*
- **AK7:** Když majitelka upraví jméno, telefon nebo adresu na kartě klienta, pak rezervace přiřazené ke klientovi mají dál jméno, telefon a adresu, které klient zadal. *(zdroj: M-6/AK2)*
- **AK8:** Když majitelka zapíše rezervaci ručně, pak jde klienta přiřadit stejně jako při potvrzení. *(zdroj: M-6/AK6)*
- **AK9:** Když majitelka zapíše rezervaci ručně a existuje klient se stejným telefonem nebo jménem, pak se rezervace neuloží, dokud majitelka klienta nezvolí. *(zdroj: M-6/AK6)*
- **AK10:** Když majitelka otevře detail potvrzené rezervace, pak jde klienta přiřadit nebo změnit a změna se zapíše do auditu. *(zdroj: M-6/AK6)*
- **AK11:** Když majitelka otevře detail čekající rezervace, pak v něm nejde klienta přiřadit ani změnit. *(zdroj: M-6/AK6)*
- **AK12:** Když majitelka otevře detail zrušené rezervace, pak v něm nejde klienta přiřadit ani změnit. *(zdroj: M-6/AK6)*
- **AK13:** Když majitelka změní klienta ze zastaralého formuláře (rezervace se mezitím změnila), pak se změna neuloží a aplikace ukáže aktuální stav. *(zdroj: M-6/AK6)*
- **AK14:** Když dvě změny klienta téže rezervace přijdou současně, pak platí právě jedna. *(zdroj: M-6/AK6)*

## Mimo rozsah

- seznam klientů, karta, poznámky a smazání klienta: US-17
- samotné potvrzení bez ohledu na klienta a souběh potvrzení, zrušení a úpravy: US-10
- ruční zápis rezervace a jeho kontroly: US-12
- oprávnění kartotéky (přihlášení, cizí Origin): TK-02

## Otázky pro zadavatele

Žádné.
