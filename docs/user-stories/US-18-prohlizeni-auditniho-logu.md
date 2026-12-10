# US-18: Prohlížení auditního logu

Jako majitelka chci v přehledném výpisu vidět, kdo, kdy a co v aplikaci změnil, a umět výpis zúžit podle období, typu změny, rezervace nebo klienta, abych se mohla zpětně přesvědčit, co se s rezervacemi, klienty a nastavením dělo.

## Kontext

Majitelka otevře stránku Audit, když chce zjistit, kdo a kdy potvrdil nebo zrušil rezervaci, změnil pracovní dobu nebo smazal službu. Výpis je česky, nejnovější záznamy nahoře, a ukazuje, co bylo před změnou a co po ní. Soukromé poznámky ani osobní údaje klientů se do výpisu nekopírují, jméno u rezervace se doplní z rezervace, dokud existuje. Záznamů bývá hodně, proto se ukazují po stránkách a jdou filtrovat.

## Akceptační kritéria

- **AK1:** Když majitelka otevře stránku Audit, pak vidí výpis záznamů, u každého kdy, kdo (klient nebo majitelka), co a změnu, seřazený od nejnovějšího. *(zdroj: M-9, M-9/AK1, L-1)*
- **AK2:** Když aplikace zapíše záznam jakéhokoli typu (rezervace, klienti, poznámky, služby, rozvrh, pravidla, kontakt, blokace), pak se ve výpisu ukáže česky srozumitelným textem typu (např. „Rezervace potvrzena“, „Služba vypnuta“), nikdy jako holý kód typu `booking.confirmed`. *(zdroj: M-9/AK1, L-1)*
- **AK3:** Když majitelka potvrdí čekající rezervaci, pak ve výpisu přibude česky srozumitelný záznam o potvrzení (např. „Rezervace potvrzena“) od majitelky se změnou stavu „čeká na potvrzení → potvrzená“. *(zdroj: M-9/AK1, L-1, L-1/AK2)*
- **AK4:** Když majitelka změní pracovní dobu středy z 9:00–17:00 na 10:00–18:00, pak záznam ve výpisu obsahuje den (středa) a původní i nové časy před → po; přesné znění záznamu se nekontroluje, jen den a hodnoty před → po. *(zdroj: L-1, M-9/AK1)* *(kód: app_src/src/app/sprava/audit/audit-text.ts:54-74)*
- **AK5:** Když majitelka přidá, změní nebo smaže soukromou poznámku klienta, pak záznam ve výpisu říká jen, že se poznámka změnila („poznámka změněna“), a text poznámky v něm není. *(zdroj: L-1)*
- **AK6:** Když se změní osobní údaj v rezervaci (jméno, telefon, adresa nebo poznámka klienta), pak záznam ve výpisu uvede jen, že se dané pole změnilo (např. „telefon změněn“), bez původní i nové hodnoty. *(zdroj: L-1)*
- **AK7:** Když záznam patří k rezervaci, která stále existuje, pak výpis u něj ukáže jméno klienta z rezervace. *(zdroj: L-1)*
- **AK8:** Když byla rezervace smazána, pak výpis u jejích záznamů ukáže místo jména „smazaná rezervace“. *(zdroj: L-1, M-9/AK1)*
- **AK9:** Když auditní log obsahuje právě 50 záznamů, pak se všech 50 ukáže na jedné stránce a odkaz na starší záznamy se nenabídne. *(zdroj: L-3/AK1, L-3)*
- **AK10:** Když auditní log obsahuje 51 záznamů, pak první stránka ukáže 50 nejnovějších a nabídne odkaz na starší záznamy, na druhé stránce je 1 nejstarší záznam. *(zdroj: L-3/AK1, L-3)*
- **AK11:** Když majitelka zvolí filtr podle období, pak se zobrazí jen záznamy z vybraných dní. *(zdroj: L-3/AK1)*
- **AK12:** Když majitelka zvolí období od jednoho dne do druhého, pak se do výsledku započtou oba krajní dny celé, od půlnoci do půlnoci pražského času: záznam z 23:59 posledního dne a z 00:00 prvního dne ve výsledku je, záznam těsně před půlnocí před prvním dnem a těsně po půlnoci po posledním dni ve výsledku není. *(zdroj: L-3/AK1)* *(kód: app_src/src/modules/audit/db/repository.ts:17-18)*
- **AK13:** Když majitelka zvolí filtr podle typu záznamu (např. „Služba vypnuta“), pak se zobrazí jen záznamy tohoto typu. *(zdroj: L-3/AK1)*
- **AK14:** Když majitelka zobrazí historii rezervace v auditu (filtr podle rezervace), pak se zobrazí jen záznamy této rezervace (např. vytvoření, potvrzení, úpravy, zrušení); test se k filtru dostane odkazem „Historie rezervace v auditu“ z detailu rezervace, ne ručním zadáním ID. *(zdroj: L-3/AK1)* *(kód: app_src/src/app/sprava/rezervace/[id]/detail-section.tsx:92)*
- **AK15:** Když má víc záznamů stejný čas (hromadné zrušení několika rezervací), pak je jejich pořadí při každém otevření výpisu stejné. *(zdroj: L-3/AK1)*
- **AK16:** Když má víc záznamů stejný čas a výpis přesahuje jednu stránku, pak se při listování mezi stránkami žádný záznam neopakuje ani nechybí. *(zdroj: L-3/AK1)*
- **AK17:** Když majitelka otevře historii klienta v auditu (filtr podle klienta), pak ukáže záznamy jeho karty, jeho poznámek (i smazaných) a rezervací, které jsou k němu přiřazené právě teď, v pořadí nejnovější první a po 50 záznamech na stránku. *(zdroj: L-3/AK2)*
- **AK18:** Když majitelka přeřadí rezervaci z klienta A na klienta B, pak se celá historie té rezervace (i záznamy z doby před přeřazením) ukáže ve filtru klienta B a ve filtru klienta A už ne. *(zdroj: L-3/AK2)*
- **AK19:** Když byla rezervace smazána, pak ji filtr podle klienta nenajde, i když k němu dříve patřila. *(zdroj: L-3/AK2)*
- **AK20:** Když filtr obsahuje neplatný údaj (např. chybné datum), pak se místo výpisu ukáže hláška o neplatném filtru (bez seznamu záznamů) a stránka nespadne. *(zdroj: L-3/AK1)* *(kód: app_src/src/app/sprava/audit/audit-section.tsx:148-149)*

## Mimo rozsah

- Co všechno a kdy se do auditu zapisuje (stejná transakce, jen změněné hodnoty, žádné osobní údaje, práva k tabulce): TK-06.
- Výpis „smazaný klient“ u záznamů smazaného klienta a smazání klienta: US-17.
- Smazání rezervace a hláška „smazaná rezervace“ jako důsledek smazání: US-10 (zde jen zobrazení ve výpisu, AK8).
- Index tabulky v databázi a to, že dotaz nikdy nenačte víc než 51 řádků: TK-06 (zde jen viditelná hranice 50 a 51 záznamů, AK9 a AK10).
- Hledání v logu pomocí AI a uložení technického logu u hostingu: mimo sadu testů (L-3, týká se provozu).

## Otázky pro zadavatele

Žádné.
