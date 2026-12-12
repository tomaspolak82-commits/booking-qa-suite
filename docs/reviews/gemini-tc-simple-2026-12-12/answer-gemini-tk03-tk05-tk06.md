### Nálezy (seřazeno podle závažnosti)

1. **[Vysoká] `TC-06-87` (`docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md`, ř. 122–135, 193–197)**
   - **Proč je to problém:** `TK-06/AK23` vyžaduje ověřit, že při neočekávané chybě serveru vznikne záznam v technickém logu jen s povolenými poli. Automatizovaná část (`API`) ale ověřuje jen HTTP odpověď a neuložení v databázi (což už kryje `TC-05-32` pro AK4); samotný řádek technického logu odsouvá do vrstvy `kód` (krok 5), protože test nevidí `stderr` serveru. Návrh na zachycení `console.error` v `preload.mjs` je jen v `Pro automatizaci` (ř. 197), zatímco `## Otázky pro zadavatele` uvádí `Žádné.` (ř. 38).
   - **Dopad:** Pokud aplikace přestane volat `logError`, nebo do technického logu začne vypisovat osobní údaje či stack trace, automatizovaný test `TC-06-87` přesto projde a neodhalí ani známou odchylku (`level`, `dbCode` navíc, ř. 196).
   - **Jak ověřit:** Porovnat `Důkaz` (ř. 135) a `Pro automatizaci` (ř. 196–197) s `TK-06/AK23`. Přenést návrh z ř. 197 do `## Otázky pro zadavatele`, aby se rozhodlo o zachycení výstupu logu za běhu.
   - **Jistota:** jisté.

2. **[Vysoká] `TC-06-82` (`docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md`, ř. 36–38, 55–68, 157–163)**
   - **Proč je to problém:** Test case má vrstvu `databáze` (podle `docs/test-cases/README.md`, ř. 47 tedy musí mít automatizovaný test), ale `Pro automatizaci` (ř. 159) uvádí, že sada nemá izolovanou databázi ve stavu před migrací a test skončí `BLOKOVÁNO`. Potřebné rozhodnutí zadavatele („Návrh pro soudce“, ř. 160) je schované v `Pro automatizaci` místo v `## Otázky pro zadavatele` (`Žádné.`, ř. 38).
   - **Dopad:** Builder nemůže napsat procházející test pro `TK-06/AK17` a brána `check:tc` neohlídá chybějící rozhodnutí před schválením dávky.
   - **Jak ověřit:** Porovnat ř. 38, 59 a 159–160 s pravidly v `docs/test-cases/README.md` (ř. 43, 47). Přenést návrh z ř. 160 do `## Otázky pro zadavatele`.
   - **Jistota:** jisté.

3. **[Vysoká] `TC-05-71` (`docs/test-cases/TK-05-ukladani-a-zobrazeni-casu.md`, ř. 20–22, 173–188, 259–262)**
   - **Proč je to problém:** Test case je zařazen jako `ruční` (samostatná instance serveru s `TZ=America/New_York`), ale `Pro automatizaci` (ř. 261) přiznává, že databáze `booking_qa_test` a její hesla vznikají jen během `npm test`, takže ručně spuštěná kopie se k databázi nepřipojí bez zásahu do skriptů. „Návrh pro Tomáše“ na druhý `webServer` (který by umožnil E2E automatizaci) je opět jen v `Pro automatizaci`, zatímco `## Otázky pro zadavatele` uvádí `Žádné.` (ř. 22).
   - **Dopad:** `TC-05-71` nejde v navržené podobě provést ani ručně; část `TK-05/AK8` (server v pásmu `America/New_York`) zůstane neověřitelná.
   - **Jak ověřit:** Porovnat ř. 22, 177 a 261. Přenést návrh druhého `webServer` do `## Otázky pro zadavatele` a po schválení převést na vrstvu `E2E`.
   - **Jistota:** jisté.

4. **[Vysoká] `TC-03-73` (`docs/test-cases/TK-03-ochrana-proti-robotum.md`, ř. 254–266, 354–358)**
   - **Proč je to problém:**
     1. Přímý rozpor ve vrstvě: hlavička má `Vrstva: E2E, ruční` (ř. 258) a ř. 356 popisuje automatizovaný E2E test, zatímco ř. 358 tvrdí „Ruční test case není automatizovaný a nemá test“ (v rozporu s `docs/test-cases/README.md`, ř. 47).
     2. Automatizovaná E2E část (kroky 1–3) formulář vůbec neodešle — kontroluje jen prvky před kliknutím na „Odeslat rezervaci“.
   - **Dopad:** Builder má protichůdné zadání (riziko nesplnění `check:done`). Navíc pokud by se hádanka/CAPTCHA otevřela až při odeslání formuláře (`TK-03/AK13`: „Když klient vyplní a odešle formulář“), E2E test chybu neodhalí.
   - **Jak ověřit:** Porovnat ř. 258, 260–264 a 356–358 s `TK-03/AK13` a `README.md`, ř. 47. Doplnit odeslání formuláře do E2E části a oddělit ruční kontrolu do samostatného `ruční` test casu (obdobně jako `TC-05-70` a `TC-05-71`).
   - **Jistota:** jisté.

