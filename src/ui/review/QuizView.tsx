import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ChoiceItem, GapItem, LanguageItem } from '../../core/session';
import { Button } from '../Button';
import { Card } from '../Card';
import { useTheme } from '../theme';
import { OptionButton, type OptionState } from './OptionButton';
import { RevealCard } from './RevealCard';

type QuizItem = ChoiceItem | GapItem | LanguageItem;

function content(item: QuizItem): {
  question: string;
  prompt: string;
  hint?: string;
  options: string[];
} {
  switch (item.kind) {
    case 'choice':
      return { question: item.question, prompt: item.prompt, options: item.options };
    case 'gap':
      return {
        question: `${item.lang.flag} Fill the gap in your sentence`,
        prompt: item.textWithBlank,
        hint: item.english,
        options: item.options,
      };
    case 'language':
      return {
        question: 'Which language is this word from?',
        prompt: item.prompt,
        options: item.options.map((l) => `${l.flag} ${l.name}`),
      };
  }
}

/** Multiple choice: pick an answer, see right/wrong at once, then continue. */
export function QuizView({ item, onDone }: { item: QuizItem; onDone: (correct: boolean) => void }) {
  const t = useTheme();
  const [picked, setPicked] = useState<number | null>(null);
  const c = content(item);
  const answered = picked !== null;
  const correct = picked === item.answerIndex;

  const stateOf = (i: number): OptionState => {
    if (!answered) return 'idle';
    if (i === item.answerIndex) return 'correct';
    if (i === picked) return 'wrong';
    return 'dim';
  };

  return (
    <View style={{ gap: 14 }}>
      <Card style={styles.card}>
        <Text style={{ color: t.muted, fontSize: 15, fontWeight: '700', textAlign: 'center' }}>
          {item.card.isNew ? '🌱 NEW  ·  ' : ''}
          {c.question}
        </Text>
        <Text
          style={{
            color: t.text,
            fontSize: item.kind === 'gap' ? 24 : 34,
            fontWeight: '800',
            textAlign: 'center',
            lineHeight: item.kind === 'gap' ? 34 : 42,
          }}
        >
          {c.prompt}
        </Text>
        {c.hint && (
          <Text style={{ color: t.muted, fontSize: 15, textAlign: 'center' }}>{c.hint}</Text>
        )}
      </Card>

      <View style={{ gap: 10 }}>
        {c.options.map((label, i) => (
          <OptionButton
            key={`${label}-${i}`}
            label={label}
            state={stateOf(i)}
            onPress={() => !answered && setPicked(i)}
          />
        ))}
      </View>

      {answered && (
        <>
          <Text
            style={{
              fontSize: 20,
              fontWeight: '800',
              color: correct ? '#2e9e4f' : '#d93025',
              textAlign: 'center',
            }}
          >
            {correct ? '🎉 Correct!' : 'Not quite — now you know it'}
          </Text>
          <Button label={correct ? 'Next →' : 'Got it →'} onPress={() => onDone(correct)} />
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
    minHeight: 170,
    gap: 12,
    paddingVertical: 24,
  },
});
