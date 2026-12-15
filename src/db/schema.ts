// Schemat bazy i migracje. Wersja schematu trzymana w PRAGMA user_version.
// Nowa wersja = nowy element w MIGRATIONS (nigdy nie zmieniamy starych).

import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'memento.db';

const MIGRATIONS: string[] = [
  // 1 – etap 1: przedmioty, nieobecności, punkty, ustawienia
  `
  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY NOT NULL,
    value TEXT
  );
  CREATE TABLE IF NOT EXISTS subjects (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    absence_limit INTEGER NOT NULL DEFAULT 0,
    pass_percent  REAL    NOT NULL DEFAULT 60,
    created_at    TEXT    NOT NULL
  );
  CREATE TABLE IF NOT EXISTS absences (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    date       TEXT    NOT NULL,
    made_up    INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS absences_subject ON absences(subject_id);
  CREATE TABLE IF NOT EXISTS assessments (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    category   TEXT    NOT NULL,
    name       TEXT    NOT NULL,
    max_points REAL    NOT NULL,
    score      REAL,
    position   INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS assessments_subject ON assessments(subject_id);
  `,
  // 2 – etap 2: kalendarz
  `
  CREATE TABLE IF NOT EXISTS events (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    title           TEXT    NOT NULL,
    type            TEXT    NOT NULL,
    date            TEXT    NOT NULL,
    time            TEXT,
    subject_id      INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
    assessment_id   INTEGER REFERENCES assessments(id) ON DELETE SET NULL,
    note            TEXT    NOT NULL DEFAULT '',
    remind          INTEGER NOT NULL DEFAULT 0,
    countdown       INTEGER NOT NULL DEFAULT 0,
    notification_id TEXT,
    created_at      TEXT    NOT NULL
  );
  CREATE INDEX IF NOT EXISTS events_date ON events(date);
  `,
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const sql = MIGRATIONS[version];
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
    });
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}
