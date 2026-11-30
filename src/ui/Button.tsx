import { Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from './theme';

interface Props {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  hint?: string;
}

export function Button({ label, onPress, disabled, variant = 'primary', hint }: Props) {
  const t = useTheme();
  const primary = variant === 'primary' && !disabled;
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={[
        styles.btn,
        { backgroundColor: primary ? t.accent : t.chip, opacity: disabled ? 0.6 : 1 },
      ]}
    >
      <Text
        style={{
          color: primary ? '#fff' : disabled ? t.muted : t.text,
          fontSize: 17,
          fontWeight: '700',
        }}
      >
        {label}
      </Text>
      {hint && <Text style={{ color: t.muted, fontSize: 12 }}>{hint}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
});
