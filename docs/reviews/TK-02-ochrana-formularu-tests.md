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

Opravy v této dávce (Gemini): `support/tk02-perm-env.ts`, `support/tk02-http.ts`, `pages/tk02-perm-owner.ts`, `support/tk02-origin-effects.ts`, `support/tk02-forms-fixtures.ts`, `tests/tk-02/tk02-forms-booking.spec.ts`, `tests/tk-02/tk02-origin-{admin,public,writing}-matrix.spec.ts`. Sdílený `support/us18-audit.ts` zůstal beze změny.

`npx tsc --noEmit -p .`: exit 0, `check:done` lint čistý (`0 spec file(s) without locators and with assertions`). Tři po sobě jdoucí běhy celé skupiny `@TK-02` na konečném kódu:

- `reports/runs/2026-12-13T14-34-35-242Z-_TK-02/record.json` (**132/134 passed, 2 failed** — oba pády jsou `BUG-010` v druhé dávce; všechny testy `TK-02-ochrana-formularu` prošly)
- `reports/runs/2026-12-13T14-38-51-856Z-_TK-02/record.json` (**132/134 passed, 2 failed** — oba pády `BUG-010`; všechny testy `TK-02-ochrana-formularu` prošly)
- `reports/runs/2026-12-13T14-43-12-511Z-_TK-02/record.json` (**132/134 passed, 2 failed** — oba pády `BUG-010`; všechny testy `TK-02-ochrana-formularu` prošly)

Otisk vstupů: ff6fe647f5645a079018eefc74fc65622c1000e8fffc6a3f1c08bff6e808f8fb
