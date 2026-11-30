import seed from '../../assets/seed.json';
import { countUses, lowerFor } from './counter';
import { progress, type Category } from './progress';
import { pythonStemToJs, compileStem } from './stems';

const wordStems = seed.words.map((w) => ({
  key: w.key,
  stems: Object.fromEntries(Object.entries(w.forms).map(([lang, f]) => [lang, f.stems])),
}));
const counts = countUses(
  wordStems,
  seed.sentences.map((s) => s.entries),
);

describe('legacy acceptance: counts match vocab_counter.py', () => {
  test('every word count equals the # column of the legacy notes', () => {
    const mismatches = seed.words
      .filter((w) => counts[w.key] !== w.legacyCount)
      .map((w) => `${w.key}: app=${counts[w.key]} legacy=${w.legacyCount}`);
    expect(mismatches).toEqual([]);
  });

  test('progress equals the number in the notes header (157)', () => {
    const words = seed.words.map((w) => ({
      key: w.key,
      category: w.category as Category,
      useCount: counts[w.key],
    }));
    expect(seed.legacyProgress).toBe(157);
    expect(progress(words)).toBe(seed.legacyProgress);
  });

  test('sizes look right', () => {
    expect(seed.sentences).toHaveLength(91);
    expect(seed.words).toHaveLength(213);
  });
});

describe('stem conversion', () => {
  test('all converted stems compile', () => {
    for (const w of seed.words)
      for (const f of Object.values(w.forms))
        for (const s of f.stems) expect(() => compileStem(s)).not.toThrow();
  });

  test('\\b works on Cyrillic and ʻ (plain JS \\b does not)', () => {
    const re = compileStem(pythonStemToJs('\\bдос'));
    expect(re.test('менің досым')).toBe(true);
    expect(re.test('мендос')).toBe(false);
    expect(compileStem(pythonStemToJs('\\bqoʻl\\b')).test('bu qoʻl')).toBe(true);
    expect(compileStem(pythonStemToJs('\\bsu\\b')).test('asu')).toBe(false);
  });

  test('\\w and lookbehind with \\b', () => {
    expect(compileStem(pythonStemToJs('öyle \\w+ bir')).test('öyle güzel bir')).toBe(true);
    const until = compileStem(pythonStemToJs('(?<!\\bn)(a|e) kadar'));
    expect(until.test('eve kadar')).toBe(true);
    expect(until.test('n kadar')).toBe(false);
  });
});

describe('lowerFor', () => {
  test('Turkish dotted/dotless i', () => {
    expect(lowerFor('tr', 'Işık İstanbul')).toBe('ışık istanbul');
    expect(lowerFor('uz', 'Işık')).toBe('işık');
  });
});
