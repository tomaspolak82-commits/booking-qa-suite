// Smoke test of phase 1: proves the whole chain (database, build, app server, run record) on one criterion.
// US-01 AK1: Když klient otevře úvodní stránku a existuje aktivní služba, pak stránka u ní ukáže název, popis,
// délku a cenu. (zdroj: F-1, F-1/AK1)
import { HomePage } from '../../pages/home-page';
import { expect, test } from '../../support/fixtures';
import { uniqueName } from '../../support/services';

test('active service shows its name, description, duration and price', { tag: ['@US-01', '@US-01/AK1', '@F-1/AK1', '@smoke'] }, async ({ page, testServices }) => {
  const service = await testServices.create({
    name: uniqueName('QA masáž šíje'),
    description: 'Krátká uvolňující masáž šíje pro test.',
    durationMinutes: 45,
    priceCzk: 650,
    active: true,
  });

  const home = new HomePage(page);
  await home.open();

  const card = home.serviceCard(service.name);
  await expect(card).toHaveCount(1);
  await expect(card).toContainText(service.description);
  await expect(card).toContainText('45 min');
  await expect(card).toContainText('650 Kč');
});
