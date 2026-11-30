import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ask" options={{ title: '💬 Ask' }} />
        <Stack.Screen name="settings" options={{ title: '⚙️ Settings' }} />
        <Stack.Screen name="word/[id]" options={{ title: 'Word' }} />
      </Stack>
    </>
  );
}
