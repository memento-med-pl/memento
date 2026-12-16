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
        minHeight: 52,
        padding: '6px 16px',
        borderRadius: 16,
        border: `2px solid ${c.field}`,
        fontSize: 18,
        fontFamily: FONT.display,
        color: c.ink,
        backgroundColor: c.surface,
        colorScheme: c.dark ? 'dark' : 'light',
      }}
    />
  );
}
