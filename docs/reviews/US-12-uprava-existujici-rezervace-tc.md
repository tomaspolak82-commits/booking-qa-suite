# Schválení test casů: US-12-uprava-existujici-rezervace

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Zjednodušení:** koncept přepsán do jednoduchého stylu (vzor US-14, technika v `## Pro automatizaci`); analytik ověřil a zapracoval platné nálezy druhého názoru Codexu, neplatné s důvodem zamítl. `check:tc --draft` bez výhrad.
- **Posouzení před schválením** (subagent Sonnet podle jednotného seznamu z `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“): schválit po opravách; opraveno: (střední) doslovné texty UNEXPECTED, STALE, ALREADY_CANCELLED (`cs.ts:387, 392, 397`). Q1 zodpovězená Tomášem (audit vždy název, délka i cena); TC-12-33 na dnešní aplikaci spadne.
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; žádní mutanti; otázky pro zadavatele žádné nové.

Druhý názor: docs/reviews/codex-drafts-2026-12-12/answer-codex-us12.md
Schváleno: 277d11e49de9c3248168db48bc4e6050c331210191651fafa970a4f2f4f76799
