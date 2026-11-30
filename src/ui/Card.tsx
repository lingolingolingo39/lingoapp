import { View, type ViewProps } from 'react-native';

import { radius, useTheme } from './theme';

export function Card({ style, ...rest }: ViewProps) {
  const t = useTheme();
  return (
    <View
      {...rest}
      style={[{ backgroundColor: t.card, borderRadius: radius, padding: 16, gap: 8 }, style]}
    />
  );
}
