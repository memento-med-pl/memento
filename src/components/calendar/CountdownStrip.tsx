import { Pressable, ScrollView, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { relativeDay } from '@/lib/dates';
import { EVENT_TYPES, countdown, type CalendarEvent } from '@/lib/events';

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
  if (events.length === 0) return null;
  return (
    <View className="gap-2">
      <AppText variant="heading">Odliczanie</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}
        style={{ marginHorizontal: -20 }}>
        {events.map((e) => {
          const t = EVENT_TYPES[e.type];
          const cd = countdown(e.date);
          const sub = subjectName(e.subjectId);
          return (
            <Pressable
              key={e.id}
              onPress={() => onPress(e)}
              accessibilityRole="button"
              accessibilityLabel={`${e.title}, ${cd.label}`}
              className="w-[150px] gap-1 rounded-card border p-3 active:opacity-80"
              style={{ borderColor: t.color + '55', backgroundColor: t.color + '14' }}
            >
              <View className="flex-row items-end gap-1">
                <AppText variant="display" weight="extrabold" style={{ color: t.color }}>
                  {cd.days === 0 ? 'dziś' : cd.days}
                </AppText>
                {cd.days !== 0 && (
                  <AppText variant="label" weight="bold" style={{ color: t.color, marginBottom: 4 }}>
                    {cd.unit}
                  </AppText>
                )}
              </View>
              <AppText variant="label" weight="bold" numberOfLines={2}>
                {e.title}
              </AppText>
              <AppText variant="caption" tone="muted" numberOfLines={1}>
                {[relativeDay(e.date), sub].filter(Boolean).join(' · ')}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
