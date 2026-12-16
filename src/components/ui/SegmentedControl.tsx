import { Pressable, View } from 'react-native';

import { useColors } from '@/theme/colors';

import { AppText } from './AppText';

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  onDark = false,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  /** Na ciemnym panelu Kostka: tło kafelka Kostka, niewybrane opcje jasne. */
  onDark?: boolean;
}) {
  const c = useColors();
  return (
    <View
      accessibilityRole="tablist"
      className={`flex-row rounded-full p-1 ${onDark ? '' : 'bg-field dark:bg-field-dark'}`}
      style={onDark ? { backgroundColor: c.kostek.tile } : undefined}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            aria-selected={active}
            onPress={() => onChange(o.value)}
            className={`min-h-[44px] flex-1 items-center justify-center rounded-full px-1 ${
              active ? (onDark ? 'bg-white' : 'bg-surface dark:bg-surface-dark') : ''
            }`}
          >
            <AppText
              variant="label"
              weight={active ? 'bold' : 'semibold'}
              tone={active ? 'default' : 'muted'}
              numberOfLines={1}
              // przy 3+ opcjach odrobinę mniejszy napis, żeby „Nieobecności” mieściło się na wąskim ekranie
              className={options.length >= 3 ? 'text-[14px]' : ''}
              style={onDark ? { color: active ? '#0F1720' : '#D6E9E6' } : undefined}
            >
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
