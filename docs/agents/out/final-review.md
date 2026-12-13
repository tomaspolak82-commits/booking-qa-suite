# Celková revize sady booking-qa-suite (krok 2)

Kontrolor: Gemini (krok 2 v `docs/agents/gemini-final.md`, pouze čtení). Detailní review obou dávek TK-02 je v `docs/agents/out/TK-02-ochrana-formularu-review-v2.md` a `docs/agents/out/TK-02-opravneni-spravy-review-v2.md`.

## Tabulka nálezů (od nejzávažnějšího)

| # | Typ | Nález | Závažnost | Soubor:řádek | Důkaz | Návrh opravy |
|---|---|---|---|---|---|---|
| 1 | test case | `TK-06/AK11` (odložené na `TC-12-01`) bez výslovného ověření nepřítomnosti osobních údajů v textu hodnot | střední | `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md:60-61` | `TK-06-zapis-a-obsah-auditu.md:21` tvrdí, že `TC-12-01` porovnává záznam bez jména, telefonu, adresy a poznámky, ale `TC-12-01` v Očekávaném výsledku i Důkazu uvádí jen „jeden auditní záznam o vzniku rezervace od majitelky“. | Doplnit v `TC-12-01` (a příslušném testu) výslovnou kontrolu, že v zapsaném řádku auditu nejsou jméno, telefon, adresa ani poznámka ani jako podřetězec. |
| 2 | test | `addBlockAction` v kontrole účinku tiše doplňuje výchozí časy `10:00`/`11:00`, když `from`/`to` chybí | střední | `support/tk02-origin-effects.ts:73` | `[field('date'), field('from') \|\| '10:00', field('to') \|\| '11:00']`: kdyby formulář neposlal `from`/`to` nebo se změnil název pole, dotaz nehledá podle skutečně odeslaných hodnot. | Ověřit, že `field('from')` a `field('to')` jsou neprázdné (jinak přidat problém do `problems`), a odstranit fallback. |
| 3 | test | `TK-04/AK4` (`simultaneous-same-time.spec.ts`): `TC-04-68` nekontroluje `audit_log` a `TC-04-67`/`69` nekontrolují, zda odmítnutý souběžný pokus nezapsal řádek auditu pod jiným `entity_id` | nízká | `tests/tk-04/simultaneous-same-time.spec.ts` | `TC-04-67` a `TC-04-69` ověřují jen `testAudit.bookingCreatedFor(rows[0].id) === 1`; `TC-04-68` audit nekontroluje. Zápis auditu z odmítnutého požadavku v samostatné transakci by prošel. | Ověřit celkový počet nových řádků `booking.created` v `audit_log` během souběžného běhu (očekávaný přírůstek = 1). |
| 4 | test | `US-02/AK9` (`foreign-data-privacy.spec.ts`): `foreign.needles` nehledá UUID cizích záznamů (`bookingId`, `blockId`, `service.id`) a `TC-02-43` po uložení prohledává jen odpověď akce, ne DOM potvrzení | nízká | `support/foreign.ts:68-115`, `tests/us-02/foreign-data-privacy.spec.ts` | `instantNeedles` navíc nehledá minutový offset od půlnoci ani indexy slotů; přítomnost UUID cizí rezervace/blokace v RSC datech by prošla. | Doplnit `bookingId`, `blockId` a `service.id` do `foreign.needles` a v `TC-02-43` prohledat i vykreslenou obrazovku potvrzení. |
| 5 | test | `tk02-forms-booking.spec.ts` neuklízí záznamy `altcha_challenges` | nízká | `tests/tk-02/tk02-forms-booking.spec.ts:47,107,150` | `TC-02-86`, `87` a `96` používají `solvedAltcha` s `tk02-forms-fixtures.ts` bez `BotCheckRows` úklidu. | Doplnit sledování a úklid `altcha_challenges` do `tk02-forms-fixtures.ts` (nebo použít `originRows`). |
| 6 | test | Nepřesný tag AK u `TC-02-99` v maticových testech (`@TK-02/AK14` i pro `AK15`–`AK17`) | nízká | `tests/tk-02/tk02-origin-{public,admin,writing}-matrix.spec.ts` | Scénář `foreign` nese jen `@TK-02/AK14` i pro veřejnou rezervaci, přihlášení a odhlášení. | Doplnit tagy `@TK-02/AK15`–`AK17` podle typu operace. |
| 7 | test | `decodeCp1252Utf8` při neúspěchu potichu vrátí `raw` (dvojí kódování však prokazatelně vzniká v Chromium CDP, ne v aplikaci; `normalizeRsc` je v pořádku) | nízká | `pages/tk02-perm-owner.ts:35,40` | Používá se jen pro `sampleAnswer` v `TC-02-64`, kde ř. 50 ihned vyžaduje `"Správa rezervací"`. Chybu aplikace neschová. | Ponechat nebo při `\uFFFD` vyhodit chybu `BLOKOVÁNO`. |
| 8 | AK | Mezera mimo AK: `R-07` (`app_src/docs/spec.md`) vyžaduje zákaz porušení `R-16` i při **úpravě** rezervace na neexistující/opakovaný čas (02:30), `US-12/AK27` pokrývá jen ruční zápis | nízká | `app_src/docs/spec.md` (kap. 5, `R-07`), `docs/user-stories/US-12-*.md` | `US-12/AK27` podle `R-07/AK4` ověřuje jen ruční zápis do neexistujícího/opakovaného času, nikoli úpravu existující rezervace na takový čas. | Zvážit doplnění AK a TC pro úpravu rezervace na neexistující/opakovaný čas. |
| 9 | AK | Mezera mimo AK: `M-6/AK4` odkazuje na kontroly jména jako `R-09`, ale na kartě klienta (`US-17/AK3`–`AK5`) chybí výslovné AK pro jméno jen ze samých mezer (na rozdíl od `US-05/AK21`) | nízká | `app_src/docs/spec.md` (kap. 7, `M-6/AK4`), `docs/user-stories/US-17-*.md` | Chybí výslovné kritérium pro jméno složené jen z mezer při úpravě karty klienta. | Zvážit doplnění AK v `US-17` nebo potvrdit jako pokryté doménovou validací. |
| 10 | AK | Mezera mimo AK: `R-20` (zákaz zápisu do nasazené ukázky) a `N-6`/`N-6/AK1` (spolehlivost testů odeslání) ze specifikace nemají AK; drobné provozní/subjektivní body (`kap. 3` jediný účet, `kap. 8` výchozí telefon na čerstvé DB, `M-1` „nepřehlédnutelná“ lišta, `N-3` vzhled, `L-3` provozní log, `kap. 17` jednotný tvar telefonu na každém místě) | nízká | `app_src/docs/spec.md` (kap. 3, 5, 7, 8, 9, 11, 13, 17) | `R-20` a `N-6` jsou procesní pravidla sady; architektonické zásady kap. 11 hlídá CI skript v `app_src`. Jednotný formát telefonu je v AK ověřen jen v `US-07/AK5` a `US-17/AK28`. | Rozhodnutí Tomáše, zda některý z bodů (např. jednotný tvar telefonu v přehledu/detailu nebo jediný účet) převést na AK. |

