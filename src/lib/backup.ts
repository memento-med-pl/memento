// Kopia zapasowa: plik .json z wszystkimi danymi + przypomnienia Kostka.

import { diffDays, formatDateLong, todayISO, toISODate } from './dates';
import { countPl } from './plural';

export const BACKUP_APP = 'memento';
export const BACKUP_FORMAT = 1;
export const BACKUP_INTERVAL_DAYS = 7;

export type BackupFile<T> = {
  app: typeof BACKUP_APP;
  format: number;
  exportedAt: string;
  data: T;
};

export function makeBackup<T>(data: T, now: Date = new Date()): BackupFile<T> {
  return { app: BACKUP_APP, format: BACKUP_FORMAT, exportedAt: now.toISOString(), data };
}

export function backupFileName(now: Date = new Date()): string {
  return `memento-kopia-${toISODate(now)}.json`;
}

export type BackupSummary = { subjects: number; events: number; exportedAt: string };

type DataShape = {
  settings: object;
  subjects: unknown[];
  absences: unknown[];
  assessments: unknown[];
  events: unknown[];
};

export type ParseResult<T> = { ok: true; backup: BackupFile<T>; summary: BackupSummary } | { ok: false; error: string };

/** Sprawdza wczytany plik. Zwraca czytelny błąd po polsku, gdy to nie jest kopia memento. */
export function parseBackup<T extends DataShape>(text: string): ParseResult<T> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'To nie jest plik kopii memento (nie da się go odczytać).' };
  }
  const b = raw as Partial<BackupFile<T>>;
  if (!b || typeof b !== 'object' || b.app !== BACKUP_APP || !b.data) {
    return { ok: false, error: 'To nie jest plik kopii memento.' };
  }
  if (typeof b.format !== 'number' || b.format > BACKUP_FORMAT) {
    return { ok: false, error: 'Ta kopia pochodzi z nowszej wersji memento. Zaktualizuj aplikację.' };
  }
  const d = b.data as Partial<DataShape>;
  const lists = [d.subjects, d.absences, d.assessments, d.events];
  if (typeof d.settings !== 'object' || !lists.every(Array.isArray)) {
    return { ok: false, error: 'Plik kopii jest uszkodzony.' };
  }
  return {
    ok: true,
    backup: b as BackupFile<T>,
    summary: { subjects: d.subjects!.length, events: d.events!.length, exportedAt: b.exportedAt ?? '' },
  };
}

/** Czy Kostek ma przypomnieć o kopii (raz w tygodniu). */
export function shouldRemindBackup(opts: {
  lastBackupAt: string | null;
  snoozedUntil: string | null;
  hasData: boolean;
  now?: Date;
}): boolean {
  const now = opts.now ?? new Date();
  if (!opts.hasData) return false;
  if (opts.snoozedUntil && new Date(opts.snoozedUntil).getTime() > now.getTime()) return false;
  if (!opts.lastBackupAt) return true;
  return diffDays(toISODate(new Date(opts.lastBackupAt)), toISODate(now)) >= BACKUP_INTERVAL_DAYS;
}

/** Data za tydzień (dla „Przypomnij za tydzień”). */
export function snoozeUntil(now: Date = new Date()): string {
  const d = new Date(now);
  d.setDate(d.getDate() + BACKUP_INTERVAL_DAYS);
  return d.toISOString();
}

/** „3 grudnia (12 dni temu)” albo „jeszcze nigdy”. */
export function lastBackupLabel(lastBackupAt: string | null, now: Date = new Date()): string {
  if (!lastBackupAt) return 'jeszcze nigdy';
  const iso = toISODate(new Date(lastBackupAt));
  const days = diffDays(iso, todayISO(now));
  const when = days === 0 ? 'dziś' : days === 1 ? 'wczoraj' : `${countPl(days, 'dzień', 'dni', 'dni')} temu`;
  return `${formatDateLong(iso, now)} (${when})`;
}

/** Co mówi Kostek, przypominając o kopii. */
export function backupReminderText(lastBackupAt: string | null, now: Date = new Date()): string {
  return lastBackupAt
    ? `Ostatnia kopia: ${lastBackupLabel(lastBackupAt, now)}. Zapiszmy nową – zajmie chwilę, a dane będą bezpieczne.`
    : 'Nie masz jeszcze kopii danych. Zapiszmy ją – jeśli przeglądarka coś wyczyści, nic nie zginie.';
}
