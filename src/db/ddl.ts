/** Schema version stored in PRAGMA user_version. Bump it when the data model changes. */
export const SCHEMA_VERSION = 1;

/** Plain SQL for version 1. Keep in sync with schema.ts (see db.test.ts). */
export const DDL_V1: string[] = [
  `CREATE TABLE IF NOT EXISTS languages (
    code TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    flag TEXT NOT NULL,
    script TEXT NOT NULL,
    romanize INTEGER NOT NULL,
    sort_order INTEGER NOT NULL,
    active INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sentences (
    id TEXT PRIMARY KEY NOT NULL,
    english TEXT NOT NULL,
    created_at TEXT NOT NULL,
    source TEXT NOT NULL,
    ai_payload TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS sentence_entries (
    sentence_id TEXT NOT NULL,
    lang TEXT NOT NULL,
    user_input TEXT NOT NULL,
    corrected TEXT NOT NULL,
    romanization TEXT,
    status TEXT NOT NULL,
    reasons TEXT,
    PRIMARY KEY (sentence_id, lang)
  )`,
  `CREATE TABLE IF NOT EXISTS words (
    id TEXT PRIMARY KEY NOT NULL,
    key TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    created_at TEXT NOT NULL,
    use_count INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS word_forms (
    word_id TEXT NOT NULL,
    lang TEXT NOT NULL,
    display TEXT NOT NULL,
    stems TEXT NOT NULL,
    PRIMARY KEY (word_id, lang)
  )`,
  `CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY NOT NULL,
    kind TEXT NOT NULL,
    title TEXT,
    body_md TEXT NOT NULL,
    created_at TEXT NOT NULL,
    word_ids TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    word_id TEXT NOT NULL,
    lang TEXT NOT NULL,
    ease REAL NOT NULL DEFAULT 2.5,
    interval_days INTEGER NOT NULL DEFAULT 0,
    due_at TEXT NOT NULL,
    reps INTEGER NOT NULL DEFAULT 0,
    lapses INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (word_id, lang)
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY NOT NULL,
    role TEXT NOT NULL,
    content_md TEXT NOT NULL,
    created_at TEXT NOT NULL,
    context_json TEXT
  )`,
];