## Tabulka pokrytí (414 AK celkem)

| Položka | AK celkem | Skutečně ověřeno | Odloženo | Nálezy |
|---|---:|---:|---:|---|
| TK-01 | 14 | 14 | 0 | – |
| TK-02 | 20 | 20 | 0 | #2, #5, #6, #7 |
| TK-03 | 13 | 13 | 0 | – |
| TK-04 | 10 | 10 | 0 | #3 |
| TK-05 | 8 | 8 | 0 | – |
| TK-06 | 23 | 17 (+5 v jiných dávkách) | 6 | #1 (`TK-06/AK11` v `TC-12-01`) |
| TK-07 | 20 | 20 | 0 | – |
| TK-08 | 7 | 7 | 0 | – |
| US-01 | 13 | 12 (+1 v US-04) | 1 | – |
| US-02 | 16 | 16 | 0 | #4 |
| US-03 | 10 | 10 | 0 | – |
| US-04 | 12 | 12 | 0 | – |
| US-05 | 23 | 23 | 0 | – |
| US-06 | 8 | 8 | 0 | – |
| US-07 | 6 | 6 | 0 | – |
| US-08 | 6 | 6 | 0 | – |
| US-09 | 12 | 12 | 0 | – |
| US-10 | 16 | 16 | 0 | – |
| US-11 | 18 | 18 | 0 | – |
| US-12 | 35 | 35 | 0 | #8 |
| US-13 | 14 | 14 | 0 | – |
| US-14 | 13 | 13 | 0 | – |
| US-15 | 35 | 35 | 0 | – |
| US-16 | 14 | 14 | 0 | – |
| US-17 | 28 | 28 | 0 | #9 |
| US-18 | 20 | 20 | 0 | – |

### Odložená AK (`docs/coverage.md` vs. `docs/decisions.md`)

- **Drží (6 z 7):** `TK-06/AK2` (`TC-10-01`, `TC-10-02`), `TK-06/AK4` (`TC-05-32`), `TK-06/AK13` (`TC-11-08`), `TK-06/AK14` (`TC-11-31`), `TK-06/AK15` (`TC-12-30`, `TC-12-31`), `US-01/AK7` (`TC-04-07`, výslovně potvrzeno v `docs/decisions.md:302,309`).
- **Drží jen částečně (1 z 7):** `TK-06/AK11` delegované na `TC-12-01` — viz nález #1.

## Co nebylo čteno nebo ověřeno

- Testy ani skripty nebyly spouštěny (`npm test`, `npm run check:done`, `npm run gate` nespouštěny v souladu s read-only pravidly kroku 2).
- Nebyly otevírány soubory `.env*`.
- Detailní revize kódu testů v `tests/` mimo `TK-02` byla provedena pouze pro dvě vybraná nejrizikovější AK (`TK-04/AK4`–`AK5` a `US-02/AK9`); ostatní dávky mimo TK-02 byly ověřeny na úrovni pokrytí AK → test case a jejich dřívějších review.

Hotovo, výstup v docs/agents/out/final-review.md
