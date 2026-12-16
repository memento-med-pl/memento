import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { IconButton } from '@/components/ui/Button';
import { MONTHS_NOM, WEEKDAYS_MIN, formatDateLong, todayISO } from '@/lib/dates';
import { monthGrid } from '@/lib/events';
import { useColors } from '@/theme/colors';
import { FONT } from '@/theme/fonts';

export type MonthValue = { year: number; month: number };

export function shiftMonth({ year, month }: MonthValue, delta: number): MonthValue {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

/** Widok miesiąca od poniedziałku. `dots` – kolory wpisów w danym dniu. */
export function MonthCalendar({
  value,
  onChangeMonth,
  selected,
  onSelect,
  dots = {},
}: {
  value: MonthValue;
  onChangeMonth: (v: MonthValue) => void;
  selected: string | null;
  onSelect: (iso: string) => void;
  dots?: Record<string, string[]>;
}) {
  const c = useColors();
  const today = todayISO();
  const weeks = monthGrid(value.year, value.month);
  const title = `${MONTHS_NOM[value.month]} ${value.year}`;

  return (
    <View className="gap-2">
      <View className="flex-row items-center">
        <IconButton icon="chevron-back" label="Poprzedni miesiąc" onPress={() => onChangeMonth(shiftMonth(value, -1))} />
        <AppText variant="section" className="flex-1 text-center capitalize" accessibilityLiveRegion="polite">
          {title}
        </AppText>
        <IconButton icon="chevron-forward" label="Następny miesiąc" onPress={() => onChangeMonth(shiftMonth(value, 1))} />
      </View>
      <View className="flex-row">
        {WEEKDAYS_MIN.map((d) => (
          <AppText key={d} variant="caption" tone="muted" className="flex-1 text-center">
            {d}
          </AppText>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <View key={wi} className="flex-row">
          {week.map((iso, di) => {
            if (!iso) return <View key={di} className="flex-1" style={{ height: 52 }} />;
            const isSel = iso === selected;
            const isToday = iso === today;
            const dayDots = dots[iso] ?? [];
            return (
              <Pressable
                key={iso}
                onPress={() => onSelect(iso)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSel }}
                aria-selected={isSel}
                accessibilityLabel={`${formatDateLong(iso)}${isToday ? ', dziś' : ''}${
                  dayDots.length ? `, wpisy: ${dayDots.length}` : ''
                }`}
                className="flex-1 items-center justify-center"
                style={{ height: 52 }}
              >
                <View
                  className="h-10 w-10 items-center justify-center rounded-full"
                  style={{
                    // zaznaczony dzień: ciemny turkus (biały drobny tekst), dziś: turkusowa obwódka
                    backgroundColor: isSel ? c.accentStrong : 'transparent',
                    borderWidth: isToday && !isSel ? 2 : 0,
                    borderColor: c.accent,
                  }}
                >
                  <AppText
                    variant="label"
                    style={{ fontFamily: isSel || isToday ? FONT.number : FONT.semibold, color: isSel ? '#fff' : c.ink }}
                  >
                    {Number(iso.slice(8))}
                  </AppText>
                </View>
                <View className="h-1.5 flex-row gap-0.5">
                  {dayDots.slice(0, 3).map((color, i) => (
                    <View key={i} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
