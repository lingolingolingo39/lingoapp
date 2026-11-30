import { compileStem } from './stems';

/** Language codes in the order used by the legacy files: tr, uz, kz, mn. */
export type LangCode = string;

/** A sentence as the counter sees it: the corrected text per language code. */
export type CorrectedSentence = Partial<Record<LangCode, string>>;

export interface WordStems {
  key: string;
  /** Regex sources (already converted for JS) per language code. */
  stems: Partial<Record<LangCode, string[]>>;
}

interface CompiledWord {
  key: string;
  patterns: [LangCode, RegExp[]][];
}

/**
 * Lowercase the way the legacy counter does, but with Turkish i/ı rules for `tr`.
 * (Done by hand instead of toLocaleLowerCase('tr') so it behaves the same on every
 * JS engine, including Hermes.)
 */
export function lowerFor(lang: LangCode, text: string): string {
  if (lang === 'tr') return text.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
  return text.toLowerCase();
}

export function compileWords(words: WordStems[]): CompiledWord[] {
  return words.map((w) => ({
    key: w.key,
    patterns: Object.entries(w.stems).map(
      ([lang, list]) => [lang, (list ?? []).map(compileStem)] as [LangCode, RegExp[]],
    ),
  }));
}

/** Lowercases every sentence once, so it is not repeated for each of the ~250 words. */
export function prepareSentences(sentences: CorrectedSentence[]): CorrectedSentence[] {
  return sentences.map((s) =>
    Object.fromEntries(Object.entries(s).map(([lang, text]) => [lang, lowerFor(lang, text ?? '')])),
  );
}

/** Number of sentences where ANY language matches ANY stem. A sentence counts once. */
export function countUses(
  words: WordStems[],
  sentences: CorrectedSentence[],
): Record<string, number> {
  const prepared = prepareSentences(sentences);
  const counts: Record<string, number> = {};
  for (const word of compileWords(words)) {
    let n = 0;
    for (const sentence of prepared) {
      const hit = word.patterns.some(([lang, regexes]) => {
        const text = sentence[lang];
        return text !== undefined && regexes.some((re) => re.test(text));
      });
      if (hit) n++;
    }
    counts[word.key] = n;
  }
  return counts;
}
