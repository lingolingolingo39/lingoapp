import { useMemo } from 'react';

import {
  getSetting,
  getWordDetail,
  listLanguages,
  listNotes,
  listSentences,
  listWords,
} from './queries';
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

export const useLanguages = () => {
  const db = useDb();
  return useMemo(() => listLanguages(db), [db]);
};

export const useSentences = () => {
  const db = useDb();
  return useMemo(() => listSentences(db), [db]);
};

export const useNotes = () => {
  const db = useDb();
  return useMemo(() => listNotes(db), [db]);
};

export const useWordDetail = (id: string) => {
  const db = useDb();
  return useMemo(() => getWordDetail(db, id), [db, id]);
};
