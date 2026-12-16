import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { formatNumber } from '@/lib/calc';
import { useColors } from '@/theme/colors';

import { AppText } from './AppText';

export type StepperProps = {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** np. „%” albo „pkt” */
  suffix?: string;
  /** Etykieta dla czytnika ekranu, np. „Limit nieobecności”. */
  label: string;
  size?: 'large' | 'compact';
};

export function Stepper({ value, onChange, min = 0, max = 999, step = 1, suffix, label, size = 'large' }: StepperProps) {
  const c = useColors();
  const set = (v: number) => {
    const next = Math.max(min, Math.min(max, Math.round(v * 100) / 100));
    if (next !== value) {
      Haptics.selectionAsync().catch(() => {});
      onChange(next);
    }
  };
  const btn = size === 'large' ? 'h-14 w-14' : 'h-11 w-11';
  const text = size === 'large' ? 'display' : 'heading';

  return (
    <View
      className="flex-row items-center justify-between gap-3"
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: `${formatNumber(value)}${suffix ? ` ${suffix}` : ''}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? step : -step))}
    >
      <Pressable
        accessibilityLabel="Mniej"
        onPress={() => set(value - step)}
        disabled={value <= min}
        className={`${btn} items-center justify-center rounded-full bg-accent-soft active:opacity-70 dark:bg-accent-soft-dark ${
          value <= min ? 'opacity-40' : ''
        }`}
      >
        <Ionicons name="remove" size={26} color={c.accentText} />
      </Pressable>
      <AppText variant={text} weight="number" className="min-w-[72px] text-center">
        {formatNumber(value)}
        {suffix ? <AppText variant="heading" tone="muted">{` ${suffix}`}</AppText> : null}
      </AppText>
      <Pressable
        accessibilityLabel="Więcej"
        onPress={() => set(value + step)}
        disabled={value >= max}
        className={`${btn} items-center justify-center rounded-full bg-accent-soft active:opacity-70 dark:bg-accent-soft-dark ${
          value >= max ? 'opacity-40' : ''
        }`}
      >
        <Ionicons name="add" size={26} color={c.accentText} />
      </Pressable>
    </View>
  );
}
