---
name: playwright-test-writer
description: Rozhoduje, proč Playwright test padá (chyba testu, prostředí, nebo aplikace) a co s tím smí udělat, a píše nové E2E testy v TypeScriptu podle test casu nebo akceptačního kritéria (AK) včetně tří běhů a mutanta. Použij vždy, když test padá, spadl, selhal, je červený nebo nestabilní (flaky), a když má vzniknout nebo se změnit test v tests/.
when_to_use: Např. „test padá“, „test spadl na řádku…“, „proč test selhal“, „co s tím padajícím testem“, „napiš test pro US-05 AK3“, „oprav test“, „test je flaky“, „ověř, že test chybu chytí“.
argument-hint: "[US-nn/AKn nebo cesta k test casu]"
---

# Psaní a oprava testů

## Nový test

1. **Zadání.** Přečti test case nebo AK (`docs/user-stories/US-nn-*.md`) a identifikátory specifikace, na které odkazuje (`app_src/docs/spec.md`). Odtud vezmi očekávaný výsledek. Když AK nejde jednoznačně ověřit, napiš `BLOKOVÁNO: nejasné AK <id>: <proč>`.
2. **Co už existuje.** Projdi `tests/`, `pages/`, `support/` (fixtures `db`, `serverClock`, `testServices`) a `data/`. Akci, kterou už umí page object nebo `support/`, použij; nepiš ji znovu.
3. **Page object.** Chybějící lokátory a akce doplň do `pages/` podle skillu `locator-rules`.
4. **Test.** Soubor `tests/us-nn/<chovani>.spec.ts`. Vzor:

```ts
// US-05 AK3: Když …, pak … (zdroj: F-6/AK2)
import { BookingPage } from '../../pages/booking-page';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

test('pending booking shows the confirmation with the phone number', { tag: ['@US-05', '@US-05/AK3', '@F-6/AK2'] }, async ({ page, testServices }) => {
  // Arrange: own data only
  const service = await testServices.create({ name: uniqueName('QA masáž'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });

  // Act: through the page object
  const booking = new BookingPage(page);
  await booking.open();
  // …

  // Assert: expected values from the AK, not from the running app
  await expect(booking.confirmation).toContainText('…');
});
```

   - `test` a `expect` vždy ze `support/fixtures`, nikdy přímo z `@playwright/test`.
   - Název testu anglicky a popisuje chování. Tagy: story, AK a identifikátor specifikace. Nad testem komentář s textem AK.
   - Jeden test = jedno AK nebo jeden scénář test casu. Končí ověřením výsledku.
   - Čeká se web-first ověřením (`await expect(locator).toBeVisible()`, `toHaveText`, `toHaveURL`), které čeká samo.
   - Čas podle minuty nastav fixturou `serverClock`; data a termíny počítej relativně k dnešku (Europe/Prague).
5. **Tři běhy.** `npm test -- --tag @US-nn/AKn` třikrát za sebou. Test je hotový, až projdou všechny tři.
6. **Důkaz, že test chybu chytí.** Napiš mutanta `mutants/US-nn-AKn-<co-rozbiji>.json` (formát v hlavičce `scripts/mutate.mjs`; vzor `mutants/US-01-AK1-description-hidden.json`): jedna malá změna v `app_src/src/`, která porušuje právě toto AK, a řádek ověření, který má spadnout. Spusť `npm run mutate -- mutants/<soubor>.json`. Výsledek musí být „killed at the expected line“ a čistý běh po vrácení zelený.
7. **Shrnutí.** Co test ověřuje (AK), jaká data si připravil, záznamy tří běhů (`reports/runs/…`) a výsledek mutanta.

Lint brány (`scripts/lib/lint-tests.mjs`) v `tests/`, `pages/`, `support/` a `data/` odmítne, co mění, co se spustí nebo co se počítá jako úspěch: `skip`, `only`, `fixme`, `fail`, `slow`, anotace a `expectedStatus`, `expect.soft`, jakékoli `catch` (`try/finally` je v pořádku), timeouty a pevná čekání (`timeout:`, `waitForTimeout`, `setTimeout`), `retries`, moduly `fs` a `child_process`, `require` a dynamický `import()`, `process`, `globalThis` a `eval`. Hodnoty z prostředí přicházejí jen přes fixtures. Když se bez těchto konstrukcí test napsat nedá, je to `BLOKOVÁNO` s důvodem.

## Když test padá

Nejdřív sesbírej důkazy z výstupu `npm test`: exit kód, chybová hláška a řádek, `error-context.md` (snímek stránky ve chvíli pádu), řádky `[WebServer]` (chyby serveru aplikace) a trace v `test-results/`. Pak projdi otázky po pořadí a skonči u první, kde odpověď sedí:

1. **Skončil běh exit kódem 3 (`BLOKOVÁNO`), nebo stránka hlásí chybu serveru a zásobník v `[WebServer]` vede mimo logiku aplikace (prostředí, `scripts/app-clock`, databáze)?** → **Prostředí.** Test neměň. Napiš `BLOKOVÁNO: <příčina z výstupu>`. Příklad z 2026-12-10: stránka padala na `Date.UTC is not a function`, příčinou byly testové hodiny sady, ne aplikace.
2. **Vypadá stránka na snímku tak, jak AK požaduje, a jen lokátor prvek nenašel nebo našel víc prvků?** → **Test, lokátor.** Oprav page object v `pages/` podle `locator-rules`, test nech. Pak znovu tři běhy.
3. **Prochází test jen někdy, nebo ověřuje dřív, než aplikace akci dokončí?** → **Test, časování.** Najdi stav, který akci uzavírá (hláška, změna URL, řádek v seznamu), a čekej na něj ověřením. Timeout ani opakování nepřidávej.
4. **Připravil test data správně (služba aktivní, den otevřený, čas volný) a aplikace se přesto chová jinak, než říká AK?** → **Chyba aplikace.** Test se nemění, ani očekávaná hodnota, ani ověření. Zapiš: AK, kroky, očekávání podle AK, skutečnost ze snímku nebo trace, cestu k záznamu běhu. Pak se zastav; kategorii potvrdí Tomáš.
5. **Nic z toho jednoznačně nesedí?** → Popiš obě možné příčiny s důkazy a zastav se. Neopravuj naslepo.

Když se test jen změnou testu „spraví“, ukaž v shrnutí rozdíl a vysvětli, proč test pořád ověřuje totéž AK. Po každé změně testu nebo page objectu se opakují tři běhy i mutant.
