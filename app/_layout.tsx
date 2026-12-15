import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAbonnementSync } from '../hooks/useAbonnement';

export default function RootLayout() {
  useAbonnementSync();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Stack>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="annonce" options={{ headerShown: false }} />
          <Stack.Screen name="abonnement" options={{ presentation: 'modal', title: 'Abonnement' }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
