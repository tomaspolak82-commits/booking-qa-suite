### Nálezy

#### Vysoká závažnost

- **1. `TK-07/AK8` a `AK9` jsou navržené bez knihovny `axe-core`, kterou AK výslovně vyžadují**
  - **Místo:** `docs/test-cases/TK-07-pristupnost.md:35-118` (`TC-07-61`–`TC-07-65`) a `366-367` (`Pro automatizaci -> Knihovna axe`).
  - **Proč je to problém:** AK8 a AK9 vyžadují spuštění `axe-core` (WCAG 2.0, 2.1, 2.2 A+AA). Oddíl `Pro automatizaci` ale builderovi ukládá napsat bez `axe-core` jen 5 náhradních kontrol, protože balíček není v `package.json`. Podle `docs/strategy.md:21` se neautomatizované kritérium vede jako odložené, ne jako pokryté.
  - **Dopad:** Testy projdou jako zelené, ačkoli `axe-core` neběželo; závažné vady přístupnosti (ARIA atributy, landmarky, kontrast v axe, sémantika formulářů a tabulek) zůstanou neodhalené.
  - **Jak ověřit:** Porovnat 5 náhradních kontrol na ř. 367 s pravidly `axe-core` pro WCAG 2.0–2.2 A/AA a zkontrolovat závislosti v `package.json`.
  - **Jistota:** jisté.

- **2. Závislost na cizích datech a „prvním nabízeném dni“ na sdílené databázi**
  - **Místo:** `docs/test-cases/TK-07-pristupnost.md:40, 56, 89, 158` (`TC-07-61`, `TC-07-62`, `TC-07-64`, `TC-07-68`) a `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md:40, 108, 156` (`TC-07-81`, `TC-07-85`, `TC-07-88`).
  - **Proč je to problém:** Předpoklady jen říkají „Je zapnutá aspoň jedna služba a první nabízený den má volné časy“ a v krocích (kromě `TC-07-88`) test nevybírá vlastní službu ani vlastní volný den; `TC-07-62`, `TC-07-68`, `TC-07-85` a `TC-07-88` přitom skutečně odesílají rezervaci na „první nabízený den“. Porušuje to `docs/strategy.md:81`.
  - **Dopad:** Paralelní nebo předchozí test na sdílené DB může obsadit/zablokovat nejbližší den nebo mít jinou službu jako první; testy budou padat jako nestabilní (flaky) nebo rezervovat cizí službu.
  - **Jak ověřit:** Zkontrolovat, zda každý z uvedených TC v krocích vybírá vlastní připravenou službu a izolovaný den (jako `requireEmptyDays` v `TC-07-89`–`91`).
  - **Jistota:** jisté.

- **3. Čtení a porovnávání celého `body.innerText` na sdílené databázi v `TC-08-68` a `TC-08-69`**
  - **Místo:** `docs/test-cases/TK-08-jazyk-paticka-repozitar.md:123-137, 254` (`TC-08-68`) a `139-155, 258` (`TC-08-69`).
  - **Proč je to problém:** `TC-08-68` porovnává celý `body.innerText` mezi českým a anglickým prohlížečem s předpokladem neměnného stavu DB (včetně úvodní stránky a přehledu rezervací). `TC-08-69` prohledává celý `innerText` včetně nemazaného auditního logu a seznamů klientů/rezervací proti blacklistu slov včetně `404` (které se může vyskytnout v telefonu nebo ID).
  - **Dopad:** Při paralelním běhu testů nebo po zápisu jiných testů do DB/auditu budou testy falešně padat, aniž by aplikace měla chybu.
  - **Jak ověřit:** Zkontrolovat v `Pro automatizaci` (ř. 254 a 258), že testy neizolují vlastní data od dat jiných testů v `body.innerText`, a ověřit výskyt `404` či slov z blacklistu v datech ostatních testů.
  - **Jistota:** jisté.

#### Střední závažnost

