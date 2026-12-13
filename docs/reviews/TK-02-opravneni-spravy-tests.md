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

`npx tsc --noEmit -p .`: exit 0, `check:done` lint čistý. Tři po sobě jdoucí běhy celé skupiny `@TK-02` na konečném kódu:

- `reports/runs/2026-12-13T14-34-35-242Z-_TK-02/record.json` (**132/134 passed, 2 failed, 0 skipped, 0 missing**)
- `reports/runs/2026-12-13T14-38-51-856Z-_TK-02/record.json` (**132/134 passed, 2 failed, 0 skipped, 0 missing**)
- `reports/runs/2026-12-13T14-43-12-511Z-_TK-02/record.json` (**132/134 passed, 2 failed, 0 skipped, 0 missing**)

Oba zbývající pády (`perm-owner-pages.spec.ts:67` v TC-02-62 a `perm-audit-and-card-pages.spec.ts:99` v TC-02-77) jsou chyba aplikace zapsaná v `docs/bugs/BUG-010-unknown-owner-detail-returns-200.md` (schváleno Tomášem).

## Kontrola kódu TC-02-71

Bez Playwright testu. `npm run check:owner-guard`: exit 0, **59 exportů modulů zařazeno, 34 vyžaduje majitelku a volá requireOwner, 25 serverových akcí pokryto katalogem nebo schválenou výjimkou**. `npm run test:scripts`: exit 0, **104/104** (ověřeno v předchozím běhu pipeline, skripty ani moduly aplikace se nezměnily).

Otisk vstupů: 352b106d0fc19d0104b664f2b13ccbdff32e8c09b5d57e07e9c82743e67d3ac7
