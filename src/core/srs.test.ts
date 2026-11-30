import { addDays, dayString, isDue, newCard, schedule, type CardState } from './srs';

const T = '2026-12-01';

describe('dates', () => {
  test('addDays crosses month and year', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  test('dayString is zero-padded', () =>
    expect(dayString(new Date(2026, 0, 5))).toBe('2026-01-05'));
});

describe('schedule', () => {
  test('first Good = 1 day, then 6 days, then ease-based', () => {
    let c = schedule(newCard(T), 'good', T);
    expect([c.intervalDays, c.reps, c.dueAt]).toEqual([1, 1, '2026-12-02']);
    c = schedule(c, 'good', '2026-12-02');
    expect([c.intervalDays, c.reps]).toEqual([6, 2]);
    const third = schedule(c, 'good', '2026-12-08');
    expect(third.intervalDays).toBeGreaterThan(12);
    expect(third.reps).toBe(3);
  });

  test('Again resets reps, adds a lapse, lowers ease, due tomorrow', () => {
    const learned: CardState = { ease: 2.5, intervalDays: 20, reps: 5, lapses: 0, dueAt: T };
    const c = schedule(learned, 'again', T);
    expect(c).toMatchObject({ reps: 0, lapses: 1, intervalDays: 1, dueAt: '2026-12-02' });
    expect(c.ease).toBeCloseTo(2.3);
  });

  test('ease never drops below 1.3', () => {
    let c = newCard(T);
    for (let i = 0; i < 20; i++) c = schedule(c, 'again', T);
    expect(c.ease).toBe(1.3);
  });

  test('Easy grows faster than Good, Hard slower', () => {
    const base: CardState = { ease: 2.5, intervalDays: 10, reps: 3, lapses: 0, dueAt: T };
    const hard = schedule(base, 'hard', T).intervalDays;
    const good = schedule(base, 'good', T).intervalDays;
    const easy = schedule(base, 'easy', T).intervalDays;
    expect(hard).toBeLessThan(good);
    expect(good).toBeLessThan(easy);
  });

  test('is pure', () => {
    const c = newCard(T);
    schedule(c, 'good', T);
    expect(c).toEqual(newCard(T));
  });

  test('isDue', () => {
    expect(isDue({ ...newCard(T), dueAt: '2026-12-01' }, T)).toBe(true);
    expect(isDue({ ...newCard(T), dueAt: '2026-12-02' }, T)).toBe(false);
  });
});
