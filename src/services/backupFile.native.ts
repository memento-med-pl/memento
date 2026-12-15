// Telefon (Expo Go): kopie zapasowe są dostępne w wersji webowej.

export const BACKUP_FILES_SUPPORTED = false;

export async function saveBackupFile(): Promise<'cancelled'> {
  return 'cancelled';
}

export async function pickBackupFile(): Promise<string | null> {
  return null;
}
