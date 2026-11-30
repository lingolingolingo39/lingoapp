import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import Markdown, { type RenderRules } from 'react-native-markdown-display';

import { useTheme } from './theme';

// Tables get a minimum column width and scroll sideways instead of breaking words on a phone.
const rules: RenderRules = {
  table: (node, children, _parent, styles) => (
    <ScrollView key={node.key} horizontal showsHorizontalScrollIndicator>
      <View style={[styles._VIEW_SAFE_table, { minWidth: '100%' }]}>{children}</View>
    </ScrollView>
  ),
};

/** Renders a markdown string (notes use bold, italics, bullets and small tables). */
export function Md({ children }: { children: string }) {
  const t = useTheme();
  const style = useMemo(
    () => ({
      body: { color: t.text, fontSize: 16, lineHeight: 24 },
      strong: { fontWeight: '700' as const },
      bullet_list: { marginVertical: 2 },
      table: { borderColor: t.border, borderWidth: 1, borderRadius: 6 },
      th: { padding: 6, minWidth: 120, fontWeight: '700' as const },
      td: { padding: 6, minWidth: 120 },
      tr: { borderColor: t.border },
      paragraph: { marginTop: 0, marginBottom: 6 },
      code_inline: { backgroundColor: t.chip, color: t.text },
    }),
    [t],
  );
  return (
    <Markdown style={style} rules={rules}>
      {children}
    </Markdown>
  );
}