- **4. Posouzení autorova slabého místa (`TK-07/AK10` a `AK16`): rozporná vrstva `E2E, kód` a neúplné vzorkování kontrastu**
  - **Místo:** `docs/test-cases/TK-07-pristupnost.md:119-151, 384-389` (`TC-07-66`, `TC-07-67`) a `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md:241-255, 352` (`TC-07-93`).
  - **Proč je to problém:** Samotný přesun měření kontrastu z vrstvy `kód` do `E2E` je správný (měří skutečně vyrenderované barvy v prohlížeči). Problém je ale trojí: (a) uvedená `Vrstva: E2E, kód` nemá žádný důkaz z vrstvy `kód` (která se podle `docs/strategy.md:57` vede zvlášť mimo automatizované testy); (b) na rozdíl od kontroly všech tokenů v CSS měří `TC-07-66` jen 4 stránky (chybí přihlášení, audit, klienti, blokace, zrušit dny, detail, potvrzení, 404, formulář „U vás doma“); (c) `TC-07-67` měří kontrast fokusu jen na *prvním* ovládacím prvku na 2 stránkách, nikoli napříč prvky na různém pozadí.
  - **Dopad:** Nízký kontrast na netestované stránce nebo jiném typu prvku test neodhalí; smíšená vrstva `E2E, kód` mate evidenci pokrytí.
  - **Jak ověřit:** Porovnat pokryté stránky a prvky v `TC-07-66`/`TC-07-67` se seznamem stránek v `TC-07-63` a s definicí vrstvy `kód` v `docs/strategy.md:57`.
  - **Jistota:** jisté.

- **5. Rozpor v počítání zastávek `Tab` u skupin přepínačů (`radio`) v `TC-07-69`**
  - **Místo:** `docs/test-cases/TK-07-pristupnost.md:171-184, 394-395` (`TC-07-69`).
  - **Proč je to problém:** Důkaz v `TC-07-69` (ř. 184, 395) vyžaduje, aby počet zastávek `Tab` odpovídal „počtu ovládacích prvků na stránce“. Přitom ř. 394 správně konstatuje, že skupina přepínačů (místo, časy) je jen *jedna* zastávka `Tab` a mezi přepínači se pohybuje šipkami. Navíc se obrys fokusu ověřuje jen na 3 stránkách.
  - **Dopad:** Test buď spadne na nesouhlasícím počtu prvků vs. zastávek `Tab`, nebo bude muset builder pravidlo zjemnit a neověří fokus na ostatních přepínačích ve skupině.
  - **Jak ověřit:** Porovnat `TC-07-69:184` a `395` s popisem chování `Tab` u skupin voleb na ř. 394.
  - **Jistota:** jisté.

- **6. V `TC-07-68` (`TK-07/AK11`) chybí použití mezerníku a výběr služby i dne klávesnicí**
  - **Místo:** `docs/test-cases/TK-07-pristupnost.md:153-169` (`TC-07-68`).
  - **Proč je to problém:** AK11 jmenuje `(Tab, Shift+Tab, Enter, mezerník, šipky)` a dokončení celé rezervace. V krocích `TC-07-68` klient mezerník vůbec nepoužije a nevybírá službu ani den (bere výchozí).
  - **Dopad:** Nefunkční ovládání výběru služby/dne nebo aktivace prvku mezerníkem by zůstala neodhalena.
  - **Jak ověřit:** Porovnat kroky 1–8 v `TC-07-68` s výčtem kláves a kroků v `TK-07/AK11` (ř. 23).
  - **Jistota:** jisté.

- **7. Zákaz vodorovného posuvníku při 200% zvětšení písma na šířce 360 px v `TC-07-72` a `TC-07-73` neplyne z AK13**
  - **Místo:** `docs/test-cases/TK-07-pristupnost.md:214-243, 405-406` (`TC-07-72`, `TC-07-73`).
  - **Proč je to problém:** AK13 požaduje jen to, aby se při zvětšení textu na 200 % žádný text neztratil a nic se nepřekrylo (zákaz posuvníku na 360 px je v AK1 při běžném písmu). Při základním písmu 36 px má okno 360 px šířku jen 10 `rem`, kde jediné delší slovo může vyvolat posuvník i u správné aplikace. Navíc oba TC vynechávají část stránek (formulář „U vás doma“, potvrzení, přihlášení, detail rezervace, klienti, blokace, zrušit dny).
  - **Dopad:** Riziko falešných pádů na 360 px kvůli požadavku mimo AK13 a současně nepokryté překryvy na vynechaných stránkách.
  - **Jak ověřit:** Porovnat `TK-07/AK13` (ř. 25) s očekávaným výsledkem `TC-07-72:227` a `TC-07-73:242`.
  - **Jistota:** jisté.

