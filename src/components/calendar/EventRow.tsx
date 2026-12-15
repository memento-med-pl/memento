import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { relativeDay } from '@/lib/dates';
import { EVENT_TYPES, countdown, type CalendarEvent } from '@/lib/events';

/** Plakietka odliczania: duża liczba dni + podpis. */
export function CountdownBadge({ date, color, size = 'normal' }: { date: string; color: string; size?: 'normal' | 'large' }) {
  const cd = countdown(date);
  const big = size === 'large';
  return (
    <View
      className={`items-center justify-center rounded-2xl ${big ? 'h-[84px] w-[84px]' : 'h-[54px] w-[54px]'}`}
      style={{ backgroundColor: color + '22' }}
      accessible
      accessibilityLabel={cd.label}
    >
      <AppText variant={big ? 'display' : 'heading'} weight="extrabold" style={{ color }}>
        {cd.days === 0 ? 'dziś' : cd.big}
      </AppText>
      {cd.days !== 0 && (
        <AppText variant="caption" weight="bold" style={{ color }}>
          {cd.days < 0 ? `${cd.unit} temu` : cd.unit}
        </AppText>
      )}
    </View>
  );
}

export function EventRow({
  event,
  subjectName,
  onPress,
  showDate = false,
}: {
  event: CalendarEvent;
  subjectName?: string | null;
  onPress: () => void;
  showDate?: boolean;
}) {
  const t = EVENT_TYPES[event.type];
  const meta = [
    showDate ? relativeDay(event.date) : null,
    event.time,
    t.label,
    subjectName,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${meta}, ${countdown(event.date).label}`}
      className="flex-row items-center gap-3 rounded-card border border-line bg-surface p-3 active:opacity-80 dark:border-line-dark dark:bg-surface-dark"
    >
      <View className="h-11 w-11 items-center justify-center rounded-xl" style={{ backgroundColor: t.color + '22' }}>
        <Ionicons name={t.icon as keyof typeof Ionicons.glyphMap} size={22} color={t.color} />
      </View>
      <View className="flex-1 gap-0.5">
        <AppText variant="label" weight="bold" numberOfLines={2}>
          {event.title}
        </AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {meta}
        </AppText>
      </View>
      <CountdownBadge date={event.date} color={t.color} />
    </Pressable>
  );
}
