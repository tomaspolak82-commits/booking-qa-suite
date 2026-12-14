# Ojedinělé pády

Sem patří pád testu, který se stal jednou a nedá se zopakovat: test samostatně prochází a příčina se z dostupných důkazů určit nedá. Pád s nalezenou příčinou sem nepatří (chyba testu se opraví, chyba aplikace dostane report v `docs/bugs/`).

**Pravidlo:**

1. Každý ojedinělý pád se zapíše: datum, test, běh, kolikátý pád z kolika běhů, okolnosti (zátěž, pořadí testů, co běželo před ním), co ukázal snímek nebo trace a kolikrát test potom samostatně prošel.
2. Když se stejný test objeví podruhé, pátrá se po příčině: porovnají se okolnosti obou pádů (co měly společného) a hledá se, čím to může být.
3. Pád se z tabulky nemaže, ani když se později vysvětlí; doplní se jen sloupec Stav.

| Datum | Test | Běh | Kolikrát | Okolnosti | Co ukázal důkaz | Samostatně potom | Stav |
|---|---|---|---|---|---|---|---|
| 2026-12-14 | TC-01-90, `tests/tk-01/gap-limit-account.spec.ts:16` | brána, `2026-12-14T08-56-46-312Z-gate-repeat`, opakování 10 z 10 | 1 z 6390 běhů v bráně | po 2,7 h zátěže (celá sada 3× a pak opakování); první test v nově spuštěném procesu (7 s mezera); těsně po testech stránkování auditu US-18 | `/sprava` odpověděla za 17 ms, všechny soubory 200, ale stránka 5 s ukazovala „Načítám…“ a formulář přihlášení se neobjevil (`error-context.md`, trace) | 13× z 13 | sleduje se v bězích na GitHubu; příčina neurčena (zpomalení prostředí pod zátěží, nebo vzácné zaseknutí aplikace) |
