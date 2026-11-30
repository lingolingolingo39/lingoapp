import { ScrollView, Text } from 'react-native';

import { lowFrequency, mastered, progress, progressByCategory } from '@/core/progress';
import { useGoals, useLegacyCheck, useWords } from '@/db/hooks';
import { ProgressSummary } from '@/ui/ProgressSummary';
import { useTheme } from '@/ui/theme';

export default function Home() {
  const t = useTheme();
  const words = useWords();
  const { goalWords, targetUses } = useGoals();
  const check = useLegacyCheck();
  const by = progressByCategory(words);
  const core = words.filter((w) => w.category !== 'other');

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: 16 }}>
      {check && !check.ok && (
        <Text style={{ color: '#d93025', fontSize: 16 }}>
          ⚠️ Word counts differ from your original notes on this phone ({check.mismatches} words
          {check.error ? `, ${check.error}` : ''}). Please tell the developer.
        </Text>
      )}
      <ProgressSummary
        done={progress(words)}
        goal={goalWords}
        verbs={by.verb}
        adjectives={by.adjective}
        nouns={by.noun}
        mastered={mastered(core, targetUses).length}
        usedOnce={lowFrequency(core).filter((w) => w.useCount === 1).length}
      />
    </ScrollView>
  );
}
