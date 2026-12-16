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
      aria-pressed={!!selected}
      onPress={onPress}
      className={`min-h-[44px] justify-center rounded-full border-2 px-4 ${
        selected
          ? 'border-accent-strong bg-accent-strong'
          : 'border-field bg-surface active:bg-accent-soft dark:border-field-dark dark:bg-surface-dark dark:active:bg-accent-soft-dark'
      }`}
    >
      <AppText variant="label" tone={selected ? 'inverse' : 'default'}>
        {label}
      </AppText>
    </Pressable>
  );
}
