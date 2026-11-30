import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from './theme';

interface Props {
  done: number;
  goal: number;
  verbs: number;
  adjectives: number;
  nouns: number;
  mastered: number;
  usedOnce: number;
}

export function ProgressSummary({
  done,
  goal,
  verbs,
  adjectives,
  nouns,
  mastered,
  usedOnce,
}: Props) {
  const t = useTheme();
  const pct = Math.min(100, Math.round((done / Math.max(goal, 1)) * 100));
  return (
    <View style={[styles.card, { backgroundColor: t.card }]}>
      <Text style={[styles.big, { color: t.text }]}>
        {done} / {goal}
      </Text>
      <View style={[styles.track, { backgroundColor: t.border }]}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: t.accent }]} />
      </View>
      <Text style={[styles.line, { color: t.muted }]}>
        Verbs {verbs} · Adj {adjectives} · Nouns {nouns}
      </Text>
      <Text style={[styles.line, { color: t.text }]}>🎯 Mastered (10+): {mastered}</Text>
      <Text style={[styles.line, { color: t.text }]}>🔻 Used only once: {usedOnce}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 20, gap: 10, alignItems: 'center' },
  big: { fontSize: 48, fontWeight: '800' },
  track: { height: 12, borderRadius: 6, alignSelf: 'stretch', overflow: 'hidden' },
  fill: { height: 12, borderRadius: 6 },
  line: { fontSize: 17 },
});
