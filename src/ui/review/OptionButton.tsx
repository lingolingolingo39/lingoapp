import { Pressable, Text } from 'react-native';

import { useTheme } from '../theme';

export type OptionState = 'idle' | 'correct' | 'wrong' | 'dim';

const COLORS = {
  correct: { bg: '#2e9e4f', fg: '#ffffff' },
  wrong: { bg: '#d93025', fg: '#ffffff' },
};

export function OptionButton({
  label,
  state,
  onPress,
}: {
  label: string;
  state: OptionState;
  onPress: () => void;
}) {
  const t = useTheme();
  const c = state === 'correct' || state === 'wrong' ? COLORS[state] : null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: state !== 'idle' }}
      style={{
        minHeight: 56,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 12,
        justifyContent: 'center',
        backgroundColor: c ? c.bg : t.card,
        borderWidth: 2,
        borderColor: c ? c.bg : t.border,
        opacity: state === 'dim' ? 0.45 : 1,
      }}
    >
      <Text style={{ color: c ? c.fg : t.text, fontSize: 18, fontWeight: '600' }}>
        {state === 'correct' ? '✅  ' : state === 'wrong' ? '❌  ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}
