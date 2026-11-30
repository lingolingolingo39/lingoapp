import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useTheme } from './theme';

interface Props {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}

export function SearchBar({ value, onChange, placeholder = 'Search…' }: Props) {
  const t = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: t.card, borderColor: t.border }]}>
      <Text style={{ fontSize: 16 }}>🔍</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={t.muted}
        autoCapitalize="none"
        autoCorrect={false}
        style={[styles.input, { color: t.text }]}
        accessibilityLabel="Search"
      />
      {value.length > 0 && (
        <Pressable onPress={() => onChange('')} hitSlop={12} accessibilityLabel="Clear search">
          <Text style={{ color: t.muted, fontSize: 18 }}>✕</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
  },
  input: { flex: 1, fontSize: 17, paddingVertical: 8 },
});
