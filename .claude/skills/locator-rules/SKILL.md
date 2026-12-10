---
name: locator-rules
description: Vybírá a kontroluje lokátory prvků (lokátor, selektor, getByRole, getByTestId, data-testid, XPath, CSS) a píše je do page objectů v pages/. Použij, když vzniká nebo se mění page object, test hledá prvek na stránce, lokátor nesedí nebo je potřeba posoudit, jestli je lokátor stabilní.
---

# Lokátory

Lokátor najde prvek tak, jak ho vnímá uživatel nebo jak ho pro testy označil vývojář. Čím méně závisí na vzhledu a struktuře stránky, tím déle vydrží.

## Postup

1. Najdi prvek v kódu aplikace (`app_src/src/`): jaký je to HTML prvek, jaký má text, popisek, `data-testid`.
2. Vyber první vhodný lokátor podle pořadí níže.
3. Zapiš ho jako metodu nebo vlastnost page objectu v `pages/` s názvem podle významu (`submitBookingButton`, `serviceCard(name)`), ne podle HTML.
4. Když prvek žádný lokátor z pořadí nemá, postupuj podle oddílu „Prvek nemá vhodný lokátor“.

## Pořadí

| # | Lokátor | Kdy | Příklad z této aplikace |
|---|---|---|---|
| 1 | `getByTestId` | prvek má `data-testid` | `page.getByTestId('booking-row')` |
| 2 | `getByRole` s názvem, `getByLabel`, `getByAltText` | tlačítka, odkazy, nadpisy, pole formuláře, obrázky, hlášky s rolí `alert` nebo `status` | `page.getByRole('button', { name: 'Zobrazit volné časy' })`, `page.getByLabel('Den')`, `page.getByRole('alert')` |
| 3 | stabilní `id` nebo `name` | nativní identifikátor v HTML | `page.locator('[name="misto"]')` |
| 4 | `getByText` s `exact: true` | statický text bez role | `page.getByText('Zrušenou rezervaci nejde potvrdit ani upravit. Na stejný čas jde zapsat novou.', { exact: true })` |
| 5 | CSS podle funkčního atributu | nic z předchozího nejde | `page.locator('button[type="submit"]')` |
| 6 | zúžení přes rodiče (`filter`, řetězení) | prvek jde poznat jen podle karty nebo řádku | viz vzor níže |

Texty v příkladech jsou z `app_src/src/texts/cs.ts`. Texty a atributy vždy ověř v kódu aplikace, nepiš je zpaměti.

`data-testid` je v aplikaci jen na výpisech (řádky, karty, seznamy, stav, hlášky). Tlačítka a pole ho nemají, proto se pro ně používá řádek 2. Aplikace je jen česky, text jako lokátor je proto stabilní.

## Vzor: prvek uvnitř karty nebo řádku

Kontejner podle `data-testid`, uvnitř role a název. Hotový příklad je `pages/home-page.ts`:

```ts
serviceCard(name: string): Locator {
  return this.page.getByTestId('service').filter({ has: this.page.getByRole('heading', { name, exact: true }) });
}
```

Akce v řádku se hledá stejně: `this.bookingRow(client).getByRole('button', { name: 'Potvrdit' })`.

## Nepoužívá se

Absolutní cesty (`/html/body/div[2]`), pozice bez kotvy (`nth(0)`, `nth-child(3)`, `first()` jen proto, že lokátor našel víc prvků), generované třídy a ID (`.css-1x84a9`, `:r1:`), třídy vzhledu (`.flex.p-4`) a XPath. Když lokátor najde víc prvků, zúži ho podle významu (vzor výše), ne podle pořadí.

## Prvek nemá vhodný lokátor

Aplikace se v této sadě nemění, `data-testid` se do ní nepřidává.

1. Napiš do výstupu nález: stránka, prvek, proč nejde použít řádky 1 až 5, jaký `data-testid` by vývoj měl doplnit.
2. Když jde prvek najít zúžením (řádek 6), použij ho a nález stejně zapiš.
3. Když nejde ani to, napiš `BLOKOVÁNO: chybí stabilní lokátor pro <prvek na stránce>` a test pro tento krok nepiš.

## Kontrola na konci

- Žádný lokátor v `tests/`, jen volání page objectu.
- U každého lokátoru jde říct, proč je na svém řádku pořadí a ne na vyšším.
