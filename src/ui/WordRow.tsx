import { StyleSheet, Text, View } from 'react-native';

import { CountBadge } from './CountBadge';
import { useTheme } from './theme';

interface Props {
  title: string;
  forms: string; // e.g. "🇹🇷 yapmak · 🇺🇿 qilmoq …"
  count: number;
}

export function WordRow({ title, forms, count }: Props) {
  const t = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: t.card, borderColor: t.border }]}>
      <View style={styles.texts}>
        <Text style={[styles.title, { color: t.text }]}>{title}</Text>
        <Text style={[styles.forms, { color: t.muted }]}>{forms}</Text>
      </View>
      <CountBadge count={count} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    minHeight: 64,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 17, fontWeight: '600' },
  forms: { fontSize: 14 },
});
