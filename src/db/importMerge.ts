import { eq, inArray, notInArray } from 'drizzle-orm';

import { countUses } from '../core/counter';
import { stableId, type Seed } from '../core/legacyParse';
import { progress, type Category } from '../core/progress';
import { recomputeCounts, getSetting, listReviewWords, setSetting } from './queries';
import { notes, reviews, sentenceEntries, sentences, wordForms, words } from './schema';
import type { Db } from './types';
import { bumpData } from './version';

/**
 * Merging a new version of the study files into the app.
 *
 * The files are the truth for CONTENT (sentences, words, forms, stems, notes). The app is the
 * truth for MEMORIZATION (the `reviews` table), which an import never touches. Words are matched
 * by their English key and sentences by their English text, so the same word keeps its history.
 */

const NOTE_BASE_MS = Date.parse('2026-11-30T12:00:00.000Z');
const iso = (ms: number) => new Date(ms).toISOString();
const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

interface MergedSentence {
  id: string;
  english: string;
  entries: Record<string, string>;
  isNew: boolean;
  createdAt: string;
}
interface MergedWord {
  id: string;
  key: string;
  category: Category;
  isNew: boolean;
  createdAt: string;
  forms: Record<string, { display: string; stems: string[] }>;
}

export interface ImportPlan {
  newSentences: string[];
  updatedSentences: number;
  /** In the app but not in the file. */
  missingSentences: string[];
  newWords: { key: string; category: Category }[];
  updatedWords: number;
  missingWords: string[];
  /** New words the stems file has no entry for: they will count 0 until you update vocab_counter.py. */
  newWordsWithoutStems: string[];
  noteCounts: { trap: number; grammar: number; etymology: number };
  progressBefore: number;
  progressAfter: number;
  /** Words whose recounted use differs from the # column in your notes file. */
  countMismatches: { key: string; app: number; file: number }[];
  removeMissing: boolean;
  /** Everything needed to apply the plan. */
  merged: {
    sentences: MergedSentence[];
    words: MergedWord[];
    removeSentenceIds: string[];
    removeWordIds: string[];
    seed: Seed;
  };
}

