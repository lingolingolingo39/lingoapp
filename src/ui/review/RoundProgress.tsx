import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme';

export function RoundProgress({ done, total }: { done: number; total: number }) {
  const t = useTheme();
  const pct = total === 0 ? 0 : Math.min(100, (done / total) * 100);
  return (
    <View style={styles.wrap} accessibilityLabel={`${done} of ${total} cards`}>
      <View style={[styles.track, { backgroundColor: t.chip }]}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: t.accent }]} />
      </View>
      <Text style={{ color: t.muted, fontSize: 13, minWidth: 44, textAlign: 'right' }}>
        {Math.min(done + 1, total)} / {total}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5 },
});
