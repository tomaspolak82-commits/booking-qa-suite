// The second tab of the owner in the tests of the batch US-11 (TC-11-12, TC-11-16): the detail of one booking, where the owner changes a booking
// while the first tab still shows the old list. It puts together the page objects of the detail that already exist (pages/tk06-booking-actions.ts
// for the actions and their answers, pages/owner-booking-detail*.ts for what the detail shows) and adds nothing new about the page itself.
import type { Locator, Page } from '@playwright/test';
import type { ActionAnswer } from './action-answer';
import { OwnerBookingDetail } from './owner-booking-detail';
import { OwnerBookingDetailPage } from './owner-booking-detail-page';
import { type EditedValues, Tk06BookingActions } from './tk06-booking-actions';

export class CancelSecondTab {
  private readonly actions: Tk06BookingActions;
  private readonly detailPage: OwnerBookingDetailPage;
  private readonly terms: OwnerBookingDetail;

  constructor(page: Page) {
    this.actions = new Tk06BookingActions(page);
    this.detailPage = new OwnerBookingDetailPage(page);
    this.terms = new OwnerBookingDetail(page);
  }

  async open(bookingId: string): Promise<void> {
    await this.actions.open(bookingId);
  }

  // "Potvrdit: <name>" with the client the form offers (a new card for a new name and phone).
  confirm(customerName: string): Promise<ActionAnswer> {
    return this.actions.confirm(customerName);
  }

  // "Uložit změny" with these values (the day, the time and the place stay as they are, so the rules of the term are not asked again).
  edit(values: EditedValues): Promise<ActionAnswer> {
    return this.actions.edit(values);
  }

  // "Zrušit rezervaci" with the reason "Ruším já".
  cancelByOwner(): Promise<ActionAnswer> {
    return this.actions.cancelByOwner();
  }

  // The status of the booking as the detail writes it ("potvrzená", "zrušená").
  get status(): Locator {
    return this.detailPage.status;
  }

  // The value of the term "Poznámka" in the list of the detail.
  get noteValue(): Locator {
    return this.terms.valueOf('Poznámka');
  }
}
