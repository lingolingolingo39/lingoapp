import { count } from 'drizzle-orm';

import type { Seed } from '../../scripts/import-legacy';
import { DDL_V1, SCHEMA_VERSION } from './ddl';
import { listWords, recomputeCounts } from './queries';
import { languages, notes, sentenceEntries, sentences, settings, wordForms, words } from './schema';
import type { Db, RawSql } from './types';

const SEED_DATE = Date.parse('2026-11-30T12:00:00.000Z');
const iso = (offsetSeconds: number) => new Date(SEED_DATE + offsetSeconds * 1000).toISOString();

/** Creates the tables (idempotent). */
export function migrate(raw: RawSql): void {
  if (raw.getUserVersion() >= SCHEMA_VERSION) return;
  for (const sql of DDL_V1) raw.exec(sql);
  raw.setUserVersion(SCHEMA_VERSION);
}

/** Loads the legacy data the first time the app runs. Returns true if it loaded anything. */
export function seedIfEmpty(db: Db, seed: Seed): boolean {
  const existing = db.select({ n: count() }).from(words).get()?.n ?? 0;
  if (existing > 0) return false;

  db.transaction((tx) => {
    seed.languages.forEach((l, i) =>
      tx
        .insert(languages)
        .values({ ...l, sortOrder: i, active: true })
        .run(),
    );
    const defaults: Record<string, unknown> = {
      goal_words: 200,
      target_uses: 10,
      native_lang: 'Korean',
      explain_lang: 'English',
    };
    for (const [key, value] of Object.entries(defaults)) {
      tx.insert(settings)
        .values({ key, value: JSON.stringify(value) })
        .run();
    }

    seed.sentences.forEach((s, i) => {
      tx.insert(sentences)
        .values({
          id: s.id,
          english: s.english,
          createdAt: iso(i),
          source: 'user',
          aiPayload: null,
        })
        .run();
      for (const l of seed.languages) {
        tx.insert(sentenceEntries)
          .values({
            sentenceId: s.id,
            lang: l.code,
            userInput: '',
            corrected: s.entries[l.code],
            romanization: null,
            status: 'ok',
            reasons: null,
          })
          .run();
      }
    });

    seed.words.forEach((w, i) => {
      tx.insert(words)
        .values({ id: w.id, key: w.key, category: w.category, createdAt: iso(i), useCount: 0 })
        .run();
      for (const l of seed.languages) {
        const f = w.forms[l.code];
        tx.insert(wordForms)
          .values({
            wordId: w.id,
            lang: l.code,
            display: f.display,
            stems: JSON.stringify(f.stems),
          })
          .run();
      }
    });

    // Newest first in the UI: the first legacy bullet is the newest, so give it the latest date.
    seed.notes.forEach((n, i) =>
      tx
        .insert(notes)
        .values({
          id: n.id,
          kind: n.kind,
          title: n.title,
          bodyMd: n.bodyMd,
          createdAt: iso(-i),
          wordIds: null,
        })
        .run(),
    );
  });

  // On-device self-check (TECH_SPEC: verify lookbehind + \p{L} work in Hermes): the counts must
  // equal the legacy # column. The result is stored so Home can warn if this phone disagrees.
  let check: { ok: boolean; mismatches: number; error?: string };
  try {
    recomputeCounts(db);
    const legacy = new Map(seed.words.map((w) => [w.key, w.legacyCount]));
    const mismatches = listWords(db).filter((w) => w.useCount !== legacy.get(w.key)).length;
    check = { ok: mismatches === 0, mismatches };
  } catch (e) {
    check = { ok: false, mismatches: -1, error: String(e) };
  }
  db.insert(settings)
    .values({ key: 'legacy_check', value: JSON.stringify(check) })
    .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(check) } })
    .run();
  return true;
}
