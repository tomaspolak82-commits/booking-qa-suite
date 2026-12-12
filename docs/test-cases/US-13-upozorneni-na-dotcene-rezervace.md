# Test casy: Blokování hodin a dnů, upozornění na dotčené rezervace

Story: US-13

## Rozsah

- US-13/AK9
- US-13/AK10
- US-13/AK11
- US-13/AK12
- US-13/AK13

## Odloženo

- US-13/AK1: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-01 až TC-13-03, TC-13-19, TC-13-20 a TC-13-32; story má 14 AK a jedna dávka by měla přes 20 test casů, proto jsou dvě podle tématu)
- US-13/AK2: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-04 a TC-13-05)
- US-13/AK3: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-06 až TC-13-08)
- US-13/AK4: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-09 a TC-13-10)
- US-13/AK5: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-11 a TC-13-12)
- US-13/AK6: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-13)
- US-13/AK7: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-14 a TC-13-18)
- US-13/AK8: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-15 a TC-13-16)
- US-13/AK14: dávka `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (TC-13-17)

## Otázky pro zadavatele

Žádné.

## TC-13-21: Blokace přes čekající a potvrzenou rezervaci napoprvé nic neuloží, vypíše je a po potvrzení se uloží beze změny rezervací

- **AK:** US-13/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D (první otevřený den od pozítří) má tři rezervace s jedinečnými jmény a telefony: R1 čekající 13:00–14:00, R2 potvrzená 14:00–15:00, R3 čekající 15:00–16:00. Každá má vyplněnou poznámku. Blokace 13:30–14:30 zasahuje do R1 i R2 jen částí, R3 leží až za ní. V den D zatím žádná blokace.
- **Kroky:**
  1. Majitelka otevře správu blokací, zadá den D, od 13:30, do 14:30 a klikne na „Zablokovat“.
  2. Majitelka klikne na „Přesto zablokovat“.
- **Očekávaný výsledek:** Po kroku 1 se blokace neuloží. Formulář ukáže upozornění s větou „Blokace zasahuje do těchto rezervací:“ a se dvěma řádky: R1 (13:00–14:00, jméno, telefon) a R2 (14:00–15:00, jméno, telefon) v tomto pořadí; R3 tam není. Tlačítko „Přesto zablokovat“ je vidět (AK9: před uložením aplikace upozorní a vypíše dotčené rezervace). Po kroku 2 se ukáže „Uloženo.“ a v seznamu blokací je blokace 13:30–14:30 (AK9: po potvrzení se uloží). R1, R2 a R3 jsou beze změny: stejný stav, čas, telefon, jméno, poznámka i verze; žádná není zrušená.
- **Důkaz:** Databáze: po kroku 1 žádná nová blokace a stejný počet auditních záznamů „Blokace přidána“; po kroku 2 jediný nový řádek 13:30–14:30 pražského času, počet záznamů vyšší o jedna; celé řádky R1, R2 a R3 jsou shodné se stavem před krokem 1 a v auditu není žádný záznam o těchto rezervacích. Pohled majitelky: upozornění po kroku 1 a řádek v seznamu blokací po kroku 2.

## TC-13-22: Blokaci přes rezervace neuloží ani opakované odeslání, ani chybný nebo cizí kód potvrzení, jen správný

- **AK:** US-13/AK9
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** Majitelka je přihlášená. Dny D a D2 (další otevřený den po D) nemají žádnou blokaci. V den D je čekající rezervace R 13:00–14:00, v den D2 čekající rezervace S 13:00–14:00.
- **Kroky:**
  1. Majitelka zablokuje den D2 od 13:00 do 15:00 a potvrdí tlačítkem „Přesto zablokovat“ (příprava); blokace se hned odstraní.
  2. Majitelka zablokuje den D od 13:00 do 15:00 a dostane upozornění na R.
  3. Test pošle stejný požadavek bez potvrzení ještě dvakrát po sobě.
  4. Test pošle požadavek s potvrzením, ale s kódem nahrazeným (a) hodnotou „x“, (b) kódem z přípravy ze dne D2, (c) prázdným textem.
  5. Test pošle požadavek se správným kódem potvrzení z kroku 2 (kontrolní).
- **Očekávaný výsledek:** Obě opakování i požadavky (a), (b) a (c) blokaci neuloží: aplikace se zeptá znovu a vypíše R (AK9: uloží se až po potvrzení, ne bez něj). Kontrolní požadavek blokaci 13:00–15:00 dne D uloží. R zůstane čekající a beze změny.
- **Důkaz:** Databáze: po kroku 4 žádná nová blokace dne D a počet auditních záznamů „Blokace přidána“ beze změny; po kroku 5 jeden řádek 13:00–15:00 a počet vyšší o jedna; celý řádek R je před i po kroku 5 shodný.

## TC-13-23: Rezervace, která přibude mezi upozorněním a potvrzením, blokaci neuloží a majitelka dostane nový seznam

- **AK:** US-13/AK10
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D má čekající rezervaci R1 13:00–14:00; žádná jiná rezervace ani blokace.
- **Kroky:**
  1. Majitelka zadá den D, od 13:00, do 15:00 a klikne na „Zablokovat“.
  2. Test mezitím zapíše čekající rezervaci R2 14:00–15:00 (klient mezitím rezervoval).
  3. Majitelka klikne na „Přesto zablokovat“.
  4. Majitelka klikne na „Přesto zablokovat“ znovu.
- **Očekávaný výsledek:** Upozornění v kroku 1 vypíše jen R1. Krok 3 blokaci neuloží a upozornění teď vypíše R1 i R2 podle začátku, s tlačítkem „Přesto zablokovat“ (AK10: potvrzení blokaci potichu neuloží a majitelka dostane nový seznam). Krok 4 blokaci 13:00–15:00 uloží. R1 i R2 zůstanou čekající a beze změny.
- **Důkaz:** Databáze: po kroku 3 žádná nová blokace a stejný počet auditních záznamů „Blokace přidána“; po kroku 4 jeden řádek 13:00–15:00 a počet vyšší o jedna (dokládá, že počítadlo funguje); celé řádky R1 a R2 beze změny a bez auditních záznamů o nich. Pohled majitelky: upozornění po kroku 1 s R1, po kroku 3 s R1 a R2.

## TC-13-24: Co mezi upozorněním a potvrzením přibude jinde než v rozsahu blokace, nebo zrušené, potvrzení nezastaví; potvrzená rezervace v rozsahu ano

- **AK:** US-13/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D má čekající rezervaci R1 13:00–14:00. Čtyři varianty, každá s novou blokací 13:00–15:00 a s úklidem blokace i přidané rezervace po variantě.
- **Kroky:**
  1. Varianta (a): majitelka odešle blokaci 13:00–15:00 (upozornění na R1), test mezitím zapíše potvrzenou rezervaci R2 14:00–15:00 a majitelka klikne na „Přesto zablokovat“.
  2. Varianta (b): jako (a), ale test zapíše čekající rezervaci R3 15:00–16:00 (začíná přesně tam, kde blokace končí).
  3. Varianta (c): jako (a), ale test zapíše zrušenou rezervaci R4 14:00–15:00.
  4. Varianta (d): jako (a), ale test mezitím zruší R1 (zrušila majitelka).
- **Očekávaný výsledek:** Varianta (a): blokace se neuloží a upozornění vypíše R1 a R2 (potvrzená rezervace, která přibyla v rozsahu, změní seznam; AK10). Varianty (b), (c) a (d): blokace 13:00–15:00 se uloží a rezervace zůstanou beze změny (po přidání rezervace mimo rozsah nebo zrušené se seznam dotčených rezervací nezměnil; v (d) už žádná dotčená rezervace nezbývá).
- **Důkaz:** Databáze: v (a) žádná nová blokace a počet auditních záznamů „Blokace přidána“ beze změny, v (b) až (d) jeden řádek 13:00–15:00 a počet vyšší o jedna; rezervace, které test nezměnil, mají celé řádky beze změny. Pohled majitelky: v (a) upozornění s R1 a R2.

## TC-13-25: Blokace, která navazuje na rezervaci na minutu přesně, se uloží bez upozornění; o 5 minut delší upozorní

- **AK:** US-13/AK11
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D má čekající rezervaci RP 10:00–11:00 a potvrzenou rezervaci RC 14:00–15:00; žádná blokace.
- **Kroky:**
  1. Majitelka zablokuje den D od 11:00 do 12:00 (začíná přesně tam, kde RP končí).
  2. Majitelka zablokuje den D od 9:00 do 10:00 (končí přesně tam, kde RP začíná).
  3. Majitelka zablokuje den D od 15:00 do 16:00 (začíná přesně tam, kde RC končí).
  4. Majitelka zablokuje den D od 13:00 do 14:00 (končí přesně tam, kde RC začíná).
  5. Majitelka zablokuje den D od 10:55 do 12:00 (zasahuje 5 minut do RP).
  6. Majitelka zablokuje den D od 9:00 do 10:05 (zasahuje 5 minut do RP).
  7. Majitelka zablokuje den D od 14:55 do 16:00 (zasahuje 5 minut do RC).
- **Očekávaný výsledek:** Kroky 1 až 4 se uloží hned napoprvé, bez upozornění (AK11: blokace, která začíná přesně v čase, kdy rezervace končí, ji do seznamu nezařadí; stejně se chová zrcadlový případ, kdy blokace končí v začátku rezervace). Kroky 5 a 6 upozorní jen na RP, krok 7 jen na RC; tyto tři blokace se neuloží.
- **Důkaz:** Databáze: právě čtyři nové řádky blokací 11:00–12:00, 9:00–10:00, 15:00–16:00 a 13:00–14:00, žádný z časů kroků 5 až 7; počet auditních záznamů „Blokace přidána“ vyšší právě o čtyři; celé řádky RP a RC beze změny. Pohled majitelky: upozornění v krocích 5 až 7 vypisuje vždy jen dotčenou rezervaci.

## TC-13-26: Zrušená rezervace se do upozornění nezařadí

- **AK:** US-13/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D má dvě části. (1) Jen zrušená rezervace RX 13:00–14:00 (zrušila majitelka). (2) Po odstranění blokace z části (1) se k RX přidá čekající rezervace RP 14:00–15:00. Na začátku žádná blokace.
- **Kroky:**
  1. Část (1): majitelka zablokuje den D od 13:00 do 15:00.
  2. Test blokaci z části (1) odstraní a přidá RP.
  3. Část (2): majitelka zablokuje den D od 13:00 do 15:00.
  4. Majitelka klikne na „Přesto zablokovat“.
- **Očekávaný výsledek:** V části (1) se blokace uloží hned, bez upozornění (AK12: zrušená rezervace se do seznamu nezařadí, takže není co vypisovat). V části (2) upozornění vypíše jen RP (14:00–15:00, jméno, telefon); jméno ani telefon RX tam nejsou. Po potvrzení se blokace uloží; RX zůstane zrušená a RP čekající, beze změny.
- **Důkaz:** Databáze: po kroku 1 jeden řádek 13:00–15:00 a počet auditních záznamů vyšší o jedna; po kroku 3 žádná nová blokace (test blokaci z části (1) před tím odstranil) a počet beze změny; po kroku 4 jeden řádek 13:00–15:00 a počet vyšší o jedna; celé řádky RX (`cancelled`) a RP (`pending`) shodné se zapsanými. Pohled majitelky: upozornění v části (2) bez jména a telefonu RX.

## TC-13-27: Blokace bez dotčené rezervace se uloží bez upozornění, i když ve dni nebo jiný den rezervace jsou

- **AK:** US-13/AK13
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Dny D, D2 a D3 (další otevřený den po D2). Den D má čekající rezervaci RA 9:00–10:00, den D2 potvrzenou rezervaci RB 13:00–14:00 (stejné hodiny jako blokace níže, ale jiný den), den D3 žádnou rezervaci. Žádná blokace.
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00 (ve dni je rezervace, ale mimo úsek).
  2. Majitelka zablokuje celý den D3 (den bez rezervací).
  3. Majitelka zablokuje celý den D2 (rezervace RB je ve dni; kontrolní krok).
- **Očekávaný výsledek:** Kroky 1 a 2 se uloží hned, ukáže se „Uloženo.“ a upozornění se neukáže (AK13: blokace, která nezasahuje do žádné čekající ani potvrzené rezervace, se uloží bez upozornění). Krok 3 upozorní právě na RB (celodenní blokace zasáhne rezervaci kdekoli ve dni) a neuloží se.
- **Důkaz:** Databáze: ve dni D jeden řádek 13:00–15:00, ve dni D3 jeden řádek od půlnoci do půlnoci pražského času, ve dni D2 žádný; počet auditních záznamů „Blokace přidána“ vyšší o dva po krocích 1 a 2 a po kroku 3 beze změny; celé řádky RA a RB beze změny.

## TC-13-28: Změna stále dotčené rezervace mezi upozorněním a potvrzením blokaci neuloží, starý kód potvrzení neplatí

- **AK:** US-13/AK10
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D má čekající rezervaci R1 13:00–14:00, žádná jiná rezervace ani blokace. Spec AK10 mluví o rezervaci, která „přibude“; tento případ z kódu přidává zpřísnění (štítek `kód`), a nic jej nevylučuje.
- **Kroky:**
  1. Majitelka zadá den D, od 13:00, do 15:00 a klikne na „Zablokovat“.
  2. Test změní R1 tak, jak ji mění aplikace: upraví její poznámku a zvýší verzi.
  3. Majitelka klikne na „Přesto zablokovat“.
  4. Majitelka klikne na „Přesto zablokovat“ znovu.
- **Očekávaný výsledek:** Upozornění v kroku 1 vypíše R1. Krok 3 blokaci neuloží; upozornění vypíše R1 znovu (stejné jméno). Krok 4 blokaci 13:00–15:00 uloží a R1 zůstane čekající (AK10: potvrzení po změně potichu neuloží, majitelka dostane nový seznam).
- **Důkaz:** Databáze: po kroku 3 žádná nová blokace a počty auditních záznamů „Blokace přidána“ i záznamů o R1 stejné jako po kroku 2; po kroku 4 jeden řádek 13:00–15:00, počet vyšší o jedna, počet záznamů o R1 stále stejný a R1 čekající s poznámkou a verzí z kroku 2 (uložení blokace rezervaci nezměnilo).

## TC-13-29: Kód potvrzení patří k rozsahu blokace: potvrzení jiného úseku se stejnou rezervací blokaci neuloží

- **AK:** US-13/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D má čekající rezervaci R1 13:00–14:00, žádná jiná rezervace ani blokace. Úseky 13:00–15:00, 13:00–14:30 a 13:30–14:30 zasahují do R1 a do žádné jiné rezervace, liší se jen rozsahem: první změna mění jen konec, druhá jen začátek. Spec vazbu potvrzení na rozsah nepředepisuje (štítek `kód`), ale potvrzení jiné blokace, než na kterou se majitelka dívala, by obešlo AK10.
- **Kroky:**
  1. Majitelka zadá den D, od 13:00, do 15:00 a klikne na „Zablokovat“.
  2. Majitelka na téže stránce změní „Do“ na 14:30 a klikne na „Přesto zablokovat“.
  3. Majitelka na téže stránce změní „Od“ na 13:30 a klikne na „Přesto zablokovat“.
  4. Majitelka klikne na „Přesto zablokovat“ znovu.
- **Očekávaný výsledek:** Upozornění v kroku 1 vypíše R1. Krok 2 blokaci neuloží a upozornění vypíše R1. Krok 3 ji také neuloží a upozornění vypíše R1. Krok 4 uloží blokaci 13:30–14:30 (rozsah, který majitelka odeslala naposledy); R1 zůstane čekající.
- **Důkaz:** Databáze: po krocích 2 a 3 žádná nová blokace a počet auditních záznamů „Blokace přidána“ beze změny; po kroku 4 jeden řádek 13:30–14:30 pražského času (ne 13:00–15:00 ani 13:00–14:30), počet vyšší o jedna; celý řádek R1 beze změny.

## TC-13-30: Blokace uvnitř delší rezervace do ní zasahuje a upozorní

- **AK:** US-13/AK9
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D má čekající rezervaci R 13:00–14:00; žádná blokace. Blokace 13:20–13:40 leží celá uvnitř rezervace, žádný její okraj se nedotýká blokace.
- **Kroky:**
  1. Majitelka zadá den D, od 13:20, do 13:40 a klikne na „Zablokovat“.
  2. Majitelka klikne na „Přesto zablokovat“.
- **Očekávaný výsledek:** Po kroku 1 se blokace neuloží a upozornění vypíše právě R (13:00–14:00, jméno, telefon; AK9: blokace zasahuje do rezervace, tedy upozorní). Po kroku 2 se ukáže „Uloženo.“, v seznamu je blokace 13:20–13:40 a R zůstane čekající, beze změny.
- **Důkaz:** Databáze: po kroku 1 žádná nová blokace a stejný počet auditních záznamů; po kroku 2 jediný nový řádek 13:20–13:40 pražského času, počet vyšší o jedna; celý řádek R beze změny a v auditu žádný záznam o ní.

## TC-13-31: Blokace celého dne přes rezervaci se po potvrzení uloží jako celý den

- **AK:** US-13/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D má potvrzenou rezervaci R 9:00–10:00; žádná blokace.
- **Kroky:**
  1. Majitelka zadá den D, zaškrtne „Celý den“ (časy nevyplňuje) a klikne na „Zablokovat“.
  2. Majitelka klikne na „Přesto zablokovat“.
- **Očekávaný výsledek:** Po kroku 1 se blokace neuloží a upozornění vypíše právě R (9:00–10:00, jméno, telefon). Ve formuláři zůstane „Celý den“ zaškrtnuté a pole „Od“ a „Do“ jsou prázdná. Po kroku 2 se ukáže „Uloženo.“, v seznamu je blokace dne D s textem „celý den“ a R zůstane potvrzená, beze změny (AK9: po potvrzení se uloží a rezervace zůstanou beze změny).
- **Důkaz:** Databáze: po kroku 1 žádná nová blokace a stejný počet auditních záznamů; po kroku 2 jediný nový řádek od půlnoci dne D do půlnoci dne po D (podle výpočtu PostgreSQL), počet vyšší o jedna; celý řádek R beze změny a v auditu žádný záznam o ní.

## TC-13-33: Z rezervací kolem blokace upozornění vypíše jen tu, která do ní zasahuje

- **AK:** US-13/AK11, US-13/AK12
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D má čtyři rezervace: RA čekající 10:00–11:00, RB potvrzená 11:00–12:00, RC čekající 12:00–13:00 a RZ zrušená klientem 11:00–12:00 (stejný čas jako RB, zrušená se s ní nevylučuje). Žádná blokace. RA končí přesně tam, kde blokace začíná, RC začíná přesně tam, kde končí.
- **Kroky:**
  1. Majitelka zadá den D, od 11:00, do 12:00 a klikne na „Zablokovat“.
  2. Majitelka klikne na „Přesto zablokovat“.
- **Očekávaný výsledek:** Po kroku 1 se blokace neuloží a upozornění vypíše právě jednu rezervaci, RB (11:00–12:00, jméno, telefon). RA ani RC (dotýkají se jen okrajem; AK11) ani RZ (zrušená klientem; AK12) tam nejsou, jejich jména ani telefony. Po kroku 2 se blokace 11:00–12:00 uloží a všechny čtyři rezervace zůstanou beze změny.
- **Důkaz:** Databáze: po kroku 1 žádná nová blokace a stejný počet auditních záznamů; po kroku 2 jediný nový řádek 11:00–12:00, počet vyšší o jedna; celé řádky RA, RB, RC a RZ beze změny (RZ pořád `cancelled` s důvodem „klient“). Pohled majitelky: upozornění s právě jedním řádkem.

## TC-13-34: Rezervace, která nahradí jinou ve stejném čase, blokaci neuloží a majitelka dostane nový seznam

- **AK:** US-13/AK10
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den D má čekající rezervaci R1 13:00–14:00; žádná jiná rezervace ani blokace. Počet rezervací v rozsahu blokace je před i po výměně stejný a nová rezervace má stejnou verzi, jakou R1 měla původně; změnilo se jen, kdo je v seznamu.
- **Kroky:**
  1. Majitelka zadá den D, od 13:00, do 15:00 a klikne na „Zablokovat“.
  2. Test mezitím zruší R1 (zrušila majitelka) a zapíše novou čekající rezervaci R2 13:00–14:00 jiného klienta.
  3. Majitelka klikne na „Přesto zablokovat“.
  4. Majitelka klikne na „Přesto zablokovat“ znovu.
- **Očekávaný výsledek:** Upozornění v kroku 1 vypíše R1. Krok 3 blokaci neuloží a upozornění vypíše R2 (jméno a telefon nového klienta), ne R1 (AK10: přibyla nová čekající rezervace v rozsahu, potvrzení potichu neuloží a majitelka dostane nový seznam). Krok 4 blokaci 13:00–15:00 uloží; R1 zůstane zrušená a R2 čekající, beze změny.
- **Důkaz:** Databáze: po kroku 3 žádná nová blokace a stejný počet auditních záznamů „Blokace přidána“; po kroku 4 jeden řádek 13:00–15:00 a počet vyšší o jedna; celé řádky R1 (`cancelled`) a R2 (`pending`) beze změny od kroku 2. Pohled majitelky: upozornění po kroku 3 s R2 a bez R1.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Navazující dávky.** Dávka navazuje na Společné zásady `docs/test-cases/US-13-zapis-a-ucinek-blokace.md` (oddíl Pro automatizaci: vlastní session majitelky, hodiny serveru na dnešek 12:00, den D, D2 a nastavení, služba A, výchozí stav a úklid blokací, formulář blokace, odpověď serveru každého odeslání a její značky, co dokazuje uložení blokace, audit, pojmenování chybějících pomocníků) a na `docs/test-cases/TK-02-opravneni-spravy.md` (zachycení požadavku formuláře majitelky a jeho kopie). Tady jsou jen odchylky a doplňky. Dávka ověřuje jedinou věc: kdy majitelku blokace upozorní na dotčené rezervace a kdy ji uloží rovnou. Ověřuje to u blokace zapsané majitelkou; obsazování času blokací při tvorbě rezervace klientem patří do US-02. Den D3 je další otevřený den po D2.
- **Dotčené rezervace.** Rezervace, které potřebuje test, zapisuje přímo do databáze jako předpoklad (`testBookings.insertOccupying`, ne chování pod testem): stav `pending`, `confirmed` nebo `cancelled`, místo „U nás“, jedinečné jméno z ASCII (tvar „QA Blok jmeno <jedinečný>“) a jedinečný telefon v uloženém tvaru `NNN NNN NNN` (`uniquePhone`). Jména jen z ASCII proto, že odpověď serverové akce čtená z prohlížeče má zkomolenou diakritiku (`docs/decisions.md`, „Odpověď serverové akce čtená z prohlížeče“). Každá rezervace má vyplněnou poznámku (aby změna poznámky byla vidět). Test si ID každé rezervace zapamatuje při zápisu a podle ID ji po testu smaže (ne podle jména, které by test mohl změnit; ID se zaregistruje k úklidu před zápisem dalších rezervací). Rezervace v jednom dni na sebe navazují, ale nepřekrývají se (tabulka překryv dvou nezrušených rezervací nepustí). Zrušenou rezervaci `insertOccupying` zapíše s `cancelled_by = 'owner'` (`support/bookings.ts:144`); pro RZ v TC-13-33 je potřeba i `cancelled_by = 'client'` (builder volbu doplní). Tabulka jinak stav `cancelled` bez `cancelled_by` odmítne (`bookings_cancelled_by_with_status`, `app_src/src/modules/bookings/db/schema.ts:57`), což platí i pro přímý zápis `UPDATE`. Před testem v dnech testu nesmí být v `bookings` nezrušená rezervace, kterou si test nepřipravil, jinak `BLOKOVÁNO`.
- **Co kód počítá za dotčenou rezervaci.** Nezrušená rezervace, jejíž začátek je před koncem blokace a konec po začátku blokace (`app_src/src/modules/bookings/db/repository.ts:27-41`). Spec R-14/AK1 říká totéž slovy (čekající nebo potvrzená; zrušená ani rezervace končící přesně v začátku blokace ne). Rezervace začínající přesně v konci blokace se podle téhož porovnání nepočítá; AK to výslovně neříká, test ji ověřuje jako zrcadlový případ AK11 a opírá se o kód.
- **Upozornění majitelky.** Blokace, která zasahuje do dotčené rezervace, se napoprvé neuloží: odpověď serverové akce má stav `confirm` a seznam dotčených rezervací (`app_src/src/modules/bookings/api.ts:505-516`, `app_src/src/app/sprava/admin-actions.ts:246-248`), formulář ukáže prvek `data-testid="affected"` s rolí `alert`, větou „Blokace zasahuje do těchto rezervací:“ a pod ní seznam a pokyn, a nabídne tlačítko „Přesto zablokovat“ (`app_src/src/app/sprava/affected-bookings.tsx:6-17`, `blocks-forms.tsx:24,46-50`, texty `app_src/src/texts/cs.ts:154-156`, štítek `kód`: spec znění nepředepisuje). Každý řádek seznamu je „<den a čas začátku>–<čas konce>, <jméno>, <telefon>“ (`affected-bookings.tsx:13`); test si očekávaný řádek poskládá z vlastních dat (jméno, telefon, den dne D podle `czechDatePattern`, časy začátku a konce rezervace), ne z aplikace. Seznam je seřazen podle začátku rezervace.
- **Potvrzení.** Tlačítko „Přesto zablokovat“ pošle stejné hodnoty formuláře a pole `confirm` s otiskem; blokace se uloží jen tehdy, když otisk odpovídá rozsahu blokace a seznamu dotčených rezervací v jejich ID a verzích v okamžiku potvrzení (`api.ts:507-517`, `app_src/src/modules/bookings/contracts.ts:128-130`). Spec to nepředepisuje, jen říká, že po přibytí rezervace v rozsahu potvrzení blokaci neuloží (AK10); podrobnosti otisku se berou z kódu (štítek `kód`) jen tam, kde se uvádějí. Když dotčená rezervace po upozornění úplně zmizí (zrušená), seznam je prázdný a blokace se uloží bez dalšího dotazu (TC-13-24 (d)); to není porušení AK10, protože žádná rezervace nepřibyla.
- **Rezervace po uložení beze změny.** Test před zápisem blokace načte celý řádek každé dotčené rezervace podle ID (`select *`: všechny sloupce včetně jména, telefonu, poznámky, stavu, času, `version`, `cancelled_by`) a po každém kroku, který podle test casu nic nemění, i po uložení blokace ho porovná sloupec po sloupci; nic se nezměnilo a v `audit_log` není žádný řádek `booking.*` s `entity_id` těchto rezervací (chybí `TestBookings.rowById` a čtení `audit_log` podle `entity_id`, jen pojmenování). Samotná kontrola stavu, času a verze nestačí: změna telefonu nebo poznámky bez zvýšení verze by prošla.
- **Co dokazuje „neuložilo se“.** V `blocks` není žádný nový řádek (nová ID v celé tabulce, ne jen ve dni testu) a počet řádků `audit_log` s akcí `block.created` se nezměnil; odpověď serveru nemá stav `saved`. Samotná hláška na stránce nestačí.
- **Co dokazuje „uložilo se rovnou, bez upozornění“.** Odpověď serveru se stavem `saved` hned na první odeslání (ne `confirm`), ve formuláři „Uloženo.“, na stránce není prvek `affected`, a řádek v `blocks`.
- **Každé kliknutí má vlastní POST a odpověď; otisk se čte ze stavu akce.** Platí pravidlo z `docs/decisions.md` (2026-12-12, formuláře používají `useActionState`) a ze Společných zásad `docs/test-cases/US-13-zapis-a-ucinek-blokace.md`: test před každým kliknutím na „Zablokovat“ a „Přesto zablokovat“ zaregistruje čekání na odpověď serverové akce právě tohoto odeslání (POST s hlavičkou `next-action`; vzor `submitAndWaitForReply` v `pages/booking-page.ts`), spáruje ji s požadavkem tohoto kliknutí, ověří HTTP 200 a upozornění, hlášku i databázi čte až po ní. Upozornění `affected` z předchozího odeslání zůstává ve stránce, dokud nedojde nová odpověď, takže jeho přítomnost kliknutí nedokládá.
  - Tělo se stavem `confirm` nese neprázdný `fingerprint` ze stavu akce (`admin-actions.ts:46-56,84`), seznam `affected` a `values` odeslaných polí (`admin-actions.ts:61-65,74,84`). Test čte pole `fingerprint`, ne `values.confirm` (stav nese i hodnotu `confirm` z požadavku). Tato pole se vyžadují jen u těla `confirm`; chybějící nebo prázdný `fingerprint` u něj je pád testu (aplikace jím porušuje kód v `modules/bookings/api.ts:515`).
  - Tělo se stavem `saved` žádný z těchto údajů nenese (`admin-actions.ts:87`) a test je u něj nevyžaduje. Případy, kde první odeslání má podle test casu vrátit `saved` (TC-13-25 kroky 1 až 4, TC-13-26 část (1), TC-13-27 kroky 1 a 2), ověřují jen stav `saved`.
  - Tvar těla se ověří na prvním odeslání každého test casu (žádný test case nezávisí na běhu jiného); nese-li tělo `"status":"confirm"` nebo `"status":"saved"`, je tvar rozpoznán. Tělo se stavem `error` (např. `UNEXPECTED`, `INVALID_INPUT`, `FOREIGN_REQUEST`, `NOT_LOGGED_IN`, `admin-actions.ts:75-83`) nebo `idle` na odeslání, které má podle test casu uložit nebo upozornit, je pád testu (chyba aplikace), ne `BLOKOVÁNO`. `BLOKOVÁNO` je jen odeslání, jehož tělo nenese žádný ze stavů `saved`, `confirm`, `error` ani `idle` (tvar nejde rozpoznat).
  - U kopie požadavku test navíc ověří skutečně odeslanou hodnotu pole `confirm` (z těla kopie před odesláním), aby kopie nenesla jinou hodnotu, než test zamýšlel.
- **Úklid blokací.** Před každou akcí se zaznamenají ID všech blokací, po ní se hledají nová ID v celé tabulce (ne jen v dni testu) a uklízí se podle nich; databáze `booking_qa_test` patří jen této sadě a běží jediný worker. Nulový přírůstek `block.created` se měří až po přípravném úspěšném zápisu, který počítadlo dokazatelně zvýšil; kde test case přípravný zápis nemá, dokládá funkčnost počítadla jeho závěrečné uložení blokace, po kterém je počet vyšší o počet uložených blokací.
- **Kopie požadavku.** TC-13-22 posílá kopie požadavku z formuláře majitelky mimo prohlížeč. Zachycuje se odeslání tlačítkem „Přesto zablokovat“ (jen to nese pole `confirm`, a `withFields` pole nikdy nepřidává) i první odeslání bez něj (`docs/test-cases/TK-02-opravneni-spravy.md`, „Požadavek mimo prohlížeč“). Odpověď kopie, která není HTTP 200, je pád testu, ne `BLOKOVÁNO`.
- **Souběh potvrzení blokace a klientovy rezervace** (potvrzení blokace a odeslání klienta ve stejném okamžiku pod zámkem `lockBookingWrites`, `api.ts:165-190,503-520`) tato dávka nezkouší: AK10 popisuje případ po sobě (rezervace přibude mezi upozorněním a potvrzením) a souběh blokace s rezervací nemá v US-13 ani v TK-04 žádné AK (TK-04/AK7 řeší jen dvě rezervace).

### TC-13-21

- R1, R2 a R3 zapsat `insertOccupying` (jedinečná jména a telefony, poznámka). Odpověď kroku 1 je HTTP 200, `confirm`, neprázdný `fingerprint`, jména R1 a R2 v `affected`, jméno R3 chybí; na tomto prvním odeslání se ověří tvar odpovědi. Odpověď kroku 2 je HTTP 200, `saved`. Řádky `audit_log` rezervací podle `entity_id`.

### TC-13-22

- Kód: otisk není tajný, falešný jen přiměje server zeptat se znovu (`app_src/src/modules/bookings/contracts.ts:130`).
- Krok 1: majitelka v prohlížeči zadá den D2, od 13:00, do 15:00 a odešle; test zachytí tento první požadavek (bez pole `confirm`) a z odpovědi přečte otisk FS (`"fingerprint"`, řetězec, který je sám JSON, v těle je s escapovanými uvozovkami). Pak klikne na „Přesto zablokovat“; test zachytí tento druhý požadavek (nese pole `confirm` s hodnotou FS), ověří odpověď `saved`, smaže vzniklou blokaci dne D2 a teprve potom zapíše počet `block.created` (přípravný zápis zvýšil počítadlo o jedna).
- Krok 2: majitelka v prohlížeči zadá den D, od 13:00, do 15:00 a odešle; test přečte otisk F této blokace, odpověď má stav `confirm`.
- Krok 3: kopie zachyceného prvního požadavku (bez pole `confirm`) se dnem D, od 13:00, do 15:00, dvakrát po sobě; po prvním upozornění nesmí žádné z odeslání projít.
- Krok 4: kopie zachyceného druhého požadavku s týmiž hlavičkami, vždy se dnem D, od 13:00, do 15:00: (a) pole `confirm` nahrazené hodnotou `x`; (b) pole `confirm` beze změny (otisk FS dne D2); (c) pole `confirm` nahrazené prázdným řetězcem. Test u každé před odesláním ověří, že tělo nese zamýšlenou hodnotu `confirm`.
- Krok 5 (kontrolní): kopie s polem `confirm` nahrazeným otiskem F (ověří, že tělo nese F). Všechna odeslání kroků 3 a 4 skončí HTTP 200 se stavem `confirm` s neprázdným otiskem; kontrolní `saved`. Nová ID blokací oproti kroku 1 v celé tabulce.

### TC-13-23

- Odpověď kroku 1: HTTP 200, `confirm`, neprázdný `fingerprint` F1, jméno R1, bez jména R2. Odpověď kroku 3: `confirm`, neprázdný `fingerprint` F2 různý od F1, jména R1 a R2, bez `saved`; skutečně odeslané `confirm` bylo F1. Odpověď kroku 4: `saved`. R2 zapíše test do databáze (klient mezitím rezervoval; předpoklad, ne chování pod testem).

### TC-13-24

- Spec AK10 mluví o čekající nebo potvrzené rezervaci „v rozsahu blokace“; ostatní varianty se berou z kódu (otisk zahrnuje jen nezrušené rezervace v rozsahu, `app_src/src/modules/bookings/api.ts:505-512`, štítek `kód`) a platí na ně AK9 (po potvrzení se uloží) a AK12.
- Varianta (d): test R1 zruší zápisem do databáze (`status = 'cancelled'`, `cancelled_by = 'owner'` a `version = version + 1`; bez `cancelled_by` zápis odmítne omezení `bookings_cancelled_by_with_status`).
- Odpovědi akcí: HTTP 200; (a) `confirm` s jmény R1 a R2, ostatní `saved`. Po každé variantě úklid blokace i přidané rezervace (podle ID).

### TC-13-25

- Dotčená rezervace se počítá podle ostrého porovnání (`app_src/src/modules/bookings/db/repository.ts:39`). Odpovědi: kroky 1 až 4 HTTP 200 `saved`; kroky 5 až 7 `confirm` s jménem jen dotčené rezervace. Základ pro počet `block.created` se zapíše před krokem 1.

### TC-13-26

- RX má `status = 'cancelled'`, `cancelled_by = 'owner'`. Odpovědi: část (1) `saved`, část (2) `confirm` s jménem RP a bez jména a telefonu RX v těle i na stránce, potom `saved`. Test blokaci z části (1) smaže (nová ID) a zapíše RP.

### TC-13-27

- Odpovědi: kroky 1 a 2 `saved`, krok 3 `confirm` s jménem RB. Počet `block.created` vyšší o dva po krocích 1 a 2, po kroku 3 beze změny.

### TC-13-28

- Kód: otisk obsahuje rozsah blokace a dvojice `[id, version]` dotčených rezervací (`app_src/src/modules/bookings/api.ts:505-512`), takže změna verze téže rezervace otisk změní, i když seznam jmen zůstane stejný.
- Krok 2: test změní R1 stejným zápisem, jakým aplikace mění verzi: poznámka rezervace upravená v databázi s `version = version + 1`; ověří, že se verze zvýšila a ID zůstalo, jinak `BLOKOVÁNO` (příprava nezabrala). Teprve potom zapíše počet `block.created` a počet řádků `audit_log` s `entity_id` R1.
- Odpovědi: krok 1 `confirm` s neprázdným `fingerprint` F1; krok 3 `confirm` s F2 různým od F1, bez `saved`, skutečně odeslané `confirm` bylo F1; krok 4 `saved`, skutečně odeslané `confirm` bylo F2.

### TC-13-29

- Kód: otisk obsahuje `startsAt` a `endsAt` blokace (`api.ts:507-512`). Každá změna mění jedno z nich, aby každá složka otisku měla vlastní důkaz.
- Odpovědi: krok 1 `confirm` s FA; krok 2 `confirm` s FB různým od FA (skutečně odeslané `confirm` bylo FA a pole „Do“ `14:30`); krok 3 `confirm` s FC různým od FB (odeslané `confirm` FB, pole „Od“ `13:30`); krok 4 `saved`.

### TC-13-30

- Kód počítá dotčenou rezervaci z porovnání začátku a konce proti rozsahu blokace (`app_src/src/modules/bookings/db/repository.ts:39`), proto případ, kdy rezervace začíná před blokací a končí po ní, odliší správné porovnání od kontroly „začátek nebo konec rezervace padá do blokace“. Odpověď kroku 1: HTTP 200, `confirm`, neprázdný `fingerprint`, jméno R; kroku 2 `saved`.

### TC-13-31

- Kód: po upozornění se formulář znovu vykreslí s hodnotami z odeslání a zaškrtávátko „Celý den“ drží jen přes `defaultChecked={sent.wholeDay === "on"}` (`app_src/src/app/sprava/blokace/blocks-forms.tsx:30-31`), časy zůstanou prázdné; kdyby se zaškrtnutí ztratilo, potvrzení by odeslalo prázdné časy a skončilo chybou (`admin-actions.ts:238-241`). Test po kroku 1 přečte zaškrtnutí „Celý den“ a pole „Od“ a „Do“. Odpověď kroku 2: HTTP 200, `saved` (ne `error`).

### TC-13-33

- RZ: `status = 'cancelled'`, `cancelled_by = 'client'` (druhý důvod zrušení, který TC-13-26 nepoužívá). Odpověď kroku 1: `confirm` s jménem RB a bez jmen a telefonů RA, RC a RZ v těle i na stránce; kroku 2 `saved`.

### TC-13-34

- Kód: otisk obsahuje ID dotčených rezervací (`api.ts:511`: `[id, version]`), takže výměna rezervace ve stejném čase a se stejnou verzí otisk změní. Test R2 zapíše `insertOccupying` (nové ID, výchozí verze jako měla R1) po zrušení R1 (`status = 'cancelled'`, `cancelled_by = 'owner'`, `version = version + 1`) a ověří, že počet nezrušených rezervací v rozsahu je stejný jako před výměnou.
- Odpovědi: krok 1 `confirm` s F1 a jménem R1; krok 3 `confirm` s F2 různým od F1, jménem R2 a bez jména R1, skutečně odeslané `confirm` bylo F1; krok 4 `saved`, odeslané `confirm` bylo F2.
