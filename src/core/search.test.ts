import { matchesQuery } from './search';

test('empty query matches everything', () => expect(matchesQuery(['x'], '  ')).toBe(true));
test('all tokens must match, any field, ignoring case and markdown stars', () => {
  expect(matchesQuery(['**Qoʻl** = hand', 'noun'], 'qoʻl HAND')).toBe(true);
  expect(matchesQuery(['**Qoʻl** = hand'], 'qoʻl foot')).toBe(false);
});
test('null fields are ignored', () => expect(matchesQuery([null, 'abc'], 'abc')).toBe(true));
