import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Tło + bezpieczne marginesy + przewijanie. `footer` przykleja się do dołu (np. przycisk „Dalej”). */
export function Screen({
  children,
  header,
  footer,
  scroll = true,
}: {
  children: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
}) {
  const insets = useSafeAreaInsets();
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
          contentContainerStyle={{ padding: 20, paddingBottom: footer ? 20 : insets.bottom + 32, gap: 16 }}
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
          className="gap-3 border-t border-line bg-canvas px-5 pt-3 dark:border-line-dark dark:bg-canvas-dark"
          style={{ paddingBottom: Math.max(insets.bottom, 12) + 4 }}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
