import { drizzle } from 'drizzle-orm/expo-sqlite';
import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { Suspense, useMemo, type ReactNode } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';

import seed from '../../assets/seed.json';
import type { Seed } from '../../scripts/import-legacy';
import { migrate, seedIfEmpty } from './init';
import * as schema from './schema';
import type { Db, RawSql } from './types';

export const DB_NAME = 'polyglot.db';

const toDb = (sqlite: SQLiteDatabase) => drizzle(sqlite, { schema }) as unknown as Db;

/** Runs once when the database opens: create tables, then load the legacy data on first launch. */
async function initDatabase(sqlite: SQLiteDatabase) {
  const raw: RawSql = {
    exec: (sql) => sqlite.execSync(sql),
    getUserVersion: () =>
      sqlite.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version ?? 0,
    setUserVersion: (v) => sqlite.execSync(`PRAGMA user_version = ${v}`),
  };
  migrate(raw);
  seedIfEmpty(toDb(sqlite), seed as Seed);
}

function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="large" />
    </View>
  );
}

export function DbProvider({ children }: { children: ReactNode }) {
  // expo-sqlite is not set up for the web build yet, so the browser preview only shows the
  // screens that need no database (the landing page). The real app runs on the phone.
  if (Platform.OS === 'web') return <>{children}</>;
  return (
    <Suspense fallback={<Loading />}>
      <SQLiteProvider databaseName={DB_NAME} onInit={initDatabase} useSuspense>
        {children}
      </SQLiteProvider>
    </Suspense>
  );
}

export function useDb(): Db {
  const sqlite = useSQLiteContext();
  return useMemo(() => toDb(sqlite), [sqlite]);
}
