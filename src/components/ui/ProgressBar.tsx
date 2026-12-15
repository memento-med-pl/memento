import { View } from 'react-native';

import { useColors } from '@/theme/colors';

export type ProgressBarProps = {
  /** 0–1 (większe wartości są przycinane). */
  value: number;
  color?: string;
  /** Pionowa kreska, np. próg zaliczenia (0–1). */
  marker?: number;
  height?: number;
  accessibilityLabel?: string;
};

export function ProgressBar({ value, color, marker, height = 10, accessibilityLabel }: ProgressBarProps) {
  const c = useColors();
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View
      accessible={!!accessibilityLabel}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={{ height, borderRadius: height, backgroundColor: c.line }}
      className="w-full overflow-visible"
    >
      <View style={{ width: `${pct}%`, height, borderRadius: height, backgroundColor: color ?? c.accent }} />
      {marker !== undefined && marker > 0 && marker <= 1 && (
        <View
          style={{
            position: 'absolute',
            left: `${marker * 100}%`,
            top: -3,
            width: 3,
            marginLeft: -1.5,
            height: height + 6,
            borderRadius: 2,
            backgroundColor: c.ink,
            opacity: 0.55,
          }}
        />
      )}
    </View>
  );
}
