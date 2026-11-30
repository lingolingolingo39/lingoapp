import { StyleSheet, Text, View } from 'react-native';

type Props = { emoji: string; title: string; note: string };

/** Temporary screen body used until each feature milestone is built. */
export function Placeholder({ emoji, title, note }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.note}>{note}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  emoji: { fontSize: 56 },
  title: { fontSize: 24, fontWeight: '700' },
  note: { fontSize: 16, opacity: 0.7, textAlign: 'center' },
});
