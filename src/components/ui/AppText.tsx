import { Text, type TextProps } from 'react-native';

import { FONT, type FontWeightName } from '@/theme/fonts';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption';

const VARIANT: Record<Variant, { className: string; weight: FontWeightName }> = {
  display: { className: 'text-[30px] leading-[36px]', weight: 'extrabold' },
  title: { className: 'text-[24px] leading-[30px]', weight: 'extrabold' },
  heading: { className: 'text-[18px] leading-[24px]', weight: 'bold' },
  body: { className: 'text-[17px] leading-[24px]', weight: 'regular' },
  label: { className: 'text-[16px] leading-[22px]', weight: 'semibold' },
  caption: { className: 'text-[14px] leading-[19px]', weight: 'semibold' },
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
  accent: 'text-accent',
  inverse: 'text-white',
};

export function AppText({ variant = 'body', weight, tone = 'default', className = '', style, ...rest }: AppTextProps) {
  const v = VARIANT[variant];
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      className={`${v.className} ${TONE[tone]} ${className}`}
      style={[{ fontFamily: FONT[weight ?? v.weight] }, style]}
      {...rest}
    />
  );
}
