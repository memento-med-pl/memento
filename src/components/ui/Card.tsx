import { View, type ViewProps } from 'react-native';

export function Card({ className = '', ...rest }: ViewProps & { className?: string }) {
  return (
    <View
      className={`rounded-card border border-line bg-surface p-4 dark:border-line-dark dark:bg-surface-dark ${className}`}
      {...rest}
    />
  );
}
