# Schválení test casů: US-13-upozorneni-na-dotcene-rezervace

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Zjednodušení:** koncept přepsán do jednoduchého stylu (vzor US-14, technika v `## Pro automatizaci`); analytik ověřil a zapracoval platné nálezy druhého názoru Codexu, neplatné s důvodem zamítl. `check:tc --draft` bez výhrad.
- **Posouzení před schválením** (subagent Sonnet podle jednotného seznamu z `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“): schválit po opravě; opraveno: (střední) doslovná věta upozornění „Blokace zasahuje do těchto rezervací:“ v TC-13-21 (`cs.ts:154`).
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; žádní mutanti; otázky pro zadavatele žádné nové.

Druhý názor: docs/reviews/codex-drafts-2026-12-12/answer-codex-us13.md
Schváleno: 182ad54af715154602043cc5e1394668e833d558d0eeba8ba50691488cba8eea
