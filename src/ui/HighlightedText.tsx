import { Text, type TextStyle } from 'react-native';

import type { Range } from '../core/matching';
import { splitByRanges } from '../core/matching';
import { useTheme } from './theme';

interface Props {
  text: string;
  ranges: Range[];
  style?: TextStyle;
}

/** Text with some parts highlighted (the matched word inside a sentence). */
export function HighlightedText({ text, ranges, style }: Props) {
  const t = useTheme();
  return (
    <Text style={[{ color: t.text, fontSize: 16, lineHeight: 24 }, style]}>
      {splitByRanges(text, ranges).map((p, i) =>
        p.hit ? (
          <Text key={i} style={{ backgroundColor: t.highlight, fontWeight: '700' }}>
            {p.text}
          </Text>
        ) : (
          p.text
        ),
      )}
    </Text>
  );
}
