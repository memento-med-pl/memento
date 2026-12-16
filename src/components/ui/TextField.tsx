import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { useColors } from '@/theme/colors';
import { FONT } from '@/theme/fonts';

import { AppText } from './AppText';

export type TextFieldProps = TextInputProps & {
  label?: string;
  error?: string | null;
  className?: string;
};

export function TextField({ label, error, className = '', style, onFocus, onBlur, ...rest }: TextFieldProps) {
  const c = useColors();
  const [focused, setFocused] = useState(false);
  return (
    <View className={`gap-1.5 ${className}`}>
      {label ? (
        <AppText variant="caption" tone="muted">
          {label}
        </AppText>
      ) : null}
      <TextInput
        placeholderTextColor={c.muted}
        accessibilityLabel={label ?? rest.placeholder}
        className="min-h-[52px] rounded-2xl border-2 bg-surface px-4 text-[16px] text-ink dark:bg-surface-dark dark:text-ink-dark"
        // obramowanie: błąd – czerwony, fokus – turkus, zwykle – szare
        style={[{ fontFamily: FONT.semibold, borderColor: error ? c.level.danger.bar : focused ? c.accent : c.field, outlineStyle: 'none' } as object, style]}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        {...rest}
      />
      {error ? (
        <AppText variant="caption" style={{ color: c.level.danger.fg }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
