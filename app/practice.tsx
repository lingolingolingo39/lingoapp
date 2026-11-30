import { useRouter } from 'expo-router';
import { SectionList, Text, View } from 'react-native';

import { CATEGORIES, CATEGORY_LABEL } from '@/core/labels';
import { lowFrequency } from '@/core/progress';
import { useLanguages, useWords } from '@/db/hooks';
import { Button } from '@/ui/Button';
import { useTheme } from '@/ui/theme';
import { WordRow } from '@/ui/WordRow';

export default function Practice() {
  const t = useTheme();
  const router = useRouter();
  const words = useWords();
  const languages = useLanguages();
  const low = lowFrequency(words).sort((a, b) => a.useCount - b.useCount);
  const sections = CATEGORIES.map((c) => ({
    title: `${CATEGORY_LABEL[c]} (${low.filter((w) => w.category === c).length})`,
    data: low.filter((w) => w.category === c),
  })).filter((s) => s.data.length > 0);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ padding: 16, gap: 8 }}>
        <Text style={{ color: t.muted, fontSize: 15 }}>
          Words used 0 or 1 times. Verbs and adjectives first make the biggest difference.
        </Text>
        <Button
          label="✨  Suggest a sentence"
          disabled
          hint="The AI tutor comes in a later milestone"
        />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(w) => w.id}
        renderSectionHeader={({ section }) => (
          <Text
            style={{
              color: t.muted,
              fontWeight: '700',
              fontSize: 13,
              padding: 12,
              backgroundColor: t.bg,
            }}
          >
            {section.title.toUpperCase()}
          </Text>
        )}
        renderItem={({ item }) => (
          <WordRow
            title={item.key}
            count={item.useCount}
            forms={languages.map((l) => ({ flag: l.flag, text: item.forms[l.code] ?? '' }))}
            onPress={() => router.push({ pathname: '/word/[id]', params: { id: item.id } })}
          />
        )}
      />
    </View>
  );
}
