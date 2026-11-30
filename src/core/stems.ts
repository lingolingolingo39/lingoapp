/**
 * Converts a regex stem written for Python's `re` (as used in docs/legacy/vocab_counter.py)
 * into a JavaScript regex source that behaves the same on Unicode text.
 *
 * Why: in JS, `\b` and `\w` are ASCII-only even with the `u` flag, so they fail on
 * Cyrillic letters and on ʻ. Python's `\w` is "alphanumeric or underscore" in Unicode.
 */
const WORD_CLASS = '\\p{L}\\p{N}_';
const WORD = `[${WORD_CLASS}]`;
// Exact equivalent of Python's \b: a position between a word char and a non-word char.
const BOUNDARY = `(?:(?<=${WORD})(?!${WORD})|(?<!${WORD})(?=${WORD}))`;

export function pythonStemToJs(stem: string): string {
  let out = '';
  let inClass = false;
  for (let i = 0; i < stem.length; i++) {
    const ch = stem[i];
    if (ch === '\\') {
      const next = stem[i + 1];
      i++;
      if (next === 'b' && !inClass) out += BOUNDARY;
      else if (next === 'w') out += inClass ? WORD_CLASS : WORD;
      else out += ch + (next ?? '');
      continue;
    }
    if (ch === '[') inClass = true;
    else if (ch === ']') inClass = false;
    out += ch;
  }
  return out;
}

/** Compiles a (converted) stem. Throws if the regex is invalid. */
export function compileStem(source: string): RegExp {
  return new RegExp(source, 'iu');
}
