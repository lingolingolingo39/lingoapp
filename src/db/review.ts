import { newCardsLeft, recordReview, rollover, type ReviewStats } from '../core/reviewStats';
import {
  buildItems,
  cardKey,
  overview,
  pickRoundCards,
  seededRng,
  type CardRef,
  type Overview,
  type ReviewItem,
  type ReviewLanguage,
} from '../core/session';
import { schedule, type CardState, type Rating } from '../core/srs';
import { bumpData } from './version';
import {
  getReviewStats,
  listLanguages,
  listReviewStates,
  listReviewWords,
  listSentences,
  saveReviewState,
  setSetting,
} from './queries';
import type { Db } from './types';

export const ROUND_SIZE = 15;

const languagesOf = (db: Db): ReviewLanguage[] =>
  listLanguages(db).map(({ code, name, flag }) => ({ code, name, flag }));

export interface ReviewOverview extends Overview {
  streak: number;
  reviewedToday: number;
}

/** Numbers for the Review tab and Home. */
export function getReviewOverview(db: Db, today: string): ReviewOverview {
  const stats = rollover(getReviewStats(db, today), today);
  const o = overview({
    words: listReviewWords(db),
    languages: languagesOf(db),
    states: listReviewStates(db),
    today,
    newQuota: newCardsLeft(stats, today),
  });
  return { ...o, streak: stats.streak, reviewedToday: stats.reviewedToday };
}

/** Builds the next round: due cards first, then new cards up to today's quota. */
export function startRound(db: Db, today: string, size = ROUND_SIZE): ReviewItem[] {
  const words = listReviewWords(db);
  const languages = languagesOf(db);
  const stats = getReviewStats(db, today);
  const rng = seededRng(`${today}:${stats.reviewedToday}`);
  const cards = pickRoundCards({
    words,
    languages,
    states: listReviewStates(db),
    today,
    newQuota: newCardsLeft(stats, today),
    size,
    rng,
  });
  return buildItems({ cards, words, languages, sentences: listSentences(db), rng });
}

/** Saves one answer: updates the card's schedule and the daily counters. */
export function answerCard(db: Db, card: CardRef, rating: Rating, today: string): CardState {
  const next = schedule(card.state, rating, today);
  const stats: ReviewStats = recordReview(getReviewStats(db, today), today, card.isNew);
  db.transaction((tx) => {
    saveReviewState(tx as unknown as Db, card.wordId, card.lang, next);
    setSetting(tx as unknown as Db, 'review_stats', stats);
  });
  bumpData();
  return next;
}

export { cardKey };
