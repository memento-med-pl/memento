import { Text, type TextProps } from 'react-native';

import { FONT, type FontWeightName } from '@/theme/fonts';

type Variant = 'display' | 'title' | 'section' | 'heading' | 'number' | 'body' | 'label' | 'caption';

// Space Grotesk: tytuły, nagłówki, duże liczby. Inter: cała reszta.
const VARIANT: Record<Variant, { className: string; weight: FontWeightName; spacing?: number }> = {
  display: { className: 'text-[34px] leading-[40px]', weight: 'display', spacing: -0.5 },
  /** tytuł ekranu */
  title: { className: 'text-[34px] leading-[40px]', weight: 'display', spacing: -0.5 },
  /** nagłówek sekcji */
  section: { className: 'text-[22px] leading-[28px]', weight: 'displaySemi', spacing: -0.2 },
  /** tytuł karty */
  heading: { className: 'text-[18px] leading-[24px]', weight: 'displaySemi' },
  /** kluczowa liczba (punkty, nieobecności) */
  number: { className: 'text-[40px] leading-[46px]', weight: 'number', spacing: -0.5 },
  body: { className: 'text-[16px] leading-[23px]', weight: 'regular' },
  label: { className: 'text-[15px] leading-[21px]', weight: 'semibold' },
  /** etykieta nad wartością, podpis */
  caption: { className: 'text-[13px] leading-[18px]', weight: 'semibold' },
};

export type AppTextProps = TextProps & {
  variant?: Variant;
  weight?: FontWeightName;
  /** muted = szary tekst pomocniczy */
  tone?: 'default' | 'muted' | 'accent' | 'inverse';
  className?: string;
};

const TONE = {
  default: 'text-ink dark:text-ink-dark',
  muted: 'text-muted dark:text-muted-dark',
  accent: 'text-accent-ink dark:text-accent-ink-dark',
  inverse: 'text-white',
};

export function AppText({ variant = 'body', weight, tone = 'default', className = '', style, ...rest }: AppTextProps) {
  const v = VARIANT[variant];
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      className={`${v.className} ${TONE[tone]} ${className}`}
      style={[{ fontFamily: FONT[weight ?? v.weight], letterSpacing: v.spacing }, style]}
      {...rest}
    />
  );
}
