import { Pressable } from 'react-native';

import { AppText } from './AppText';

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      className={`min-h-[44px] justify-center rounded-full border px-4 ${
        selected
          ? 'border-accent bg-accent'
          : 'border-line bg-surface active:bg-accent-soft dark:border-line-dark dark:bg-surface-dark dark:active:bg-accent-soft-dark'
      }`}
    >
      <AppText variant="label" tone={selected ? 'inverse' : 'default'}>
        {label}
      </AppText>
    </Pressable>
  );
}
