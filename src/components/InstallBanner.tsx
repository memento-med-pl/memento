import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { shouldSuggestInstall } from '@/services/install';
import { useColors } from '@/theme/colors';

import { AppText } from './ui/AppText';

/** Mały pasek w przeglądarce na telefonie: „Otwieraj memento z ikonki”. */
export function InstallBanner() {
  const c = useColors();
  if (!shouldSuggestInstall()) return null;
  return (
    <Pressable
      onPress={() => router.push('/install')}
      accessibilityRole="button"
      accessibilityLabel="Dodaj memento do ekranu początkowego. Pokaż jak"
      className="flex-row items-center gap-3 rounded-item bg-accent-soft px-4 py-3.5 active:opacity-80 dark:bg-accent-soft-dark"
    >
      <Ionicons name="phone-portrait-outline" size={22} color={c.accentText} />
      <View className="flex-1">
        <AppText variant="label" weight="bold">
          Dodaj memento do ekranu początkowego
        </AppText>
        <AppText variant="caption" tone="muted">
          Dane są wtedy bezpieczniejsze. Pokaż jak →
        </AppText>
      </View>
    </Pressable>
  );
}
