import { Text, View } from 'react-native';

import type { Reveal } from '../../core/session';
import { Card } from '../Card';
import { HighlightedText } from '../HighlightedText';
import { useTheme } from '../theme';

/** The word in every language, plus one of your own sentences containing it. */
export function RevealCard({ reveal }: { reveal: Reveal }) {
  const t = useTheme();
  return (
    <Card>
      <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700' }}>
        {reveal.key.toUpperCase()}
      </Text>
      {reveal.forms.map((f) => (
        <Text key={f.name} style={{ color: t.text, fontSize: 17, lineHeight: 26 }}>
          {f.flag} {f.text}
        </Text>
      ))}
      {reveal.example && (
        <View
          style={{
            marginTop: 6,
            gap: 2,
            borderTopWidth: 1,
            borderTopColor: t.border,
            paddingTop: 8,
          }}
        >
          <Text style={{ color: t.muted, fontSize: 13 }}>
            Your sentence: {reveal.example.english}
          </Text>
          <HighlightedText text={reveal.example.text} ranges={reveal.example.ranges} />
        </View>
      )}
    </Card>
  );
}
