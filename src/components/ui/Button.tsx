import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { useColors } from '@/theme/colors';

import { AppText } from './AppText';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  /** compact = niższy przycisk (min. 44 pt), np. na karcie */
  size?: 'large' | 'compact';
  className?: string;
  accessibilityHint?: string;
  /** Gdy etykieta na ekranie jest skrótowa (np. „+ nieobecność”). */
  accessibilityLabel?: string;
};

const BOX: Record<Variant, string> = {
  primary: 'bg-accent active:bg-accent-strong',
  secondary: 'bg-accent-soft dark:bg-accent-soft-dark active:opacity-80',
  ghost: 'bg-transparent active:bg-line dark:active:bg-line-dark',
  danger: 'bg-danger-soft dark:bg-danger-soft-dark active:opacity-80',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  size = 'large',
  className = '',
  accessibilityHint,
  accessibilityLabel,
}: ButtonProps) {
  const c = useColors();
  const fg =
    variant === 'primary' ? c.onAccent : variant === 'danger' ? c.level.danger.fg : variant === 'ghost' ? c.ink : c.accent;
  const height = size === 'large' ? 'min-h-[54px] px-6' : 'min-h-[44px] px-4';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={() => {
        if (variant === 'primary') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      className={`flex-row items-center justify-center rounded-2xl ${height} ${BOX[variant]} ${
        disabled ? 'opacity-40' : ''
      } ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View className="flex-row items-center gap-2">
          {icon && <Ionicons name={icon} size={size === 'large' ? 22 : 19} color={fg} />}
          <AppText variant={size === 'large' ? 'heading' : 'label'} weight="bold" style={{ color: fg }}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  tone = 'default',
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  /** Etykieta dla czytnika ekranu. */
  label: string;
  tone?: 'default' | 'danger' | 'muted';
}) {
  const c = useColors();
  const color = tone === 'danger' ? c.level.danger.fg : tone === 'muted' ? c.muted : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      className="h-11 w-11 items-center justify-center rounded-full active:bg-line dark:active:bg-line-dark"
    >
      <Ionicons name={icon} size={23} color={color} />
    </Pressable>
  );
}
