import sanitizeHtml from 'sanitize-html';

/** For real HTML content only (rich text). Student notes and posts are plain text: use sanitizeText. */
export function sanitizeHTML(dirty: string): string {
  if (!dirty) return '';
  return sanitizeHtml(dirty, {
    allowedTags: ['b', 'i', 'em', 'strong', 'a', 'br', 'p', 'ul', 'ol', 'li', 'code', 'pre'],
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
    },
  });
}

// C0/C1 control characters except tab (\u0009) and newline (\u000A).
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g;
// Invisible characters that can hide or reorder text: zero-width space, BOM, direction marks,
// bidi overrides/isolates. Zero-width (non-)joiners \u200C/\u200D are kept: emoji sequences and
// some scripts (Persian, Indic) need them.
const INVISIBLE_CHARS = /[\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

/**
 * Plan 2.3 (audit N-15): plain text for storage, exactly as the student typed it.
 *
 * Text is NOT HTML-escaped here. It is stored as written and escaped when rendered (React does
 * this for every `{text}`; nothing renders it as HTML). Escaping on save stored `&amp;` and showed
 * it to students, and turned code like `a < b` into `a &lt; b`.
 *
 * Normalises Unicode (NFC) and line endings, removes control and invisible characters, trims,
 * and for single-line fields (titles, file names) folds whitespace into single spaces.
 * Non-strings become ''. Length limits stay with the caller.
 */
export function sanitizeText(text: unknown, options: { singleLine?: boolean } = {}): string {
  if (typeof text !== 'string' || !text) return '';
  let clean = text
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(INVISIBLE_CHARS, '')
    .replace(CONTROL_CHARS, '');

  if (options.singleLine) {
    clean = clean.replace(/\s+/g, ' ');
  } else {
    clean = clean
      .replace(/[ \t]+$/gm, '') // trailing spaces on each line
      .replace(/\n{3,}/g, '\n\n'); // at most one blank line in a row
  }
  return clean.trim();
}
