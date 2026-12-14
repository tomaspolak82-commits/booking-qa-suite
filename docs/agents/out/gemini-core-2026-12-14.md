### Nálezy (seřazeno podle závažnosti)

#### Vysoká závažnost

1. **Nestabilní test `TC-01-90` v jádru ohrožuje každý push i mutační kola**
   - **Místo:** `core-draft.md` ř. 89 (`tests.txt` ř. 6 – `tk-01/gap-limit-account.spec.ts :: twenty failed attempts from four addresses lock the account for a new address too`).
   - **Proč je to problém:** Test spadl v 1 z 10 běhů bez zjištěné příčiny. Navíc dělá 20 neúspěšných přihlášení se `scrypt`, takže je i výpočetně těžký.
   - **Dopad:** Při ~10% chybovosti bude jádro falešně shazovat pushe a v mutačním testování (2 běhy na kolo: čistý + mutant) bude buď znehodnocovat čistý běh, nebo falešně hlásit chyceného mutanta.
   - **Návrh:** Vyřadit `TC-01-90` z `@core`, dokud se neodhalí a neopraví příčina pádu. Zámek účtu případně pokrýt až po stabilizaci (nebo ověřit stabilitu `TC-01-92`, `tests.txt` ř. 2).
   - **Jistota:** jisté.

2. **Chybí kontrola hlavičky `Origin` u dvou veřejných akcí se samostatnou implementací (`odhlášení` a `potvrzení`)**
   - **Místo:** `core-draft.md` ř. 109–110 a ř. 208; chybějící testy v `tests.txt` ř. 111 (`logout Origin foreign`) a ř. 76 (`TC-02-91` – `a confirmation sent with a foreign Origin, from the overview and from the detail, leaves the booking pending`).
   - **Proč je to problém:** Podle ověřeného faktu v kódu mají veřejné akce (rezervace, přihlášení, odhlášení, potvrzení) kontrolu `Origin` každá zvlášť. Návrh ale z veřejných akcí testuje jen rezervaci a přihlášení (a u nich ani netestuje `null`/`missing` Origin).
   - **Dopad:** Mutant, který odstraní nebo rozbije kontrolu `Origin` u odhlášení nebo potvrzení rezervace (CSRF), projde jádrem bez povšimnutí.
   - **Návrh:** Přidat `tests.txt` ř. 111 (`logout Origin foreign`) a `tests.txt` ř. 76 (`TC-02-91`). Místo na ně uvolnit vyřazením duplicitních admin Origin testů (viz nález č. 6).
   - **Jistota:** jisté (u `null`/`missing` na veřejných akcích domněnka, že mohou mít vlastní větvení).

3. **Chybí ochrana anonymního přístupu (bez přihlášení) ke kartotéce klientů a k detailu rezervace**
   - **Místo:** `core-draft.md` ř. 92–93 (R4); chybějící testy v `tests.txt` ř. 38 (`TC-02-77` – `the list of clients and the card of a client without a login show the login form and no data...`) a ř. 65 (`TC-02-62` – `the other pages of the administration without a login show the login form, no data and do not tell which booking exists`).
   - **Proč je to problém:** Návrh testuje anonymní GET bez cookie jen na přehledu dne (`TC-02-61`) a auditu (`TC-02-76`). Stránky s nejcitlivějšími osobními údaji (seznam klientů, karta klienta, detail rezervace, služby, nastavení) mají kontrolu jen s *prošlou* session (`TC-02-66`, ř. 102), nikoli bez session.
   - **Dopad:** Pokud mutant rozbije kontrolu chybějící cookie na kartotéce nebo detailu rezervace (R3 + R4), uniknou osobní údaje a jádro to nechytí.
   - **Návrh:** Přidat `TC-02-77` (`tests.txt` ř. 38) a `TC-02-62` (`tests.txt` ř. 65).
   - **Jistota:** jisté.

4. **Chybí kontrola chybějícího / prázdného pole ALTCHA (R5)**
   - **Místo:** `core-draft.md` ř. 130–131; chybějící test v `tests.txt` ř. 169 (`TC-03-61` – `a form sent without the field of the check against robots, or with an empty one, is refused and saves nothing`).
   - **Proč je to problém:** Jádro testuje jen pozměněný podpis/výsledek (`TC-03-62`) a opakované použití (`TC-03-67`), ale ne odeslání formuláře úplně bez pole ALTCHA nebo s prázdnou hodnotou.
   - **Dopad:** Triviální mutant typu `if (altcha) verify(altcha)` umožní robotům úplně obejít ochranu a jádro ho nechytí.
   - **Návrh:** Přidat `TC-03-61` (`tests.txt` ř. 169).
   - **Jistota:** jisté.

---

#### Střední závažnost

