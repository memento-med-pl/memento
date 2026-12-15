import { useState } from 'react';

import { confirmAsync, notify } from '@/components/ui/confirm';
import { createBackup, markBackupDone, readBackup, restoreBackup } from '@/db/backup';
import { formatDateLong, toISODate } from '@/lib/dates';
import { countPl } from '@/lib/plural';
import { BACKUP_FILES_SUPPORTED, pickBackupFile, saveBackupFile } from '@/services/backupFile';

/** Akcje „Zapisz kopię” / „Wczytaj kopię” – wspólne dla ustawień i przypomnienia Kostka. */
export function useBackup() {
  const [busy, setBusy] = useState<'save' | 'load' | null>(null);

  async function save(): Promise<boolean> {
    setBusy('save');
    try {
      const { json, fileName } = createBackup();
      const result = await saveBackupFile(json, fileName);
      if (result === 'cancelled') return false;
      await markBackupDone();
      return true;
    } catch (e) {
      notify('Nie udało się zapisać kopii', String((e as Error)?.message ?? e));
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function load(): Promise<boolean> {
    setBusy('load');
    try {
      const text = await pickBackupFile();
      if (text === null) return false;
      const r = readBackup(text);
      if (!r.ok) {
        notify('Nie da się wczytać kopii', r.error);
        return false;
      }
      const when = r.summary.exportedAt ? formatDateLong(toISODate(new Date(r.summary.exportedAt))) : 'nieznanej daty';
      const ok = await confirmAsync(
        `Wczytać kopię z ${when}?`,
        `W kopii: ${countPl(r.summary.subjects, 'przedmiot', 'przedmioty', 'przedmiotów')}, ${countPl(
          r.summary.events,
          'wpis',
          'wpisy',
          'wpisów',
        )} w kalendarzu.\n\nObecne dane w aplikacji zostaną zastąpione danymi z kopii.`,
        'Wczytaj i nadpisz',
      );
      if (!ok) return false;
      await restoreBackup(r.backup.data);
      notify('Gotowe!', 'Dane z kopii są z powrotem na miejscu.');
      return true;
    } finally {
      setBusy(null);
    }
  }

  return { supported: BACKUP_FILES_SUPPORTED, busy, save, load };
}
