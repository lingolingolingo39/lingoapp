import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import { matchesQuery } from '@/core/search';
import { useLanguages, useNotes, useSentences } from '@/db/hooks';
import { Card } from '@/ui/Card';
import { Md } from '@/ui/Md';
import { SearchBar } from '@/ui/SearchBar';
import { Segmented } from '@/ui/Segmented';
import { useTheme } from '@/ui/theme';

type Tab = 'sentences' | 'trap' | 'grammar' | 'etymology';
const TABS: { value: Tab; label: string }[] = [
  { value: 'sentences', label: 'Sentences' },
  { value: 'trap', label: 'Traps' },
  { value: 'grammar', label: 'Grammar' },
  { value: 'etymology', label: 'Etymology' },
];

export default function Notes() {
  const t = useTheme();
  const [tab, setTab] = useState<Tab>('sentences');
  const [query, setQuery] = useState('');
  const sentences = useSentences();
  const notes = useNotes();
  const languages = useLanguages();

  const shownSentences = useMemo(
    () => sentences.filter((s) => matchesQuery([s.english, ...Object.values(s.entries)], query)),
    [sentences, query],
  );
  const shownNotes = useMemo(
    () =>
      tab === 'sentences'
        ? []
        : notes.filter((n) => n.kind === tab && matchesQuery([n.title, n.bodyMd], query)),
    [notes, tab, query],
  );

  const header = (
    <View style={{ gap: 10, paddingBottom: 6 }}>
      <Segmented options={TABS} value={tab} onChange={setTab} />
      <SearchBar
        value={query}
        onChange={setQuery}
        placeholder={`Search ${tab === 'sentences' ? 'sentences' : 'notes'}`}
      />
      <Text style={{ color: t.muted, fontSize: 13 }}>
        {tab === 'sentences' ? shownSentences.length : shownNotes.length} shown · newest first
      </Text>
    </View>
  );

  const common = {
    style: { backgroundColor: t.bg },
    contentContainerStyle: { padding: 12, gap: 10, paddingBottom: 32 },
    keyboardShouldPersistTaps: 'handled' as const,
    ListHeaderComponent: header,
  };

  if (tab === 'sentences') {
    return (
      <FlatList
        {...common}
        data={shownSentences}
        keyExtractor={(s) => s.id}
        renderItem={({ item }) => (
          <Card>
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>{item.english}</Text>
            {languages.map((l) => (
              <Text key={l.code} style={{ color: t.text, fontSize: 15, lineHeight: 22 }}>
                {l.flag} {item.entries[l.code]}
              </Text>
            ))}
          </Card>
        )}
      />
    );
  }

  return (
    <FlatList
      {...common}
      data={shownNotes}
      keyExtractor={(n) => n.id}
      renderItem={({ item }) => (
        <Card>
          {item.title && (
            <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>{item.title}</Text>
          )}
          <Md>{item.bodyMd}</Md>
        </Card>
      )}
    />
  );
}