5. **Velká slepá místa v operacích majitelky (mutační test): poznámky klientů, auditní log (UI/filtry), úprava a smazání služby, přiřazení klienta**
   - **Místo:** `core-draft.md` ř. 76, 164–168, 182–184 a odd. 3 (ř. 203).
   - **Proč je to problém:** Pro mutační test (náhodná chyba kdekoli v aplikaci) jsou celé funkční oblasti majitelky s nulovým funkčním pokrytím:
     - **US-17 poznámky:** žádný test na přidání, úpravu nebo smazání poznámky (jen smazání klienta se 2 poznámkami).
     - **US-18 auditní log:** jediný test (`TC-18-06`) hlídá jen skrývání osobních údajů; žádný test na samotný výpis, filtrování ani stránkování.
     - **US-14 služby:** chybí úprava existující služby (včetně zachování snímku u starých rezervací) i skutečné smazání nepoužité služby.
     - **US-16 přiřazení klienta:** chybí přiřazení/změna klienta v detailu potvrzené rezervace.
   - **Dopad:** Každý mutant vložený do těchto 4 oblastí projde jádrem nezachycen.
   - **Návrh:** Přidat:
     - `TC-18-05` (`tests.txt` ř. 849 – přidání, úprava a smazání poznámky + ověření v auditu bez textu poznámky; jedním testem pokryje CRUD poznámek i R3),
     - `TC-18-01` (`tests.txt` ř. 860 – základní výpis auditu) a `TC-18-54` (`tests.txt` ř. 856 – filtr období přes pražskou půlnoc; pokryje filtr i R2) nebo `TC-18-55` (`tests.txt` ř. 854 – filtr typu),
     - `TC-12-40` (`tests.txt` ř. 634 – úprava služby zachová snímek starých rezervací a projeví se u nových) a `TC-14-15` (`tests.txt` ř. 723 – smazání nepoužité služby),
     - `TC-16-15` (`tests.txt` ř. 787 – přiřazení/změna klienta v detailu potvrzené rezervace).
   - **Jistota:** jisté.

6. **Duplicitní testy `Origin` ve správě (zbytečně zabírají 2 místa v rozpočtu 150 testů)**
   - **Místo:** `core-draft.md` ř. 105–106 (`administration Origin foreign: clients`, `administration Origin foreign: settings`) a ř. 208.
   - **Proč je to problém:** Autor v ř. 208 předpokládal neověřenou společnou kontrolu. Nyní je v kódu ověřeno, že všech 21 akcí správy používá jedinou společnou funkci – třídu `foreign` na ní už hlídá ř. 104 (`administration Origin foreign: bookings`), spolu s `null` (ř. 107) a `missing` (ř. 108).
   - **Dopad:** 2 zbytečné testy navíc na horní hranici limitu 150, bez reálného přínosu oproti chybějícím veřejným akcím.
   - **Návrh:** Vyřadit ř. 105 (`clients`) a ř. 106 (`settings`) z `core-draft.md`.
   - **Jistota:** jisté.

7. **Zimní přechod času (opakovaná hodina 02:00–03:00) v R2 téměř nepokrytý**
   - **Místo:** `core-draft.md` ř. 48–61 (R2) a ř. 214.
   - **Proč je to problém:** Letní přechod (přeskočená hodina) má v jádru 6 testů, ale zimní přechod (opakovaná hodina / 25h den) jen jediný test na uzávěrku v 18:00 (`TC-03-14`, ř. 49). Nejednoznačný čas v 02:00–02:30 ani reálná délka přes opakovanou hodinu se netestují vůbec.
   - **Dopad:** Zpracování neexistujícího času (léto) a dvouznačného času (zima) jsou rozdílné větve; mutant v logice zimního přechodu projde.
   - **Návrh:** Přidat aspoň `TC-04-34` (`tests.txt` ř. 366 – odmítnutí 02:00/02:30 v den zimního přechodu) a `TC-13-20` (`tests.txt` ř. 675 – blokace přes opakovanou hodinu trvá 180 min a opakovaný čas je odmítnut) nebo `TC-04-38` (`tests.txt` ř. 371).
   - **Jistota:** jisté.

