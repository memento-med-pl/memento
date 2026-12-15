// Publiczny komponent awatara. Reszta aplikacji używa TYLKO tego pliku:
//   <Kostek mood="happy" />
// Renderer (SVG teraz, Rive w przyszłości) jest wymienny – patrz KostekSvg.tsx.

import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { KostekMood } from '@/lib/messages';

import { KostekSvg } from './KostekSvg';

export type { KostekMood };

export type KostekProps = {
  mood: KostekMood;
  /** Szerokość w punktach. */
  size?: number;
};

const MOOD_LABEL: Record<KostekMood, string> = {
  happy: 'zadowolony',
  worried: 'zmartwiony',
  concerned: 'zaniepokojony',
  celebrating: 'świętujący',
};

export function Kostek({ mood, size = 96 }: KostekProps) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);

  // Małe „podskoczenie” przy zmianie nastroju.
  useEffect(() => {
    if (reduced) return;
    scale.value = withSequence(withTiming(0.92, { duration: 90 }), withSpring(1, { damping: 7 }));
  }, [mood, reduced, scale]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Kostek, ${MOOD_LABEL[mood]}`}>
      <Animated.View style={style}>
        <KostekSvg mood={mood} size={size} />
      </Animated.View>
    </View>
  );
}
