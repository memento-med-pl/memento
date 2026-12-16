import { Pressable, View } from 'react-native';

import { AppText } from './AppText';

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-full bg-field p-1 dark:bg-field-dark">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            className={`min-h-[44px] flex-1 items-center justify-center rounded-full ${
              active ? 'bg-surface dark:bg-surface-dark' : ''
            }`}
          >
            <AppText variant="label" weight={active ? 'bold' : 'semibold'} tone={active ? 'default' : 'muted'}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
