# Review testů: TK-02 ochrana formulářů (v2)

Kontrolor: Gemini (krok 2 v `docs/agents/gemini-final.md`, pouze čtení kódu a test casů). Zkontrolovány všechny test casy `TC-02-81` až `TC-02-99` včetně nových matic Origin (`TC-02-92` až `95`, `98`, `99`) a opravených pomocných souborů.

## Tabulka nálezů

| # | Nález | Závažnost | Soubor:řádek | Důkaz | Návrh opravy |
|---|---|---|---|---|---|
| 1 | `addBlockAction` v kontrole účinku tiše doplňuje výchozí časy `10:00`/`11:00`, když `from`/`to` chybí | střední | `support/tk02-origin-effects.ts:73` | `[field('date'), field('from') \|\| '10:00', field('to') \|\| '11:00']`: kdyby formulář neposlal `from`/`to` nebo se změnil název pole, dotaz nehledá podle skutečně odeslaných hodnot. | Ověřit, že `field('from')` a `field('to')` jsou neprázdné (jinak přidat problém do `problems`), a odstranit fallback `\|\| '10:00'` / `\|\| '11:00'`. |
| 2 | `tk02-forms-booking.spec.ts` neuklízí záznamy `altcha_challenges` | nízká | `tests/tk-02/tk02-forms-booking.spec.ts:47,107,150` | Testy `TC-02-86`, `87` a `96` používají `solvedAltcha(request)` s `tk02-forms-fixtures.ts` (`records`), které na rozdíl od `tk02-origin-fixtures.ts` (`BotCheckRows`) po sobě nemaže řádky v `altcha_challenges`. | Přidat sledování a úklid `altcha_challenges` (`BotCheckRows`) i do `tk02-forms-fixtures.ts` nebo použít `originRows`. |
| 3 | Nepřesný tag AK u `TC-02-99` v maticových testech (`@TK-02/AK14` pro všechny operace) | nízká | `tests/tk-02/tk02-origin-public-matrix.spec.ts:21`, `tests/tk-02/tk02-origin-admin-matrix.spec.ts:12`, `tests/tk-02/tk02-origin-writing-matrix.spec.ts:12` | Scénář `foreign` (`@TC-02-99`) nese vždy jen tag `@TK-02/AK14` i pro přihlášení (`AK16`), odhlášení (`AK17`) a veřejnou rezervaci (`AK15`). | Doplnit tagy `@TK-02/AK15`–`AK17` podle typu operace (nebo je u `@TC-02-99` uvést společně). |
| 4 | `Reply.state()` nekontroluje poškozený JSON začínající `{` | nízká | `support/tk02-http.ts:61` | `JSON.parse(raw)` po `if (!raw.startsWith('{')) return undefined;` by na zkráceném JSON spadlo na `SyntaxError` místo čitelného selhání v `judgeRefusal`/`judgeControl` (`try/catch` však lint v `check:done` zakazuje). | Ponechat s ohledem na zákaz `try/catch` v `check:done` lintu (všech 134 testů vrací buď validní JSON, `$undefined`, nebo `E{...}`). |

## Poznámky ke konkrétně prověřovaným pomocníkům

- `support/tk02-http.ts:53-63` (`Reply.state()`): Vrací `undefined` pro odpovědi bez `"a":"$@<n>"`, pro `$undefined` i pro Flight chybové chunky (`E{...}`). `forbiddenKeys()` vrací `[]` při `state() === undefined`, což u `with state` spadne v `judgeRefusal` a u `stateless` je kryto kontrolou `hidden` hodnot v celém `reply.text`.
- `support/tk02-perm-env.ts:110-116` (`signIn()`): Vytvoří session přes `this.records.validSession()` (zapsaná do `sessionHashes` pro úklid i při pádu), nastaví `__Host-session` cookie přes `https://` URL (aby Chromium akceptoval `secure: true` u `__Host-` pro `127.0.0.1`) a přes `owner.requireLoggedIn()` ověří zobrazení navigace `Správa`.

## Kontroly kódu

Dávka nemá žádný test case s vrstvou „kód“.

## Test casy bez výhrad

- `TC-02-81` (`tests/tk-02/tk02-forms-services.spec.ts`)
- `TC-02-82`, `TC-02-83` (`tests/tk-02/tk02-forms-settings.spec.ts`)
- `TC-02-84`, `TC-02-85` (`tests/tk-02/tk02-forms-cards.spec.ts`)
- `TC-02-88`, `TC-02-89`, `TC-02-90`, `TC-02-91`, `TC-02-97` (`tests/tk-02/tk02-forms-session.spec.ts`)
- `TC-02-92`, `TC-02-93`, `TC-02-94`, `TC-02-95`, `TC-02-98` (maticové testy v `tests/tk-02/tk02-origin-*.spec.ts`; u `addBlockAction` sdílí střední nález #1 v `support/tk02-origin-effects.ts`)

*(Test casy `TC-02-86`, `TC-02-87`, `TC-02-96` mají pouze nízký nález #2; `TC-02-99` má nízký nález #3 a střední nález #1.)*

## Co nebylo čteno nebo ověřeno

- Testy nebyly spouštěny (`npm test` ani DB příkazy, v souladu s read-only rolí).
- Nebyly otevírány soubory `.env*`.
- Dílčí importované page objecty a pomocníci z dříve uzavřených dávek (`owner-services-page.ts`, `owner-settings-page.ts`, `owner-client-card-page.ts`, `owner-booking-detail-page.ts`, `owner-overview-page.ts`, `us12-*.ts`, `us13-*.ts`, `booking-page.ts`, `booking-offer.ts`, `booking-submission.ts`, `support/altcha.ts`, `support/bot-check.ts`) nebyly znovu otevírány.

Hotovo, výstup v docs/agents/out/TK-02-ochrana-formularu-review-v2.md
