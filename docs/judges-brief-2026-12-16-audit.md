# Zadání údržby soudců: nálezy auditu z 2026-12-16

**Proč:** Cizí audit (commit 90a5380) našel díry v hoocích. Claude je ověřil 2026-12-16 spuštěním hooků se zkušebními vstupy.

## Potvrzené a opravené patchem `judges-brief-2026-12-16-audit.patch`

| Nález | Závažnost | Oprava |
|---|---|---|
| `maskMessages` v `lib/guard.mjs` skryl před kontrolou obsah libovolného heredocu, here-stringu a `-m`. Prošlo třeba smazání `scripts/` i `tests/`. | střední (audit: kritická) | Skrývá se jen zpráva `git commit`. `protect-secrets` používá stejnou funkci, takže je jen jedna. |
| `.codex/` a `.github/` nebyly soudci. | nízká | Přidány do `guard.mjs` a `scripts/lib/config.mjs`. |

Závažnost je nižší než v auditu: `npm run approve` odmítne běžet bez interaktivního terminálu, hooky mají podle záhlaví `guard.mjs` chránit před omylem, ne před úmyslným obejitím, a soudce hlídá ještě brána proti manifestu.

Ověřeno na kopii v dočasné složce: testy `hooks.test.mjs` a `protect-secrets.test.mjs` 21/21 (z toho 2 nové) a `git apply --check` na repozitáři. Celé `npm run test:scripts` na patchi neběželo.

Návrh z auditu (převzít funkci z `protect-secrets` beze změny) by nestačil: při jakémkoli `$(` nic neskrývá, takže by blokoval běžný commit ve tvaru `git commit -m "$(cat <<'EOF' …)"`, když zpráva zmiňuje `scripts/`.

## Vědomě neřešeno

- Skript zapsaný mimo chráněné složky a spuštěný přes `node` projde. Hook to spolehlivě nezastaví, hranicí je brána (záhlaví `guard.mjs`).
- `.codex/hooks.json` má pro Windows pevnou cestu k tomuto PC: Codex tu běží jen na něm.
- Codex nemá `PreToolUse`: rozhodnuto 2026-12-13 (`decisions.md`, „Ochrany i pro Codex a Gemini“).
- `check:stories` a `check:owner-guard` bez `app_src/` spadnou s chybou místo `BLOKOVÁNO` (exit 3). Vyřešit spolu s CI (krok B1 v `plan.md`).

## Neplatí z auditu

- „Čeká 30 nálezů kritika 2, z toho 4 vysoké“: 8 vybraných (včetně všech vysokých) je opravených (commity 83b0aab až a0bd9b2), zbytek je vědomě neřešený.
- „Smazat prázdný `tests/us-18/audit-list-and-content.spec.ts`“: smazán v a045aa1.

## Postup (údržbové okno)

Ve stejném okně udělat i `judges-brief-2026-12-14-core-tag.md`, ať se celá sada pouští jen jednou.

1. Tomáš spustí údržbovou session (`QA_JUDGES_UNLOCK=1`).
2. `git apply docs/judges-brief-2026-12-16-audit.patch`, potom změny 1 až 4 ze zadání `@core`.
3. `npm run test:scripts`: všechny testy zelené.
4. Tomáš: `npm run approve -- --judges`, potom commit s `PROTECTED_PATHS_UNLOCK=1`.
5. Celá sada 3×, doplnit otisky do review dávek, `check:done` všech dávek, nakonec `npm run gate`.
