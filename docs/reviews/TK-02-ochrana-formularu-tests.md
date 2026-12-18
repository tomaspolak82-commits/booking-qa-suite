# Review testů: TK-02 ochrana formulářů

Nezávislé review původních testů: Gemini, `docs/agents/out/TK-02-ochrana-formularu-review.md`. Doplnění šesti test casů (matice Origin) provedl Codex (2026-12-13); odblokování pomocníků a dokončení tří běhů provedl Gemini (2026-12-13). Review v2 (krok 2): `docs/agents/out/TK-02-ochrana-formularu-review-v2.md`; opravy z revize (krok 3): Gemini (2026-12-13).

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Chybějící TC-02-94 a 95 | vysoká | opraveno: matice bez Origin pro 25 akcí a osm zapisujících větví; ověřeno třemi zelenými běhy |
| 2 | Chybějící TC-02-92 a 93 | vysoká | opraveno: matice Origin null v prvních i zapisujících fázích; ověřeno třemi zelenými běhy |
| 3 | Chybějící TC-02-98 a 99 | střední | opraveno: vlastní a cizí Origin, stejný cíl a payload v kontrole; ověřeno třemi zelenými běhy |
| B1 | Vložení cookie v `support/tk02-perm-env.ts:112` končilo `Invalid cookie fields` | vysoká | opraveno (Gemini): pro `addCookies` použita `https://` URL u `__Host-session` s `secure: true` |
| B2 | Dekodér `Reply.state()` v `support/tk02-http.ts:58` padal na chybovém rámci `E{...}` | vysoká | opraveno (Gemini): ne-JSON rámce (`!raw.startsWith('{')`) vrací `undefined` |
| B3 | `effectProblems` pro `addBlockAction` v `support/tk02-origin-effects.ts` počítal všechny blokace dne | střední | opraveno (Gemini): ověřuje konkrétní vložený interval blokace místo celkového počtu v dni |
| v2-1 | `addBlockAction` v `support/tk02-origin-effects.ts:73` tiše doplňoval `10:00`/`11:00` při chybějícím `from`/`to` | střední | opraveno (krok 3): ověřuje neprázdné `from` a `to` bez fallbacku |
| v2-2 | `tk02-forms-booking.spec.ts` neuklízel záznamy `altcha_challenges` | nízká | opraveno (krok 3): doplněna fixtura `botRows` v `support/tk02-forms-fixtures.ts` a sledování v `tk02-forms-booking.spec.ts` |
| v2-3 | Nepřesný tag AK u `TC-02-99` v maticových testech (`@TK-02/AK14` pro všechny operace) | nízká | opraveno (krok 3): doplněny tagy `@TK-02/AK15`–`AK17` podle operace |
| v2-4 | `Reply.state()` v `support/tk02-http.ts:61` nekontroluje poškozený JSON začínající `{` | nízká | vědomě neřešeno: zákaz `try/catch` v lintu `check:done` |
| K3 | `field()` v `support/tk02-origin-effects.ts:11` vracel `''` pro chybějící pole formuláře | střední | opraveno (Gemini, opravy z kritiky): povinná pole používají `requireField` (`chybí pole <název>` do `problems`), volitelná (`serviceId` při přidání služby, `from`/`to` u celodenní blokace, `to` u jednodenního zrušení/smazání) používají `optionalField` s komentářem |

Opravy v této dávce (Gemini): `support/tk02-perm-env.ts`, `support/tk02-http.ts`, `pages/tk02-perm-owner.ts`, `support/tk02-origin-effects.ts`, `support/tk02-forms-fixtures.ts`, `tests/tk-02/tk02-forms-booking.spec.ts`, `tests/tk-02/tk02-origin-{admin,public,writing}-matrix.spec.ts`. Sdílený `support/us18-audit.ts` zůstal beze změny.

`npx tsc --noEmit -p .`: exit 0, `check:done` lint čistý (`0 spec file(s) without locators and with assertions`). Tři po sobě jdoucí běhy celé skupiny `@TK-02` po opravách z kritiky:

- `reports/runs/2026-12-13T17-53-49-212Z-_TK-02/record.json` (**132/134 passed, 2 failed** — oba pády jsou `BUG-010` v druhé dávce; všechny testy `TK-02-ochrana-formularu` prošly)
- `reports/runs/2026-12-13T17-58-06-235Z-_TK-02/record.json` (**132/134 passed, 2 failed** — oba pády `BUG-010`; všechny testy `TK-02-ochrana-formularu` prošly)
- `reports/runs/2026-12-13T18-02-27-253Z-_TK-02/record.json` (**132/134 passed, 2 failed** — oba pády `BUG-010`; všechny testy `TK-02-ochrana-formularu` prošly)

Otisk vstupů: a987f8f04b02b3a67938271cdea4e1b60bc037fe803cb5747a9a36786ec5421c

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 32ccff34608f0e3afa01c59440f8ba3acbd5f704d8a792c965b2e702c414db1b

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 10765dc88b4fc00bfcdd18407e723f09c29604a74c2e5fe685c6e26709f03290
