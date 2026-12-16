import { View, type ViewProps } from 'react-native';

/** Biała karta bez obramowania, duże zaokrąglenie, wnętrze 18 px. */
export function Card({ className = '', ...rest }: ViewProps & { className?: string }) {
  return <View className={`rounded-card bg-surface p-[18px] dark:bg-surface-dark ${className}`} {...rest} />;
}
