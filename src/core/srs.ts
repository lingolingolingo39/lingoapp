/** Spaced repetition (SM-2 style), one card per (word, language). Dates are 'YYYY-MM-DD'. */

export type Rating = 'again' | 'hard' | 'good' | 'easy';

export interface CardState {
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
  /** The day the card is next due, 'YYYY-MM-DD'. */
  dueAt: string;
}

export const START_EASE = 2.5;
export const MIN_EASE = 1.3;

/** SM-2 quality scores for the four buttons. */
const QUALITY: Record<Rating, number> = { again: 0, hard: 3, good: 4, easy: 5 };

/** Local calendar day as 'YYYY-MM-DD'. */
export function dayString(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  // Noon avoids daylight-saving edge cases.
  return dayString(new Date(y, m - 1, d + n, 12));
}

export function newCard(today: string): CardState {
  return { ease: START_EASE, intervalDays: 0, reps: 0, lapses: 0, dueAt: today };
}

export const isDue = (c: CardState, today: string) => c.dueAt <= today;

/** The state after answering with `rating` on day `today`. Pure: returns a new object. */
export function schedule(card: CardState, rating: Rating, today: string): CardState {
  const q = QUALITY[rating];
  const ease = Math.max(MIN_EASE, card.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));

  if (rating === 'again') {
    return {
      ease: Math.max(MIN_EASE, card.ease - 0.2),
      intervalDays: 1,
      reps: 0,
      lapses: card.lapses + 1,
      dueAt: addDays(today, 1),
    };
  }

  let interval: number;
  if (card.reps === 0) interval = rating === 'easy' ? 4 : 1;
  else if (card.reps === 1) interval = rating === 'hard' ? 3 : rating === 'easy' ? 8 : 6;
  else if (rating === 'hard') interval = Math.round(card.intervalDays * 1.2);
  else if (rating === 'good') interval = Math.round(card.intervalDays * ease);
  else interval = Math.round(card.intervalDays * ease * 1.3);
  interval = Math.max(
    interval,
    card.intervalDays > 0 && rating !== 'hard' ? card.intervalDays + 1 : 1,
  );

  return {
    ease,
    intervalDays: interval,
    reps: card.reps + 1,
    lapses: card.lapses,
    dueAt: addDays(today, interval),
  };
}
