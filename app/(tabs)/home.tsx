import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { lowFrequency, mastered, progress, progressByCategory } from '@/core/progress';
import {
  useGoals,
  useLanguages,
  useLegacyCheck,
  useReviewOverview,
  useSentences,
  useWords,
} from '@/db/hooks';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ProgressRing } from '@/ui/ProgressRing';
import { useTheme } from '@/ui/theme';

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  const t = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: t.card }]}>
      <Text style={{ color, fontSize: 26, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>{label}</Text>
    </View>
  );
}

export default function Home() {
  const t = useTheme();
  const router = useRouter();
  const words = useWords();
  const sentences = useSentences();
  const languages = useLanguages();
  const check = useLegacyCheck();
  const review = useReviewOverview();
  const { goalWords, targetUses } = useGoals();

  const by = progressByCategory(words);
  const core = words.filter((w) => w.category !== 'other');
  const last = sentences[0];

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.content}>
      {check && !check.ok && (
        <Text style={{ color: '#d93025', fontSize: 16 }}>
          ⚠️ Word counts differ from your original notes on this phone ({check.mismatches} words
          {check.error ? `, ${check.error}` : ''}). Please tell the developer.
        </Text>
      )}

      <Card style={{ alignItems: 'center', paddingVertical: 24, gap: 14 }}>
        <ProgressRing done={progress(words)} goal={goalWords} />
        <Text style={{ color: t.muted, fontSize: 16 }}>
          Verbs {by.verb} · Adjectives {by.adjective} · Nouns {by.noun}
        </Text>
      </Card>

      <View style={styles.stats}>
        <Stat
          label={`🎯 Mastered (${targetUses}+)`}
          value={mastered(core, targetUses).length}
          color="#2e9e4f"
        />
        <Stat
          label="🔻 Used only once"
          value={lowFrequency(core).filter((w) => w.useCount === 1).length}
          color="#f28c1b"
        />
        <Stat
          label="➕ Left to reach goal"
          value={Math.max(0, goalWords - progress(words))}
          color={t.accent}
        />
      </View>

      <View style={{ gap: 10 }}>
        <Button label="✍️  Write a sentence" onPress={() => router.navigate('/write')} />
        <Button
          label="💡  Practice next"
          variant="secondary"
          onPress={() => router.push('/practice')}
        />
        <Button
          label={`🧠  Review · ${review.due + review.newAvailable} cards`}
          variant="secondary"
          disabled={review.due + review.newAvailable === 0}
          hint={review.streak > 0 ? `🔥 ${review.streak}-day streak` : undefined}
          onPress={() => router.navigate('/review')}
        />
      </View>

      {last && (
        <Card>
          <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700' }}>LAST SENTENCE</Text>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>{last.english}</Text>
          {languages.map((l) => (
            <Text key={l.code} style={{ color: t.text, fontSize: 15, lineHeight: 22 }}>
              {l.flag} {last.entries[l.code]}
            </Text>
          ))}
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, borderRadius: 14, padding: 12, alignItems: 'center', gap: 4 },
});
