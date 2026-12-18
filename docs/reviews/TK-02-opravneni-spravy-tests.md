# Review testů: TK-02 oprávnění správy

Nezávislé statické review původních testů: Gemini, `docs/agents/out/TK-02-opravneni-spravy-review.md` (bez nálezů). Běhy a identifikaci blokací pomocníků doplnil Codex (2026-12-13); opravu pomocníků TK-02, tři finální běhy a report `BUG-010` provedl Gemini (2026-12-13). Review v2 (krok 2): `docs/agents/out/TK-02-opravneni-spravy-review-v2.md`; opravy z revize (krok 3): Gemini (2026-12-13).

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| G | Nezávislé statické review bez nálezů | — | bez opravy |
| B1 | Vložení cookie v `support/tk02-perm-env.ts:112` končilo `Invalid cookie fields` | vysoká | opraveno (Gemini): pro `addCookies` použita `https://` URL u `__Host-session` s `secure: true` |
| B2 | `AuditSeed.write` v `support/us18-audit.ts` posílal JSON `null` místo SQL `NULL` | střední | opraveno (Gemini): nový `support/tk02-audit.ts` se SQL `NULL`, `support/us18-audit.ts` nezměněn |
| B3 | `fetchPage` v `support/tk02-http.ts` nečetl odpověď `RSC: 1` při Next.js `307 -> ?_rsc` přesměrování | střední | opraveno (Gemini): následuje pouze self-canonicalization `307` s `?_rsc`/`&_rsc`; opraveno i CP1252->UTF-8 dekódování v `pages/tk02-perm-owner.ts` (`sendReadingAnswer`) a `editService` po přejmenování karty |
| T1 | `TC-02-76` a `TC-02-62` v `tests/tk-02/` | střední | opraveno (Gemini): `at: new Date()` v `perm-audit-and-card-pages.spec.ts:28` a normalizace náhodných 21znakových klíčů Metadata/Viewport hranic v `perm-owner-pages.spec.ts:57` |
| v2-1 | `decodeCp1252Utf8` v `pages/tk02-perm-owner.ts:35,40` při neúspěchu tiše vracela `raw` | nízká | opraveno (krok 3): při znaku mimo CP1252 nebo `\uFFFD` vyhodí `BLOKOVÁNO` |
| v2-2 | `TC-02-62` a `TC-02-77` padají na chybě aplikace (HTTP 200 místo 404) | nízká *(chyba aplikace)* | vědomě neřešeno (test): zapsáno v `docs/bugs/BUG-010-unknown-owner-detail-returns-200.md` (schváleno Tomášem) |
| K2 | `markersOf[page.name] ?? []` v `support/tk02-perm-pages.ts:75` potichu vynechá neznámou stránku | střední | opraveno (Gemini, opravy z kritiky): chybějící klíč v `markersOf` vyhodí `BLOKOVÁNO` s názvem stránky |

`npx tsc --noEmit -p .`: exit 0, `check:done` lint čistý. Tři po sobě jdoucí běhy celé skupiny `@TK-02` po opravách z kritiky:

- `reports/runs/2026-12-13T17-53-49-212Z-_TK-02/record.json` (**132/134 passed, 2 failed, 0 skipped, 0 missing**)
- `reports/runs/2026-12-13T17-58-06-235Z-_TK-02/record.json` (**132/134 passed, 2 failed, 0 skipped, 0 missing**)
- `reports/runs/2026-12-13T18-02-27-253Z-_TK-02/record.json` (**132/134 passed, 2 failed, 0 skipped, 0 missing**)

Oba zbývající pády (`perm-owner-pages.spec.ts:67` v TC-02-62 a `perm-audit-and-card-pages.spec.ts:99` v TC-02-77) jsou chyba aplikace zapsaná v `docs/bugs/BUG-010-unknown-owner-detail-returns-200.md` (schváleno Tomášem).

## Kontrola kódu TC-02-71

Bez Playwright testu. `npm run check:owner-guard`: exit 0, **59 exportů modulů zařazeno, 34 vyžaduje majitelku a volá requireOwner, 25 serverových akcí pokryto katalogem nebo schválenou výjimkou**. `npm run test:scripts`: exit 0, **104/104** (ověřeno v předchozím běhu pipeline, skripty ani moduly aplikace se nezměnily).

Otisk vstupů: f10ba53fb635d42ef7c4aa8767789a066929567ac3cc96f505ed8e1522c63e99

2026-12-14 (Claude): otisk se změnil jen kvůli sdílenému `pages/page-contents.ts`. Brána 13. 12. spadla v TC-02-80 (1 z 6390 běhů) na `response.body: Target page, context or browser has been closed`. Příčiny byly dvě: posluchač odpovědí zůstal zapnutý i po `contents()` a sbíraly se i adresy `blob:` (mají stejný origin, ale objekt si vytvořil prohlížeč a mohl ho uvolnit dřív, než se tělo přečetlo). Oprava: `contents()` posluchač odpojí, sbírají se jen odpovědi `http:`/`https:` a chyba čtení těla se hlásí v `contents()` jako `BLOKOVÁNO` s adresou, ne jako neošetřený promise. Odpovědi serveru se sbírají stejně jako dřív. Nezávislé review (`test-reviewer`, Sonnet) potvrdilo, že TC-02-41 až 45, 79 a 80 ověřují totéž AK. Ověření: TC-02-80 20× po sobě bez pádu (předtím 2 pády z 12), pak tři běhy `@TK-02` (132/134; padají jen TC-02-62 a TC-02-77, známá chyba aplikace BUG-010).

Otisk vstupů: 3426b27798bccda8ca660da9128e33debd17941f6ca8c393159a972fd36a503a

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: e611370890cd22f8376c5c6430ef33e42c86ac025bdb6274e279608db3d8ffaf

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: cfc00413ecba950194f3e9e9ba972198b73ca7b30a33589057700a87a5e6a3bc
