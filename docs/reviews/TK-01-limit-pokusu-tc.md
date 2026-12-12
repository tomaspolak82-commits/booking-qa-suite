# Schválení test casů: TK-01-limit-pokusu

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Zjednodušení:** koncept přepsán do jednoduchého stylu (vzor US-14, technika v `## Pro automatizaci`); analytik ověřil a zapracoval platné nálezy druhého názoru Codexu, neplatné s důvodem zamítl. `check:tc --draft` bez výhrad.
- **Posouzení před schválením** (subagent Sonnet podle jednotného seznamu z `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“): schválit bez oprav; hranice limitů přepočítané proti `login-limit.ts:3-8` a `repository.ts:11-27`; nízké: TC-01-86 a 87 nepíší výslovně „každý až po odpovědi“.
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; žádní mutanti; otázky pro zadavatele žádné nové.

Druhý názor: docs/reviews/codex-drafts-2026-12-12/answer-codex-tk01.md
Schváleno: adda97cca852b86a64901c4e0cd4cb08ead60e5ff89788c8bb40ef11c4803f3e