5. **[Střední] `TC-06-86` (`docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md`, ř. 109–120, 184–189)**
   - **Proč je to problém:** Špatně zvolená vrstva `kód` (bez automatizovaného testu), přestože kroky 1–3 popisují spustitelný test se zachycením řádku logu a `Pro automatizaci` (ř. 188) uvádí, že `log.ts` importuje jen `node:crypto` a lze ho přímo spustit a zachytit `console.error`.
   - **Dopad:** Žádný automatizovaný test nehlídá únik osobních údajů, tokenu či hesla do technického logu ani zdokumentovanou odchylku od `TK-06/AK22` (extra pole `level` a `dbCode`, ř. 187).
   - **Jak ověřit:** Porovnat ř. 113 (`Vrstva: kód`), kroky ř. 115–118 a poznámku na ř. 188 s pravidlem v `docs/strategy.md`, oddíl 5 („vrstva `kód`: vlastnost, kterou běh neukáže“).
   - **Jistota:** jisté.

6. **[Střední] `TC-03-64` a `TC-03-67` (`docs/test-cases/TK-03-ochrana-proti-robotum.md`, ř. 88–104, 143–159, 306)**
   - **Proč je to problém:** *(Posouzení slabého místa označeného autorem.)* Jediný test case se štítkem `TK-03/AK4` je `TC-03-64`, který testuje jen hraniční případ — znovupoužití ověření po *odmítnutém* odeslání (`SLOT_TAKEN`). Základní případ `TK-03/AK4` (znovupoužití ověření po *uložené* rezervaci) je v `TC-03-67`, který ale nese jen štítek `TK-03/AK7` (a v cizí dávce `TC-05-34`).
   - **Dopad:** Pokrytí `TK-03/AK4` v této dávce visí jen na okrajovém případu po odmítnutí a nezaručuje sledovatelnost základního požadavku AK4.
   - **Jak ověřit:** Porovnat pole `- **AK:**` v `TC-03-64` (ř. 90) a `TC-03-67` (ř. 145) s `TK-03/AK4` a ř. 306. Doplnit štítek `TK-03/AK4` k `TC-03-67`.
   - **Jistota:** jisté.

7. **[Střední] `TC-06-85` (`docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md`, ř. 96–107, 178–182)**
   - **Proč je to problém:** Vnitřní rozpor a slabá vrstva: `Předpoklady` (ř. 101) uvádí „Audit má 200 záznamů“, ale `Vrstva` je jen `kód` (ř. 100) a kroky 1–3 žádných 200 záznamů nevkládají ani výpis nenačítají. Story přitom pro `TK-06/AK21` požaduje `databáze, kód` a návrh automatizované kontroly brány (ř. 182) opět chybí v `## Otázky pro zadavatele`.
   - **Dopad:** Pouhý jednorázový pohled do tří řádků kódu neodhalí budoucí regresi (např. změnu dotazu nebo obejití limitu v jiné vrstvě).
   - **Jak ověřit:** Porovnat `TK-06/AK21` s ř. 100–107 a 181–182. Zvážit alespoň automatizovanou kontrolu brány (ř. 182), případně databázové ověření přes `pg_stat_user_tables` (`idx_tup_fetch + seq_tup_read` u `audit_log` po vložení 200 řádků a načtení první stránky).
   - **Jistota:** jisté (rozpor a chybějící automatizace); domněnka (spolehlivost měření přes `pg_stat_user_tables` bez ověření na běžící DB).

8. **[Střední] `TC-06-83` (`docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md`, ř. 70–82, 165–170)**
   - **Proč je to problém:** `TK-06/AK18` vyžaduje kontrolu, která selže při přidání nové akce bez textu (krok 4). Test case má jen vrstvu `kód` (ř. 74) bez automatizovaného testu či skriptu brány (návrh na skript s `@babel/parser` je jen v `Pro automatizaci`, ř. 169). Spoléhání na typ `Record<AuditAction, string>` při `next build` (ř. 168) neověří krok 3 (prázdný řetězec nebo text shodný s kódem akce) ani krok 4.
   - **Dopad:** Akce s prázdným textem (`""`) nebo anglickým kódem projde buildem i testy; negativní kontrola z kroku 4 neběží automaticky.
   - **Jak ověřit:** Porovnat ř. 74, 79–80 a 168–169 s `TK-06/AK18`. Rozhodnout v `Otázkách pro zadavatele` o zařazení skriptu brány.
   - **Jistota:** jisté.

