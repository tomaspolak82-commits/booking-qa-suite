# Pipeline — průběžný souhrn

Dokončeno 2026-12-13 podle `docs/agents/pipeline.md`. Zpracováno všech 19 dávek: **10 DONE, 7 čeká pouze na schválení reportu chyby, 2 BLOKOVÁNO sdílenými pomocníky TK-02**. Stav ověřen konečným `check:done` pro každý soubor. Reporty za Tomáše neschvaluji.

| Skupina | Dávky | Stav |
|---|---|---|
| 1a | TK-07-pristupnost | čeká na schválení BUG-004 a BUG-005; commit 1b79caf |
| 1b | TK-07-responzivita-a-uvodni-stranka | DONE; commit 1b79caf |
| 2 | US-05-odolnost-odeslani | DONE (schválený BUG-001), commit bd8a6ce |
| 3a | US-10-potvrzeni-a-zruseni | DONE, commit 44c1919 |
| 3b | US-10-smazani-rezervace | DONE, commit cc11a1b |
| 4a | US-11-hromadne-zruseni | čeká na schválení BUG-006; commit b7c0bf6 |
| 4b | US-11-hromadne-smazani | čeká na schválení BUG-006; commit 492dc6b |
| 5a | US-12-rucni-zapis-nove-rezervace | DONE; commit f6343b3 |
| 5b | US-12-upozorneni-a-potvrzeni-pravidel | čeká na schválení BUG-008; commit b752ae2 |
| 5c | US-12-uprava-existujici-rezervace | čeká na schválení BUG-007; commit dbb91c7 |
| 6a | US-13-zapis-a-ucinek-blokace | DONE; commit 2df804a |
| 6b | US-13-upozorneni-na-dotcene-rezervace | DONE; commit 3bc6283 |
| 7 | US-16-prirazeni-rezervace-ke-klientovi | čeká na schválení BUG-009; commit 2763e76 |
| 8a | US-17-karta-klienta | čeká na aktuální schválení existujícího BUG-002; commit f9241b5 |
| 8b | US-17-poznamky-a-smazani-klienta | DONE; commit 73b12b5 |
| 9a | US-18-vypis-a-obsah-zaznamu | DONE; commit 55039ea |
| 9b | US-18-strankovani-a-filtry | DONE; commit 55039ea |
| 10a | TK-02-ochrana-formularu | BLOKOVÁNO: sdílené tk02-perm-env.ts, tk02-http.ts; šest test casů doplněno, většina neověřena; commit c762bfc |
| 10b | TK-02-opravneni-spravy | BLOKOVÁNO: sdílené tk02-perm-env.ts, tk02-http.ts, us18-audit.ts; commit 8908ddd |

## Změny a ověření

- TK-07: opraveny vybrané nálezy 1, 8, 9; příprava dne, úklid přihlášení, kontrast bez zaokrouhlení, čekání na streamovaný obsah a nabídku, průchod nativního data klávesnicí, přímé aserce pro lint.
- US-11: správné čtení Flight `$undefined`, obecná kontrola absence varování, okamžité selhání při odpovědi před uvolněním zámku.
- US-16: vlastní úklid odeslání a řešení ALTCHA, příprava dne/pravidel/hodin, přímá aserce pro lint.
- US-17: telefon se po uložení ověřuje i po novém otevření karty; existující pád řádku 248 se neposunul.
- US-18: nová místní fixtura rozlišuje SQL NULL od JSON null, úklid registruje přejmenovanou rezervaci, kontrola viditelné stránky nečte skrytý detail z mezipaměti.
- TK-02: přidáno 80 testů v maticích pro šest chybějících TC-02-92 až 95, 98, 99. Čtyři nové veřejné větve prošly třikrát; funkčnost ostatních netvrdím. TC-02-71 zůstává kontrolním skriptem, nový Playwright test nemá.

`npx tsc --noEmit -p .`: exit 0. `npm run check:owner-guard`: exit 0, 59 exportů zařazeno, 34 hlídaných operací, 25 serverových akcí. `npm run test:scripts`: exit 0, 104/104. Ověřena existence všech plných cest record.json uvedených v 19 review.

Každá skupina má tři po sobě jdoucí běhy na konečném kódu. Výsledky celé skupiny v každém z nich:

