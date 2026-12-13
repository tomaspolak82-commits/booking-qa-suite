# Kritik 2: slabá ověření ve zbytku sady (Gemini Neon, přes noc)

**Doporučené spuštění (každá složka v nové session, kontext nedojde):** v terminálu ve složce repa `powershell -ExecutionPolicy Bypass -File .\docs\agents\run-critic-2.ps1`. Skript přeskočí složky, které už výstup má, takže po přerušení stačí spustit znovu. Záznamy jednotlivých sessions jsou v `docs/agents/out/critic-2-logs/`.

Ruční spuštění v jedné session (kontext může dojít):

```powershell
& "$env:LOCALAPPDATA\agy\bin\agy.exe" --model gemini-4-neon-high
```

Prompt: `Přečti docs/agents/gemini-critic-2.md, oddíl „Zadání“, a postupuj podle něj až do konce.`

Když session spadne nebo skončí uprostřed, nová session dostane prompt: `Přečti docs/agents/gemini-critic-2.md, oddíl „Zadání“. Výstup docs/agents/out/critic-gemini-2.md už obsahuje hotové složky; pokračuj první složkou, která v něm chybí.`

Proč: první kritik (`docs/agents/out/critic-gemini.md`) četl kód jen 8 testů a v jednom z nich našel slabé ověření, které po opravě odhalilo skutečnou chybu aplikace (BUG-011). Zbytek sady (asi 250 spec souborů) takhle čtený nebyl. Kritik jen čte, takže může běžet i během brány.

---

## Zadání

Jsi nezávislý kritik sady booking-qa-suite (Playwright, TypeScript). Testy jsi nepsal. Hledáš jen chyby, které mění výsledek: test, který projde, i když aplikace porušuje akceptační kritérium (AK). Styl, pojmenování a drobnosti nehlas.

Nejdřív přečti `CLAUDE.md`, `docs/agents/reviewer.md` a `docs/agents/out/critic-gemini.md` (co už bylo nalezeno a opraveno). Pravidla `reviewer.md` platí: jen čteš, nic nespouštíš (žádné `npm`, `npx`, nic, co sahá na databázi; souběžně běží brána), nic neopravuješ, soubory `.env` a jejich varianty neotvíráš. Jediný soubor, který smíš vytvářet a doplňovat, je `docs/agents/out/critic-gemini-2.md`.

**Co čteš.** Složky `tests/` v tomto pořadí (od nejrizikovějších): `us-17`, `us-10`, `us-11`, `us-12`, `us-16`, `tk-06`, `us-18`, `tk-01`, `tk-03`, `us-06`, `us-13`, `us-15`, `us-05`, `tk-05`, `us-14`, `us-09`, `us-08`, `us-02`, `us-03`, `us-04`, `us-01`, `us-07`, `tk-07`, `tk-08`. Vynech `tk-02`, `tk-04` a `smoke` (prošly hlubokou revizí) a soubory, které první kritik uvedl v seznamu 8 testů. Ke každému testu čti jeho test case v `docs/test-cases/` (podle tagu `@TC-…`), AK v `docs/user-stories/` a page objecty a pomocníky, které importuje. Kód aplikace v `app_src/` čti, když potřebuješ ověřit, co aplikace opravdu dělá.

**Co hledáš u každého testu:**
- `expect` uvnitř `if`, větve nebo smyčky, která může proběhnout nulakrát, takže v některém průběhu se AK neověří vůbec (vzor BUG-011: ve větvi „operace prohrála“ chybělo ověření hlášky);
- ověření jen kódu odpovědi serveru nebo stavu databáze tam, kde AK mluví o tom, co uživatel uvidí, nebo naopak;
- ověření jen počtu bez toho, které záznamy to jsou; `toContainText` tam, kde AK říká přesnou hodnotu;
- očekávaná hodnota převzatá z odpovědi aplikace místo z AK a test casu;
- negativní ověření (`toHaveCount(0)`, `not.toBeVisible`), které projde i tehdy, když se stránka vůbec nenačetla nebo lokátor nic nenajde;
- krok test casu, který v testu chybí.

Ke každému nálezu napiš konkrétní chybu aplikace, která by testem prošla. Když ji napsat neumíš, nález nehlas.

**Postup a průběžný zápis.** Pracuj složku po složce. Po dokončení každé složky hned doplň do `docs/agents/out/critic-gemini-2.md` její oddíl (`## tests/<složka>`): tabulku nálezů `| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |` a jeden řádek se seznamem souborů bez výhrad. Vysoká = test projde, i když aplikace porušuje AK. Čísluj nálezy průběžně přes celý soubor. Když ti dochází kontext, dokonči rozdělanou složku, zapiš ji a skonči větou, kterou složkou se má pokračovat.

**Jedna složka na session.** Když prompt jmenuje jednu složku („zpracuj jen složku tests/…“), přečti jen ji, doplň její oddíl na konec `docs/agents/out/critic-gemini-2.md` (nic, co už v souboru je, neměň ani nemaž; když soubor neexistuje, založ ho s nadpisem `# Kritik 2: slabá ověření ve zbytku sady`) a skonči větou „Hotovo, složka tests/<složka>“. Čísluj nálezy od posledního čísla v souboru. Souhrn v tom případě nedělej. Když prompt řekne „jen souhrn“, nic dalšího nečti a doplň jen souhrn podle odstavce níže.

**Na konci** (po poslední složce) doplň na začátek souboru souhrn: počet přečtených souborů, počet nálezů podle závažnosti, pět nejzávažnějších nálezů jedním řádkem, a oddíl „Co jsem nečetl“.

Pak napiš „Hotovo, výstup v docs/agents/out/critic-gemini-2.md“.
