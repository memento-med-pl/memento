import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, View } from 'react-native';

import { useColors } from '@/theme/colors';

import { AppText } from './AppText';

const toDate = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
};
const toHHMM = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Wybór godziny: na iOS kompaktowy systemowy wybierak, na Androidzie okno. */
export function TimeField({ value, onChange }: { value: string; onChange: (hhmm: string) => void }) {
  const c = useColors();
  if (Platform.OS === 'ios') {
    return (
      <View className="items-start">
        <DateTimePicker
          value={toDate(value)}
          mode="time"
          display="compact"
          locale="pl-PL"
          minuteInterval={5}
          accentColor={c.accent}
          themeVariant={c.dark ? 'dark' : 'light'}
          onChange={(_, d) => d && onChange(toHHMM(d))}
        />
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Godzina ${value}. Zmień`}
      onPress={() =>
        DateTimePickerAndroid.open({
          value: toDate(value),
          mode: 'time',
          is24Hour: true,
          onChange: (_, d) => d && onChange(toHHMM(d)),
        })
      }
      className="min-h-[44px] justify-center self-start rounded-xl bg-accent-soft px-4 dark:bg-accent-soft-dark"
    >
      <AppText variant="heading" tone="accent">
        {value}
      </AppText>
    </Pressable>
  );
}