| Tag | Výsledek každého konečného běhu |
|---|---|
| @TK-07 | 50/52, dva pády BUG-004 a 005 |
| @US-05 | 42/44, dva pády schváleného BUG-001 |
| @US-07 (TC-05-41 a 42) | 9/9 |
| @US-10 | 44/44 |
| @US-11 | 50/52, dva pády BUG-006 |
| @US-12 | 63/65, pády BUG-007 a 008 |
| @US-13 | 37/37 |
| @US-16 | 20/21, pád BUG-009 |
| @US-17 | 36/37, pád existujícího BUG-002 |
| @US-18 | 21/21 |
| @TK-02 | 8/134, 126 pádů pomocníků; BLOKOVÁNO |

Přesné cesty všech trojic, otisky, vypořádání každého nálezu a omezení jsou v `docs/reviews/<název>-tests.md`. Výstupy buildera jsou v `docs/agents/out/<tag bez @>-builder.md`. Původní dodaná review podle pipeline od Gemini zůstala zachována; TK-07 má dřívější review Codexu se sníženou nezávislostí. Nové opravy a matice nezávislý reviewer znovu nekontroloval.

Lokální commity jsou vytvořené; nic nebylo pushováno. Aplikace, soudci, test casy a původní sdílení pomocníci zůstali při této práci nezměněni.

## Nové reporty chyb

| Report | Problém | Dávky čekající na schválení |
|---|---|---|
| BUG-004 | Hláška jména z mezer nevysvětlí prázdné jméno | TK-07 přístupnost |
| BUG-005 | Hláška délky služby neurčí pole a povolené hodnoty | TK-07 přístupnost |
| BUG-006 | Návrat navigací nevyprázdní formuláře dnů | obě US-11 |
| BUG-007 | Audit změny služby vynechá nezměněnou délku a cenu | US-12 úprava |
| BUG-008 | Úprava přijme neexistující pražský čas | US-12 upozornění |
| BUG-009 | Opakované potvrzení neukáže hlášku odmítnutí | US-16 |

Existující **BUG-002** je aktualizovaný novou trojicí důkazů a potřebuje aktuální schválení kvůli změně souboru testů. **BUG-001** se neduplikuje a jeho existující schválení check:done uznává. **BUG-003** ani TK-06 se neměnily.

## Otázky pro Tomáše

1. Posoudit a případně schválit reporty BUG-004 až BUG-009 a aktuální BUG-002 obvyklým `npm run approve -- docs/bugs/<soubor>`. Bez schválení nelze sedm uvedených dávek označit DONE.
2. Pro pokračování TK-02 je nutné samostatné zadání údržby společných pomocníků: vložení cookie (`support/tk02-perm-env.ts:112`), dekódování chybového rámce a RSC (`support/tk02-http.ts:58,212`), příprava SQL NULL (`support/us18-audit.ts`). Pipeline jejich změnu nyní výslovně zakazuje. Po odblokování je potřeba novou matici skutečně dokončit během a znovu provést tři běhy i kontrolu nových testů.

## TK-02 (Gemini)

| Skupina | Dávky | Stav |
|---|---|---|
| 10a (Gemini) | TK-02-ochrana-formularu | DONE (review čeká na krok 2 v `docs/agents/gemini-final.md`); commit 1fd81f8 |
| 10b (Gemini) | TK-02-opravneni-spravy | čeká na schválení BUG-010 (review čeká na krok 2 v `docs/agents/gemini-final.md`); commit dd151b0 |

- Ověřovací běh `npm test -- --tag @TC-02-81` proběhl po spuštění `postgresql-x64-18` (`reports/runs/2026-12-13T11-51-07-652Z-_TC-02-81/record.json`).
- Opraveny pomocné soubory TK-02 (`support/tk02-perm-env.ts`, `support/tk02-http.ts`, `pages/tk02-perm-owner.ts`, `support/tk02-origin-effects.ts`, `support/tk02-perm-fixtures.ts`, nový `support/tk02-audit.ts` místo změny sdíleného `support/us18-audit.ts`) a dva testy (`tests/tk-02/perm-audit-and-card-pages.spec.ts`, `tests/tk-02/perm-owner-pages.spec.ts`).
- `npx tsc --noEmit -p .`: exit 0; `check:done` lint čistý.
- Tři po sobě jdoucí běhy celé skupiny `@TK-02` na konečném kódu:
  - `reports/runs/2026-12-13T12-27-08-437Z-_TK-02/record.json` — 132/134 passed, 2 failed (`BUG-010`), 0 skipped, 0 missing
  - `reports/runs/2026-12-13T12-31-22-219Z-_TK-02/record.json` — 132/134 passed, 2 failed (`BUG-010`), 0 skipped, 0 missing
  - `reports/runs/2026-12-13T12-35-41-555Z-_TK-02/record.json` — 132/134 passed, 2 failed (`BUG-010`), 0 skipped, 0 missing
