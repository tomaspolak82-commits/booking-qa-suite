// Captures of the server action requests of the owner's forms for the batch "Ochrana formulářů" of TK-02
// (docs/test-cases/TK-02-ochrana-formularu.md, "Navázání na první dávku"): the owner clicks a button of a form in the browser and the
// request is cancelled before it reaches the server (the way of support/client-delete-replay.ts), so the sample changes nothing and a
// copy of it is sent later with other fields and headers. Every capture is made on a page of its own, which is closed afterwards.
// The only place with the clicks of these forms; the locators are in the page objects it uses.
import type { BrowserContext, Page, Request } from '@playwright/test';
import { dayFromToday } from '../support/dates';
import { Copy } from '../support/tk02-http';
import { uniqueName } from '../support/services';
import { expect } from '../support/fixtures';
import { isSubmission, SubmissionTraffic } from './booking-submission';
import { OwnerAdminPage } from './owner-admin-page';
import { OwnerBookingDetailPage } from './owner-booking-detail-page';
import { OwnerClientCardPage } from './owner-client-card-page';
import { OwnerLoginPage } from './owner-login-page';
import { OwnerOverviewPage } from './owner-overview-page';
import { OwnerServicesPage } from './owner-services-page';
import { OwnerSettingsPage } from './owner-settings-page';

export class FormsCapture {
  // `address` is the x-forwarded-for of the test (fixtures.ts, extraHTTPHeaders); the context is the logged-in one of the owner.
  constructor(
    private readonly context: BrowserContext,
    private readonly address: string,
  ) {}

  // Work on a new page of the context; the copy is made before the page is closed (a closed page can no longer give the headers).
  private async onNewPage(work: (page: Page) => Promise<Request>): Promise<Copy> {
    const page = await this.context.newPage();
    try {
      return await Copy.of(await work(page), this.address);
    } finally {
      await page.close();
    }
  }

  // The request of the first submission the click makes; the submission itself is cancelled.
  private async cancelled(page: Page, click: () => Promise<void>): Promise<Request> {
    const cancelled = await new SubmissionTraffic(page).abortSubmissions();
    await click();
    return cancelled.request;
  }

  // --- services (US-14) ---

