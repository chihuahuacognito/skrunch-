import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import type { ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { setupRestNotifications } from '../notify/rest';
import { TonightProvider } from '../features/tonight/TonightProvider';
import { DbProvider } from '../store/DbContext';
import { migrate } from '../store/schema';
import { FONT_FAMILIES } from '../theme/font';
import { tokens } from '../theme/tokens';

/** Hands expo-sqlite's opened database to the app's DbProvider, and tonight's state to every screen. */
function ExpoDb({ children }: { children: ReactNode }) {
  return <DbProvider db={useSQLiteContext()}><TonightProvider>{children}</TonightProvider></DbProvider>;
}

void setupRestNotifications().catch(e => console.warn('notification setup failed', e));

export default function RootLayout() {
  // Nothing renders until Outfit is loaded, so no screen flashes the system font (the splash stays up meanwhile).
  const [fontsLoaded, fontError] = useFonts(FONT_FAMILIES);
  if (!fontsLoaded && !fontError) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SQLiteProvider databaseName="workout.db" onInit={migrate}>
          <ExpoDb>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: tokens.color.bg } }} />
          </ExpoDb>
        </SQLiteProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
