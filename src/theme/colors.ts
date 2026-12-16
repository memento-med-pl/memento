import { useColorScheme } from 'react-native';

import type { Level } from '@/lib/types';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { palette } = require('./palette.js') as { palette: Palette };

type Palette = Record<string, Record<string, string>>;

export type LevelColors = {
  /** Tekst statusu (kontrast min. 4,5:1 na tle `bg`). */
  fg: string;
  /** Tło etykiety / karty statusu. */
  bg: string;
  /** Pasek postępu, kropka. */
  bar: string;
};

export type ThemeColors = {
  dark: boolean;
  /** Turkus marki – ikony, paski, obramowania, duże elementy. */
  accent: string;
  /** Ciemniejszy turkus – tło pod drobnym białym tekstem. */
  accentStrong: string;
  /** Turkusowy tekst i linki. */
  accentText: string;
  accentSoft: string;
  canvas: string;
  surface: string;
  line: string;
  field: string;
  ink: string;
  muted: string;
  onAccent: string;
  level: Record<Level, LevelColors>;
  kostek: { panel: string; tile: string; label: string };
  nav: { bg: string; inactive: string; active: string };
};

export function getColors(dark: boolean): ThemeColors {
  const pick = (k: string) => (dark ? palette[k].dark : palette[k].DEFAULT);
  const soft = (k: string) => (dark ? palette[k]['soft-dark'] : palette[k].soft);
  const level = (k: string): LevelColors => ({ fg: pick(k), bg: soft(k), bar: palette[k].bar });
  return {
    dark,
    accent: palette.accent.DEFAULT,
    accentStrong: palette.accent.strong,
    accentText: dark ? palette.accent['ink-dark'] : palette.accent.ink,
    accentSoft: soft('accent'),
    canvas: pick('canvas'),
    surface: pick('surface'),
    line: pick('line'),
    field: pick('field'),
    ink: pick('ink'),
    muted: pick('muted'),
    onAccent: '#FFFFFF',
    level: { ok: level('ok'), warning: level('warn'), danger: level('danger') },
    kostek: { panel: palette.kostek.DEFAULT, tile: palette.kostek.tile, label: palette.kostek.label },
    nav: { bg: palette.nav.DEFAULT, inactive: palette.nav.inactive, active: palette.nav.active },
  };
}

export function useColors(): ThemeColors {
  return getColors(useColorScheme() === 'dark');
}
