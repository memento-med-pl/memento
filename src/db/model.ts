// Cały stan aplikacji w jednym obiekcie JSON – łatwy zapis, kopia zapasowa i przywracanie.

import type { CalendarEvent } from '@/lib/events';
import type { AddressForm } from '@/lib/messages';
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
  /** ISO – kiedy zaczęto używać aplikacji (do odznak „tydzień bez…”). */
  startedAt: string;
  /** Zdobyte odznaki: id → ISO data zdobycia. */
  badges: Record<string, string>;
  /** Dodatek, który nosi Kostek (odblokowany odznaką), albo null. Odznaki są na razie wyłączone. */
  kostekAccessory: string | null;
  /** Kostek: full = z dymkami, icon = sama ikona bez dymków, off = wyłączony. */
  kostekMode: KostekMode;
  /** Forma, w jakiej Kostek się zwraca: f – żeńska, m – męska. */
  addressForm: AddressForm;
  /** Czy Kostek już świętował „wszystko zaliczone” (potem jest po prostu spokojny). */
  allPassedCelebrated: boolean;
};

export type KostekMode = 'full' | 'icon' | 'off';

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
      startedAt: new Date().toISOString(),
      badges: {},
      kostekAccessory: null,
      kostekMode: 'full',
      addressForm: 'f',
      allPassedCelebrated: false,
    },
    subjects: [],
    absences: [],
    assessments: [],
    events: [],
  };
}
