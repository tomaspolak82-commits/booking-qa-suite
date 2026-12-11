// What the client's page shows when the browser has no JavaScript (US-05/AK23): the owner's phone and the sentence in
// <noscript>, and the message of a day without a free time. The booking form itself is the BookingPage; choosing place,
// service and day is a plain GET form, so it works here too.
import type { Locator, Page } from '@playwright/test';

export class PageWithoutJavaScript {
  constructor(private readonly page: Page) {}

  // A link whose text is the owner's phone, anywhere on the page. A link has the role link and its text is its name (row 2).
  phoneLink(phone: string): Locator {
    return this.page.getByRole('link', { name: phone, exact: true });
  }

  // The paragraph of <noscript> in the form: the sentence ends with the phone link. Found by the beginning of its text (row 6).
  noScriptParagraph(sentence: string): Locator {
    return this.page.getByRole('paragraph').filter({ hasText: sentence });
  }

  noScriptPhoneLink(sentence: string): Locator {
    return this.noScriptParagraph(sentence).getByRole('link');
  }

  // The message of a day without a free time: free text in a paragraph without role or test id (row 4).
  noFreeTimeMessage(text: string): Locator {
    return this.page.getByText(text, { exact: true });
  }

  // Runs the action (a click on the submit button) and waits until the answer of the page to the sent form has arrived and
  // loaded, so the next look at the page is the page after the submission, not before it. The form of a page without
  // JavaScript is sent as an ordinary POST of the page.
  async afterFormPost(action: () => Promise<void>): Promise<void> {
    const answered = this.page.waitForResponse((response) => response.request().method() === 'POST');
    await action();
    await answered;
    await this.page.waitForLoadState('load');
  }
}
