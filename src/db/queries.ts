import { desc, eq } from 'drizzle-orm';

import { countUses } from '../core/counter';
import { emptyStats, type ReviewStats } from '../core/reviewStats';
import type { ReviewWord } from '../core/session';
import type { CardState } from '../core/srs';
import type { Category, WordCount } from '../core/progress';
import {
  languages,
  notes,
  reviews,
  sentenceEntries,
  sentences,
  settings,
  wordForms,
  words,
} from './schema';
import type { Db } from './types';

export interface WordRow extends WordCount {
  id: string;
  forms: Record<string, string>; // display text per language
}

const safeJson = <T>(s: string, fallback: T): T => {
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
};

/** Recomputes words.use_count from the saved sentences (same logic as vocab_counter.py). */
export function recomputeCounts(db: Db): void {
  const entries = db.select().from(sentenceEntries).all();
  const bySentence = new Map<string, Record<string, string>>();
  for (const e of entries) {
    const row = bySentence.get(e.sentenceId) ?? {};
    row[e.lang] = e.corrected;
    bySentence.set(e.sentenceId, row);
  }

  const stemsByWord = new Map<string, Record<string, string[]>>();
  for (const f of db.select().from(wordForms).all()) {
    const m = stemsByWord.get(f.wordId) ?? {};
    m[f.lang] = safeJson<string[]>(f.stems, []);
    stemsByWord.set(f.wordId, m);
  }

  const allWords = db.select().from(words).all();
  const counts = countUses(
    allWords.map((w) => ({ key: w.id, stems: stemsByWord.get(w.id) ?? {} })),
    [...bySentence.values()],
  );
  db.transaction((tx) => {
    for (const w of allWords) {
      if (w.useCount !== counts[w.id]) {
        tx.update(words).set({ useCount: counts[w.id] }).where(eq(words.id, w.id)).run();
      }
    }
  });
}

/** All words with their display forms, highest use count first (ties keep key order). */
export function listWords(db: Db): WordRow[] {
  const forms = new Map<string, Record<string, string>>();
  for (const f of db.select().from(wordForms).all()) {
    const m = forms.get(f.wordId) ?? {};
    m[f.lang] = f.display;
    forms.set(f.wordId, m);
  }
  return db
    .select()
    .from(words)
    .all()
    .map((w) => ({
      id: w.id,
      key: w.key,
      category: w.category as Category,
      useCount: w.useCount,
      forms: forms.get(w.id) ?? {},
    }))
    .sort((a, b) => b.useCount - a.useCount);
}

export function getSetting<T>(db: Db, key: string, fallback: T): T {
  const row = db.select().from(settings).where(eq(settings.key, key)).get();
  return row ? safeJson<T>(row.value, fallback) : fallback;
}

export interface LanguageRow {
  code: string;
  name: string;
  flag: string;
  romanize: boolean;
}

/** Active languages in display order. */
export function listLanguages(db: Db): LanguageRow[] {
  return db
    .select()
    .from(languages)
    .orderBy(languages.sortOrder)
    .all()
    .filter((l) => l.active)
    .map(({ code, name, flag, romanize }) => ({ code, name, flag, romanize }));
}

export interface SentenceRow {
  id: string;
  english: string;
  createdAt: string;
  entries: Record<string, string>; // corrected text per language
}

/** All saved sentences, newest first. */
export function listSentences(db: Db): SentenceRow[] {
  const byId = new Map<string, Record<string, string>>();
  for (const e of db.select().from(sentenceEntries).all()) {
    const m = byId.get(e.sentenceId) ?? {};
    m[e.lang] = e.corrected;
    byId.set(e.sentenceId, m);
  }
  return db
    .select()
    .from(sentences)
    .orderBy(desc(sentences.createdAt))
    .all()
    .map((s) => ({
      id: s.id,
      english: s.english,
      createdAt: s.createdAt,
      entries: byId.get(s.id) ?? {},
    }));
}

export interface NoteRow {
  id: string;
  kind: 'trap' | 'grammar' | 'etymology';
  title: string | null;
  bodyMd: string;
  createdAt: string;
}

/** All notes, newest first. */
export function listNotes(db: Db): NoteRow[] {
  return db
    .select()
    .from(notes)
    .orderBy(desc(notes.createdAt))
    .all()
    .map((n) => ({
      id: n.id,
      kind: n.kind as NoteRow['kind'],
      title: n.title,
      bodyMd: n.bodyMd,
      createdAt: n.createdAt,
    }));
}

export interface WordDetail {
  id: string;
  key: string;
  category: Category;
  useCount: number;
  forms: Record<string, { display: string; stems: string[] }>;
}

export function getWordDetail(db: Db, id: string): WordDetail | null {
  const w = db.select().from(words).where(eq(words.id, id)).get();
  if (!w) return null;
  const forms: WordDetail['forms'] = {};
  for (const f of db.select().from(wordForms).where(eq(wordForms.wordId, id)).all()) {
    forms[f.lang] = { display: f.display, stems: safeJson<string[]>(f.stems, []) };
  }
  return { id: w.id, key: w.key, category: w.category as Category, useCount: w.useCount, forms };
}

export function setSetting(db: Db, key: string, value: unknown): void {
  const json = JSON.stringify(value);
  db.insert(settings)
    .values({ key, value: json })
    .onConflictDoUpdate({ target: settings.key, set: { value: json } })
    .run();
}

/** Words with every language's display text and stems, for building review questions. */
export function listReviewWords(db: Db): ReviewWord[] {
  const forms = new Map<string, ReviewWord['forms']>();
  for (const f of db.select().from(wordForms).all()) {
    const m = forms.get(f.wordId) ?? {};
    m[f.lang] = { display: f.display, stems: safeJson<string[]>(f.stems, []) };
    forms.set(f.wordId, m);
  }
  return db
    .select()
    .from(words)
    .all()
    .map((w) => ({
      id: w.id,
      key: w.key,
      category: w.category as Category,
      useCount: w.useCount,
      forms: forms.get(w.id) ?? {},
    }));
}

/** Saved flashcard states, keyed `${wordId}|${lang}`. */
export function listReviewStates(db: Db): Map<string, CardState> {
  const out = new Map<string, CardState>();
  for (const r of db.select().from(reviews).all()) {
    out.set(`${r.wordId}|${r.lang}`, {
      ease: r.ease,
      intervalDays: r.intervalDays,
      reps: r.reps,
      lapses: r.lapses,
      dueAt: r.dueAt,
    });
  }
  return out;
}

export function saveReviewState(db: Db, wordId: string, lang: string, c: CardState): void {
  const values = {
    wordId,
    lang,
    ease: c.ease,
    intervalDays: c.intervalDays,
    reps: c.reps,
    lapses: c.lapses,
    dueAt: c.dueAt,
  };
  db.insert(reviews)
    .values(values)
    .onConflictDoUpdate({ target: [reviews.wordId, reviews.lang], set: values })
    .run();
}

export const getReviewStats = (db: Db, today: string): ReviewStats =>
  getSetting<ReviewStats>(db, 'review_stats', emptyStats(today));
