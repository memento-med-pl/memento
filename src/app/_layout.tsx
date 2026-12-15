import '../../global.css';

import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DATABASE_NAME, migrate } from '@/db/schema';
import { getColors } from '@/theme/colors';
import { FONT_ASSETS } from '@/theme/fonts';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);
  const dark = useColorScheme() === 'dark';
  const reduceMotion = useReducedMotion();
  const c = getColors(dark);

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
        <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate}>
          <StatusBar style={dark ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: c.canvas },
              animation: reduceMotion ? 'none' : 'slide_from_right',
            }}
          >
            <Stack.Screen name="index" options={{ animation: 'none' }} />
            <Stack.Screen name="welcome" options={{ animation: reduceMotion ? 'none' : 'fade' }} />
            <Stack.Screen name="home" options={{ animation: reduceMotion ? 'none' : 'fade' }} />
            <Stack.Screen
              name="subject/new"
              options={{ presentation: 'modal', animation: reduceMotion ? 'none' : 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="settings"
              options={{ presentation: 'modal', animation: reduceMotion ? 'none' : 'slide_from_bottom' }}
            />
          </Stack>
        </SQLiteProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