- **8. Automatizovaný `TC-08-69` (`TK-08/AK4`) nekontroluje chybové hlášky**
  - **Místo:** `docs/test-cases/TK-08-jazyk-paticka-repozitar.md:139-155` (`TC-08-69`).
  - **Proč je to problém:** AK4 výslovně zmiňuje `(nadpisy, popisky, tlačítka, hlášky)`. `TC-08-69` ale nevyvolá žádnou chybovou hlášku (neplatný vstup klienta, špatné heslo, chyba ve správě) a u klienta neotevře ani formulář „U vás doma“ (pole adresy).
  - **Dopad:** Anglická chybová hláška (často nejpravděpodobnější zdroj angličtiny ze serveru/validace) projde automatickým testem.
  - **Jak ověřit:** Projít kroky 1–7 v `TC-08-69` — žádný nevyvolává chybový stav.
  - **Jistota:** jisté.

- **9. Neúplné pokrytí stránek a formulářů v `TC-07-79` (`AK15`) a `TC-07-87` (`AK2`)**
  - **Místo:** `docs/test-cases/TK-07-pristupnost.md:317-330` (`TC-07-79`) a `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md:123-149` (`TC-07-86`, `TC-07-87`).
  - **Proč je to problém:** `TC-07-79` (AK15: „všechna pole formulářů klienta a správy“) vynechává přihlašovací formulář (`/sprava` bez přihlášení), přehled rezervací (výběr klienta v liště čekajících) a seznam klientů. `TC-07-87` (AK2) vynechává přihlašovací stránku a přehled týdne; `TC-07-86` vynechává obrazovku potvrzení a 404.
  - **Dopad:** Chybějící popisek pole hesla nebo příliš malý ovládací prvek na přihlášení či v přehledu týdne test neodhalí.
  - **Jak ověřit:** Porovnat seznamy stránek v `TC-07-79:327` a `TC-07-87:144-146` se seznamem v `TC-07-63:73-79`.
  - **Jistota:** jisté.

- **10. `TC-07-83` (`TK-07/AK1`) předpokládá zobrazení „všech záznamů“ auditu na jedné stránce a přidává šířku 700 px mimo AK1**
  - **Místo:** `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md:71-85, 329` (`TC-07-83`).
  - **Proč je to problém:** Krok 3 a očekávaný výsledek vyžadují, že „všechny záznamy a jejich údaje jsou na stránce vidět“. Auditní log se na sdílené DB mezi testy nemaže a při větším počtu záznamů zasáhne stránkování, takže všechny záznamy na stránce nebudou. Šířka 700 px navíc neplyne z AK1 (autor to sám přiznává na ř. 329).
  - **Dopad:** Možný falešný pád na sdílené DB kvůli stránkování auditu; testování šířky mimo specifikované AK.
  - **Jak ověřit:** Porovnat `TC-07-83:80-84` s omezením nemazaného logu a zněním `TK-07/AK1`.
  - **Jistota:** jisté.

- **11. Otázku Q1 v `TK-08` rozhodl agent místo zadavatele a `TC-08-73`/`TC-08-74` (`AK7`) reálně nekontrolují písma v kódu**
  - **Místo:** `docs/test-cases/TK-08-jazyk-paticka-repozitar.md:21-22, 200-225` (`Q1`, `TC-08-73`, `TC-08-74`).
  - **Proč je to problém:** Podle `docs/test-cases/README.md:43` rozhoduje otázky zadavatel, ale na Q1 si odpověděl sám agent a zúžil AK7 na barvy. Zároveň `TC-08-73` v očekávaném výsledku (ř. 211) tvrdí „Písmo je z tématu“, ale žádný krok v `TC-08-73` ani `TC-08-74` definici ani třídy písma (`font-sans`, `font-serif`, `font-mono`) v kódu neověřuje.
  - **Dopad:** Zúžení kritéria bez schválení zadavatelem a neověřená část očekávaného výsledku u písem.
  - **Jak ověřit:** Porovnat kroky `TC-08-73:207-210` a `TC-08-74:221-223` s jejich očekávanými výsledky a s `TK-08/AK7`.
  - **Jistota:** jisté.

#### Nízká závažnost

