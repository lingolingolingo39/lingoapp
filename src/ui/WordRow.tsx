import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CountBadge } from './CountBadge';
import { useTheme } from './theme';

interface Props {
  title: string;
  forms: { flag: string; text: string }[]; // one entry per language, never split across lines
  count: number;
  tag?: string; // small label shown next to the title (e.g. the category in search results)
  onPress?: () => void;
}

export function WordRow({ title, forms, count, tag, onPress }: Props) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={[styles.row, { backgroundColor: t.card, borderColor: t.border }]}
    >
      <View style={styles.texts}>
        <Text style={[styles.title, { color: t.text }]}>
          {title}
          {tag ? (
            <Text style={{ color: t.muted, fontWeight: '400', fontSize: 13 }}> {tag}</Text>
          ) : null}
        </Text>
        <View style={styles.forms}>
          {forms.map((f) => (
            <Text key={f.flag} style={[styles.form, { color: t.muted }]}>
              {f.flag} {f.text}
            </Text>
          ))}
        </View>
      </View>
      <CountBadge count={count} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    minHeight: 68,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  texts: { flex: 1, gap: 3 },
  title: { fontSize: 17, fontWeight: '600' },
  forms: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 2 },
  form: { fontSize: 14, lineHeight: 20 },
});
