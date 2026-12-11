// The confirmation that replaces the booking form after sending (data-testid="confirmation" on the home page).
// The only place with locators for this part (plan, section 2). Texts are from app_src/src/texts/cs.ts.
import type { Locator, Page } from '@playwright/test';
import type { SavedSummary } from '../support/replay';

export type ConfirmationTerm = 'Služba' | 'Termín' | 'Jméno' | 'Telefon';

export class BookingConfirmation {
  constructor(private readonly page: Page) {}

  get root(): Locator {
    return this.page.getByTestId('confirmation');
  }

  get heading(): Locator {
    return this.root.getByRole('heading', { name: 'Děkujeme, rezervaci jsme přijali' });
  }

  get pendingSentence(): Locator {
    return this.root.getByText('Rezervace čeká na potvrzení, ozveme se vám telefonicky.', { exact: true });
  }

  // The value (dd) of a pair in the confirmation by its term (dt): "Služba", "Termín", "Jméno", "Telefon".
  // The pairs have no test id and no accessible link between term and value, so the adjacent-sibling CSS is used (row 5).
  value(term: ConfirmationTerm): Locator {
    return this.root.locator(`dt:text-is("${term}") + dd`);
  }

  // The phone link in the sentence about cancelling or changing the term: the link of the paragraph with that text.
  get cancelContactLink(): Locator {
    return this.root
      .getByRole('paragraph')
      .filter({ hasText: 'Zrušení nebo změna termínu na telefonu' })
      .getByRole('link');
  }

  // The four values the confirmation shows, as text (what the answer of the server must carry too).
  async summary(): Promise<SavedSummary> {
    const read = async (term: ConfirmationTerm): Promise<string> => {
      const text = await this.value(term).textContent();
      if (text === null) throw new Error(`the confirmation has no value for "${term}"`);
      return text;
    };
    return { service: await read('Služba'), when: await read('Termín'), name: await read('Jméno'), phone: await read('Telefon') };
  }
}
