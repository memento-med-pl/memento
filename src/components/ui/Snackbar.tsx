import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { enterUp, fadeOut } from '@/theme/motion';

import { AppText } from './AppText';

type SnackState = { id: number; text: string; actionLabel?: string; onAction?: () => void } | null;

/** Hook + komponent: `const snack = useSnackbar(); snack.show('Dodano', 'Cofnij', undo)`. */
export function useSnackbar(durationMs = 5000) {
  const [state, setState] = useState<SnackState>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setState(null);
  }, []);

  const show = useCallback(
    (text: string, actionLabel?: string, onAction?: () => void) => {
      if (timer.current) clearTimeout(timer.current);
      setState({ id: Date.now(), text, actionLabel, onAction });
      AccessibilityInfo.announceForAccessibility(actionLabel ? `${text}. Możesz ${actionLabel.toLowerCase()}.` : text);
      timer.current = setTimeout(() => setState(null), durationMs);
    },
    [durationMs],
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return { state, show, hide };
}

export function Snackbar({ snack }: { snack: ReturnType<typeof useSnackbar> }) {
  const insets = useSafeAreaInsets();
  const s = snack.state;
  if (!s) return null;
  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0 px-4" style={{ paddingBottom: insets.bottom + 12 }}>
      <Animated.View
        key={s.id}
        entering={enterUp()}
        exiting={fadeOut}
        className="flex-row items-center gap-3 rounded-2xl bg-ink py-2 pl-4 pr-2 dark:bg-surface-dark"
      >
        <AppText variant="label" className="flex-1" style={{ color: '#FFFFFF' }}>
          {s.text}
        </AppText>
        {s.actionLabel && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              s.onAction?.();
              snack.hide();
            }}
            className="min-h-[44px] justify-center rounded-xl px-4 active:bg-white/10"
          >
            <AppText variant="label" weight="extrabold" style={{ color: '#C9C1FF' }}>
              {s.actionLabel}
            </AppText>
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
}
