import type { SQLiteDatabase } from 'expo-sqlite';

import type { CalendarEvent, EventType } from '@/lib/events';

import { notifyChange } from './events';

type EventRow = {
  id: number;
  title: string;
  type: string;
  date: string;
  time: string | null;
  subject_id: number | null;
  assessment_id: number | null;
  note: string;
  remind: number;
  countdown: number;
  notification_id: string | null;
};

const toEvent = (r: EventRow): CalendarEvent => ({
  id: r.id,
  title: r.title,
  type: r.type as EventType,
  date: r.date,
  time: r.time,
  subjectId: r.subject_id,
  assessmentId: r.assessment_id,
  note: r.note,
  remind: r.remind === 1,
  countdown: r.countdown === 1,
  notificationId: r.notification_id,
});

export type EventInput = Omit<CalendarEvent, 'id' | 'notificationId'>;

export async function listEvents(db: SQLiteDatabase): Promise<CalendarEvent[]> {
  const rows = await db.getAllAsync<EventRow>('SELECT * FROM events ORDER BY date, time, id');
  return rows.map(toEvent);
}

export async function getEvent(db: SQLiteDatabase, id: number): Promise<CalendarEvent | null> {
  const row = await db.getFirstAsync<EventRow>('SELECT * FROM events WHERE id = ?', id);
  return row ? toEvent(row) : null;
}

export async function createEvent(db: SQLiteDatabase, e: EventInput): Promise<number> {
  const res = await db.runAsync(
    `INSERT INTO events (title, type, date, time, subject_id, assessment_id, note, remind, countdown, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    e.title.trim(),
    e.type,
    e.date,
    e.time,
    e.subjectId,
    e.assessmentId,
    e.note,
    e.remind ? 1 : 0,
    e.countdown ? 1 : 0,
    new Date().toISOString(),
  );
  notifyChange();
  return res.lastInsertRowId;
}

export async function updateEvent(db: SQLiteDatabase, id: number, e: EventInput): Promise<void> {
  await db.runAsync(
    `UPDATE events SET title = ?, type = ?, date = ?, time = ?, subject_id = ?, assessment_id = ?,
       note = ?, remind = ?, countdown = ? WHERE id = ?`,
    e.title.trim(),
    e.type,
    e.date,
    e.time,
    e.subjectId,
    e.assessmentId,
    e.note,
    e.remind ? 1 : 0,
    e.countdown ? 1 : 0,
    id,
  );
  notifyChange();
}

export async function setEventNotificationId(db: SQLiteDatabase, id: number, notificationId: string | null) {
  await db.runAsync('UPDATE events SET notification_id = ? WHERE id = ?', notificationId, id);
}

export async function deleteEvent(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM events WHERE id = ?', id);
  notifyChange();
}
