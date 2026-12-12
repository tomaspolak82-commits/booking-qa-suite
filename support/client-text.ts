// Texts of an exact length for the limits of the card file (name 100, address 5 to 200, note 2 000 characters). Only plain letters, digits
// and inner spaces, never a space at an end (the server trims, the database refuses it), never a character outside the basic plane
// (the server counts UTF-16 units, the database counts characters, so such a character would count twice).

// `start` followed by letters up to exactly `length` characters; `start` must not end with a space.
export function textOfLength(start: string, length: number): string {
  if (start.length > length) throw new Error(`the beginning "${start}" is longer than ${length} characters`);
  return start + 'x'.repeat(length - start.length);
}

// An address of exactly `length` characters (words with inner spaces, ending with a letter).
export function addressOfLength(length: number): string {
  if (length < 2) throw new Error('an address of this length cannot be built');
  return 'Ulice 1 '.repeat(Math.ceil(length / 8)).slice(0, length - 1) + 'x';
}
