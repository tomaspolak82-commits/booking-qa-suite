// The owner's management of services (/sprava/sluzby, US-14): the form "Nová služba" and one area per service. The fields and buttons
// of one area are in service-area.ts. Also the detail of a booking, only to read the service it names (TC-14-11).
import type { Locator, Page } from '@playwright/test';
import { serviceTexts } from '../data/service-management';
import { expect } from '../support/fixtures';
import { ServiceArea } from './service-area';

export class OwnerServicesPage {
  constructor(private readonly page: Page) {}

  // Opens the page with a full load and returns the HTTP status of the answer to the document request.
  async open(): Promise<number> {
    const response = await this.page.goto('/sprava/sluzby');
    if (!response) throw new Error('the address /sprava/sluzby gave no answer to the document request');
    // The page streams in: the form "Nová služba" is there once the server has accepted the login and drawn the list, so a count of 0
    // of a service area read after this means "not in the list" and not "not drawn yet".
    await expect(this.newService.scope).toBeVisible();
    return response.status();
  }

  // Every locator means "the visible one": with Cache Components a page the owner came from can stay in the DOM, hidden
  // (see owner-login-page.ts), so a count of 0 must not count a hidden copy.

  // Row 2: the section with the heading "Nová služba" is a region named by it.
  get newService(): ServiceArea {
    const scope = this.page.getByRole('region', { name: serviceTexts.newHeading, exact: true }).filter({ visible: true });
    return new ServiceArea(this.page, scope, 'new');
  }

  // Row 1 plus row 2: the app's test id of a service, narrowed by the heading with the service name.
  serviceByName(name: string): ServiceArea {
    return new ServiceArea(this.page, this.areaOf(this.page.getByRole('heading', { name, exact: true })), 'existing');
  }

  // Row 1 plus row 5: the area whose hidden field `serviceId` holds the id. Used when the name changes in the test.
  serviceById(id: string): ServiceArea {
    return new ServiceArea(this.page, this.areaOf(this.page.locator(`input[name="serviceId"][value="${id}"]`)), 'existing');
  }

  private areaOf(inner: Locator): Locator {
    return this.page.getByTestId('managed-service').filter({ has: inner }).filter({ visible: true });
  }

  // --- the detail of a booking (the page of US-12; here it only proves that the booking still names the service) ---

  async openBookingDetail(bookingId: string): Promise<number> {
    const response = await this.page.goto(`/sprava/rezervace/${bookingId}`);
    if (!response) throw new Error(`the address of the booking ${bookingId} gave no answer to the document request`);
    return response.status();
  }

  get bookingDetail(): Locator {
    return this.page.getByTestId('booking-detail');
  }
}
