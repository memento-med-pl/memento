import type { SQLiteDatabase } from 'expo-sqlite';

import type { AssessmentDraft } from '@/lib/components';
import type { Absence, Assessment, Subject } from '@/lib/types';

import { notifyChange } from './events';

type SubjectRow = {
  id: number;
  name: string;
  absence_limit: number;
  pass_percent: number;
  created_at: string;
};
type AbsenceRow = { id: number; subject_id: number; date: string; made_up: number };
type AssessmentRow = {
  id: number;
  subject_id: number;
  category: string;
  name: string;
  max_points: number;
  score: number | null;
  position: number;
};

const toSubject = (r: SubjectRow): Subject => ({
  id: r.id,
  name: r.name,
  absenceLimit: r.absence_limit,
  passPercent: r.pass_percent,
  createdAt: r.created_at,
});
const toAbsence = (r: AbsenceRow): Absence => ({
  id: r.id,
  subjectId: r.subject_id,
  date: r.date,
  madeUp: r.made_up === 1,
});
const toAssessment = (r: AssessmentRow): Assessment => ({
  id: r.id,
  subjectId: r.subject_id,
  category: r.category,
  name: r.name,
  maxPoints: r.max_points,
  score: r.score,
  position: r.position,
});

export type SubjectWithData = Subject & { absences: Absence[]; assessments: Assessment[] };

/** Wszystkie przedmioty razem z nieobecnościami i punktami (3 zapytania). */
export async function listSubjectsWithData(db: SQLiteDatabase): Promise<SubjectWithData[]> {
  const [subjects, absences, assessments] = await Promise.all([
    db.getAllAsync<SubjectRow>('SELECT * FROM subjects ORDER BY created_at, id'),
    db.getAllAsync<AbsenceRow>('SELECT * FROM absences ORDER BY date DESC, id DESC'),
    db.getAllAsync<AssessmentRow>('SELECT * FROM assessments ORDER BY position, id'),
  ]);
  return subjects.map((s) => ({
    ...toSubject(s),
    absences: absences.filter((a) => a.subject_id === s.id).map(toAbsence),
    assessments: assessments.filter((a) => a.subject_id === s.id).map(toAssessment),
  }));
}

export async function getSubjectWithData(
  db: SQLiteDatabase,
  id: number,
): Promise<SubjectWithData | null> {
  const s = await db.getFirstAsync<SubjectRow>('SELECT * FROM subjects WHERE id = ?', id);
  if (!s) return null;
  const [absences, assessments] = await Promise.all([
    db.getAllAsync<AbsenceRow>(
      'SELECT * FROM absences WHERE subject_id = ? ORDER BY date DESC, id DESC',
      id,
    ),
    db.getAllAsync<AssessmentRow>(
      'SELECT * FROM assessments WHERE subject_id = ? ORDER BY position, id',
      id,
    ),
  ]);
  return { ...toSubject(s), absences: absences.map(toAbsence), assessments: assessments.map(toAssessment) };
}

export type NewSubject = {
  name: string;
  absenceLimit: number;
  passPercent: number;
  assessments: AssessmentDraft[];
};

export async function createSubject(db: SQLiteDatabase, input: NewSubject): Promise<number> {
  let id = 0;
  await db.withTransactionAsync(async () => {
    const txn = db;
    const res = await txn.runAsync(
      'INSERT INTO subjects (name, absence_limit, pass_percent, created_at) VALUES (?, ?, ?, ?)',
      input.name.trim(),
      input.absenceLimit,
      input.passPercent,
      new Date().toISOString(),
    );
    id = res.lastInsertRowId;
    for (const a of input.assessments) {
      await txn.runAsync(
        'INSERT INTO assessments (subject_id, category, name, max_points, score, position) VALUES (?, ?, ?, ?, NULL, ?)',
        id,
        a.category,
        a.name,
        a.maxPoints,
        a.position,
      );
    }
  });
  notifyChange();
  return id;
}

export async function updateSubject(
  db: SQLiteDatabase,
  id: number,
  patch: Partial<Pick<Subject, 'name' | 'absenceLimit' | 'passPercent'>>,
): Promise<void> {
  const current = await db.getFirstAsync<SubjectRow>('SELECT * FROM subjects WHERE id = ?', id);
  if (!current) return;
  await db.runAsync(
    'UPDATE subjects SET name = ?, absence_limit = ?, pass_percent = ? WHERE id = ?',
    patch.name?.trim() || current.name,
    patch.absenceLimit ?? current.absence_limit,
    patch.passPercent ?? current.pass_percent,
    id,
  );
  notifyChange();
}

export async function deleteSubject(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM subjects WHERE id = ?', id);
  notifyChange();
}

// ---------- Nieobecności ----------

export async function addAbsence(db: SQLiteDatabase, subjectId: number, date: string): Promise<number> {
  const res = await db.runAsync(
    'INSERT INTO absences (subject_id, date, made_up) VALUES (?, ?, 0)',
    subjectId,
    date,
  );
  notifyChange();
  return res.lastInsertRowId;
}

export async function deleteAbsence(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM absences WHERE id = ?', id);
  notifyChange();
}

export async function setAbsenceMadeUp(db: SQLiteDatabase, id: number, madeUp: boolean): Promise<void> {
  await db.runAsync('UPDATE absences SET made_up = ? WHERE id = ?', madeUp ? 1 : 0, id);
  notifyChange();
}

// ---------- Punkty ----------

export async function addAssessment(
  db: SQLiteDatabase,
  subjectId: number,
  input: { category: string; name: string; maxPoints: number },
): Promise<number> {
  const row = await db.getFirstAsync<{ next: number }>(
    'SELECT COALESCE(MAX(position), -1) + 1 AS next FROM assessments WHERE subject_id = ?',
    subjectId,
  );
  const res = await db.runAsync(
    'INSERT INTO assessments (subject_id, category, name, max_points, score, position) VALUES (?, ?, ?, ?, NULL, ?)',
    subjectId,
    input.category.trim(),
    input.name.trim(),
    input.maxPoints,
    row?.next ?? 0,
  );
  notifyChange();
  return res.lastInsertRowId;
}

export async function setAssessmentScore(
  db: SQLiteDatabase,
  id: number,
  score: number | null,
): Promise<void> {
  await db.runAsync('UPDATE assessments SET score = ? WHERE id = ?', score, id);
  notifyChange();
}

export async function deleteAssessment(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM assessments WHERE id = ?', id);
  notifyChange();
}

// ---------- Wszystko ----------

export async function clearAllData(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('DELETE FROM events; DELETE FROM absences; DELETE FROM assessments; DELETE FROM subjects; DELETE FROM settings;');
  notifyChange();
}
