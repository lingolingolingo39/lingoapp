import { getTableColumns } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/sql-js';
import initSqlJs, { type Database } from 'sql.js';

import seed from '../../assets/seed.json';
import type { Seed } from '../../scripts/import-legacy';
import { progress, progressByCategory } from '../core/progress';
import { migrate, seedIfEmpty } from './init';
import { getSetting, listReviewStates, listWords } from './queries';
import { answerCard, getReviewOverview, setReviewFocus, startRound } from './review';
import * as schema from './schema';
import type { Db, RawSql } from './types';

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
beforeAll(async () => {
  SQL = await initSqlJs(); // pure-JS/WASM SQLite: no native build needed on any computer
});

function open() {
  const sqlite: Database = new SQL.Database();
  const raw: RawSql = {
    exec: (sql) => void sqlite.exec(sql),
    getUserVersion: () => Number(sqlite.exec('PRAGMA user_version')[0].values[0][0]),
    setUserVersion: (v) => void sqlite.exec(`PRAGMA user_version = ${v}`),
  };
  // sql.js run result type differs from expo-sqlite's, hence the cast
  const db = drizzle(sqlite, { schema }) as unknown as Db;
  return { sqlite, raw, db };
}

test('DDL creates exactly the columns the drizzle schema declares', () => {
  const { sqlite, raw } = open();
  migrate(raw);
  const tables = {
    languages: schema.languages,
    sentences: schema.sentences,
    sentence_entries: schema.sentenceEntries,
    words: schema.words,
    word_forms: schema.wordForms,
    notes: schema.notes,
    reviews: schema.reviews,
    settings: schema.settings,
    chat_messages: schema.chatMessages,
  };
  for (const [name, table] of Object.entries(tables)) {
    const info = sqlite.exec(`PRAGMA table_info(${name})`)[0];
    const real = info.values.map((row) => String(row[info.columns.indexOf('name')]));
    const declared = Object.values(getTableColumns(table)).map((c) => c.name);
    expect(real.sort()).toEqual(declared.sort());
  }
});

test('migrate is idempotent', () => {
  const { raw } = open();
  migrate(raw);
  expect(() => migrate(raw)).not.toThrow();
});

describe('first-launch seed', () => {
  let db: Db;
  let loaded: boolean;
  beforeAll(() => {
    const opened = open();
    db = opened.db;
    migrate(opened.raw);
    loaded = seedIfEmpty(db, seed as Seed);
  });

  test('loads once, not twice', () => {
    expect(loaded).toBe(true);
    expect(seedIfEmpty(db, seed as Seed)).toBe(false);
  });

  test('stored use counts equal the legacy # column and progress is 157', () => {
    const rows = listWords(db);
    expect(rows).toHaveLength(213);
    const legacy = new Map((seed as Seed).words.map((w) => [w.key, w.legacyCount]));
    expect(rows.filter((r) => r.useCount !== legacy.get(r.key))).toEqual([]);
    expect(progress(rows)).toBe(157);
    expect(progressByCategory(rows)).toEqual({ verb: 60, adjective: 35, noun: 62 });
  });

  test('words are sorted by count, highest first, with forms for each language', () => {
    const rows = listWords(db);
    expect(rows[0].key).toBe('very');
    expect(rows[0].useCount).toBe(28);
    expect(Object.keys(rows[0].forms).sort()).toEqual(['kz', 'mn', 'tr', 'uz']);
  });

  test('self-check passes', () => {
    expect(getSetting(db, 'legacy_check', null)).toEqual({ ok: true, mismatches: 0 });
  });

  test('settings defaults', () => {
    expect(getSetting(db, 'goal_words', 0)).toBe(200);
    expect(getSetting(db, 'native_lang', '')).toBe('Korean');
  });
});

describe('review persistence', () => {
  let db: Db;
  beforeEach(() => {
    const opened = open();
    db = opened.db;
    migrate(opened.raw);
    seedIfEmpty(db, seed as Seed);
  });

  test('fresh start: all verb cards are new, none due, streak 0', () => {
    expect(getReviewOverview(db, '2026-12-01')).toMatchObject({
      due: 0,
      newAvailable: 240, // 60 verbs × 4 languages: everything is available, no daily cap
      streak: 0,
      reviewedToday: 0,
      focus: ['verb'],
    });
  });

  test('a round has up to 15 playable items', () => {
    const items = startRound(db, '2026-12-01');
    expect(items).toHaveLength(15);
    expect(items.every((i) => i.card.isNew && i.kind === 'flashcard')).toBe(true);
  });

  test('answering saves the schedule, removes the card from the new pile and starts the streak', () => {
    const items = startRound(db, '2026-12-01');
    const next = answerCard(db, items[0].card, 'good', '2026-12-01');
    expect(next).toMatchObject({ reps: 1, intervalDays: 1, dueAt: '2026-12-02' });

    const o = getReviewOverview(db, '2026-12-01');
    expect(o).toMatchObject({ streak: 1, reviewedToday: 1, newAvailable: 239 });

    const stored = listReviewStates(db).get(`${items[0].card.wordId}|${items[0].card.lang}`);
    expect(stored).toEqual(next);

    // Next day the card is due again, and the streak continues after another review.
    expect(getReviewOverview(db, '2026-12-02')).toMatchObject({
      due: 1,
      newAvailable: 239,
      streak: 1,
    });
  });

  test('answering the same card twice updates it, never duplicates it', () => {
    const [first] = startRound(db, '2026-12-01');
    const s1 = answerCard(db, first.card, 'good', '2026-12-01');
    answerCard(db, { ...first.card, isNew: false, state: s1 }, 'again', '2026-12-01');
    expect(listReviewStates(db).size).toBe(1);
  });

  test('the study focus is saved and changes what is offered', () => {
    expect(getReviewOverview(db, '2026-12-01').byCategory.verb.words).toBe(60);
    setReviewFocus(db, ['adjective', 'noun']);
    const o = getReviewOverview(db, '2026-12-01');
    expect(o.focus).toEqual(['adjective', 'noun']);
    const items = startRound(db, '2026-12-01', 500);
    const words = listWords(db);
    const cat = new Map(words.map((w) => [w.id, w.category]));
    expect(items.every((i) => cat.get(i.card.wordId) !== 'verb')).toBe(true);
    // never ends up with an empty focus
    setReviewFocus(db, []);
    expect(getReviewOverview(db, '2026-12-01').focus).toEqual(['verb']);
  });

  test('there is no daily cap: after 25 new cards the rest are still offered', () => {
    for (let i = 0; i < 25; i++) {
      const [item] = startRound(db, '2026-12-01', 1);
      answerCard(db, item.card, 'good', '2026-12-01');
    }
    expect(getReviewOverview(db, '2026-12-01').newAvailable).toBe(240 - 25);
    expect(startRound(db, '2026-12-01')).toHaveLength(15);
  });
});
