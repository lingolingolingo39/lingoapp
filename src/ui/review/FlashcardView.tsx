import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { FlashcardItem } from '../../core/session';
import { schedule, type Rating } from '../../core/srs';
import { Card } from '../Card';
import { useTheme } from '../theme';
import { RevealCard } from './RevealCard';

const BUTTONS: { rating: Rating; label: string; color: string }[] = [
  { rating: 'again', label: 'Again', color: '#d93025' },
  { rating: 'hard', label: 'Hard', color: '#f28c1b' },
  { rating: 'good', label: 'Good', color: '#2e9e4f' },
  { rating: 'easy', label: 'Easy', color: '#2f6fed' },
];

const interval = (days: number) =>
  days <= 1 ? '1d' : days < 30 ? `${days}d` : `${Math.round(days / 30)}mo`;

export function FlashcardView({
  item,
  today,
  onRate,
}: {
  item: FlashcardItem;
  today: string;
  onRate: (r: Rating) => void;
}) {
  const t = useTheme();
  const [flipped, setFlipped] = useState(false);
  const prompt =
    item.direction === 'toLang'
      ? `${item.lang.flag} ${item.lang.name}`
      : `${item.lang.flag} ${item.lang.name} → English`;

  return (
    <View style={{ gap: 14 }}>
      <Pressable
        onPress={() => setFlipped(true)}
        accessibilityRole="button"
        accessibilityLabel="Show answer"
      >
        <Card style={styles.card}>
          <Text style={{ color: t.muted, fontSize: 15, fontWeight: '700' }}>
            {item.card.isNew ? '🌱 NEW  ·  ' : ''}
            {prompt}
          </Text>
          <Text style={{ color: t.text, fontSize: 34, fontWeight: '800', textAlign: 'center' }}>
            {item.front}
          </Text>
          {flipped ? (
            <Text style={{ color: t.accent, fontSize: 30, fontWeight: '800', textAlign: 'center' }}>
              {item.back}
            </Text>
          ) : (
            <Text style={{ color: t.muted, fontSize: 16 }}>Tap to show the answer</Text>
          )}
        </Card>
      </Pressable>

      {flipped && (
        <>
          <View style={styles.rates}>
            {BUTTONS.map((b) => (
              <Pressable
                key={b.rating}
                onPress={() => onRate(b.rating)}
                accessibilityRole="button"
                style={[styles.rate, { backgroundColor: b.color }]}
              >
                <Text style={styles.rateLabel}>{b.label}</Text>
                <Text style={styles.rateHint}>
                  {interval(schedule(item.card.state, b.rating, today).intervalDays)}
                </Text>
              </Pressable>
            ))}
          </View>
          <RevealCard reveal={item.reveal} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 220,
    gap: 18,
    paddingVertical: 28,
  },
  rates: { flexDirection: 'row', gap: 8 },
  rate: {
    flex: 1,
    minHeight: 60,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateLabel: { color: '#fff', fontWeight: '800', fontSize: 16 },
  rateHint: { color: '#ffffffcc', fontSize: 12 },
});
