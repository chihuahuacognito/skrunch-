import { Stack } from 'expo-router';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import type { ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { setupRestNotifications } from '../notify/rest';
import { TonightProvider } from '../features/tonight/TonightProvider';
import { DbProvider } from '../store/DbContext';
import { initDb } from '../store/schema';
import { tokens } from '../theme/tokens';

/** Hands expo-sqlite's opened database to the app's DbProvider, and tonight's state to every screen. */
function ExpoDb({ children }: { children: ReactNode }) {
  return <DbProvider db={useSQLiteContext()}><TonightProvider>{children}</TonightProvider></DbProvider>;
}

void setupRestNotifications().catch(e => console.warn('notification setup failed', e));

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SQLiteProvider databaseName="workout.db" onInit={initDb}>
          <ExpoDb>
            {/* A covered screen (Home under a group) is frozen: it skips renders until it is shown again. */}
            <Stack screenOptions={{ headerShown: false, freezeOnBlur: true, contentStyle: { backgroundColor: tokens.color.bg } }} />
          </ExpoDb>
        </SQLiteProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
