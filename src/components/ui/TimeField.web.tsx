// Wersja przeglądarkowa: natywne pole <input type="time">.

import { useColors } from '@/theme/colors';
import { FONT } from '@/theme/fonts';

export function TimeField({ value, onChange }: { value: string; onChange: (hhmm: string) => void }) {
  const c = useColors();
  return (
    <input
      type="time"
      step={300}
      value={value}
      aria-label="Godzina"
      onChange={(e) => e.target.value && onChange(e.target.value)}
      style={{
        alignSelf: 'flex-start',
        minHeight: 44,
        padding: '6px 14px',
        borderRadius: 12,
        border: 'none',
        fontSize: 18,
        fontFamily: FONT.bold,
        color: c.accent,
        backgroundColor: c.accentSoft,
        colorScheme: c.dark ? 'dark' : 'light',
      }}
    />
  );
}
