import { findMatchRanges, splitByRanges } from './matching';
import { pythonStemToJs } from './stems';

const stem = (s: string) => pythonStemToJs(s);

test('finds and merges ranges', () => {
  const r = findMatchRanges('Ellerini yıkayıp gel', 'tr', [stem('yıka(?!n)'), stem('\\bgel\\b')]);
  expect(r).toEqual([
    [9, 13],
    [17, 20],
  ]);
});

test('Cyrillic word boundaries', () => {
  const text = 'Қолыңды жуып кел';
  const r = findMatchRanges(text, 'kz', [stem('\\bқол(ың|ым|ды|ыңды|ымды)\\b')]);
  expect(r).toHaveLength(1);
  expect(text.slice(...r[0])).toBe('Қолыңды');
});

test('splitByRanges alternates plain and highlighted', () => {
  expect(splitByRanges('abcdef', [[1, 3]])).toEqual([
    { text: 'a', hit: false },
    { text: 'bc', hit: true },
    { text: 'def', hit: false },
  ]);
  expect(splitByRanges('abc', [])).toEqual([{ text: 'abc', hit: false }]);
});
