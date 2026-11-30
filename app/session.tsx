import { Stack, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { advance, currentEntry, isFinished, startRoundState, type RoundState } from '@/core/round';
import { dayString, type Rating } from '@/core/srs';
import { useReviewOverview } from '@/db/hooks';
import { useDb } from '@/db/provider';
import { answerCard, startRound } from '@/db/review';
import { Button } from '@/ui/Button';
import { useTheme } from '@/ui/theme';
import { FlashcardView } from '@/ui/review/FlashcardView';
import { QuizView } from '@/ui/review/QuizView';
import { RoundProgress } from '@/ui/review/RoundProgress';
import { SummaryView } from '@/ui/review/SummaryView';

export default function Session() {
  const t = useTheme();
  const router = useRouter();
  const db = useDb();
  const overview = useReviewOverview();
  const [round, setRound] = useState<RoundState>(() =>
    startRoundState(startRound(db, dayString())),
  );

  const rate = useCallback(
    (rating: Rating) => {
      const entry = currentEntry(round);
      if (!entry) return;
      const { state, persist } = advance(round, rating);
      // Every first answer is saved at once, so quitting mid-round loses nothing.
      if (persist) answerCard(db, entry.item.card, rating, dayString());
      setRound(state);
    },
    [db, round],
  );

  const another = () => setRound(startRoundState(startRound(db, dayString())));
  const entry = currentEntry(round);
  const today = dayString();

  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: '🧠 Review round' }} />

      {round.queue.length === 0 ? (
        <View style={{ gap: 14, alignItems: 'center', paddingTop: 40 }}>
          <Text style={{ fontSize: 56 }}>🎉</Text>
          <Text style={{ color: t.text, fontSize: 22, fontWeight: '800' }}>All done for today</Text>
          <Text style={{ color: t.muted, fontSize: 16, textAlign: 'center' }}>
            No cards are due and the new words for today are finished. Come back tomorrow — or add
            more sentences to unlock more words.
          </Text>
          <Button label="Back" onPress={() => router.back()} />
        </View>
      ) : isFinished(round) ? (
        <SummaryView
          round={round}
          streak={overview.streak}
          moreAvailable={overview.due + overview.newAvailable > 0}
          onAgain={another}
          onDone={() => router.back()}
        />
      ) : (
        entry && (
          <>
            <RoundProgress done={round.index} total={round.queue.length} />
            {entry.item.kind === 'flashcard' ? (
              <FlashcardView
                key={`${entry.item.id}:${round.index}`}
                item={entry.item}
                today={today}
                onRate={rate}
              />
            ) : (
              <QuizView
                key={`${entry.item.id}:${round.index}`}
                item={entry.item}
                onDone={(correct) => rate(correct ? 'good' : 'again')}
              />
            )}
          </>
        )
      )}
    </ScrollView>
  );
}
