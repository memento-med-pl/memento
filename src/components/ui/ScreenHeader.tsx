import { router } from 'expo-router';
import { View } from 'react-native';

import { AppText } from './AppText';
import { IconButton } from './Button';

export function ScreenHeader({
  title,
  onBack,
  backIcon = 'chevron-back',
  right,
}: {
  title?: string;
  onBack?: () => void;
  backIcon?: 'chevron-back' | 'close';
  right?: React.ReactNode;
}) {
  return (
    <View className="min-h-[56px] flex-row items-center gap-1 px-2">
      <IconButton
        icon={backIcon}
        label={backIcon === 'close' ? 'Zamknij' : 'Wstecz'}
        onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/today')))}
      />
      <AppText variant="heading" numberOfLines={1} className="flex-1" accessibilityRole="header">
        {title ?? ''}
      </AppText>
      {right}
    </View>
  );
}
