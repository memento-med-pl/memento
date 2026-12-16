import { Redirect } from 'expo-router';

import { useAppSettings } from '@/hooks/useAppSettings';
import { shouldSuggestInstall } from '@/services/install';

/**
 * Bramka startowa:
 * 1) telefon + przeglądarka (nie ikonka) i instrukcja jeszcze niepokazana → instrukcja instalacji,
 * 2) pierwsze uruchomienie → powitanie,
 * 3) potem ekran główny.
 */
export default function Index() {
  const settings = useAppSettings();
  if (!settings) return null;
  if (!settings.installHintSeen && shouldSuggestInstall()) return <Redirect href="/install" />;
  return <Redirect href={settings.onboarded ? '/today' : '/welcome'} />;
}
