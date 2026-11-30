import type { Rating } from './srs';
import type { ReviewItem } from './session';

/** One round (about 15 cards). Missed cards get one more try at the end. */
export interface QueueEntry {
  item: ReviewItem;
  /** true = this is the second try; it is not saved again. */
  retry: boolean;
}

export interface RoundState {
  queue: QueueEntry[];
  index: number;
  answered: number;
  correct: number;
  missed: number;
  /** Words newly introduced in this round. */
  introduced: number;
}

export const startRoundState = (items: ReviewItem[]): RoundState => ({
  queue: items.map((item) => ({ item, retry: false })),
  index: 0,
  answered: 0,
  correct: 0,
  missed: 0,
  introduced: 0,
});

export const currentEntry = (s: RoundState): QueueEntry | null => s.queue[s.index] ?? null;
export const isFinished = (s: RoundState) => s.index >= s.queue.length;

/** Rating 'again' = missed; anything else = got it. */
export function advance(s: RoundState, rating: Rating): { state: RoundState; persist: boolean } {
  const entry = currentEntry(s);
  if (!entry) return { state: s, persist: false };
  const missed = rating === 'again';
  const queue = missed && !entry.retry ? [...s.queue, { item: entry.item, retry: true }] : s.queue;
  return {
    persist: !entry.retry,
    state: {
      queue,
      index: s.index + 1,
      answered: s.answered + 1,
      correct: s.correct + (missed ? 0 : 1),
      missed: s.missed + (missed ? 1 : 0),
      introduced: s.introduced + (!entry.retry && entry.item.card.isNew ? 1 : 0),
    },
  };
}

export const accuracy = (s: RoundState) =>
  s.answered === 0 ? 0 : Math.round((s.correct / s.answered) * 100);
