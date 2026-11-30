import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from './theme';

interface Props {
  done: number;
  goal: number;
  size?: number;
}

/** Circular progress: "157 / 200" in the middle, the filled arc is done ÷ goal. */
export function ProgressRing({ done, goal, size = 190 }: Props) {
  const t = useTheme();
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const frac = Math.min(1, done / Math.max(goal, 1));
  return (
    <View style={{ width: size, height: size }} accessibilityLabel={`${done} of ${goal} words`}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={t.chip}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={t.accent}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c * frac} ${c}`}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={[styles.big, { color: t.text }]}>
          {done}
          <Text style={[styles.goal, { color: t.muted }]}> / {goal}</Text>
        </Text>
        <Text style={{ color: t.muted, fontSize: 14 }}>core words used</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  big: { fontSize: 44, fontWeight: '800' },
  goal: { fontSize: 22, fontWeight: '600' },
});
