import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { formatDateWithWeekday, parseISODate, relativeDay } from '@/lib/dates';
import { EVENT_TYPES, countdown, type CalendarEvent } from '@/lib/events';
import { useColors } from '@/theme/colors';

/**
 * Kafelek odliczania: zaokrąglony kwadrat, duża liczba dni nad podpisem.
 * Najbliższe terminy (do tygodnia) – turkusowe (#0E7A72 pod drobnym białym tekstem), dalsze – szare.
 * `color` (kolor rodzaju wpisu) zostaje w parametrach dla zgodności – rodzaj pokazuje ikona obok.
 */
export function CountdownBadge({ date, size = 'normal' }: { date: string; color?: string; size?: 'normal' | 'large' }) {
  const c = useColors();
  const cd = countdown(date);
  const big = size === 'large';
  const near = cd.days >= 0 && cd.days <= 7;
  const bg = near ? c.accentStrong : c.field;
  const fg = near ? '#FFFFFF' : c.ink;
  const sub = near ? 'rgba(255,255,255,0.85)' : c.muted;
  return (
    <View
      className={`items-center justify-center ${big ? 'h-[84px] w-[84px] rounded-[24px]' : 'h-[56px] w-[56px] rounded-[18px]'}`}
      style={{ backgroundColor: bg }}
      accessible
      accessibilityLabel={cd.label}
    >
      {cd.days === 0 ? (
        <AppText variant={big ? 'section' : 'label'} weight="display" style={{ color: fg }}>
          dziś
        </AppText>
      ) : (
        <>
          <AppText
            variant="number"
            className={big ? 'text-[38px] leading-[42px]' : 'text-[22px] leading-[26px]'}
            style={{ color: fg }}
          >
            {cd.big}
          </AppText>
          <AppText variant="caption" className={big ? '' : 'text-[11px] leading-[14px]'} style={{ color: sub }}>
            {cd.days < 0 ? `${cd.unit} temu` : cd.unit}
          </AppText>
        </>
      )}
    </View>
  );
}

const WEEKDAY_SHORT = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So'];

/**
 * Kafelek daty: dzień tygodnia (mały) nad dużą liczbą dnia.
 * Najbliższe terminy (do tygodnia) turkusowe – #0E7A72, bo drobny biały tekst; dalsze szare.
 */
export function DateTile({ date, size = 'normal' }: { date: string; size?: 'normal' | 'large' }) {
  const c = useColors();
  const cd = countdown(date);
  const d = parseISODate(date);
  const near = cd.days >= 0 && cd.days <= 7;
  const big = size === 'large';
  return (
    <View
      className={`items-center justify-center ${big ? 'h-[72px] w-[72px] rounded-[22px]' : 'h-[56px] w-[56px] rounded-[18px]'}`}
      style={{ backgroundColor: near ? c.accentStrong : c.field }}
      accessible
      accessibilityLabel={`${formatDateWithWeekday(date)}, ${cd.label}`}
    >
      <AppText variant="caption" weight="bold" style={{ color: near ? 'rgba(255,255,255,0.9)' : c.muted }}>
        {WEEKDAY_SHORT[d.getDay()]}
      </AppText>
      <AppText
        variant="number"
        className={big ? 'text-[30px] leading-[32px]' : 'text-[24px] leading-[26px]'}
        style={{ color: near ? '#FFFFFF' : c.ink }}
      >
        {d.getDate()}
      </AppText>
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
      className="flex-row items-center gap-3 rounded-item bg-surface p-3 pl-4 active:opacity-80 dark:bg-surface-dark"
    >
      <View className="h-11 w-11 items-center justify-center rounded-2xl" style={{ backgroundColor: t.color + '1F' }}>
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
