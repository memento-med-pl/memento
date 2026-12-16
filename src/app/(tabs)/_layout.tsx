import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColors } from '@/theme/colors';
import { FONT } from '@/theme/fonts';

// Wysokość pływającego paska + odstęp od dołu (ekrany zakładek zostawiają miejsce: TAB_BAR_SPACE w Screen.tsx).
const TAB_BAR_HEIGHT = 72;
const TAB_BAR_GAP = 18;

export default function TabsLayout() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.nav.active,
        tabBarInactiveTintColor: c.nav.inactive,
        // ciemny pasek „pływający” nad treścią
        tabBarStyle: {
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: Math.max(insets.bottom, 0) + TAB_BAR_GAP,
          height: TAB_BAR_HEIGHT,
          paddingTop: 10,
          paddingBottom: 10,
          borderRadius: 26,
          // w trybie ciemnym cienka obwódka, żeby pasek nie zlewał się z tłem
          borderTopWidth: c.dark ? 1 : 0,
          borderWidth: c.dark ? 1 : 0,
          borderColor: c.line,
          backgroundColor: c.nav.bg,
          shadowColor: '#000',
          shadowOpacity: 0.18,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
          elevation: 10,
        },
        tabBarItemStyle: { borderRadius: 20 },
        tabBarLabelStyle: { fontFamily: FONT.semibold, fontSize: 11, lineHeight: 14 },
        sceneStyle: { backgroundColor: c.canvas },
      }}
    >
      <Tabs.Screen
        name="today"
        options={{
          title: 'Dziś',
          tabBarIcon: ({ color }) => <Ionicons name="sunny-outline" size={22} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="home"
        options={{
          title: 'Przedmioty',
          tabBarIcon: ({ color }) => <Ionicons name="school-outline" size={22} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Kalendarz',
          tabBarIcon: ({ color }) => <Ionicons name="calendar-outline" size={22} color={color as string} />,
        }}
      />
    </Tabs>
  );
}
