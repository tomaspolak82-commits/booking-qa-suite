// Search for English words in texts read from a page (TC-08-69). Whole words only, any letter case; a term of more words
// matches with any white space between them. A letter or a digit next to the term means it is a part of another word.
const escapeForRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function termPattern(term: string): RegExp {
  const body = term.trim().split(/\s+/).map(escapeForRegExp).join('\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, 'iu');
}

// Every (term, text) pair where the text contains the term, as one readable line.
export function findEnglishTerms(texts: readonly string[], terms: readonly string[]): string[] {
  const found: string[] = [];
  for (const term of terms) {
    const pattern = termPattern(term);
    for (const text of texts) {
      if (pattern.test(text)) found.push(`"${term}" in ${JSON.stringify(text)}`);
    }
  }
  return found;
}
