import { countColor, lowFrequency, mastered, progress, progressByCategory } from './progress';

const w = (key: string, category: 'verb' | 'adjective' | 'noun' | 'other', useCount: number) => ({
  key,
  category,
  useCount,
});
const sample = [
  w('a', 'verb', 0),
  w('b', 'verb', 3),
  w('c', 'noun', 10),
  w('d', 'other', 20),
  w('e', 'adjective', 1),
];

test('progress counts only core words used at least once', () => {
  expect(progress(sample)).toBe(3);
  expect(progressByCategory(sample)).toEqual({ verb: 1, adjective: 1, noun: 1 });
});
test('low frequency = 0 or 1 uses', () => {
  expect(lowFrequency(sample).map((x) => x.key)).toEqual(['a', 'e']);
});
test('mastered = reached the target', () => {
  expect(mastered(sample).map((x) => x.key)).toEqual(['c', 'd']);
  expect(mastered(sample, 3).map((x) => x.key)).toEqual(['b', 'c', 'd']);
});
test('badge colours', () => {
  expect([0, 1, 2, 9, 10, 40].map(countColor)).toEqual([
    'red',
    'orange',
    'yellow',
    'yellow',
    'green',
    'green',
  ]);
});
