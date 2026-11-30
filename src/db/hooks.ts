import { useMemo } from 'react';

import { getSetting, listWords } from './queries';
import { useDb } from './provider';

/** All words with counts. Queries are synchronous and small (~250 rows), so no loading state. */
export function useWords() {
  const db = useDb();
  return useMemo(() => listWords(db), [db]);
}

export function useGoals() {
  const db = useDb();
  return useMemo(
    () => ({
      goalWords: getSetting(db, 'goal_words', 200),
      targetUses: getSetting(db, 'target_uses', 10),
    }),
    [db],
  );
}

export interface LegacyCheck {
  ok: boolean;
  mismatches: number;
  error?: string;
}

/** Result of the first-launch self-check against the legacy counts (null if not run). */
export function useLegacyCheck(): LegacyCheck | null {
  const db = useDb();
  return useMemo(() => getSetting<LegacyCheck | null>(db, 'legacy_check', null), [db]);
}
