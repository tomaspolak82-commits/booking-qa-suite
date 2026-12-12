# Schválení test casů: TK-02-opravneni-spravy

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Zjednodušení:** koncept přepsán do jednoduchého stylu (vzor US-14, technika v `## Pro automatizaci`); analytik ověřil a zapracoval platné nálezy druhého názoru Codexu, neplatné s důvodem zamítl. `check:tc --draft` bez výhrad.
- **Posouzení před schválením** (subagent Sonnet podle jednotného seznamu z `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“): schválit po opravách; opraveno: (vysoká) nadpis „Přihlášení“ se hledá jen v HTML, ne v odpovědi `RSC: 1` ani v odpovědi akce, protože `LoginForm` je klientská komponenta (`login-form.tsx:1`; z kódu, ověří vzorová odpověď, jinak BLOKOVÁNO); (střední) TC-02-68 čtyři požadavky místo pěti; (střední) předběžná kontrola rezervací mimo nové hodiny rozvrhu (`bookings/api.ts:561`).
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; žádní mutanti; otázky pro zadavatele žádné nové.

Druhý názor: docs/reviews/codex-drafts-2026-12-12/answer-codex-tk02.md
Schváleno: 380093ae8fb1db74f92ed026270b7e4ab206a1bad9c2b402952147c7f1c301d7
