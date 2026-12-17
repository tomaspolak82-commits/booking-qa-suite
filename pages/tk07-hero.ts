// The band with the photo on the home page of the client (header[data-look="hero"]), the service card and the booking section: colours, photos
// and positions for TC-07-93 to TC-07-96. The only place with these locators (plan, section 2). Texts: app_src/src/texts/cs.ts.
import type { Locator, Page } from '@playwright/test';
import type { Rgba } from '../support/tk07-contrast';

export type BoxOf = { x: number; y: number; width: number; height: number };

export class Tk07Hero {
  constructor(private readonly page: Page) {}

  // The band is the one banner of the page (a header outside any section); the footer is a contentinfo.
  get band(): Locator {
    return this.page.getByRole('banner');
  }

  get heading(): Locator {
    return this.band.getByRole('heading', { level: 1 });
  }

  get subtitle(): Locator {
    return this.band.getByRole('paragraph');
  }

  // The photo of the band: an img with an empty alt has no role, so it is found by its tag inside the band (row 5).
  get bandImage(): Locator {
    return this.band.locator('img');
  }

  // The card of the service and the section of the booking: regions named by their headings.
  get serviceSection(): Locator {
    return this.page.getByRole('region', { name: 'Služba', exact: true });
  }

  get bookingSection(): Locator {
    return this.page.getByRole('region', { name: 'Objednat masáž', exact: true });
  }

  get serviceImage(): Locator {
    return this.serviceSection.getByRole('img');
  }

  // Every image a screen reader can see (an img with an empty alt is left out by the role).
  get imagesForScreenReader(): Locator {
    return this.page.getByRole('img');
  }

  // The heading that the page must not have any more (AK18); searched in the whole text of the page, hidden text included.
  whyChooseUs(text: string): Locator {
    return this.page.getByText(text);
  }

  // The colours the white text and the shade over the photo really have: the text of the heading, of the subtitle, and the colour (with its
  // transparency) of the pseudo-element ::before of the band that lies over the photo. Every colour goes through a canvas, its
  // transparency is multiplied by the property opacity. shadeDrawn says whether the pseudo-element is painted at all.
  async readShade(): Promise<{ heading: Rgba; subtitle: Rgba; shade: Rgba; shadeDrawn: boolean }> {
    return this.band.evaluate((band) => {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('the browser gives no canvas to normalise colours with');
      const rgba = (css: string): number[] => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = '#010203';
        context.fillStyle = css;
        if (context.fillStyle === '#010203' && css.replace(/\s/g, '').toLowerCase() !== '#010203') throw new Error(`the colour ${css} is not understood by the canvas`);
        context.fillRect(0, 0, 1, 1);
        return Array.from(context.getImageData(0, 0, 1, 1).data);
      };
      const heading = band.querySelector('h1');
      const subtitle = band.querySelector('p');
      if (!heading || !subtitle) throw new Error('the band has no heading or no subtitle');
      const faded = (colour: number[], opacity: number): number[] => [colour[0], colour[1], colour[2], colour[3] * opacity];
      // The opacity of the text and of every box between it and the band.
      const textColour = (element: Element): number[] => {
        let opacity = 1;
        for (let box: Element | null = element; box && box !== band; box = box.parentElement) opacity *= parseFloat(getComputedStyle(box).opacity);
        return faded(rgba(getComputedStyle(element).color), opacity);
      };
      const before = getComputedStyle(band, '::before');
      return {
        heading: textColour(heading) as Rgba,
        subtitle: textColour(subtitle) as Rgba,
        shade: faded(rgba(before.backgroundColor), parseFloat(before.opacity)) as Rgba,
        shadeDrawn: before.content !== 'none' && before.content !== 'normal' && before.display !== 'none' && before.visibility !== 'hidden',
      };
    });
  }

  // The address an image really loaded from (currentSrc) and whether it has loaded (it has a width).
  async loadedFrom(image: Locator): Promise<{ source: string; width: number }> {
    return image.evaluate((element) => ({ source: (element as HTMLImageElement).currentSrc, width: (element as HTMLImageElement).naturalWidth }));
  }

  // From now on remembers the address of every request of the page for an image (resource type "image"); the returned list grows as
  // the page loads, so it is read after the images are loaded. Call it before the first goto (TC-07-96).
  recordImageRequests(): string[] {
    const urls: string[] = [];
    this.page.on('request', (request) => {
      if (request.resourceType() === 'image') urls.push(request.url());
    });
    return urls;
  }

  async box(locator: Locator): Promise<BoxOf> {
    const box = await locator.boundingBox();
    if (!box) throw new Error('the element is not drawn, so its position cannot be measured');
    return box;
  }
}
