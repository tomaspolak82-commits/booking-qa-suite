// The API layer of TC-05-68 and TC-05-69: the overview of a day is read as the server answers it (HTML), without drawing the page.
// React puts comments between neighbouring text nodes, so comments are removed, then tags; what is left of a row is its text.
// A row is found by the unique client name, never by its position (the order in a row: time, service, place, name, phone, status).

// The texts of the booking rows (data-testid="booking-row") of the HTML that contain this client name, white space squashed.
export function bookingRowTexts(html: string, customerName: string): string[] {
  const withoutComments = html.replace(/<!--[\s\S]*?-->/g, '');
  const rows = [...withoutComments.matchAll(/<li\b[^>]*data-testid="booking-row"[^>]*>([\s\S]*?)<\/li>/g)];
  return rows.map((row) => row[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()).filter((text) => text.includes(customerName));
}
