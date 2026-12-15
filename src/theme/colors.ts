import { useColorScheme } from 'react-native';

import type { Level } from '@/lib/types';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { palette } = require('./palette.js') as { palette: Palette };

type Palette = Record<string, Record<string, string>>;

export type ThemeColors = {
  dark: boolean;
  accent: string;
  accentSoft: string;
  canvas: string;
  surface: string;
  line: string;
  ink: string;
  muted: string;
  onAccent: string;
  level: Record<Level, { fg: string; bg: string }>;
};

export function getColors(dark: boolean): ThemeColors {
  const pick = (k: string) => (dark ? palette[k].dark : palette[k].DEFAULT);
  const soft = (k: string) => (dark ? palette[k]['soft-dark'] : palette[k].soft);
  return {
    dark,
    accent: palette.accent.DEFAULT,
    accentSoft: soft('accent'),
    canvas: pick('canvas'),
    surface: pick('surface'),
    line: pick('line'),
    ink: pick('ink'),
    muted: pick('muted'),
    onAccent: '#FFFFFF',
    level: {
      ok: { fg: palette.ok.DEFAULT, bg: soft('ok') },
      warning: { fg: palette.warn.DEFAULT, bg: soft('warn') },
      danger: { fg: palette.danger.DEFAULT, bg: soft('danger') },
    },
  };
}

export function useColors(): ThemeColors {
  return getColors(useColorScheme() === 'dark');
}
