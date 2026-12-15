import { View } from 'react-native';

import { LEVEL_LABEL } from '@/lib/messages';
import type { Level } from '@/lib/types';
import { useColors } from '@/theme/colors';

import { AppText } from './AppText';

export function StatusPill({ level, label }: { level: Level; label?: string }) {
  const c = useColors();
  const { fg, bg } = c.level[level];
  return (
    <View className="flex-row items-center gap-1.5 rounded-full px-3 py-1" style={{ backgroundColor: bg }}>
      <View className="h-2 w-2 rounded-full" style={{ backgroundColor: fg }} />
      <AppText variant="caption" weight="bold" style={{ color: fg }}>
        {label ?? LEVEL_LABEL[level]}
      </AppText>
    </View>
  );
}
