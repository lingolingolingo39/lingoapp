import { Link, Tabs } from 'expo-router';
import { Pressable, Text } from 'react-native';

const tabIcon = (emoji: string) =>
  function TabIcon() {
    return <Text style={{ fontSize: 22 }}>{emoji}</Text>;
  };

function MapButton() {
  return (
    <Link href="/" replace asChild>
      <Pressable accessibilityLabel="Choose another set" hitSlop={12} style={{ padding: 10 }}>
        <Text style={{ fontSize: 22 }}>🗺️</Text>
      </Pressable>
    </Link>
  );
}

function HeaderButtons() {
  return (
    <>
      <Link href="/ask" asChild>
        <Pressable accessibilityLabel="Ask" hitSlop={12} style={{ padding: 10 }}>
          <Text style={{ fontSize: 22 }}>💬</Text>
        </Pressable>
      </Link>
      <Link href="/settings" asChild>
        <Pressable accessibilityLabel="Settings" hitSlop={12} style={{ padding: 10 }}>
          <Text style={{ fontSize: 22 }}>⚙️</Text>
        </Pressable>
      </Link>
    </>
  );
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerRight: HeaderButtons, headerLeft: MapButton }}>
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: tabIcon('🏠') }} />
      <Tabs.Screen name="write" options={{ title: 'Write', tabBarIcon: tabIcon('✍️') }} />
      <Tabs.Screen name="vocab" options={{ title: 'Vocab', tabBarIcon: tabIcon('📚') }} />
      <Tabs.Screen name="review" options={{ title: 'Review', tabBarIcon: tabIcon('🧠') }} />
      <Tabs.Screen name="notes" options={{ title: 'Notes', tabBarIcon: tabIcon('📝') }} />
    </Tabs>
  );
}