export function planImport(
  db: Db,
  seed: Seed,
  opts: { removeMissing: boolean; now?: number } = { removeMissing: false },
): ImportPlan {
  const now = opts.now ?? Date.now();

  // ----- what the app has now
  const existingSentences = db.select().from(sentences).all();
  const entryRows = db.select().from(sentenceEntries).all();
  const entriesById = new Map<string, Record<string, string>>();
  for (const e of entryRows) {
    const m = entriesById.get(e.sentenceId) ?? {};
    m[e.lang] = e.corrected;
    entriesById.set(e.sentenceId, m);
  }
  const existingWords = listReviewWords(db);
  const wordsByKey = new Map(existingWords.map((w) => [w.key, w]));

  // ----- sentences: matched by English text (the n-th repeat of the same text matches the n-th)
  const bySentenceKey = new Map<string, (typeof existingSentences)[number]>();
  const seenCount = new Map<string, number>();
  for (const s of [...existingSentences].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const k = norm(s.english);
    const n = seenCount.get(k) ?? 0;
    seenCount.set(k, n + 1);
    bySentenceKey.set(`${k}#${n}`, s);
  }
  const maxCreated = existingSentences.reduce(
    (m, s) => Math.max(m, Date.parse(s.createdAt) || 0),
    0,
  );
  const baseMs = Math.max(maxCreated + 1000, now);

  const mergedSentences: MergedSentence[] = [];
  const matched = new Set<string>();
  const fileCount = new Map<string, number>();
  let newIndex = 0;
  let updatedSentences = 0;
  for (const s of seed.sentences) {
    const k = norm(s.english);
    const n = fileCount.get(k) ?? 0;
    fileCount.set(k, n + 1);
    const hit = bySentenceKey.get(`${k}#${n}`);
    if (hit) {
      matched.add(hit.id);
      const before = entriesById.get(hit.id) ?? {};
      const changed = Object.keys(s.entries).some(
        (l) => (before[l] ?? '') !== s.entries[l as keyof typeof s.entries],
      );
      if (changed) updatedSentences++;
      mergedSentences.push({
        id: hit.id,
        english: hit.english,
        entries: { ...before, ...s.entries },
        isNew: false,
        createdAt: hit.createdAt,
      });
    } else {
      mergedSentences.push({
        id: stableId('sentence', s.english, String(n)),
        english: s.english,
        entries: { ...s.entries },
        isNew: true,
        createdAt: iso(baseMs + newIndex++ * 1000),
      });
    }
  }
  const missingSentenceRows = existingSentences.filter((s) => !matched.has(s.id));

  // ----- words: matched by key
  const mergedWords: MergedWord[] = [];
  const fileKeys = new Set<string>();
  let newWordIndex = 0;
  let updatedWords = 0;
  for (const w of seed.words) {
    fileKeys.add(w.key);
    const old = wordsByKey.get(w.key);
    const forms: MergedWord['forms'] = {};
    for (const [lang, f] of Object.entries(w.forms)) {
      const keepStems = old && !w.stemsKnown ? (old.forms[lang]?.stems ?? []) : f.stems;
      forms[lang] = { display: f.display, stems: keepStems };
    }
    if (old) {
      const changed =
        old.category !== w.category ||
        Object.entries(forms).some(
          ([l, f]) =>
            old.forms[l]?.display !== f.display ||
            JSON.stringify(old.forms[l]?.stems ?? []) !== JSON.stringify(f.stems),
        );
      if (changed) updatedWords++;
      mergedWords.push({
        id: old.id,
        key: w.key,
        category: w.category,
        isNew: false,
        createdAt: '',
        forms,
      });
    } else {
      mergedWords.push({
        id: stableId('word', w.key),
        key: w.key,
        category: w.category,
        isNew: true,
        createdAt: iso(baseMs + newWordIndex++ * 1000),
        forms,
      });
    }
  }
  const missingWordRows = existingWords.filter((w) => !fileKeys.has(w.key));

  // ----- what the counts would be after the import
  const keptWords = opts.removeMissing ? [] : missingWordRows;
  const keptSentences = opts.removeMissing ? [] : missingSentenceRows;
  const allSentenceEntries = [
    ...mergedSentences.map((s) => s.entries),
    ...keptSentences.map((s) => entriesById.get(s.id) ?? {}),
  ];
  const stemInput = [
    ...mergedWords.map((w) => ({
      key: w.key,
      stems: Object.fromEntries(Object.entries(w.forms).map(([l, f]) => [l, f.stems])),
    })),
    ...keptWords.map((w) => ({
      key: w.key,
      stems: Object.fromEntries(Object.entries(w.forms).map(([l, f]) => [l, f.stems])),
    })),
  ];
  const counts = countUses(stemInput, allSentenceEntries);
  const after = [
    ...mergedWords.map((w) => ({ key: w.key, category: w.category, useCount: counts[w.key] })),
    ...keptWords.map((w) => ({ key: w.key, category: w.category, useCount: counts[w.key] })),
  ];
  const mismatches = seed.words
    .filter((w) => w.stemsKnown && w.legacyCount !== null && counts[w.key] !== w.legacyCount)
    .map((w) => ({ key: w.key, app: counts[w.key], file: w.legacyCount as number }));

  const noteCounts = { trap: 0, grammar: 0, etymology: 0 };
  for (const n of seed.notes) noteCounts[n.kind]++;

  return {
    newSentences: mergedSentences.filter((s) => s.isNew).map((s) => s.english),
    updatedSentences,
    missingSentences: missingSentenceRows.map((s) => s.english),
    newWords: mergedWords.filter((w) => w.isNew).map((w) => ({ key: w.key, category: w.category })),
    updatedWords,
    missingWords: missingWordRows.map((w) => w.key),
    newWordsWithoutStems: seed.words
      .filter((w) => !wordsByKey.has(w.key) && !w.stemsKnown)
      .map((w) => w.key),
    noteCounts,
    progressBefore: progress(existingWords),
    progressAfter: progress(after),
    countMismatches: mismatches,
    removeMissing: opts.removeMissing,
    merged: {
      sentences: mergedSentences,
      words: mergedWords,
      removeSentenceIds: opts.removeMissing ? missingSentenceRows.map((s) => s.id) : [],
      removeWordIds: opts.removeMissing ? missingWordRows.map((w) => w.id) : [],
      seed,
    },
  };
}

// ---------- undo snapshot ----------

interface Snapshot {
  takenAt: string;
  sentences: (typeof sentences.$inferSelect)[];
  entries: (typeof sentenceEntries.$inferSelect)[];
  words: (typeof words.$inferSelect)[];
  forms: (typeof wordForms.$inferSelect)[];
  notes: (typeof notes.$inferSelect)[];
}

const BACKUP_KEY = 'last_import_backup';