9. **[Střední] `TC-03-63` (`docs/test-cases/TK-03-ochrana-proti-robotum.md`, ř. 66–86, 276, 296–300)**
   - **Proč je to problém:** Krok 9 (ř. 81: „Test pošle druhý formulář (jiný čas, jiný telefon, jiné jméno) s ověřením B“) neuvádí **jiné číslo formuláře (`formToken`)**, na rozdíl od `TC-03-64` až `TC-03-67`. Podle `Společné` (ř. 276) by přitom stejné `formToken` (uložené v kroku 6) vrátilo původní rezervaci a prošlé ověření B by se vůbec nekontrolovalo.
   - **Dopad:** Při implementaci podle kroků `TC-03-63` může builder zapomenout změnit `formToken`, takže krok 9 neověří expiraci ALTCHA.
   - **Jak ověřit:** Porovnat ř. 81 s ř. 99 (`TC-03-64`) a ř. 276 (`Společné`). Doplnit „jiné číslo formuláře“ do kroku 9 `TC-03-63`.
   - **Jistota:** jisté.

10. **[Nízká] `TC-05-68` a `TC-05-69` (`docs/test-cases/TK-05-ukladani-a-zobrazeni-casu.md`, ř. 125–155, 243)**
    - **Proč je to problém:** V `Pro automatizaci` (ř. 243) se vrstva `API` opírá o stažení syrového HTML stránky `/sprava?pohled=den&den=<den>`, odstranění HTML značek a komentářů a hledání `10:00–11:00` „za jedinečným jménem a před ním“ (s poznámkou „neověřeno spuštěním“).
    - **Dopad:** Bez ohraničení na jediný řádek `booking-row` může vyhledávání v prostém textu po odstranění značek přiřadit k jménu čas jiného řádku nebo být zbytečně křehké při změně struktury HTML.
    - **Jak ověřit:** Zkontrolovat ř. 243 a při implementaci ohraničit extrakci přesně na prvek jednoho řádku rezervace (`data-testid="booking-row"`), případně ověřit v E2E.
    - **Jistota:** domněnka (přesný výstup HTML aplikace nevidím).

11. **[Nízká] `TC-06-61` až `TC-06-75` (`docs/test-cases/TK-06-zapis-a-obsah-auditu.md`, ř. 270, 272)**
    - **Proč je to problém:** Kontrola „nepřibyl žádný záznam“ i úklid auditu stojí na snímku nejvyššího `id` před akcí a čtení/mazání všech řádků s `id > snímek`. To na sdílené databázi funguje spolehlivě pouze při striktně sekvenčním běhu (`workers: 1`).
    - **Dopad:** Jakékoli budoucí zapnutí paralelního běhu (`workers > 1`) rozbije tvrzení o nulovém přírůstku auditu a způsobí mazání auditních řádků jiných testů.
    - **Jak ověřit:** Zkontrolovat ř. 270 a 272. Kde to jde, filtrovat a uklízet přednostně podle `entity_id` vlastních entit.
    - **Jistota:** jisté.

---

### Co jsem nemohl posoudit a proč

- **Kód aplikace (`app_src/`) a podpůrné skripty sady (`support/`, `scripts/`, `playwright.config.ts`):** Nebyly součástí balíku. Nemohl jsem ověřit tvrzení autora v oddílech `Pro automatizaci` (pořadí kontrol ALTCHA, akceptace URL-safe base64 v `Buffer.from(..., 'base64')`, konkrétní struktura `audit_log` a migrací `0013`–`0019`, odchylka `level`/`dbCode` v `log.ts`, vykreslení `altcha-widget` v DOM/Shadow DOM, chování `serverClock` vůči databázovému `now()`).
- **Ostatní dávky a user stories (`US-01`, `US-04`, `US-05`, `US-06`, `US-08`–`US-18`, `TK-04`, `TK-07`):** Nebyly přiloženy. Nemohl jsem ověřit, zda odložená kritéria (`TK-06/AK2, AK4, AK11, AK13–15` a odkazovaný `TC-05-34` u `TK-03/AK4`) jsou v cílových dávkách skutečně a silným důkazem pokryta, ani posoudit zbylá slabá místa označená autorem mimo tento balík (`US-15/AK1`, `US-18`, `TK-07/AK10` a `AK16`, `US-01/AK7`).
- **Rozhodnutí a původní specifikace (`docs/decisions.md`, `app_src/docs/spec.md`):** Nebyly přiloženy, takže nebylo možné nezávisle ověřit odkazy na dřívější rozhodnutí zadavatele a původní kódy specifikace (`R-16`, `R-18`, `L-1`–`L-3`, `M-9`, `M-11`).

