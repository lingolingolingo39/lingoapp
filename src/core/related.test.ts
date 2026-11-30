import seed from '../../assets/seed.json';
import { relatedNotes } from './related';

const notes = seed.notes.map((n) => ({ id: n.id, kind: n.kind, bodyMd: n.bodyMd }));
const stemsOf = (key: string) => {
  const w = seed.words.find((x) => x.key === key)!;
  return Object.fromEntries(Object.entries(w.forms).map(([l, f]) => [l, f.stems]));
};

test('finds the trap that talks about "hand"', () => {
  const found = relatedNotes(stemsOf('hand'), notes);
  expect(found.length).toBeGreaterThan(0);
  expect(found.some((n) => n.bodyMd.startsWith('**hand**'))).toBe(true);
});

test('never returns grammar notes and respects the limit', () => {
  const found = relatedNotes(stemsOf('I / we'), notes, 3);
  expect(found.length).toBeLessThanOrEqual(3);
  expect(found.every((n) => n.kind !== 'grammar')).toBe(true);
});

test('no stems = no results', () => expect(relatedNotes({}, notes)).toEqual([]));
