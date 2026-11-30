export type Category = 'verb' | 'adjective' | 'noun' | 'other';

export interface WordCount {
  key: string;
  category: Category;
  useCount: number;
}

const CORE: Category[] = ['verb', 'adjective', 'noun'];
export const isCore = (c: Category) => CORE.includes(c);

/** Core words (verb + adjective + noun) used at least once. */
export function progress(words: WordCount[]): number {
  return words.filter((w) => isCore(w.category) && w.useCount >= 1).length;
}

export function progressByCategory(words: WordCount[]): Record<Exclude<Category, 'other'>, number> {
  const out = { verb: 0, adjective: 0, noun: 0 };
  for (const w of words)
    if (isCore(w.category) && w.useCount >= 1) out[w.category as keyof typeof out]++;
  return out;
}

/** Words used 0 or 1 times. */
export const lowFrequency = <T extends WordCount>(words: T[]): T[] =>
  words.filter((w) => w.useCount <= 1);

/** Words that reached the target number of uses (default 10). */
export const mastered = <T extends WordCount>(words: T[], target = 10): T[] =>
  words.filter((w) => w.useCount >= target);

/** Colour bucket for a count badge: 0 red, 1 orange, 2–9 yellow, 10+ green. */
export function countColor(n: number): 'red' | 'orange' | 'yellow' | 'green' {
  if (n <= 0) return 'red';
  if (n === 1) return 'orange';
  if (n < 10) return 'yellow';
  return 'green';
}
