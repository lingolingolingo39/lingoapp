import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { DbProvider } from '@/db/provider';

export default function RootLayout() {
  return (
    <DbProvider>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ask" options={{ title: '💬 Ask' }} />
        <Stack.Screen name="settings" options={{ title: '⚙️ Settings' }} />
        <Stack.Screen name="import" options={{ title: '📥 Import notes' }} />
        <Stack.Screen name="github" options={{ title: '🐙 GitHub source' }} />
        <Stack.Screen name="session" options={{ title: '🧠 Review round' }} />
        <Stack.Screen name="practice" options={{ title: '💡 Practice next' }} />
        <Stack.Screen name="word/[id]" options={{ title: 'Word' }} />
      </Stack>
    </DbProvider>
  );
}
