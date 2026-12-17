// TK-07 AK16 to AK19: the band with the photo on the home page of the client. The white text keeps its contrast even over a white point of
// the photo, the photo of the band is only decoration (empty alt) and the photo of the service has a description, at 1280 px the band is on
// top with the service on the left of the form, and every photo comes from the address of the application.
// Test cases: docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md (TC-07-93 to TC-07-96). AK20 (TC-07-97) is a manual check.
// The colours are read from the browser (the sources of the application are not read): the text colour and the colour with the
// transparency of the shade that lies over the photo; the shade is put over white, the worst point of the photo.
import { TEST_SERVICE } from '../../data/booking-data';
import { BAND_HEADING_NOT_WANTED, MIN_NORMAL_RATIO, PLACE_STUDIO } from '../../data/tk07-texts';
import { BookingPage } from '../../pages/booking-page';
import { Tk07Hero } from '../../pages/tk07-hero';
import { uniqueName } from '../../support/services';
import { ratioOnLayers } from '../../support/tk07-contrast';
import { expect, prepareClientDay, test } from '../../support/tk07-fixtures';

// TC-07-93
// TK-07/AK16: Když se spočítá kontrast nadpisu a podtitulu v pásu úvodní stránky (bílý text na tmavém ztmavení fotky) proti čistě bílé barvě (#FFFFFF) pod ztmavením, tedy i nad bílým bodem fotky, pak je aspoň 4,5 : 1. (zdroj: N-5/AK1)
test(
  'the heading and the subtitle of the band keep a contrast of 4.5 to 1 over a white point of the photo at both widths',
  { tag: ['@TK-07', '@TK-07/AK16', '@N-5/AK1', '@TC-07-93'] },
  async ({ page }) => {
    const booking = new BookingPage(page);
    const hero = new Tk07Hero(page);

    for (const width of [1280, 360]) {
      // Act: the window has the width, the page is loaded again, the colours of the texts and of the shade are read from the browser
      await page.setViewportSize({ width, height: 800 });
      await booking.open();
      await expect(hero.heading).toBeVisible();
      await expect(hero.subtitle).toBeVisible();
      const colours = await hero.readShade();

      // Assert: there is a shade over the photo (otherwise nothing was measured); the texts lie on the shade over a white point
      expect(colours.shadeDrawn, `width ${width}: the shade over the photo is painted`).toBe(true);
      expect(colours.shade[3], `width ${width}: the shade has a colour that is not fully transparent`).toBeGreaterThan(0);
      const headingRatio = ratioOnLayers(colours.heading, [colours.shade]);
      const subtitleRatio = ratioOnLayers(colours.subtitle, [colours.shade]);
      expect(headingRatio, `width ${width}: heading ${colours.heading.join(',')} on shade ${colours.shade.join(',')} over white`).toBeGreaterThanOrEqual(MIN_NORMAL_RATIO);
      expect(subtitleRatio, `width ${width}: subtitle ${colours.subtitle.join(',')} on shade ${colours.shade.join(',')} over white`).toBeGreaterThanOrEqual(MIN_NORMAL_RATIO);
    }
  },
);

// TC-07-94
// TK-07/AK17: Když se zkontrolují fotky na úvodní stránce, pak fotka pásu má prázdný `alt` (ozdoba) a fotka služby má neprázdný popis. (zdroj: N-5/AK1)
test(
  'the photo of the band is only decoration and the photo of the service has a description',
  { tag: ['@TK-07', '@TK-07/AK17', '@N-5/AK1', '@TC-07-94'] },
  async ({ page, testServices }) => {
    // Arrange: an active service of the test, so the section of the service with its photo is shown
    await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    const hero = new Tk07Hero(page);

    // Act: the client opens the home page
    await new BookingPage(page).open();

    // Assert: the photo of the band has the attribute alt and it is empty (not missing)
    await expect(hero.bandImage).toHaveCount(1);
    expect(await hero.bandImage.getAttribute('alt'), 'the alt of the photo of the band: "" is decoration, null is a missing attribute').toBe('');

    // Assert: the photo of the service has a description with some text in it
    await expect(hero.serviceImage).toHaveCount(1);
    await expect(hero.serviceImage).toHaveAttribute('alt', /\S/);

    // Assert: a screen reader sees one picture only, the one of the service
    await expect(hero.imagesForScreenReader).toHaveCount(1);
    await expect(hero.imagesForScreenReader).toHaveAttribute('alt', /\S/);
    expect(await hero.imagesForScreenReader.getAttribute('alt')).toBe(await hero.serviceImage.getAttribute('alt'));
  },
);

