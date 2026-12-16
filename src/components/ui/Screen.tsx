import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Miejsce pod treścią na pływający pasek zakładek (72 px + 18 px odstępu + zapas). */
export const TAB_BAR_HEIGHT = 72;
export const TAB_BAR_GAP = 18;
export const TAB_BAR_SPACE = TAB_BAR_HEIGHT + TAB_BAR_GAP + 20;

/** Tło + bezpieczne marginesy + przewijanie. `footer` przykleja się do dołu (np. przycisk „Dalej”). */
export function Screen({
  children,
  header,
  footer,
  scroll = true,
  tabs = false,
}: {
  children: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
  /** Ekran zakładki – pod treścią zostaje miejsce na pływający pasek. */
  tabs?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const bottom = footer ? 20 : insets.bottom + (tabs ? TAB_BAR_SPACE : 32);
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-canvas dark:bg-canvas-dark"
      style={{ paddingTop: insets.top }}
    >
      {header}
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: bottom, gap: 16 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {children}
        </ScrollView>
      ) : (
        <View className="flex-1">{children}</View>
      )}
      {footer ? (
        <View
          className="gap-3 bg-canvas px-[18px] pt-3 dark:bg-canvas-dark"
          style={{ paddingBottom: Math.max(insets.bottom, 12) + 4 }}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
