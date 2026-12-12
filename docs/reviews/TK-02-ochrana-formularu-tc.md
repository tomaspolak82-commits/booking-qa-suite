# Schválení test casů: TK-02-ochrana-formularu

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Zjednodušení:** koncept přepsán do jednoduchého stylu (vzor US-14, technika v `## Pro automatizaci`); analytik ověřil a zapracoval platné nálezy druhého názoru Codexu, neplatné s důvodem zamítl. `check:tc --draft` bez výhrad.
- **Posouzení před schválením** (subagent Sonnet podle jednotného seznamu z `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“): schválit po opravě; opraveno: (střední) předběžná kontrola rezervací mimo nové hodiny rozvrhu u platných protějšků uložení rozvrhu (`bookings/api.ts:561`). Chování Next.js 16.4.5 u cizího a `null` Origin (HTTP 500) ověřeno čtením `action-handler.js:423-483`, ne za běhu.
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; žádní mutanti; otázky pro zadavatele žádné nové.

Druhý názor: docs/reviews/codex-drafts-2026-12-12/answer-codex-tk02.md
Schváleno: a1b64348a935f45374908959994dfeba06186818154dbf72526efddc009db345
