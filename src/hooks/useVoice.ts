import { useAppSettings } from '@/hooks/useAppSettings';
import { daySeed, type Voice } from '@/lib/messages';

/** Jak Kostek mówi do użytkownika: imię, forma (ż/m) i „ziarno” żartów zmieniające się raz na dobę. */
export function useVoice(): Voice {
  const settings = useAppSettings();
  return { name: settings?.userName, form: settings?.addressForm ?? 'f', seed: daySeed() };
}
