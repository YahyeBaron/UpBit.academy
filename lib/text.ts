/**
 * The first `count` sentences of a text (UI plan 5.3: two sentences per instructor).
 * Splits after ., ! or ? followed by whitespace; text without a sentence end is returned whole.
 */
export function firstSentences(text: string | null | undefined, count = 2): string {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const parts = clean.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [clean];
  return parts.slice(0, count).join('').trim();
}
