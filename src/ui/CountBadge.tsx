import { StyleSheet, Text, View } from 'react-native';

import { countColor } from '../core/progress';
import { BADGE } from './theme';

export function CountBadge({ count }: { count: number }) {
  const c = BADGE[countColor(count)];
  return (
    <View
      style={[styles.badge, { backgroundColor: c.bg }]}
      accessibilityLabel={`used ${count} times`}
    >
      <Text style={[styles.text, { color: c.fg }]}>{count >= 10 ? `${count} ✅` : count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 44,
    minHeight: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  text: { fontSize: 16, fontWeight: '700' },
});
