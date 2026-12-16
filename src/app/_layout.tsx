import '../../global.css';
import '@/theme/interop';

import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { StoreProvider } from '@/db/StoreProvider';
import '@/services/reminders'; // ustawia obsługę powiadomień
import { getColors } from '@/theme/colors';
import { FONT_ASSETS } from '@/theme/fonts';
import { BadgeWatcher } from '@/components/BadgeWatcher';
import { KostekReactionToast } from '@/components/kostek/KostekReactionToast';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);
  const dark = useColorScheme() === 'dark';
  const reduceMotion = useReducedMotion();
  const c = getColors(dark);

  // Przeglądarka: tryb ciemny wg ustawień systemu (Tailwind darkMode: 'class').
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  const navTheme = dark ? DarkTheme : DefaultTheme;

  return (
    <SafeAreaProvider>
      <ThemeProvider
        value={{ ...navTheme, colors: { ...navTheme.colors, background: c.canvas, card: c.surface, primary: c.accent, text: c.ink } }}
      >
        <StoreProvider>
          <StatusBar style={dark ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: c.canvas },
              animation: reduceMotion ? 'none' : 'slide_from_right',
            }}
          >
            <Stack.Screen name="index" options={{ animation: 'none' }} />
            <Stack.Screen name="install" options={{ animation: reduceMotion ? 'none' : 'fade' }} />
            <Stack.Screen name="welcome" options={{ animation: reduceMotion ? 'none' : 'fade' }} />
            <Stack.Screen name="(tabs)" options={{ animation: reduceMotion ? 'none' : 'fade' }} />
            <Stack.Screen
              name="subject/new"
              options={{ presentation: 'modal', animation: reduceMotion ? 'none' : 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="event/new"
              options={{ presentation: 'modal', animation: reduceMotion ? 'none' : 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="event/[id]/edit"
              options={{ presentation: 'modal', animation: reduceMotion ? 'none' : 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="settings"
              options={{ presentation: 'modal', animation: reduceMotion ? 'none' : 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="badges"
              options={{ presentation: 'modal', animation: reduceMotion ? 'none' : 'slide_from_bottom' }}
            />
          </Stack>
          <KostekReactionToast />
          <BadgeWatcher />
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