  async serviceAdd(): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const services = new OwnerServicesPage(page);
      await services.open();
      const area = services.newService;
      await area.fill({ name: uniqueName('QA Vzor nova sluzba'), description: 'Vzor.', durationMinutes: '60', priceCzk: '700' });
      return this.cancelled(page, () => area.addButton.click());
    });
  }

  async serviceSave(serviceName: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const services = new OwnerServicesPage(page);
      await services.open();
      return this.cancelled(page, () => services.serviceByName(serviceName).saveButton.click());
    });
  }

  async serviceDeactivate(serviceName: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const services = new OwnerServicesPage(page);
      await services.open();
      return this.cancelled(page, () => services.serviceByName(serviceName).deactivateButton.click());
    });
  }

  async serviceActivate(serviceName: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const services = new OwnerServicesPage(page);
      await services.open();
      return this.cancelled(page, () => services.serviceByName(serviceName).activateButton.click());
    });
  }

  async serviceDelete(serviceName: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const services = new OwnerServicesPage(page);
      await services.open();
      return this.cancelled(page, () => services.serviceByName(serviceName).deleteButton.click());
    });
  }

  // --- settings (US-15): "Uložit" of each of the three forms, with the values the page shows ---

  async scheduleSave(): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const settings = new OwnerSettingsPage(page);
      await settings.open();
      return this.cancelled(page, () => settings.scheduleSaveButton.click());
    });
  }

  async rulesSave(): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const settings = new OwnerSettingsPage(page);
      await settings.open();
      return this.cancelled(page, () => settings.rulesSaveButton.click());
    });
  }

  async contactSave(): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const settings = new OwnerSettingsPage(page);
      await settings.open();
      return this.cancelled(page, () => settings.contactSaveButton.click());
    });
  }

  // The contact saved for real by the owner in the browser (nothing is changed: the value shown is sent). Returns the copy and the
  // answer of the server as text; the page shows the saved message before this returns.
  async contactSaveSent(page: Page): Promise<{ copy: Copy; answerText: string }> {
    const settings = new OwnerSettingsPage(page);
    await settings.open();
    const sent = page.waitForRequest(isSubmission);
    await settings.contactSaveButton.click();
    const request = await sent;
    const copy = await Copy.of(request, this.address);
    const response = await request.response();
    if (response === null) throw new Error('the request of the contact form has no answer');
    const answerText = (await response.body()).toString('utf8');
    await expect(settings.contactStatus).toBeVisible();
    return { copy, answerText };
  }

  // --- the card file (US-16, US-17) ---

  async cardSave(clientId: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const card = new OwnerClientCardPage(page);
      await card.open(clientId);
      return this.cancelled(page, () => card.saveContactsButton.click());
    });
  }

  async noteAdd(clientId: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const card = new OwnerClientCardPage(page);
      await card.open(clientId);
      await card.newNoteDateField.fill(dayFromToday(-1).iso);
      await card.newNoteTextField.fill(uniqueName('QA Vzor poznamka'));
      return this.cancelled(page, () => card.addNoteButton.click());
    });
  }

  async noteSave(clientId: string, noteId: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const card = new OwnerClientCardPage(page);
      await card.open(clientId);
      return this.cancelled(page, () => card.saveNoteButton(noteId).click());
    });
  }

  async noteDelete(clientId: string, noteId: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const card = new OwnerClientCardPage(page);
      await card.open(clientId);
      return this.cancelled(page, () => card.deleteNoteButton(noteId).click());
    });
  }

  // "Smazat klienta", the first sending (no field "confirm"), on the card of a helper client without bookings.
  async clientDeleteFirst(helperClientId: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const card = new OwnerClientCardPage(page);
      await card.open(helperClientId);
      return this.cancelled(page, () => card.deleteButton.click());
    });
  }

  // "Smazat natrvalo", the second sending (with the field "confirm"): the first click is real (it only asks), the second is cancelled.
  async clientDeleteConfirmed(helperClientId: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const card = new OwnerClientCardPage(page);
      await card.open(helperClientId);
      await card.askToDelete();
      await expect(card.deleteForGoodButton).toBeVisible();
      return this.cancelled(page, () => card.deleteForGoodButton.click());
    });
  }

  // "Uložit klienta" of a confirmed booking without a client, with the card chosen in the select.
  async assign(bookingId: string, customerName: string, clientId: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const detail = new OwnerBookingDetailPage(page);
      await detail.open(bookingId);
      await detail.chooseClient(customerName, clientId);
      return this.cancelled(page, () => detail.assignButton.click());
    });
  }

  // "Potvrdit: <name>" in the detail of a pending booking (the card chosen by the form: "Nový klient").
  async confirmFromDetail(bookingId: string, customerName: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const detail = new OwnerBookingDetailPage(page);
      await detail.open(bookingId);
      return this.cancelled(page, () => detail.confirmButton(customerName).click());
    });
  }

  // "Potvrdit: <name>" in the bar of pending bookings of the overview.
  async confirmFromOverview(customerName: string): Promise<Copy> {
    return this.onNewPage(async (page) => {
      const overview = new OwnerOverviewPage(page);
      await overview.open();
      return this.cancelled(page, () => overview.confirmInBar(customerName).click());
    });
  }

  // --- the owner's own session (TC-02-90, 97) ---

  // "Odhlásit" clicked for real on a page of the logged-in owner: the request is kept, the page shows the login form afterwards.
  async logoutSent(page: Page): Promise<Copy> {
    const admin = new OwnerAdminPage(page);
    await admin.open();
    await admin.expectOverviewShown();
    const sent = page.waitForRequest(isSubmission);
    await admin.logoutButton.click();
    const copy = await Copy.of(await sent, this.address);
    await new OwnerLoginPage(page).expectFormShown();
    return copy;
  }
}