- Nový report chyby aplikace: `docs/bugs/BUG-010-unknown-owner-detail-returns-200.md` (neexistující detail rezervace `/sprava/rezervace/<id>` v TC-02-62 a karta klienta `/sprava/klienti/<id>` v TC-02-77 po přihlášení vrací HTTP 200 místo 404).
- Zůstává otevřené: schválení `BUG-010` Tomášem (`npm run approve -- docs/bugs/BUG-010-unknown-owner-detail-returns-200.md`) a kontrolní review nových/upravených testů v kroku 2 `docs/agents/gemini-final.md`.

## Krok 3 (Gemini)

| Dávka | Výsledek `check:done` | Tři běhy na konečném kódu | Otisk vstupů | Commit |
|---|---|---|---|---|
| TK-02-ochrana-formularu | DONE | `132/134` (2× `BUG-010` v druhé dávce; všechny testy této dávky prošly) | `ff6fe647f5645a079018eefc74fc65622c1000e8fffc6a3f1c08bff6e808f8fb` | `9642e1b` |
| TK-02-opravneni-spravy | DONE (`BUG-010` schválen) | `132/134` (`TC-02-62` a `TC-02-77` na schváleném `BUG-010`) | `352b106d0fc19d0104b664f2b13ccbdff32e8c09b5d57e07e9c82743e67d3ac7` | `e6c845b` |
| TK-04-integrita-dat-a-soubezna-odeslani | DONE | `19/19 passed` | `626604cceddc124ecdf6cd3838b17e6743cd999ab2a2b336c4c6a18f2835e3d0` | `7306e0c` |

- Opraveny nálezy typu `test` z `docs/agents/out/final-review.md` a `docs/agents/out/TK-02-*-review-v2.md`:
  - **#2** (`support/tk02-origin-effects.ts:73`): `addBlockAction` ověřuje neprázdné `from`/`to` bez tichého fallbacku `10:00`/`11:00`.
  - **#3** (`tests/tk-04/simultaneous-same-time.spec.ts`): `TC-04-67`, `TC-04-68` a `TC-04-69` ověřují celkový přírůstek `booking.created === 1` v `audit_log` (a `TC-04-68` i `bookingCreatedFor === 1`).
  - **#5** (`support/tk02-forms-fixtures.ts`, `tests/tk-02/tk02-forms-booking.spec.ts`): doplněna fixtura `botRows` pro úklid záznamů `altcha_challenges`.
  - **#6** (`tests/tk-02/tk02-origin-{admin,public,writing}-matrix.spec.ts`): opraveny tagy `@TK-02/AK15`–`AK17` u `TC-02-99`.
  - **#7** (`pages/tk02-perm-owner.ts:35,40`): `decodeCp1252Utf8` při znaku mimo CP1252 nebo `\uFFFD` vyhodí `BLOKOVÁNO`.
- Nálezy typu `test case`, `AK` a sdíleného souboru (`#1`, `#4`, `#8`, `#9`, `#10`) jsou zapsány v `docs/agents/out/pro-tomase.md`.
- `npx tsc --noEmit -p .`: exit 0.
- Finální běhy `@TK-04` (`19/19 passed`): `reports/runs/2026-12-13T14-27-54-520Z-_TK-04/record.json`, `reports/runs/2026-12-13T14-28-46-066Z-_TK-04/record.json`, `reports/runs/2026-12-13T14-29-30-240Z-_TK-04/record.json`.
- Finální běhy `@TK-02` (`132/134 passed, 2 failed` na `BUG-010`): `reports/runs/2026-12-13T14-34-35-242Z-_TK-02/record.json`, `reports/runs/2026-12-13T14-38-51-856Z-_TK-02/record.json`, `reports/runs/2026-12-13T14-43-12-511Z-_TK-02/record.json`.


## Opravy z kritiky (Gemini)

