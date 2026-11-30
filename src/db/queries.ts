import { eq } from 'drizzle-orm';

import { countUses } from '../core/counter';
import type { Category, WordCount } from '../core/progress';
import { sentenceEntries, settings, wordForms, words } from './schema';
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