function takeSnapshot(db: Db, takenAt: string): Snapshot {
  return {
    takenAt,
    sentences: db.select().from(sentences).all(),
    entries: db.select().from(sentenceEntries).all(),
    words: db.select().from(words).all(),
    forms: db.select().from(wordForms).all(),
    notes: db.select().from(notes).all(),
  };
}

export const getUndoInfo = (db: Db): { takenAt: string } | null => {
  const snap = getSetting<Snapshot | null>(db, BACKUP_KEY, null);
  return snap ? { takenAt: snap.takenAt } : null;
};

// ---------- apply ----------

/** Writes the plan to the database in one transaction. Review progress is never touched. */
export function applyImport(db: Db, plan: ImportPlan, now: Date = new Date()): void {
  setSetting(db, BACKUP_KEY, takeSnapshot(db, now.toISOString()));
  const m = plan.merged;

  db.transaction((tx) => {
    // sentences
    for (const s of m.sentences) {
      if (s.isNew) {
        tx.insert(sentences)
          .values({
            id: s.id,
            english: s.english,
            createdAt: s.createdAt,
            source: 'user',
            aiPayload: null,
          })
          .run();
      }
      for (const [lang, corrected] of Object.entries(s.entries)) {
        tx.insert(sentenceEntries)
          .values({
            sentenceId: s.id,
            lang,
            userInput: '',
            corrected,
            romanization: null,
            status: 'ok',
            reasons: null,
          })
          .onConflictDoUpdate({
            target: [sentenceEntries.sentenceId, sentenceEntries.lang],
            set: { corrected },
          })
          .run();
      }
    }
    // words
    for (const w of m.words) {
      if (w.isNew) {
        tx.insert(words)
          .values({
            id: w.id,
            key: w.key,
            category: w.category,
            createdAt: w.createdAt,
            useCount: 0,
          })
          .run();
      } else {
        tx.update(words).set({ category: w.category }).where(eq(words.id, w.id)).run();
      }
      for (const [lang, f] of Object.entries(w.forms)) {
        const stems = JSON.stringify(f.stems);
        tx.insert(wordForms)
          .values({ wordId: w.id, lang, display: f.display, stems })
          .onConflictDoUpdate({
            target: [wordForms.wordId, wordForms.lang],
            set: { display: f.display, stems },
          })
          .run();
      }
    }
    // optional removals
    if (m.removeSentenceIds.length > 0) {
      tx.delete(sentenceEntries)
        .where(inArray(sentenceEntries.sentenceId, m.removeSentenceIds))
        .run();
      tx.delete(sentences).where(inArray(sentences.id, m.removeSentenceIds)).run();
    }
    if (m.removeWordIds.length > 0) {
      tx.delete(reviews).where(inArray(reviews.wordId, m.removeWordIds)).run();
      tx.delete(wordForms).where(inArray(wordForms.wordId, m.removeWordIds)).run();
      tx.delete(words).where(inArray(words.id, m.removeWordIds)).run();
    }
    // notes: the file is the truth (notes cannot be edited in the app)
    tx.delete(notes).run();
    m.seed.notes.forEach((n, i) => {
      tx.insert(notes)
        .values({
          id: n.id,
          kind: n.kind,
          title: n.title,
          bodyMd: n.bodyMd,
          createdAt: iso(NOTE_BASE_MS - i * 1000),
          wordIds: null,
        })
        .run();
    });
  });

  recomputeCounts(db);
  bumpData();
}

/** Puts back the content from before the last import. Review progress of kept words stays. */
export function undoLastImport(db: Db): boolean {
  const snap = getSetting<Snapshot | null>(db, BACKUP_KEY, null);
  if (!snap) return false;
  db.transaction((tx) => {
    tx.delete(sentenceEntries).run();
    tx.delete(sentences).run();
    tx.delete(wordForms).run();
    tx.delete(words).run();
    tx.delete(notes).run();
    for (const r of snap.sentences) tx.insert(sentences).values(r).run();
    for (const r of snap.entries) tx.insert(sentenceEntries).values(r).run();
    for (const r of snap.words) tx.insert(words).values(r).run();
    for (const r of snap.forms) tx.insert(wordForms).values(r).run();
    for (const r of snap.notes) tx.insert(notes).values(r).run();
    // cards of words that no longer exist would be orphans
    const ids = snap.words.map((w) => w.id);
    if (ids.length > 0) tx.delete(reviews).where(notInArray(reviews.wordId, ids)).run();
  });
  setSetting(db, BACKUP_KEY, null);
  recomputeCounts(db);
  bumpData();
  return true;
}
