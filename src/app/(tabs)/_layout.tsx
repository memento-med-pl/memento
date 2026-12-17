import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Tabs } from "expo-router/js-tabs";
import { Pressable, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddSheet } from "@/components/AddSheet";
import { TAB_BAR_GAP, TAB_BAR_HEIGHT } from "@/components/ui/Screen";
import { useColors } from "@/theme/colors";
import { FONT } from "@/theme/fonts";

// Wysokość pływającego paska + odstęp od dołu (ekrany zakładek zostawiają miejsce: TAB_BAR_SPACE w Screen.tsx).

export default function TabsLayout() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const narrow = useWindowDimensions().width < 380;
  // „+” otwiera małe menu od dołu (nie cały ekran)
  const [adding, setAdding] = useState(false);
  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: c.nav.active,
          tabBarInactiveTintColor: c.nav.inactive,
          // ciemny pasek „pływający” nad treścią
          tabBarStyle: {
            position: "absolute",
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
            shadowColor: "#000",
            shadowOpacity: 0.18,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 8 },
            elevation: 10,
          },
          // bez bocznych odstępów – na wąskich telefonach (np. iPhone SE) napisy mieszczą się w całości
          tabBarItemStyle: { borderRadius: 20, paddingHorizontal: 0 },
          tabBarLabelStyle: {
            fontFamily: FONT.semibold,
            fontSize: narrow ? 10 : 11,
            lineHeight: 14,
            marginHorizontal: 0,
          },
          sceneStyle: { backgroundColor: c.canvas },
        }}
      >
        <Tabs.Screen
          name="today"
          options={{
            title: "Dziś",
            tabBarIcon: ({ color }) => (
              <Ionicons
                name="sunny-outline"
                size={22}
                color={color as string}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="home"
          options={{
            title: "Przedmioty",
            tabBarIcon: ({ color }) => (
              <Ionicons name="book-outline" size={22} color={color as string} />
            ),
          }}
        />
        <Tabs.Screen
          name="add"
          options={{
            title: "Dodaj",
            tabBarLabel: () => null,
            tabBarAccessibilityLabel: "Dodaj",
            // turkusowy kwadrat 54 px z zaokrągleniem 20
            tabBarButton: ({ onPress, accessibilityLabel }) => (
              <View
                style={{
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Pressable
                  onPress={onPress}
                  accessibilityRole="button"
                  accessibilityLabel={accessibilityLabel ?? "Dodaj"}
                  style={({ pressed }) => ({
                    width: 54,
                    height: 54,
                    borderRadius: 20,
                    backgroundColor: c.accent,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <Ionicons name="add" size={30} color="#FFFFFF" />
                </Pressable>
              </View>
            ),
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              setAdding(true);
            },
          }}
        />
        <Tabs.Screen
          name="calendar"
          options={{
            title: "Kalendarz",
            tabBarIcon: ({ color }) => (
              <Ionicons
                name="calendar-outline"
                size={22}
                color={color as string}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: "Ustawienia",
            tabBarIcon: ({ color }) => (
              <Ionicons
                name="options-outline"
                size={22}
                color={color as string}
              />
            ),
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              router.push("/settings");
            },
          }}
        />
      </Tabs>
      <AddSheet visible={adding} onClose={() => setAdding(false)} />
    </>
  );
}
