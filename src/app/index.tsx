import { Redirect } from 'expo-router';

import { useAppSettings } from '@/hooks/useAppSettings';

/** Bramka startowa: powitanie przy pierwszym uruchomieniu, potem ekran główny. */
export default function Index() {
  const settings = useAppSettings();
  if (!settings) return null;
  return <Redirect href={settings.onboarded ? '/home' : '/welcome'} />;
}
