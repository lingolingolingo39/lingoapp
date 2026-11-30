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
      {reveal.examples.length > 0 && (
        <View
          style={{
            marginTop: 6,
            gap: 10,
            borderTopWidth: 1,
            borderTopColor: t.border,
            paddingTop: 8,
          }}
        >
          <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700' }}>
            {reveal.examples.length === 1
              ? 'YOUR SENTENCE'
              : `YOUR SENTENCES (${reveal.examples.length})`}
          </Text>
          {reveal.examples.map((ex, i) => (
            <View key={`${i}-${ex.text}`} style={{ gap: 2 }}>
              <HighlightedText text={ex.text} ranges={ex.ranges} />
              <Text style={{ color: t.muted, fontSize: 14 }}>{ex.english}</Text>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}