| Dávka | Výsledek `check:done` | Tři běhy na konečném kódu | Otisk vstupů | Commit |
|---|---|---|---|---|
| US-17-poznamky-a-smazani-klienta | čeká na schválení `BUG-011` (lint čistý, 3 běhy i review OK) | `33/37 passed, 4 failed` (1× `BUG-002` v druhé dávce, 3× nový `BUG-011`) | `56a290883bd6f12524ebb8b112c0fc5f4026446779af28addd39d3496b4f7470` | `f42d613` |
| TK-02-opravneni-spravy | DONE (`BUG-010` schválen) | `132/134 passed, 2 failed` (`BUG-010`) | `f10ba53fb635d42ef7c4aa8767789a066929567ac3cc96f505ed8e1522c63e99` | `ca15936` |
| TK-02-ochrana-formularu | DONE | `132/134 passed, 2 failed` (`BUG-010` v druhé dávce; všechny testy dávky prošly) | `a987f8f04b02b3a67938271cdea4e1b60bc037fe803cb5747a9a36786ec5421c` | `0a039a8` |
| US-18-vypis-a-obsah-zaznamu | DONE | `21/21 passed` | `9a594bc1360e86c2c29d434c01638a3ce767a555d8853623d023ea7b75fff8ea` | `3e57fd3` |

- Opraveno podle `docs/agents/gemini-critic-fixes.md`:
  1. **Nález #1** (`tests/us-17/delete-client-race.spec.ts`): ve větvi `else` u `TC-17-65` až `TC-17-67` doplněno ověření viditelné hlášky `card.deleteAlert` s `clientTexts.errors.hasBookings` (ověřeno v `app_src/src/texts/cs.ts:396`) a v obou větvích kontrola nepřítomnosti `clientTexts.errors.unexpected` na `card.deleteAlert`. Doplněná aserce odhalila chybu aplikace `docs/bugs/BUG-011-delete-client-race-hides-error-message.md`: `CardSection` (`app_src/src/app/sprava/klienti/[id]/card-section.tsx:81-85`) po přiřazení rezervace odpojí `<DeleteClientForm />` dříve, než se hláška `CLIENT_HAS_BOOKINGS` vykreslí.
  2. **Nález #2** (`support/tk02-perm-pages.ts:75`): chybějící klíč v `markersOf` vyhodí `BLOKOVÁNO: missing markersOf entry for admin page "<name>"`.
  3. **Nález #3** (`support/tk02-origin-effects.ts:11`): `field()` nahrazeno za `requireField` (přidá `chybí pole <název>` do `problems`) a `optionalField` s komentářem u volitelných polí (`serviceId` při přidání služby, `from`/`to` u celodenní blokace, `to` u jednodenního zrušení/smazání).
  4. **Nález #10** (`tests/us-18/audit-entry-contents.spec.ts:233`): ověřeno v `app_src/src/modules/bookings/api.ts:390,403`, že `before` je `{}`; `row.before ?? {}` nahrazeno za `expect(row.before).toEqual({})`.
  5. **Pád z brány 13. 12.** (`support/us18-audit.ts`, `tests/us-18/audit-list.spec.ts`): přidána nepovinná volba `agoMs` (`now() - agoMs` ms, nikdy v budoucnosti, `agoMinutes` beze změny) a použita v `TC-18-01` a `TC-18-07`.
- `npx tsc --noEmit -p .`: exit 0.
- Tři běhy `@US-17` (`33/37 passed, 4 failed` — `BUG-002`, 3× `BUG-011`): `reports/runs/2026-12-13T18-36-09-068Z-_US-17/record.json`, `reports/runs/2026-12-13T18-37-51-253Z-_US-17/record.json`, `reports/runs/2026-12-13T18-39-35-833Z-_US-17/record.json`.
- Tři běhy `@TK-02` (`132/134 passed, 2 failed` — `BUG-010`): `reports/runs/2026-12-13T17-53-49-212Z-_TK-02/record.json`, `reports/runs/2026-12-13T17-58-06-235Z-_TK-02/record.json`, `reports/runs/2026-12-13T18-02-27-253Z-_TK-02/record.json`.
- Tři běhy `@US-18` (`21/21 passed`): `reports/runs/2026-12-13T18-06-52-016Z-_US-18/record.json`, `reports/runs/2026-12-13T18-07-59-979Z-_US-18/record.json`, `reports/runs/2026-12-13T18-09-10-548Z-_US-18/record.json`.
- Celá sada (`npm test`): `reports/runs/2026-12-13T18-10-17-180Z-all/record.json` (**848/864 passed, 16 failed** — všech 16 pádů jsou známé chyby aplikace `BUG-001` až `BUG-011`; všechny testy `US-18` včetně `TC-18-01` a `TC-18-07` v celé sadě prošly).
- Nový report chyby: `docs/bugs/BUG-011-delete-client-race-hides-error-message.md` (čeká na schválení Tomášem: `npm run approve -- docs/bugs/BUG-011-delete-client-race-hides-error-message.md`).
