// Kostek „wyskakuje” na górze ekranu z krótką reakcją (np. po wpisaniu oceny)
// i znika po kilku sekundach. Dotknięcie – zamyka od razu.

import { Pressable, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { hideReaction, useKostekReaction } from '@/services/kostekReaction';

import { Kostek } from './Kostek';

const enter = FadeInUp.springify().damping(14).reduceMotion(ReduceMotion.System);
const exit = FadeOutUp.duration(200).reduceMotion(ReduceMotion.System);

export function KostekReactionToast() {
  const r = useKostekReaction();
  const insets = useSafeAreaInsets();
  if (!r) return null;
  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 top-0 px-3" style={{ paddingTop: insets.top + 8, zIndex: 50 }}>
      <Animated.View key={r.id} entering={enter} exiting={exit}>
        <Pressable
          onPress={hideReaction}
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          accessibilityHint="Dotknij, żeby zamknąć"
          className="flex-row items-center gap-2 rounded-3xl border border-line bg-surface py-2 pl-2 pr-4 dark:border-line-dark dark:bg-surface-dark"
          style={{ shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}
        >
          <Kostek mood={r.mood} size={64} framing="bust" />
          <AppText variant="body" weight="semibold" className="flex-1">
            {r.text}
          </AppText>
        </Pressable>
      </Animated.View>
    </View>
  );
}
