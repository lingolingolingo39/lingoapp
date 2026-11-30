import { DAILY_NEW_LIMIT, emptyStats, newCardsLeft, recordReview, rollover } from './reviewStats';

test('first review starts a streak of 1; more reviews the same day do not extend it', () => {
  let s = recordReview(emptyStats('2026-12-01'), '2026-12-01', true);
  expect(s).toMatchObject({ streak: 1, reviewedToday: 1, introducedToday: 1 });
  s = recordReview(s, '2026-12-01', false);
  expect(s).toMatchObject({ streak: 1, reviewedToday: 2, introducedToday: 1 });
});

test('next day extends the streak and resets the daily counters', () => {
  let s = recordReview(emptyStats('2026-12-01'), '2026-12-01', true);
  s = recordReview(s, '2026-12-02', false);
  expect(s).toMatchObject({ streak: 2, reviewedToday: 1, introducedToday: 0, day: '2026-12-02' });
});

test('skipping a day breaks the streak', () => {
  const s = recordReview(emptyStats('2026-12-01'), '2026-12-01', false);
  expect(rollover(s, '2026-12-03').streak).toBe(0);
  expect(recordReview(s, '2026-12-03', false).streak).toBe(1);
});

test('new-card quota', () => {
  let s = emptyStats('2026-12-01');
  expect(newCardsLeft(s, '2026-12-01')).toBe(DAILY_NEW_LIMIT);
  for (let i = 0; i < 5; i++) s = recordReview(s, '2026-12-01', true);
  expect(newCardsLeft(s, '2026-12-01')).toBe(DAILY_NEW_LIMIT - 5);
  expect(newCardsLeft(s, '2026-12-02')).toBe(DAILY_NEW_LIMIT);
});
