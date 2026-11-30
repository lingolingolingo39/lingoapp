import { createHash } from 'node:crypto';

import { sha1Hex } from './sha1';

test.each([
  '',
  'abc',
  'hello world',
  'Қолыңды жуып кел',
  'qoʻl · 🇺🇿 emoji 🔥',
  'a'.repeat(1000),
  'x\u0000y',
])('matches node crypto for %j', (s) => {
  expect(sha1Hex(s)).toBe(createHash('sha1').update(s).digest('hex'));
});
