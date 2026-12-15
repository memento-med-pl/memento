// Przeglądarka: zapis pliku kopii (Udostępnij/Pobierz) i wybór pliku do wczytania.

export const BACKUP_FILES_SUPPORTED = true;

/** Zapisuje plik. Na iPhonie otwiera okno „Udostępnij” (np. „Zachowaj w Plikach”), gdzie indziej pobiera. */
export async function saveBackupFile(json: string, fileName: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([json], fileName, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  const isTouch = navigator.maxTouchPoints > 0;
  if (isTouch && nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: fileName });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
      // inny błąd – spróbuj zwykłego pobrania
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'downloaded';
}

/** Otwiera wybór pliku i zwraca jego treść (null = anulowano). */
export function pickBackupFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      f.text().then(resolve, () => resolve(null));
    };
    // brak zdarzenia „anuluj” w starszych przeglądarkach – wtedy obietnica po prostu nie wróci
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}
