// Przeglądarka: czy apka jest otwarta z ikonki (tryb „standalone”) i na jakim urządzeniu.

export type InstallPlatform = 'ios' | 'android' | 'desktop';

export function installPlatform(): InstallPlatform {
  const ua = navigator.userAgent;
  const iPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || iPadOS) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'desktop';
}

/** true = otwarta z ikonki na ekranie początkowym. */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true;
}

/** Czy pokazać instrukcję „Dodaj do ekranu początkowego”: telefon, ale otwarty w przeglądarce. */
export function shouldSuggestInstall(): boolean {
  return installPlatform() !== 'desktop' && !isStandalone();
}
