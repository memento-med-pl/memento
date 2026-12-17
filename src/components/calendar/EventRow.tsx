import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { formatDateWithWeekday, parseISODate, relativeDay } from '@/lib/dates';
import { EVENT_TYPES, countdown, type CalendarEvent } from '@/lib/events';
import type { Need } from '@/lib/need';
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
        <AppText variant={big ? 'section' : 'label'} weight="number" style={{ color: fg }}>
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

const MONTH_SHORT = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];

/**
 * Kafelek daty: skrót miesiąca (mały) nad dużą liczbą dnia – żeby 24 grudnia i 24 stycznia się różniły.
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
      className={`items-center justify-center ${big ? 'h-[72px] w-[72px] rounded-[22px]' : 'h-[60px] w-[56px] rounded-[18px]'}`}
      style={{ backgroundColor: near ? c.accentStrong : c.field }}
      accessible
      accessibilityLabel={`${formatDateWithWeekday(date)}, ${cd.label}`}
    >
      <AppText
        variant="caption"
        weight="bold"
        className={big ? '' : 'text-[12px] leading-[15px]'}
        style={{ color: near ? 'rgba(255,255,255,0.9)' : c.muted }}
      >
        {MONTH_SHORT[d.getMonth()]}
      </AppText>
      <AppText
        variant="number"
        className={big ? 'text-[30px] leading-[32px]' : 'text-[23px] leading-[26px]'}
        style={{ color: near ? '#FFFFFF' : c.ink }}
      >
        {d.getDate()}
      </AppText>
    </View>
  );
}

/**
 * Wiersz wpisu: kafelek daty (turkusowy dla najbliższych, szary dla dalszych),
 * tytuł, pod nim odliczanie · godzina · przedmiot, a po prawej rodzaj wpisu jako etykieta.
 */
export function EventRow({
  event,
  subjectName,
  onPress,
  showDate = false,
  need = null,
}: {
  event: CalendarEvent;
  subjectName?: string | null;
  onPress: () => void;
  showDate?: boolean;
  /** „Ile potrzebuję z tego sprawdzianu” – pod opisem (tylko przy połączonej pozycji bez wyniku). */
  need?: Need | null;
}) {
  const c = useColors();
  const t = EVENT_TYPES[event.type];
  const cd = countdown(event.date);
  const meta = [showDate ? cd.label : null, event.time, subjectName].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${[showDate ? relativeDay(event.date) : null, event.time, t.label, subjectName]
        .filter(Boolean)
        .join(' · ')}, ${cd.label}${need ? `. ${need.text}` : ''}`}
      className="flex-row items-center gap-3 rounded-item bg-surface p-3 active:opacity-80 dark:bg-surface-dark"
    >
      <DateTile date={event.date} />
      <View className="flex-1 gap-0.5">
        <AppText variant="label" weight="bold" numberOfLines={2}>
          {event.title}
        </AppText>
        {meta ? (
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {meta}
          </AppText>
        ) : null}
        {need && <NeedLine need={need} />}
      </View>
      {/* rodzaj wpisu: etykieta ze słowem, kolor rodzaju tylko jako mała kropka */}
      <View className="max-w-[118px] flex-row items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1.5 dark:bg-canvas-dark">
        <Ionicons name={t.icon as keyof typeof Ionicons.glyphMap} size={14} color={c.muted} />
        <AppText variant="caption" numberOfLines={1} style={{ color: c.ink }}>
          {t.label}
        </AppText>
      </View>
    </Pressable>
  );
}

/** Linijka „Na zaliczenie potrzebujesz min. 12/20 pkt” – turkus; „już masz” – zielony; „nie da się” – czerwony. */
export function NeedLine({ need, large = false }: { need: Need; large?: boolean }) {
  const c = useColors();
  const color = need.kind === 'impossible' ? c.level.danger.fg : need.kind === 'passed' ? c.level.ok.fg : c.accentText;
  const icon = need.kind === 'impossible' ? 'alert-circle-outline' : need.kind === 'passed' ? 'checkmark-circle-outline' : 'flag-outline';
  return (
    <View className="flex-row items-start gap-1">
      <Ionicons name={icon} size={large ? 16 : 13} color={color} style={{ marginTop: large ? 2 : 2 }} />
      <AppText variant={large ? 'label' : 'caption'} weight="bold" className="flex-1" style={{ color }}>
        {need.text}
      </AppText>
    </View>
  );
}
