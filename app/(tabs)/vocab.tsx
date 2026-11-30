import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Category } from '@/core/progress';
import { useWords } from '@/db/hooks';
import { useTheme } from '@/ui/theme';
import { WordRow } from '@/ui/WordRow';

const TABS: { category: Category; label: string }[] = [
  { category: 'verb', label: 'Verbs' },
  { category: 'adjective', label: 'Adjectives' },
  { category: 'noun', label: 'Nouns' },
  { category: 'other', label: 'Others' },
];
const FLAGS: [string, string][] = [
  ['tr', '🇹🇷'],
  ['uz', '🇺🇿'],
  ['kz', '🇰🇿'],
  ['mn', '🇲🇳'],
];

export default function Vocab() {
  const t = useTheme();
  const words = useWords();
  const [category, setCategory] = useState<Category>('verb');
  const shown = words.filter((w) => w.category === category);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={styles.tabs}>
        {TABS.map((tab) => {
          const active = tab.category === category;
          return (
            <Pressable
              key={tab.category}
              onPress={() => setCategory(tab.category)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.tab, { backgroundColor: active ? t.accent : t.card }]}
            >
              <Text style={{ color: active ? '#fff' : t.text, fontWeight: '600', fontSize: 14 }}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <FlatList
        data={shown}
        keyExtractor={(w) => w.id}
        renderItem={({ item }) => (
          <WordRow
            title={item.key}
            count={item.useCount}
            forms={FLAGS.map(([code, flag]) => `${flag} ${item.forms[code] ?? ''}`).join('  ')}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, padding: 12 },
  tab: { flex: 1, minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
