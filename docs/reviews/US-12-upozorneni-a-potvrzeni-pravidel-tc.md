# Schválení test casů: US-12-upozorneni-a-potvrzeni-pravidel

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Zjednodušení:** koncept přepsán do jednoduchého stylu (vzor US-14, technika v `## Pro automatizaci`); analytik ověřil a zapracoval platné nálezy druhého názoru Codexu, neplatné s důvodem zamítl. `check:tc --draft` bez výhrad.
- **Posouzení před schválením** (subagent Sonnet podle jednotného seznamu z `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“): schválit po opravách; opraveno: (střední) doslovné texty SLOT_TAKEN a TIME_NOT_OFFERED (`cs.ts:401, 402`); (střední) TC-12-48 otevření dnešního dne přes `setWeekday`; (nízká) TC-12-62 odkaz na R-07/AK4 (test pravděpodobně odhalí chybu aplikace: úprava na neexistující čas v den přechodu se uloží, `api.ts:340-342`).
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; žádní mutanti; otázky pro zadavatele žádné nové.

Druhý názor: docs/reviews/codex-drafts-2026-12-12/answer-codex-us12.md
Schváleno: b14d6a008701c6ac20c9575dfd8be8353e53f1434882b3487674e26157805f15
