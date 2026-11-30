import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { CATEGORIES, CATEGORY_LABEL, CATEGORY_SINGULAR } from '@/core/labels';
import type { Category } from '@/core/progress';
import { matchesQuery } from '@/core/search';
import { useLanguages, useWords } from '@/db/hooks';
import { Chip } from '@/ui/Chip';
import { SearchBar } from '@/ui/SearchBar';
import { Segmented } from '@/ui/Segmented';
import { useTheme } from '@/ui/theme';
import { WordRow } from '@/ui/WordRow';

type CountFilter = '0' | '1' | '2-9' | '10+';
const FILTERS: { value: CountFilter; label: string }[] = [
  { value: '0', label: '0' },
  { value: '1', label: '1' },
  { value: '2-9', label: '2–9' },
  { value: '10+', label: '10+' },
];
const inFilter = (n: number, f: CountFilter) =>
  f === '0' ? n === 0 : f === '1' ? n === 1 : f === '2-9' ? n >= 2 && n <= 9 : n >= 10;

export default function Vocab() {
  const t = useTheme();
  const router = useRouter();
  const words = useWords();
  const languages = useLanguages();
  const [category, setCategory] = useState<Category>('verb');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CountFilter | null>(null);

  const searching = query.trim().length > 0;
  const shown = useMemo(
    () =>
      words.filter(
        (w) =>
          (searching || w.category === category) &&
          (filter === null || inFilter(w.useCount, filter)) &&
          matchesQuery([w.key, ...Object.values(w.forms)], query),
      ),
    [words, category, query, filter, searching],
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={styles.top}>
        <Segmented
          options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))}
          value={category}
          onChange={setCategory}
        />
        <SearchBar value={query} onChange={setQuery} placeholder="Search words in any language" />
        <View style={styles.chips}>
          {FILTERS.map((f) => (
            <Chip
              key={f.value}
              label={f.label}
              active={filter === f.value}
              onPress={() => setFilter(filter === f.value ? null : f.value)}
            />
          ))}
        </View>
        {searching && (
          <Text style={{ color: t.muted, fontSize: 13 }}>
            Searching all categories · {shown.length} found
          </Text>
        )}
      </View>
      <FlatList
        data={shown}
        keyExtractor={(w) => w.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={{ color: t.muted, textAlign: 'center', padding: 32, fontSize: 16 }}>
            No words match.
          </Text>
        }
        renderItem={({ item }) => (
          <WordRow
            title={item.key}
            count={item.useCount}
            tag={searching ? CATEGORY_SINGULAR[item.category] : undefined}
            forms={languages.map((l) => ({ flag: l.flag, text: item.forms[l.code] ?? '' }))}
            onPress={() => router.push({ pathname: '/word/[id]', params: { id: item.id } })}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { padding: 12, gap: 10 },
  chips: { flexDirection: 'row', gap: 8 },
});
