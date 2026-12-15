// Telefon (Expo Go): apka nie działa w przeglądarce – instrukcja instalacji niepotrzebna.

export type InstallPlatform = 'ios' | 'android' | 'desktop';

export function installPlatform(): InstallPlatform {
  return 'desktop';
}

export function isStandalone(): boolean {
  return true;
}

export function shouldSuggestInstall(): boolean {
  return false;
}
