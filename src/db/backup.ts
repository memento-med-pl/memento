import { backupFileName, makeBackup, parseBackup, type ParseResult } from '@/lib/backup';

import type { AppData } from './model';
import { getData, mutate, replaceData } from './store';

/** Tekst pliku kopii + nazwa pliku. */
export function createBackup(now: Date = new Date()): { json: string; fileName: string } {
  return { json: JSON.stringify(makeBackup(getData(), now), null, 1), fileName: backupFileName(now) };
}

export async function markBackupDone(now: Date = new Date()): Promise<void> {
  await mutate((d) => {
    d.settings.lastBackupAt = now.toISOString();
    d.settings.backupSnoozedUntil = null;
  });
}

export function readBackup(text: string): ParseResult<AppData> {
  return parseBackup<AppData>(text);
}

/** Przywraca dane z kopii (nadpisuje wszystko). */
export async function restoreBackup(data: AppData): Promise<void> {
  await replaceData({
    ...data,
    settings: { ...data.settings, onboarded: true, installHintSeen: true },
  });
}

export async function snoozeBackupReminder(until: string): Promise<void> {
  await mutate((d) => {
    d.settings.backupSnoozedUntil = until;
  });
}
