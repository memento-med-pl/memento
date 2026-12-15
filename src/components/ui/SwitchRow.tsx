import { Switch, View } from 'react-native';

import { useColors } from '@/theme/colors';

import { AppText } from './AppText';

export function SwitchRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const c = useColors();
  return (
    <View className="min-h-[52px] flex-row items-center gap-3">
      <View className="flex-1">
        <AppText variant="label">{label}</AppText>
        {hint ? (
          <AppText variant="caption" tone="muted">
            {hint}
          </AppText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: c.accent, false: c.line }}
        thumbColor="#FFFFFF"
        // @ts-expect-error – właściwość tylko dla przeglądarki (react-native-web)
        activeThumbColor="#FFFFFF"
        accessibilityLabel={label}
      />
    </View>
  );
}
