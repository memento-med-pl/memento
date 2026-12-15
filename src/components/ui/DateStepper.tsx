import { View } from 'react-native';

import { addDays, formatDateWithWeekday, relativeDay, todayISO } from '@/lib/dates';

import { AppText } from './AppText';
import { IconButton } from './Button';
import { Chip } from './Chip';

/** Prosty wybór daty: ◀ data ▶ + skróty „Dziś” / „Wczoraj”. */
export function DateStepper({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const today = todayISO();
  const yesterday = addDays(today, -1);
  const rel = relativeDay(value);
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <IconButton icon="chevron-back" label="Dzień wcześniej" onPress={() => onChange(addDays(value, -1))} />
        <View className="flex-1 items-center" accessibilityLiveRegion="polite">
          <AppText variant="heading">{formatDateWithWeekday(value)}</AppText>
          {['dziś', 'wczoraj', 'jutro', 'pojutrze'].includes(rel) && (
            <AppText variant="caption" tone="muted">
              {rel}
            </AppText>
          )}
        </View>
        <IconButton icon="chevron-forward" label="Dzień później" onPress={() => onChange(addDays(value, 1))} />
      </View>
      <View className="flex-row justify-center gap-2">
        <Chip label="Dziś" selected={value === today} onPress={() => onChange(today)} />
        <Chip label="Wczoraj" selected={value === yesterday} onPress={() => onChange(yesterday)} />
      </View>
    </View>
  );
}
