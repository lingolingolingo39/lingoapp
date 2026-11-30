import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useGoals } from '@/db/hooks';
import { Card } from '@/ui/Card';
import { useTheme } from '@/ui/theme';

function Row({
  emoji,
  title,
  detail,
  onPress,
}: {
  emoji: string;
  title: string;
  detail: string;
  onPress?: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}
    >
      <Text style={{ fontSize: 26 }}>{emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>{title}</Text>
        <Text style={{ color: t.muted, fontSize: 14 }}>{detail}</Text>
      </View>
      {onPress && <Text style={{ color: t.muted, fontSize: 20 }}>›</Text>}
    </Pressable>
  );
}

export default function Settings() {
  const t = useTheme();
  const router = useRouter();
  const { goalWords, targetUses } = useGoals();
  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700' }}>DATA</Text>
      <Card>
        <Row
          emoji="📥"
          title="Import updated notes"
          detail="Bring new sentences and words from your Claude chat"
          onPress={() => router.push('/import')}
        />
        <Row
          emoji="🐙"
          title="GitHub source"
          detail="Repository and token for 'Fetch from GitHub'"
          onPress={() => router.push('/github')}
        />
      </Card>
      <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700' }}>GOALS</Text>
      <Card>
        <Row
          emoji="🎯"
          title={`${goalWords} core words`}
          detail={`each used ${targetUses} times`}
        />
      </Card>
    </ScrollView>
  );
}
