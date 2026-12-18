# Review testů: US-06 limit na telefon

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-12 nad první podobou testů (necommitnuté, `tests/us-06/` a nové soubory `data/phone-limit.ts`, `support/phone-limit.ts`, `support/phone-limit-fixtures.ts`, `pages/booking-attempt.ts`, `pages/owner-bookings.ts`). Před review prošel první běh 20/20 a tři další běhy 20/20.

Žádný nález není vysoký. Podle `critic.md` opraveny nálezy 2, 5, 6 a 8; nález 4 přijat jako mezera v test casu; nálezy 1, 3 a 7 vědomě neřešeny. Opravy udělal `test-builder`, hlavní relace pustila `tsc` (bez chyb) a ověřovací běh 20/20; tři závěrečné běhy ověřil `npm run check:done`. Reviewer opravenou podobu znovu nekontroluje.

Doplnění test casů TC-06-18 (krok 2 a Důkaz) a TC-06-10 (krok 3) je zapsané jako mezera v `docs/decisions.md` (Review dávek US-02 až 05, mezery US-06, 08, 09) a do schváleného souboru přijde se změnou schvalování v údržbě soudců.

Otisk vstupů: eca3d666efa4e64f1f80c67c4ad04ee5984b365145eab1f8366c6742e287d13c

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Rovnost začátku rezervace a okamžiku odeslání (AK3) žádný automatický test nechytí; změna `gt` na `gte` v `app_src/src/modules/bookings/db/repository.ts:85` by prošla. Kryje ji jen TC-06-21 (vrstva kód). | střední | vědomě neřešeno: test case to sám zdůvodňuje (rovnost na milisekundu nejde z prohlížeče spolehlivě trefit); TC-06-21 je kontrola kódu, `repository.ts:80-88` používá `gt` |
| 2 | TC-06-18: odpověď formuláře „Zapsat rezervaci“ se zahazovala, test dokládal jen přesměrování; navíc odbočka s výběrem klienta, kterou schválený test case neznal. | střední | opraveno: obě odeslání čtou odpověď přes `ActionAnswer` (přesměrování na `/sprava/rezervace/<id>`, u výzvy kartotéky stav `confirm` bez přesměrování); doplnění test casu o výzvu kartotéky (`bookings/api.ts:462-466`, `admin-actions.ts:223-226`) zapsané jako mezera v `docs/decisions.md` |
| 3 | Úklid neodpovídá bodu „Úklid“ test casů: `audit_log`, `booking_submissions` a `altcha_used_challenges` zůstávají. | střední | vědomě neřešeno: stejně jako v dávkách US-02 až 05, rozhodnutí v `docs/decisions.md` (úklid vedlejších tabulek se řeší před US-18); testy hledají jen své řádky |
| 4 | TC-06-10 otevírá novou nabídku odkazem s parametry místo výběru ve formuláři. | nízká | přijato, doplnění test casu (krok 3) zapsané jako mezera v `docs/decisions.md`: zkratka je dovolená, zkoušené je zpracování telefonu; aplikace odkaz podporuje (`app_src/src/app/page.tsx:7`) |
| 5 | TC-06-14 četl stav odpovědi jako podřetězec `"status":"saved"`. | nízká | opraveno: `ActionAnswer.state()` a porovnání `status === 'saved'` |
| 6 | TC-06-04 a TC-06-20 neověřovaly, že zrušená rezervace uvolnila čas 9:00. | nízká | opraveno: `expect(sent.time).toBe('09:00')` |
| 7 | Testy nechytí limit zapsaný napevno (všechny nastavují 2) ani únik jen data či počtu cizích rezervací. | nízká | vědomě neřešeno: změna limitu patří do US-15, AK7 jmenuje jméno, čas a službu |
| 8 | Pevné hodnoty ve specech (`COPY_TIMES`, `SAMPLE_TIME`, `FIRST_SEND_LIMIT_MS`) a zkopírovaná pojistka hodin; druhé přihlášení v `pages/owner-bookings.ts`. | nízká | opraveno: hodnoty v `data/phone-limit.ts`, pojistka v `requireFirstSendInTime` (`support/phone-limit.ts`); sloučení přihlášení s `pages/owner-login-page.ts` vědomě odloženo po uzavření dávek |

Bez výhrad podle reviewera: TC-06-01, 02, 03, 05, 06, 07, 08, 09, 11, 12, 13, 15, 16, 17 a 19.

## Potvrzení po doplňku soudců běhu (2026-12-12)

Review výše platí i pro aktuální vstupy: testy dávky se nezměnily, změnili se soudci běhu a sdílená fixtura, která se v dávce nepoužívá (podrobně `docs/reviews/delta-2026-12-12-run-judges.md`). Tři běhy na těchto vstupech prošly.

Otisk vstupů: ac2c336f212c61c31d8fc71d5e6d95b4cb9c03bf18fe5dd9584a7b6790c189a9

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: b383e1148b96f6a3c98b5dc45e19b11623b3eed0c44f1620cc6ae4f2add4b7b4

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Zachytávání požadavků zapnuté před načtením stránky (baded74) nemění, co TC-06-11 a 12 ověřují; bez výhrad.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 0c785bbf6cae10af3dfe82fe93f0cb5fc3a7da2157de99ceac5ee730ab089987
