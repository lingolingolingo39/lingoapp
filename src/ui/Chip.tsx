import { Pressable, Text } from 'react-native';

import { useTheme } from './theme';

interface Props {
  label: string;
  active: boolean;
  onPress: () => void;
}

export function Chip({ label, active, onPress }: Props) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={{
        minHeight: 40,
        minWidth: 56,
        paddingHorizontal: 16,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? t.accent : t.chip,
      }}
    >
      <Text style={{ color: active ? '#fff' : t.text, fontWeight: '600', fontSize: 15 }}>
        {label}
      </Text>
    </Pressable>
  );
}
