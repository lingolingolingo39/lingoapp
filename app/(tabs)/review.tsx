import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CATEGORIES, CATEGORY_LABEL } from '@/core/labels';
import type { Category } from '@/core/progress';
import { useReviewOverview } from '@/db/hooks';
import { useDb } from '@/db/provider';
import { setReviewFocus } from '@/db/review';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { useTheme } from '@/ui/theme';

function Big({ value, label, color }: { value: string | number; label: string; color: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Text style={{ color, fontSize: 32, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>{label}</Text>
    </View>
  );
}

export default function Review() {
  const t = useTheme();
  const router = useRouter();
  const db = useDb();
  const o = useReviewOverview();
  const available = o.due + o.newAvailable;

  const toggle = (c: Category) => {
    const on = o.focus.includes(c);
    if (on && o.focus.length === 1) return; // keep at least one
    setReviewFocus(db, on ? o.focus.filter((x) => x !== c) : [...o.focus, c]);
  };

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.content}>
      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Big value={`🔥 ${o.streak}`} label="day streak" color="#f28c1b" />
          <Big value={o.due} label="cards due" color={t.accent} />
          <Big value={o.newAvailable} label="new words today" color="#2e9e4f" />
        </View>
      </Card>

      <Card>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>
          What do you want to study?
        </Text>
        <Text style={{ color: t.muted, fontSize: 14 }}>
          Each word you have used is 4 cards (one per language). Pick a part of speech at a time to
          keep it manageable.
        </Text>
        {CATEGORIES.map((c) => {
          const on = o.focus.includes(c);
          const n = o.byCategory[c];
          return (
            <Pressable
              key={c}
              onPress={() => toggle(c)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={[
                styles.focusRow,
                {
                  borderColor: on ? t.accent : t.border,
                  backgroundColor: on ? t.chip : 'transparent',
                },
              ]}
            >
              <Text style={{ fontSize: 22 }}>{on ? '☑️' : '⬜'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>
                  {CATEGORY_LABEL[c]}
                </Text>
                <Text style={{ color: t.muted, fontSize: 13 }}>
                  {n.words} words · {n.words * 4} cards
                </Text>
              </View>
              <Text style={{ color: t.muted, fontSize: 13, textAlign: 'right' }}>
                {n.due} due{'\n'}
                {n.fresh} new
              </Text>
            </Pressable>
          );
        })}
      </Card>

      {available > 0 ? (
        <Button
          label={`▶  Start a round (${Math.min(15, available)} cards)`}
          onPress={() => router.push('/session')}
        />
      ) : (
        <Card style={{ alignItems: 'center', gap: 6 }}>
          <Text style={{ fontSize: 40 }}>🎉</Text>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>All done for today</Text>
          <Text style={{ color: t.muted, fontSize: 15, textAlign: 'center' }}>
            {o.reviewedToday} reviewed today. Come back tomorrow to keep your streak!
          </Text>
        </Card>
      )}

      <Card>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>How it works</Text>
        <Text style={[styles.p, { color: t.muted }]}>
          New words are introduced as flashcards. After that you get quizzes made from your own
          sentences:
        </Text>
        <Text style={[styles.p, { color: t.text }]}>
          🃏 Flip a flashcard and rate how well you knew it
        </Text>
        <Text style={[styles.p, { color: t.text }]}>
          🔤 Pick the right translation (both directions)
        </Text>
        <Text style={[styles.p, { color: t.text }]}>
          ✏️ Fill the gap in one of your own sentences
        </Text>
        <Text style={[styles.p, { color: t.text }]}>🌍 Guess which language a word is from</Text>
        <Text style={[styles.p, { color: t.muted }]}>
          Cards you know come back less often; cards you miss come back tomorrow. Rounds are short,
          and every answer is saved the moment you give it.
        </Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  p: { fontSize: 15, lineHeight: 22 },
  focusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    borderRadius: 12,
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