// TC-07-95
// TK-07/AK18: Když se na šířce 1280 px otevře úvodní stránka, pak je nahoře pás s fotkou, nadpisem a podtitulem, služba vlevo a formulář vpravo; sekce „Proč si vybrat právě nás“ na stránce není. (zdroj: N-5)
test(
  'at 1280 px the band is on top, the service is on the left of the form and there is no section "Proč si vybrat právě nás"',
  { tag: ['@TK-07', '@TK-07/AK18', '@N-5', '@TC-07-95'] },
  async ({ page, db, testServices }) => {
    // Arrange: own service, free day D, the window 1280 px wide
    const { service, day } = await prepareClientDay({ db, testServices });
    await page.setViewportSize({ width: 1280, height: 720 });
    const booking = new BookingPage(page);
    const hero = new Tk07Hero(page);

    // Act: the client opens the page, chooses the studio, the service and the day and shows the free times
    await booking.open();
    await booking.showOffer(PLACE_STUDIO, service.name, day.iso);
    await expect(hero.band).toBeVisible();
    await expect(hero.serviceSection).toBeVisible();
    await expect(hero.bookingSection).toBeVisible();
    await expect(booking.bookingForm).toBeVisible();

    // Assert: the band has a photo, a heading and a subtitle
    await expect(hero.bandImage).toHaveCount(1);
    await expect(hero.heading).toBeVisible();
    await expect(hero.subtitle).toBeVisible();

    // Assert: the band lies above both sections; the service is left of the form; both start at about the same height (a pixel of rounding is allowed)
    const band = await hero.box(hero.band);
    const serviceBox = await hero.box(hero.serviceSection);
    const formBox = await hero.box(hero.bookingSection);
    expect(band.y + band.height, 'the band ends above the service').toBeLessThanOrEqual(serviceBox.y + 1);
    expect(band.y + band.height, 'the band ends above the form').toBeLessThanOrEqual(formBox.y + 1);
    expect(serviceBox.x + serviceBox.width, 'the service ends where the form begins or before').toBeLessThanOrEqual(formBox.x + 1);
    expect(Math.abs(serviceBox.y - formBox.y), 'the service and the form begin at about the same height').toBeLessThanOrEqual(4);

    // Assert: the heading "Proč si vybrat právě nás" is nowhere in the text of the page
    await expect(hero.whyChooseUs(BAND_HEADING_NOT_WANTED)).toHaveCount(0);
  },
);

// TC-07-96
// TK-07/AK19: Když se zaznamenají síťové požadavky při načtení úvodní stránky, pak se všechny fotky načtou z adresy aplikace, žádná z cizího serveru. (zdroj: N-5/AK2)
test(
  'every photo of the home page is loaded from the address of the application',
  { tag: ['@TK-07', '@TK-07/AK19', '@N-5/AK2', '@TC-07-96'] },
  async ({ page, baseURL, testServices }) => {
    // Arrange: an active service of the test, the window 1280 x 720, the browser of the test starts with an empty cache; the requests are recorded before the page is opened
    await testServices.create({ name: uniqueName('QA masáž'), ...TEST_SERVICE });
    await page.setViewportSize({ width: 1280, height: 720 });
    const hero = new Tk07Hero(page);
    const imageRequests = hero.recordImageRequests();
    expect(baseURL, 'the address of the application is known').toBeDefined();
    const appHost = new URL(baseURL ?? '').host;

    // Act: the client opens the home page; the photo of the service is brought into the window and both photos are waited for until they are loaded
    await new BookingPage(page).open();
    await hero.serviceImage.scrollIntoViewIfNeeded();
    await expect.poll(async () => (await hero.loadedFrom(hero.bandImage)).width, { message: 'the photo of the band is loaded' }).toBeGreaterThan(0);
    await expect.poll(async () => (await hero.loadedFrom(hero.serviceImage)).width, { message: 'the photo of the service is loaded' }).toBeGreaterThan(0);

    // Assert: at least two requests for an image were made (otherwise nothing was proved) and every one of them went to the application
    expect(imageRequests.length, `requests for images: ${imageRequests.join(', ')}`).toBeGreaterThanOrEqual(2);
    expect(imageRequests.map((address) => new URL(address).host), `requests for images: ${imageRequests.join(', ')}`).toEqual(imageRequests.map(() => appHost));

    // Assert: the address each of the two photos has loaded from (currentSrc) is also an address of the application
    const bandSource = (await hero.loadedFrom(hero.bandImage)).source;
    const serviceSource = (await hero.loadedFrom(hero.serviceImage)).source;
    expect(new URL(bandSource).host, `the photo of the band: ${bandSource}`).toBe(appHost);
    expect(new URL(serviceSource).host, `the photo of the service: ${serviceSource}`).toBe(appHost);
  },
);
