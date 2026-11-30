import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import type * as schema from './schema';

/**
 * Any synchronous drizzle SQLite database. The app uses expo-sqlite; the tests use
 * better-sqlite3. The result type is `any` because the two drivers report different run
 * results and nothing here reads them.
 */
export type Db = BaseSQLiteDatabase<'sync', any, typeof schema>;

/** Minimal raw-SQL runner so migrations work on both drivers. */
export interface RawSql {
  exec(sql: string): void;
  getUserVersion(): number;
  setUserVersion(v: number): void;
}
