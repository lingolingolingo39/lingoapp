import { StyleSheet, Text, View } from 'react-native';

import { accuracy, type RoundState } from '../../core/round';
import { Button } from '../Button';
import { Card } from '../Card';
import { useTheme } from '../theme';

interface Props {
  round: RoundState;
  streak: number;
  moreAvailable: boolean;
  onAgain: () => void;
  onDone: () => void;
}

export function SummaryView({ round, streak, moreAvailable, onAgain, onDone }: Props) {
  const t = useTheme();
  const acc = accuracy(round);
  const emoji = acc >= 90 ? '🏆' : acc >= 70 ? '🎉' : acc >= 50 ? '💪' : '🌱';
  return (
    <View style={{ gap: 16 }}>
      <Card style={styles.card}>
        <Text style={{ fontSize: 64 }}>{emoji}</Text>
        <Text style={{ color: t.text, fontSize: 26, fontWeight: '800' }}>Round complete!</Text>
        <Text style={{ color: t.muted, fontSize: 17 }}>
          {round.answered} reviewed · {round.missed} to repeat
        </Text>
        <View style={styles.row}>
          <Stat label="Correct" value={`${acc}%`} color="#2e9e4f" />
          <Stat label="New words" value={String(round.introduced)} color={t.accent} />
          <Stat label="Streak" value={`🔥 ${streak}`} color="#f28c1b" />
        </View>
      </Card>
      {moreAvailable && <Button label="One more round" onPress={onAgain} />}
      <Button label="Done" variant={moreAvailable ? 'secondary' : 'primary'} onPress={onDone} />
    </View>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ color, fontSize: 24, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: t.muted, fontSize: 13 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  row: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 12 },
});
