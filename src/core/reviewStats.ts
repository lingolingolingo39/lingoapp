import { addDays } from './srs';

/** Small daily counters kept in one settings row. */
export interface ReviewStats {
  /** The day the counters below belong to. */
  day: string;
  reviewedToday: number;
  introducedToday: number;
  streak: number;
  /** Last day with at least one review (for the streak). */
  lastActiveDay: string | null;
}

/** No daily cap on new cards: you practise everything, at your own pace (rounds are short). */
export const DAILY_NEW_LIMIT = Number.POSITIVE_INFINITY;

export const emptyStats = (today: string): ReviewStats => ({
  day: today,
  reviewedToday: 0,
  introducedToday: 0,
  streak: 0,
  lastActiveDay: null,
});

/** Resets the daily counters when the day changed, and drops a broken streak. */
export function rollover(stats: ReviewStats, today: string): ReviewStats {
  const next =
    stats.day === today ? stats : { ...stats, day: today, reviewedToday: 0, introducedToday: 0 };
  const alive = next.lastActiveDay === today || next.lastActiveDay === addDays(today, -1);
  return alive ? next : { ...next, streak: 0 };
}

/** Records one answered card. A new day with activity extends the streak by one. */
export function recordReview(stats: ReviewStats, today: string, wasNew: boolean): ReviewStats {
  const s = rollover(stats, today);
  const streak = s.lastActiveDay === today ? s.streak : s.streak + 1;
  return {
    ...s,
    reviewedToday: s.reviewedToday + 1,
    introducedToday: s.introducedToday + (wasNew ? 1 : 0),
    streak,
    lastActiveDay: today,
  };
}

export const newCardsLeft = (stats: ReviewStats, today: string, limit = DAILY_NEW_LIMIT) =>
  Math.max(0, limit - rollover(stats, today).introducedToday);
