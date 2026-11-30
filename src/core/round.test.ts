import { advance, currentEntry, isFinished, startRoundState, accuracy } from './round';
import type { ReviewItem } from './session';
import { newCard } from './srs';

const item = (id: string, isNew = false): ReviewItem => ({
  kind: 'flashcard',
  id,
  card: { wordId: id, lang: 'tr', state: newCard('2026-12-01'), isNew },
  reveal: { key: id, forms: [], example: null },
  direction: 'toLang',
  lang: { code: 'tr', name: 'Turkish', flag: '🇹🇷' },
  front: id,
  back: id,
});

test('a clean round finishes after one pass', () => {
  let s = startRoundState([item('a'), item('b')]);
  s = advance(s, 'good').state;
  s = advance(s, 'easy').state;
  expect(isFinished(s)).toBe(true);
  expect(s).toMatchObject({ answered: 2, correct: 2, missed: 0 });
  expect(accuracy(s)).toBe(100);
});

test('a missed card comes back once at the end, and the retry is not saved', () => {
  let s = startRoundState([item('a'), item('b')]);
  let r = advance(s, 'again');
  expect(r.persist).toBe(true);
  s = r.state;
  expect(s.queue).toHaveLength(3);
  s = advance(s, 'good').state; // b
  expect(currentEntry(s)?.retry).toBe(true);
  r = advance(s, 'again'); // missed again on the retry
  expect(r.persist).toBe(false);
  expect(r.state.queue).toHaveLength(3); // no endless loop
  expect(isFinished(r.state)).toBe(true);
});

test('counts new cards introduced', () => {
  let s = startRoundState([item('a', true), item('b', false)]);
  s = advance(s, 'good').state;
  s = advance(s, 'good').state;
  expect(s.introduced).toBe(1);
});
