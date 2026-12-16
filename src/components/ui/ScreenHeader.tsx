import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useColors } from '@/theme/colors';

import { AppText } from './AppText';

/**
 * Nagłówek ekranu: okrągły przycisk „Wstecz”/„Zamknij” (białe kółko), opcjonalny element po prawej.
 * `large` – tytuł duży (34 px) pod przyciskiem, jak na ekranach przedmiotu.
 */
export function ScreenHeader({
  title,
  onBack,
  backIcon = 'chevron-back',
  right,
  large = false,
}: {
  title?: string;
  onBack?: () => void;
  backIcon?: 'chevron-back' | 'close';
  right?: React.ReactNode;
  large?: boolean;
}) {
  const c = useColors();
  return (
    <View className="gap-3 px-[18px] pt-2">
      <View className="min-h-[56px] flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backIcon === 'close' ? 'Zamknij' : 'Wstecz'}
          onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/today')))}
          hitSlop={4}
          className="h-12 w-12 items-center justify-center rounded-full bg-surface active:opacity-80 dark:bg-surface-dark"
        >
          <Ionicons name={backIcon} size={22} color={c.ink} />
        </Pressable>
        <AppText variant="heading" numberOfLines={1} className="flex-1" accessibilityRole={large ? undefined : 'header'}>
          {large ? '' : (title ?? '')}
        </AppText>
        {right}
      </View>
      {large && title ? (
        <AppText variant="title" accessibilityRole="header" numberOfLines={2}>
          {title}
        </AppText>
      ) : null}
    </View>
  );
}
