// Kostek + dymek z tekstem. Używany na każdym ekranie, który „prowadzi” użytkownika.

import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import type { KostekMood } from '@/lib/messages';
import { fadeIn } from '@/theme/motion';

import { Kostek, type KostekFraming } from './Kostek';

export function KostekSays({
  mood,
  text,
  size = 88,
  layout = 'row',
  framing,
}: {
  mood: KostekMood;
  text: string;
  size?: number;
  /** column = Kostek nad dymkiem (np. ekran powitania) */
  layout?: 'row' | 'column';
  /** Domyślnie: popiersie w wierszu, cała postać w kolumnie. */
  framing?: KostekFraming;
}) {
  const column = layout === 'column';
  return (
    <View className={column ? 'items-center gap-3' : 'flex-row items-end gap-2'}>
      <Kostek mood={mood} size={size} framing={framing ?? (column ? 'full' : 'bust')} />
      <View className={column ? 'w-full' : 'flex-1 pb-5'}>
        {/* ogonek dymka */}
        <View
          className="absolute h-4 w-4 rotate-45 border-line bg-surface dark:border-line-dark dark:bg-surface-dark"
          style={
            column
              ? { top: -7, alignSelf: 'center', borderLeftWidth: 1, borderTopWidth: 1 }
              : { left: -7, bottom: 36, borderLeftWidth: 1, borderBottomWidth: 1 }
          }
        />
        <Animated.View
          key={text}
          entering={fadeIn}
          accessibilityLiveRegion="polite"
          className="rounded-[20px] border border-line bg-surface px-4 py-3 dark:border-line-dark dark:bg-surface-dark"
        >
          <AppText variant="body" weight="semibold" className={column ? 'text-center' : ''}>
            {text}
          </AppText>
        </Animated.View>
      </View>
    </View>
  );
}
