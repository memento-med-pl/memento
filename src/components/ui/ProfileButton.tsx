import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { useAppSettings } from '@/hooks/useAppSettings';
import { useColors } from '@/theme/colors';

import { AppText } from './AppText';

/** Białe kółko z inicjałem w nagłówku – otwiera Ustawienia (dawniej zębatka). */
export function ProfileButton() {
  const c = useColors();
  const settings = useAppSettings();
  const initial = settings?.userName?.trim().charAt(0).toUpperCase() ?? '';
  return (
    <Pressable
      onPress={() => router.push('/settings')}
      accessibilityRole="button"
      accessibilityLabel="Ustawienia"
      className="h-12 w-12 items-center justify-center rounded-full bg-surface active:opacity-80 dark:bg-surface-dark"
    >
      {initial ? (
        <AppText variant="heading" weight="display">
          {initial}
        </AppText>
      ) : (
        <Ionicons name="settings-outline" size={22} color={c.ink} />
      )}
    </Pressable>
  );
}
