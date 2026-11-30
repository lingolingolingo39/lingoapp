import { integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Mirrors docs/DATA_MODEL.md. Ids are UUID strings, times are ISO strings.
// Keep src/db/ddl.ts in sync (a test checks that the two agree).

export const languages = sqliteTable('languages', {
  code: text('code').primaryKey(),
  name: text('name').notNull(),
  flag: text('flag').notNull(),
  script: text('script').notNull(), // 'latin' | 'cyrillic'
  romanize: integer('romanize', { mode: 'boolean' }).notNull(),
  sortOrder: integer('sort_order').notNull(),
  active: integer('active', { mode: 'boolean' }).notNull(),
});

export const sentences = sqliteTable('sentences', {
  id: text('id').primaryKey(),
  english: text('english').notNull(),
  createdAt: text('created_at').notNull(),
  source: text('source').notNull(), // 'user' | 'suggested'
  aiPayload: text('ai_payload'), // JSON
});

export const sentenceEntries = sqliteTable(
  'sentence_entries',
  {
    sentenceId: text('sentence_id').notNull(),
    lang: text('lang').notNull(),
    userInput: text('user_input').notNull(),
    corrected: text('corrected').notNull(),
    romanization: text('romanization'),
    status: text('status').notNull(), // 'ok' | 'fix' | 'filled'
    reasons: text('reasons'), // JSON array
  },
  (t) => [primaryKey({ columns: [t.sentenceId, t.lang] })],
);

export const words = sqliteTable('words', {
  id: text('id').primaryKey(),
  key: text('key').notNull().unique(),
  category: text('category').notNull(), // 'verb' | 'adjective' | 'noun' | 'other'
  createdAt: text('created_at').notNull(),
  useCount: integer('use_count').notNull().default(0), // derived by the counter
});

export const wordForms = sqliteTable(
  'word_forms',
  {
    wordId: text('word_id').notNull(),
    lang: text('lang').notNull(),
    display: text('display').notNull(),
    stems: text('stems').notNull(), // JSON array of regex strings
  },
  (t) => [primaryKey({ columns: [t.wordId, t.lang] })],
);

export const notes = sqliteTable('notes', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull(), // 'trap' | 'grammar' | 'etymology'
  title: text('title'),
  bodyMd: text('body_md').notNull(),
  createdAt: text('created_at').notNull(),
  wordIds: text('word_ids'), // JSON array
});

export const reviews = sqliteTable(
  'reviews',
  {
    wordId: text('word_id').notNull(),
    lang: text('lang').notNull(),
    ease: real('ease').notNull().default(2.5),
    intervalDays: integer('interval_days').notNull().default(0),
    dueAt: text('due_at').notNull(),
    reps: integer('reps').notNull().default(0),
    lapses: integer('lapses').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.wordId, t.lang] })],
);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(), // JSON
});

export const chatMessages = sqliteTable('chat_messages', {
  id: text('id').primaryKey(),
  role: text('role').notNull(), // 'user' | 'assistant'
  contentMd: text('content_md').notNull(),
  createdAt: text('created_at').notNull(),
  contextJson: text('context_json'),
});
