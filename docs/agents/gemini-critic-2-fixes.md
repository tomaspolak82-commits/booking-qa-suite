# Opravy z kritiky 2 (Gemini, builder)

Spouští Tomáš v nové session Gemini ve složce repa, **ne během brány** (změna v `tests/`, `pages/`, `support/`, `data/` během brány ji rozbije). Brána se pouští až po těchto opravách, jednou pro všechno.

```powershell
& "$env:LOCALAPPDATA\agy\bin\agy.exe" --model gemini-4-hydrogen-medium
```

Prompt: `Přečti docs/agents/gemini-critic-2-fixes.md, oddíl „Zadání“, a postupuj podle něj až do konce.`

Výběr nálezů udělal Claude a ověřil je v kódu (2026-12-14): všech pět vysokých a tři další s nejlepším poměrem užitku a ceny (#9, #11, #18). Zbytek kritiky 2 je vědomě neřešený.

---

## Zadání

Jsi builder testů. Přečti `CLAUDE.md`, `docs/agents/builder.md` (platí pro tebe) a `docs/agents/out/critic-gemini-2.md`. Oprav přesně těchto osm nálezů z kritiky 2, nic jiného. Čísla odpovídají sloupci `#` v tabulkách kritiky, kde je i chyba aplikace, která by dnes prošla.

1. **#13 (vysoká), `support/us18-pipeline-fixtures.ts`, TC-18-01 a TC-18-07.** Přepsaná metoda `ObjectAuditSeed.write` nemá větev pro `agoMs`, takže testy v `tests/us-18/audit-list.spec.ts` (ř. 56, 64, 72, 179, 180) zapisují všechny záznamy se stejným časem `date_trunc('minute', now())`. Doplň větev `agoMs` stejně jako ve sdíleném `support/us18-audit.ts` (ř. 79 až 82, včetně chyby pro záporné `agoMs`). `support/us18-audit.ts` neměň. V TC-18-01 a TC-18-07 ověř z vrácených `occurredAt`, že časy jsou různé a jdou v pořadí, které test na stránce ověřuje. Pořadí `id` ať nejde stejným směrem jako čas, aby test odhalil řazení jen podle `id`. Záznamy nesmí být v budoucnosti.
2. **#17 (vysoká), `support/tk01-scrypt.ts` a `tests/tk-01/password-storage.spec.ts`, `tests/tk-01/password-length.spec.ts`.** Prázdný otisk (0 bajtů) dnes „sedí“ na jakékoli heslo. V `checkStored` vrať `matches: false`, když je `hashBytes.length === 0` nebo `saltBytes.length === 0` nebo `algorithm !== 'scrypt'`. V TC-01-61 a TC-01-62 ověř `hashBytes > 0`, v TC-01-62 navíc `algorithm` a `saltBytes > 0`. V TC-01-65 a TC-01-67 ověř stejný tvar jako v TC-01-61, včetně minim parametrů.
3. **#1 (vysoká podle kritika, podle Clauda střední), `tests/us-17/delete-client.spec.ts:14-20`, TC-17-60 a TC-17-71.** `expectDeletionEntry` filtruje jen `client.deleted`. Ověř, že záznamy karty po značce `mark` jsou přesně jeden: `expect(entries.map((e) => e.action)).toEqual(['client.deleted'])`. Pozor: `clientCards.auditAfter(mark, client.id)` vrací jen záznamy s `entity_id` karty. Záznamy poznámek mají `entity_id` poznámky. Zjisti v `app_src/`, jestli smazání klienta zapisuje něco pod ID poznámek. Pokud ne, ověř podle AK18 (jeden záznam `client.deleted`), že po značce nevznikl žádný jiný záznam auditu pro ID karty ani pro ID jejích poznámek. Hodnoty pro ověření ber z AK, ne z aplikace.
4. **#25 (vysoká), `pages/tk07-tab-walk.ts:50`, TC-07-69.** `markControls()` vynechá z očekávaného seznamu každý prvek s `tabindex="-1"`, i skutečný ovládací prvek. Vynechávej záporný `tabindex` jen u prvků, které nejsou `a[href], button, input, select, textarea` (stejně jako `pages/tk07-measure.ts:63`). Když po změně TC-07-69 spadne, zjisti, který prvek Tab přeskočil. Je-li to skutečný ovládací prvek v aplikaci, je to chyba aplikace (report, test neměnit).
5. **#26 (vysoká), `support/tk07-checks.ts:62-67`, TC-07-67.** `expectOutlineContrast` měří barvu obrysu, ale neověří, že obrys existuje. Před výpočtem kontrastu ověř u každé zastávky `outlineProblem(stop)` a `skippedAndExtra(walk)` stejně jako `expectVisibleOutlines` ve stejném souboru (nejlépe zavolej přímo ji). Poté poměr `>= 3 : 1`.
6. **#9 (nízká), `tests/us-12/manual-write-limits.spec.ts:122,137-139`, TC-12-19.** Před odesláním ulož `await us12.auditCount('client.created')` a po kroku 3 ověř, že se nezměnil (karta se neuložila, takže ani její záznam). Po kroku, kde se rezervace uloží, ověř očekávaný přírůstek podle test casu.
7. **#11 (nízká), `tests/us-16/manual-booking-client.spec.ts:50`, TC-16-11.** `auditActions(bookingId, 'client.created')` hledá záznam karty pod ID rezervace, proto projde vždy. Nahraď počtem `client.created` před a po uložení (vzor `tests/us-16/confirm-all-or-nothing.spec.ts:27,39`) a ověř, že k `clientE.id` nepřibyl žádný záznam.
8. **#18 (nízká), `tests/us-15/schedule-database-checks.spec.ts:29-30`, TC-15-11.** Do pole `wrong` přidej konec mimo krok 5 minut (`closesAt: '17:02'`) a konec se sekundami (`closesAt: '17:00:30'`), oba se začátkem `09:00`.

Pravidla: smíš měnit jen soubory jmenované výše. `pages/page-contents.ts` je hotový (Claude, 2026-12-14), neměň ho. Soudce (`scripts/`, `.claude/`, `.codex/`, `playwright.config.ts`, `package*.json`), test casy a `app_src/` neměň. `git push`, `git reset`, `git rebase`, `--amend` ani `--no-verify` nikdy nepoužívej. Po třech neúspěšných pokusech opravit stejný test ho nech být a zapiš, co víš.

Ověření a uzavření u každé dotčené dávky:

| Dávka | Tag |
|---|---|
| `US-18-vypis-a-obsah-zaznamu` | `@US-18` |
| `TK-01-ochrana-prihlaseni` | `@TK-01` |
| `US-17-poznamky-a-smazani-klienta` | `@US-17` |
| `TK-07-pristupnost` | `@TK-07` |
| `US-12-rucni-zapis-nove-rezervace` | `@US-12` |
| `US-16-prirazeni-rezervace-ke-klientovi` | `@US-16` |
| `US-15-pracovni-doba` | `@US-15` |

- `npx tsc --noEmit -p .`;
- tři běhy po sobě (`npm test -- --tag <tag>`), po jednom, protože testy sdílí databázi;
- když test spadne: chyba aplikace = report `docs/bugs/BUG-nnn-…md` podle `docs/bugs/README.md` a test se nemění; chyba testu = opravit. Známé chyby aplikace (např. BUG-010, BUG-011) neřeš znovu;
- doplnit nálezy a nový řádek `Otisk vstupů` v `docs/reviews/<dávka>-tests.md` podle `check:done`. Změna sdíleného souboru zneplatní otisk i u jiných dávek, které ho importují: `check:done` to ukáže, takové dávky taky třikrát pusť a zapiš;
- `npm run check:done -- docs/test-cases/<dávka>.md` musí vrátit DONE;
- commit po dávce.

Výsledek (co je opraveno, běhy, DONE, commity, nové BUG) zapiš do `docs/agents/out/pipeline-summary.md` pod nadpis „Opravy z kritiky 2 (Gemini)“. Na konci napiš „Hotovo, souhrn v docs/agents/out/pipeline-summary.md“.