8. **Duplicity v R2, R5 a v operacích majitelky drží jádro na stropu 150 testů bez rezervy**
   - **Místo:**
     - `core-draft.md` ř. 51–52 (`TC-05-63`, `TC-05-61`) vs. ř. 54–55 (`TC-05-67`, `TC-05-66`): testy přes sezónu ověřují totéž ukládání do UTC (`08:00`/`09:00`) a zobrazení `10:00` jako základní sezónní testy, a k tomu i správnou volbu posunu podle data termínu.
     - `core-draft.md` ř. 117–121 (`TC-05-01`, `TC-05-10`, `TC-01-09`, `TC-01-10`, `TC-05-05`): pět celých E2E rezervací, které se silně překrývají (např. `TC-05-01` už ověřuje rezervaci u nás + potvrzení klientovi, `TC-01-10` ji opakuje kvůli textu „u nás“ v přehledu).
     - `core-draft.md` ř. 138–140 (`TC-10-01`, `TC-10-02`, `TC-16-03`): `TC-16-03` už potvrzuje z lišty (přehledu) i z detailu; stačí k němu jeden z `TC-10-01`/`TC-10-02` (kvůli auditu).
     - `core-draft.md` ř. 44–45 (`TC-03-07`, `TC-03-06`): horizont 90 dní má v jádru 4 testy (`TC-03-07`, `TC-03-06`, `TC-03-15`, `TC-15-74`).
   - **Proč je to problém:** Návrh je přesně na horní hranici 150 testů (ř. 196), takže každé doplnění chybějícího rizika by limit překročilo a prodloužilo běh.
   - **Dopad:** Zbytečně pomalejší běh na CI a nedostatek prostoru pro kritické testy výše.
   - **Návrh:** Vyřadit `TC-05-61` (ř. 52), `TC-05-63` (ř. 51), `TC-01-10` (ř. 120), `TC-05-05` (ř. 121), `TC-10-02` (ř. 139) a `TC-03-06` (ř. 45). Uvolní se 6 míst (spolu s 2× Origin a `TC-01-90` celkem 9 míst) pro doplnění výše uvedených mezer při zachování limitu ≤ 150.
   - **Jistota:** jisté (u `TC-05-05` a `TC-10-02` domněnka, že nenesou unikátní kontrolu nad rámec `TC-05-01` a `TC-10-01`+`TC-16-03`, bez čtení kódu testů).

---

#### Nízká závažnost

9. **Slabší poměr přínosu u validačních testů služeb (`TC-14-04`, `TC-14-06`) oproti chybějícím operacím**
   - **Místo:** `core-draft.md` ř. 167–168 (`TC-14-04`, `TC-14-06`).
   - **Proč je to problém:** Oba testy hlídají jen hraniční hodnoty formuláře služeb (délka, cena), zatímco samotná úprava a smazání služby chyběly. Při potřebě dalšího zeštíhlení je lze vyměnit za hodnotnější funkční testy.
   - **Dopad:** Nižší záchyt mutantů na jeden test.
   - **Návrh:** Při překročení limitu 150 testů vyřadit `TC-14-06` (ř. 168) ve prospěch funkčních testů z nálezu č. 5.
   - **Jistota:** jisté.

10. **Poměr rizik vs. operací majitelky a koncentrace pomalých testů**
    - **Místo:** `core-draft.md` ř. 196 (celkem 150: R1–R5 + nabídka 103 testů = 69 %, operace majitelky 47 testů = 31 %) a konkrétní těžké testy: `TC-04-69` (ř. 13 – 20 souběžných požadavků), `TC-03-68` (ř. 132 – 11 rezervací s ALTCHA), `TC-05-71` (ř. 56 – server v NY zóně), `TC-01-81/84/87/90` (ř. 86–89 – opakované `scrypt` přihlášení).
    - **Proč je to problém:** Makro poměr ~2/3 rizika a ~1/3 operace majitelky je pro kombinaci push + mutační test rozumný, ale uvnitř je nevyvážený (R4 má 30 testů, US-11 má 5 testů, zatímco US-18 a poznámky US-17 skoro nic). Zároveň jádro soustředí nejnáročnější testy ze sady, takže jeho čas nebude 150/864 z 25 minut (~4,3 min), ale pravděpodobně znatelně více.
    - **Dopad:** Rychlejší čerpání limitu 2 000 minut/měsíc na GitHub Actions při častých mutačních kolech.
    - **Návrh:** Po úpravách změřit reálný čas jádra a případně hlídat nejpomalejší testy (`TC-03-68`, `TC-05-71`, `TC-04-69`).
    - **Jistota:** domněnka (bez naměřených časů jednotlivých testů).

---

### Celkový verdikt a co nešlo posoudit

- **Verdikt:** **Jádro má smysl po úpravách** – kostra dobře pokrývá R1–R5, ale vyžaduje vyřadit nestabilní `TC-01-90`, doplnit chybějící veřejné kontroly `Origin`, anonymní přístup ke kartotéce/detailu, prázdnou ALTCHA, zimní přechod času a slepá místa operací majitelky (poznámky, audit, úprava/smazání služby, přiřazení klienta) výměnou za uvedené duplicity.
- **Co jsem nemohl posoudit a proč:**
  - **Skutečnou rychlost jádra a jednotlivých testů** – v podkladech nejsou naměřené časy per test ani čas startu prostředí (zejména u `TC-05-71`, `TC-03-68`, `TC-04-69`).
  - **Přesné interní aserce testů a jejich vzájemný překryv v kódu** – k dispozici byly jen názvy testů z `tests.txt` a stručné popisy v `core-draft.md`, nikoli zdrojové kódy `.spec.ts` ani kód aplikace (kromě faktu o `Origin`).
  - **Zda je všech 150 vybraných testů skutečně zelených a bez známých chyb** – v zadání nebyl přiložen obsah `docs/bugs/*.md` ani log posledního běhu.

