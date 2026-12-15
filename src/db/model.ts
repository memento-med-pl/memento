// Cały stan aplikacji w jednym obiekcie JSON – łatwy zapis, kopia zapasowa i przywracanie.

import type { CalendarEvent } from '@/lib/events';
import type { Absence, Assessment, Subject } from '@/lib/types';

export const SCHEMA_VERSION = 1;

export type AppSettings = {
  userName: string;
  onboarded: boolean;
  /** ISO – kiedy ostatnio zapisano kopię. */
  lastBackupAt: string | null;
  /** ISO – do kiedy nie przypominać o kopii („Przypomnij za tydzień”). */
  backupSnoozedUntil: string | null;
  /** Czy pokazano już instrukcję „Dodaj do ekranu początkowego”. */
  installHintSeen: boolean;
};

export type AppData = {
  schemaVersion: number;
  nextId: number;
  settings: AppSettings;
  subjects: Subject[];
  absences: Absence[];
  assessments: Assessment[];
  events: CalendarEvent[];
};

export function emptyData(): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    nextId: 1,
    settings: {
      userName: '',
      onboarded: false,
      lastBackupAt: null,
      backupSnoozedUntil: null,
      installHintSeen: false,
    },
    subjects: [],
    absences: [],
    assessments: [],
    events: [],
  };
}