- **12. Neúplné nebo rozporné důkazy a vrstvy v několika test casech**
  - **Místo:** `docs/test-cases/TK-07-pristupnost.md:88, 100, 106, 117, 194-198, 285-286, 336, 347` (`TC-07-64`, `TC-07-65`, `TC-07-70`, `TC-07-76`, `TC-07-80`) a `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md:202-203, 238-239` (`TC-07-90`, `TC-07-92`).
  - **Proč je to problém:**
    - `TC-07-64` a `TC-07-65` mají v důkazu databázi, ale ve `Vrstva:` jen `E2E`.
    - `TC-07-70` v krocích měří popisky, pole i tlačítka, ale očekávaný výsledek ověřuje jen „základní písmo“ (18 px) — menší písmo v poli či tlačítku test neshodí.
    - `TC-07-76` má v očekávaném výsledku ohlášení čtečkou (`role="alert"`) a češtinu, ale v důkazu jen „neprázdný a viditelný text“.
    - `TC-07-80` míchá `E2E` a `ruční` (krok 9) do jednoho TC (jinde jsou ruční kontroly oddělené jako samostatné TC).
    - `TC-07-90` (AK5) a `TC-07-92` (AK7) mají v důkazu jen databázi, ačkoli AK5/AK7 vyžadují, že novou hodnotu ukazuje detail/karta (v `TC-07-90:202` navíc chybí „Uloženo.“ po kroku 7).
  - **Dopad:** Builder může vynechat požadované ověření (např. roli `alert`, kontrolu UI po reloadu, nebo DB důkaz) či narazit na problém při uzavírání smíšeného E2E/ručního TC.
  - **Jak ověřit:** Porovnat pole `Vrstva`, `Očekávaný výsledek` a `Důkaz` v uvedených TC.
  - **Jistota:** jisté.

- **13. Duplicity mezi test casy (`TC-08-67` vs. `TC-08-68`, `TC-07-76` vs. `TC-07-80`)**
  - **Místo:** `docs/test-cases/TK-08-jazyk-paticka-repozitar.md:109-137` (`TC-08-67`, `TC-08-68`) a `docs/test-cases/TK-07-pristupnost.md:274-286, 332-349` (`TC-07-76`, `TC-07-80`).
  - **Proč je to problém:** `TC-08-68` ověřuje `lang="cs"` při `Accept-Language: en-US` na všech 3 stránkách z `TC-08-67` plus na přehledu rezervací; `TC-08-67` přidává jen kontrolu surového HTML bez prohlížeče. `TC-07-76` vyvolává stejné chybové hlášky jako `TC-07-80` (a `TC-07-64`/`65`).
  - **Dopad:** Zbytečný čas na implementaci, údržbu a běh duplicitních testů.
  - **Jak ověřit:** Porovnat pokrytá AK a kroky uvedených dvojic TC.
  - **Jistota:** jisté.

- **14. Zbytečné vytváření souboru `.env.local` v `TC-08-72`**
  - **Místo:** `docs/test-cases/TK-08-jazyk-paticka-repozitar.md:195, 266` (`TC-08-72`).
  - **Proč je to problém:** Krok 3 vytváří prázdný soubor `.env.local` a následně ho maže, přestože `git check-ignore -v .env.local` funguje i bez fyzické existence souboru a vytváření souboru navíc naráží na bezpečnostní hook `protect-secrets` (ř. 266).
  - **Dopad:** Zbytečné riziko omylu a komplikace při provádění kontroly.
  - **Jak ověřit:** Ověřit dokumentaci příkazu `git check-ignore` (nevyžaduje existující soubor na disku).
  - **Jistota:** jisté.

---

### Co jsem nemohl posoudit a proč

- **Skutečný kód aplikace (`app_src/`) a přesnost odkazů na kód:** Kód nebyl součástí balíku, takže tvrzení v oddílech `Pro automatizaci` (CSS pravidla v `globals.css`, ztmavení `::before`, `data-testid`, role, texty v `cs.ts`, chování widgetu ALTCHA či `not-found.tsx`) nebylo možné ověřit.
- **Zdrojovou specifikaci (`app_src/docs/spec.md`) a `docs/decisions.md`:** Nebylo možné ověřit, zda user stories `TK-07` a `TK-08` plně a bez zkreslení pokrývají zdrojové požadavky (`N-1`–`N-5`, `R-19`, `Z-4`) ani dříve schválená rozhodnutí a nálezy.
- **Konfiguraci Playwrightu, `package.json`, `support/` a `pages/`:** Nebylo možné ověřit skutečný paralelismus běhu testů (počet workerů nad sdílenou DB), dostupnost pomocníků ani přesná pravidla lint brány.
- **Autorova slabá místa mimo tento balík:** `US-15/AK1`, `US-18`, `TK-03/AK4` a `US-01/AK7` se týkají souborů, které v tomto balíku nebyly přiloženy.

