import type { AssessmentDraft } from '@/lib/components';
import type { Absence, Assessment, Subject } from '@/lib/types';

import { emptyData } from './model';
import { getData, mutate, nextId, replaceData } from './store';

export type SubjectWithData = Subject & { absences: Absence[]; assessments: Assessment[] };

const byDateDesc = (a: Absence, b: Absence) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1);
const byPosition = (a: Assessment, b: Assessment) => a.position - b.position || a.id - b.id;

function withData(s: Subject): SubjectWithData {
  const d = getData();
  return {
    ...s,
    absences: d.absences.filter((a) => a.subjectId === s.id).sort(byDateDesc),
    assessments: d.assessments.filter((a) => a.subjectId === s.id).sort(byPosition),
  };
}

/** Wszystkie przedmioty razem z nieobecnościami i punktami. */
export async function listSubjectsWithData(): Promise<SubjectWithData[]> {
  return [...getData().subjects]
    .sort((a, b) => (a.createdAt === b.createdAt ? a.id - b.id : a.createdAt < b.createdAt ? -1 : 1))
    .map(withData);
}

export async function getSubjectWithData(id: number): Promise<SubjectWithData | null> {
  const s = getData().subjects.find((x) => x.id === id);
  return s ? withData(s) : null;
}

export type NewSubject = {
  name: string;
  absenceLimit: number;
  passPercent: number;
  assessments: AssessmentDraft[];
};

export async function createSubject(input: NewSubject): Promise<number> {
  return mutate((d) => {
    const id = nextId(d);
    d.subjects.push({
      id,
      name: input.name.trim(),
      absenceLimit: input.absenceLimit,
      passPercent: input.passPercent,
      createdAt: new Date().toISOString(),
    });
    for (const a of input.assessments) {
      d.assessments.push({ id: nextId(d), subjectId: id, category: a.category, name: a.name, maxPoints: a.maxPoints, score: null, position: a.position });
    }
    return id;
  });
}

export async function updateSubject(
  id: number,
  patch: Partial<Pick<Subject, 'name' | 'absenceLimit' | 'passPercent'>>,
): Promise<void> {
  await mutate((d) => {
    const s = d.subjects.find((x) => x.id === id);
    if (!s) return;
    if (patch.name?.trim()) s.name = patch.name.trim();
    if (patch.absenceLimit !== undefined) s.absenceLimit = patch.absenceLimit;
    if (patch.passPercent !== undefined) s.passPercent = patch.passPercent;
  });
}

/** Usuwa przedmiot z nieobecnościami i punktami; wpisy w kalendarzu zostają (bez przedmiotu). */
export async function deleteSubject(id: number): Promise<void> {
  await mutate((d) => {
    const removedAssessments = new Set(d.assessments.filter((a) => a.subjectId === id).map((a) => a.id));
    d.subjects = d.subjects.filter((s) => s.id !== id);
    d.absences = d.absences.filter((a) => a.subjectId !== id);
    d.assessments = d.assessments.filter((a) => a.subjectId !== id);
    for (const e of d.events) {
      if (e.subjectId === id) e.subjectId = null;
      if (e.assessmentId !== null && removedAssessments.has(e.assessmentId)) e.assessmentId = null;
    }
  });
}

// ---------- Nieobecności ----------

export async function addAbsence(subjectId: number, date: string): Promise<number> {
  return mutate((d) => {
    const id = nextId(d);
    d.absences.push({ id, subjectId, date, madeUp: false });
    return id;
  });
}

export async function deleteAbsence(id: number): Promise<void> {
  await mutate((d) => {
    d.absences = d.absences.filter((a) => a.id !== id);
  });
}

export async function setAbsenceMadeUp(id: number, madeUp: boolean): Promise<void> {
  await mutate((d) => {
    const a = d.absences.find((x) => x.id === id);
    if (a) a.madeUp = madeUp;
  });
}

// ---------- Punkty ----------

export async function addAssessment(
  subjectId: number,
  input: { category: string; name: string; maxPoints: number },
): Promise<number> {
  return mutate((d) => {
    const positions = d.assessments.filter((a) => a.subjectId === subjectId).map((a) => a.position);
    const id = nextId(d);
    d.assessments.push({
      id,
      subjectId,
      category: input.category.trim(),
      name: input.name.trim(),
      maxPoints: input.maxPoints,
      score: null,
      position: positions.length ? Math.max(...positions) + 1 : 0,
    });
    return id;
  });
}

export async function setAssessmentScore(id: number, score: number | null): Promise<void> {
  await mutate((d) => {
    const a = d.assessments.find((x) => x.id === id);
    if (a) a.score = score;
  });
}

export async function deleteAssessment(id: number): Promise<void> {
  await mutate((d) => {
    d.assessments = d.assessments.filter((a) => a.id !== id);
    for (const e of d.events) if (e.assessmentId === id) e.assessmentId = null;
  });
}

// ---------- Wszystko ----------

export async function clearAllData(): Promise<void> {
  await replaceData(emptyData());
}
