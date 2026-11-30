import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BATCHES, getBatch } from '@/core/batches';
import { useTheme } from '@/ui/theme';
import { WorldMap } from '@/ui/WorldMap';

export default function Landing() {
  const t = useTheme();
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(1);
  const selected = getBatch(selectedId) ?? BATCHES[0];

  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text style={[styles.title, { color: t.text }]}>PolyGlot Steppe</Text>
      <Text style={[styles.sub, { color: t.muted }]}>Choose a set to learn</Text>

      <View style={[styles.mapCard, { backgroundColor: t.sea }]}>
        <WorldMap batches={BATCHES} selectedId={selectedId} onSelect={setSelectedId} />
      </View>

      <View style={[styles.detail, { backgroundColor: t.card, borderColor: selected.color }]}>
        <Text style={[styles.detailTitle, { color: t.text }]}>
          Set {selected.id} · {selected.name}
        </Text>
        <Text style={{ color: t.muted, fontSize: 15 }}>{selected.nameKo}</Text>
        <Text style={[styles.langs, { color: t.text }]}>
          {selected.languages.map((l) => `${l.flag} ${l.name}`).join('  ·  ')}
        </Text>
        {selected.available ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/home')}
            style={[styles.button, { backgroundColor: selected.color }]}
          >
            <Text style={styles.buttonText}>Start learning →</Text>
          </Pressable>
        ) : (
          <View style={[styles.button, { backgroundColor: t.border }]}>
            <Text style={[styles.buttonText, { color: t.muted }]}>🔒 Coming soon</Text>
          </View>
        )}
      </View>

      <View style={styles.list}>
        {BATCHES.map((b) => (
          <Pressable
            key={b.id}
            accessibilityRole="button"
            onPress={() => setSelectedId(b.id)}
            style={[
              styles.row,
              { backgroundColor: t.card, borderColor: b.id === selectedId ? b.color : t.border },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: b.color }]}>
              <Text style={styles.dotText}>{b.id}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 16, fontWeight: '600' }}>
                {b.name} <Text style={{ color: t.muted, fontWeight: '400' }}>· {b.nameKo}</Text>
              </Text>
              <Text style={{ color: t.muted, fontSize: 14 }}>
                {b.languages.map((l) => l.flag).join(' ')}{' '}
                {b.languages.map((l) => l.name).join(' · ')}
              </Text>
            </View>
            {!b.available && <Text style={{ fontSize: 18 }}>🔒</Text>}
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingTop: 56 },
  title: { fontSize: 30, fontWeight: '800' },
  sub: { fontSize: 17, marginTop: -8 },
  mapCard: { borderRadius: 16, overflow: 'hidden', padding: 6 },
  detail: { borderRadius: 16, borderWidth: 2, padding: 16, gap: 6 },
  detailTitle: { fontSize: 20, fontWeight: '700' },
  langs: { fontSize: 16, marginTop: 4, lineHeight: 24 },
  button: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  list: { gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    minHeight: 60,
    borderRadius: 12,
    borderWidth: 2,
  },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  dotText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
