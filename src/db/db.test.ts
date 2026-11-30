import { getTableColumns } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/sql-js';
import initSqlJs, { type Database } from 'sql.js';

import seed from '../../assets/seed.json';
import type { Seed } from '../../scripts/import-legacy';
import { progress, progressByCategory } from '../core/progress';
import { migrate, seedIfEmpty } from './init';
import { getSetting, listWords } from './queries';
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
