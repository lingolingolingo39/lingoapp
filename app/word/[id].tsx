import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { findMatchRanges } from '@/core/matching';
import { CATEGORY_SINGULAR } from '@/core/labels';
import { relatedNotes } from '@/core/related';
import { useLanguages, useNotes, useSentences, useWordDetail } from '@/db/hooks';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { CountBadge } from '@/ui/CountBadge';
import { HighlightedText } from '@/ui/HighlightedText';
import { Md } from '@/ui/Md';
import { useTheme } from '@/ui/theme';

export default function WordDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const word = useWordDetail(id);
  const languages = useLanguages();
  const sentences = useSentences();
  const notes = useNotes();
  const [showStems, setShowStems] = useState(false);

  if (!word) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, padding: 24 }}>
        <Text style={{ color: t.text, fontSize: 18 }}>Word not found.</Text>
      </View>
    );
  }

  const stems = Object.fromEntries(Object.entries(word.forms).map(([l, f]) => [l, f.stems]));
  // A sentence "uses" the word if any language matches; keep the matches to highlight them.
  const uses = sentences
    .map((s) => ({
      sentence: s,
      hits: languages.map((l) => ({
        lang: l,
        text: s.entries[l.code] ?? '',
        ranges: findMatchRanges(s.entries[l.code] ?? '', l.code, stems[l.code] ?? []),
      })),
    }))
    .filter((u) => u.hits.some((h) => h.ranges.length > 0));
  const related = word.category === 'other' ? [] : relatedNotes(stems, notes);

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: word.key }} />

      <Card style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 24, fontWeight: '800' }}>{word.key}</Text>
          <Text style={{ color: t.muted, fontSize: 15 }}>{CATEGORY_SINGULAR[word.category]}</Text>
        </View>
        <CountBadge count={word.useCount} />
      </Card>

      <Card>
        {languages.map((l) => (
          <View key={l.code} style={styles.formRow}>
            <Text style={{ fontSize: 22, width: 34 }}>{l.flag}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.muted, fontSize: 12 }}>{l.name}</Text>
              <Text style={{ color: t.text, fontSize: 18, fontWeight: '600' }}>
                {word.forms[l.code]?.display ?? '—'}
              </Text>
            </View>
          </View>
        ))}
        <Pressable onPress={() => setShowStems(!showStems)} style={{ paddingTop: 6 }}>
          <Text style={{ color: t.accent, fontSize: 14 }}>
            {showStems ? '▾' : '▸'} Matching stems (advanced)
          </Text>
        </Pressable>
        {showStems &&
          languages.map((l) => (
            <Text key={l.code} style={{ color: t.muted, fontSize: 12 }} selectable>
              {l.flag} {(word.forms[l.code]?.stems ?? []).join('  |  ') || '—'}
            </Text>
          ))}
      </Card>

      <Text style={[styles.h2, { color: t.text }]}>Sentences ({uses.length})</Text>
      {uses.length === 0 && (
        <Text style={{ color: t.muted, fontSize: 15 }}>
          Not used in a sentence yet. Write one with this word!
        </Text>
      )}
      {uses.map(({ sentence, hits }) => (
        <Card key={sentence.id}>
          <Text style={{ color: t.muted, fontSize: 14 }}>{sentence.english}</Text>
          {hits.map((h) => (
            <View key={h.lang.code} style={{ flexDirection: 'row', gap: 6 }}>
              <Text style={{ fontSize: 16 }}>{h.lang.flag}</Text>
              <View style={{ flex: 1 }}>
                <HighlightedText text={h.text} ranges={h.ranges} />
              </View>
            </View>
          ))}
        </Card>
      ))}

      {related.length > 0 && (
        <>
          <Text style={[styles.h2, { color: t.text }]}>Mentioned in your notes</Text>
          {related.map((n) => (
            <Card key={n.id}>
              <Text style={{ color: t.muted, fontSize: 12, fontWeight: '700' }}>
                {n.kind === 'trap' ? '⚠️ TRAP' : '🧠 ETYMOLOGY'}
              </Text>
              <Md>{n.bodyMd}</Md>
            </Card>
          ))}
        </>
      )}

      <Button
        label="✨  Practice this word"
        variant="secondary"
        disabled
        hint="The AI tutor comes in a later milestone"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  formRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  h2: { fontSize: 20, fontWeight: '800', marginTop: 8 },
});
