// Kostek „wyskakuje” na górze ekranu z krótką reakcją (np. po wpisaniu oceny)
// i znika po kilku sekundach. Dotknięcie – zamyka od razu.

import { Pressable, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { hideReaction, useKostekReaction } from '@/services/kostekReaction';
import { useColors } from '@/theme/colors';

import { Kostek } from './Kostek';

const enter = FadeInUp.springify().damping(14).reduceMotion(ReduceMotion.System);
const exit = FadeOutUp.duration(200).reduceMotion(ReduceMotion.System);

export function KostekReactionToast() {
  const r = useKostekReaction();
  const insets = useSafeAreaInsets();
  const c = useColors();
  if (!r) return null;
  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 top-0 px-3" style={{ paddingTop: insets.top + 8, zIndex: 50 }}>
      <Animated.View key={r.id} entering={enter} exiting={exit}>
        <Pressable
          onPress={hideReaction}
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          accessibilityHint="Dotknij, żeby zamknąć"
          className="flex-row items-center gap-3 rounded-card p-3 pr-4"
          style={{
            backgroundColor: c.kostek.panel,
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          }}
        >
          <View className="overflow-hidden rounded-2xl p-1" style={{ backgroundColor: c.kostek.tile }}>
            <Kostek mood={r.mood} size={60} framing="bust" />
          </View>
          <View className="flex-1 gap-0.5">
            <AppText variant="caption" weight="bold" style={{ color: c.kostek.label }}>
              Kostek
            </AppText>
            <AppText variant="body" weight="semibold" style={{ color: '#FFFFFF' }}>
              {r.text}
            </AppText>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}
