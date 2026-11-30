import { compileStem } from './stems';
import { lowerFor } from './counter';

export type Range = [start: number, end: number];

/**
 * Precompiles a word's stems for one language. The returned function finds where they match
 * inside a text: merged [start, end) ranges, used to highlight the word in a sentence.
 * Matching is on the lowercased text (same as the counter).
 */
export function compileMatcher(lang: string, stems: string[]): (text: string) => Range[] {
  const regexes = stems.map((source) => new RegExp(compileStem(source).source, 'giu'));
  return (text) => {
    if (regexes.length === 0) return [];
    const lowered = lowerFor(lang, text);
    if (lowered.length !== text.length) return []; // offsets would not line up; skip highlight
    const ranges: Range[] = [];
    for (const re of regexes) {
      re.lastIndex = 0;
      for (const m of lowered.matchAll(re)) {
        if (m[0].length === 0) continue;
        ranges.push([m.index, m.index + m[0].length]);
      }
    }
    ranges.sort((a, b) => a[0] - b[0]);
    const merged: Range[] = [];
    for (const r of ranges) {
      const last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
      else merged.push([r[0], r[1]]);
    }
    return merged;
  };
}

export function findMatchRanges(text: string, lang: string, stems: string[]): Range[] {
  return compileMatcher(lang, stems)(text);
}

/** Splits text into alternating plain / highlighted pieces for rendering. */
export function splitByRanges(text: string, ranges: Range[]): { text: string; hit: boolean }[] {
  const parts: { text: string; hit: boolean }[] = [];
  let pos = 0;
  for (const [s, e] of ranges) {
    if (s > pos) parts.push({ text: text.slice(pos, s), hit: false });
    parts.push({ text: text.slice(s, e), hit: true });
    pos = e;
  }
  if (pos < text.length) parts.push({ text: text.slice(pos), hit: false });
  return parts;
}
