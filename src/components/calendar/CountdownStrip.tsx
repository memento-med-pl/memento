import { Pressable, ScrollView, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useColors } from '@/theme/colors';
import { relativeDay } from '@/lib/dates';
import { countdown, type CalendarEvent } from '@/lib/events';

/** Poziomy pasek kart „ile dni zostało” na ekranie głównym. */
export function CountdownStrip({
  events,
  subjectName,
  onPress,
}: {
  events: CalendarEvent[];
  subjectName: (id: number | null) => string | null;
  onPress: (e: CalendarEvent) => void;
}) {
  const c = useColors();
  if (events.length === 0) return null;
  return (
    <View className="gap-2">
      <AppText variant="section">Odliczanie</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 18 }}
        style={{ marginHorizontal: -18 }}>
        {events.map((e) => {
          const cd = countdown(e.date);
          // bliskie terminy (do tygodnia) turkusowe, dalsze szare
          const numColor = cd.days <= 7 ? c.accentText : c.muted;
          const sub = subjectName(e.subjectId);
          return (
            <Pressable
              key={e.id}
              onPress={() => onPress(e)}
              accessibilityRole="button"
              accessibilityLabel={`${e.title}, ${cd.label}`}
              className="w-[184px] gap-1 rounded-[24px] bg-surface p-4 active:opacity-80 dark:bg-surface-dark"
            >
              <View className="flex-row items-end gap-1">
                <AppText variant="number" style={{ color: numColor }}>
                  {cd.days === 0 ? 'dziś' : cd.days}
                </AppText>
                {cd.days !== 0 && (
                  <AppText variant="label" weight="bold" tone="muted" style={{ marginBottom: 6 }}>
                    {cd.unit}
                  </AppText>
                )}
              </View>
              <AppText variant="label" weight="bold" numberOfLines={2}>
                {e.title}
              </AppText>
              <AppText variant="caption" tone="muted" numberOfLines={2}>
                {[relativeDay(e.date), sub].filter(Boolean).join(' · ')}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
