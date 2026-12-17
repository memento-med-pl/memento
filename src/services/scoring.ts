// Zapis wyniku / nieobecności + krótka reakcja Kostka (sukces albo ostrzeżenie).

import { getData } from '@/db/store';
import { addAbsence, setAbsenceMadeUp, setAssessmentScore } from '@/db/subjects';
import { summarizeSubject, type SubjectSummary } from '@/lib/calc';
import { reactionForAbsence, reactionForMadeUp, reactionForScore, type SubjectChange } from '@/lib/reactions';
import type { Absence, Assessment, Subject } from '@/lib/types';

import { showReaction } from './kostekReaction';

/** Stan przedmiotu wprost z pamięci (bez czekania na ekran). */
function subjectSummary(subjectId: number): SubjectSummary | null {
  const d = getData();
  const s = d.subjects.find((x) => x.id === subjectId);
  if (!s) return null;
  return summarizeSubject(
    s,
    d.absences.filter((x) => x.subjectId === subjectId),
    d.assessments.filter((x) => x.subjectId === subjectId),
  );
}

function voice() {
  const settings = getData().settings;
  return { name: settings.userName, form: settings.addressForm, seed: Math.floor(Date.now() / 1000) };
}

/** Kostek reaguje tylko w pełnym trybie (z dymkami). */
const kostekOn = () => getData().settings.kostekMode === 'full';

/** Co wpisany wynik zmienił w przedmiocie: zaliczenie w całości, próg, „już się nie da”. */
export function subjectChange(before: SubjectSummary | null, after: SubjectSummary | null): SubjectChange | undefined {
  if (!before || !after) return undefined;
  const base = (s: SubjectSummary) => (s.mode === 'grades' ? s.grades.status : s.points.status);
  return {
    closes: after.scoreStatus === 'passed' && before.scoreStatus !== 'passed',
    threshold: base(after) === 'passed' && base(before) !== 'passed' && after.scoreStatus !== 'passed',
    requiredPending: after.required.pending,
    impossible: after.scoreStatus === 'impossible' && before.scoreStatus !== 'impossible',
  };
}

export async function recordScore(
  a: Pick<Assessment, 'id' | 'name' | 'maxPoints' | 'required' | 'previousScores'>,
  subject: Pick<Subject, 'name' | 'gradingMode' | 'passPercent'>,
  score: number | null,
): Promise<void> {
  const subjectId = getData().assessments.find((x) => x.id === a.id)?.subjectId ?? null;
  const before = subjectId !== null ? subjectSummary(subjectId) : null;
  await setAssessmentScore(a.id, score);
  if (score === null || !kostekOn()) return;
  const after = subjectId !== null ? subjectSummary(subjectId) : null;
  showReaction(
    reactionForScore({
      score,
      maxPoints: a.maxPoints,
      mode: subject.gradingMode,
      passPercent: subject.passPercent,
      required: a.required,
      itemName: a.name,
      subjectName: subject.name,
      voice: voice(),
      retake: (a.previousScores?.length ?? 0) > 0,
      change: subjectChange(before, after),
    }),
  );
}

/** Odhaczenie odrobionej nieobecności + „Super!” od Kostka (tylko przy odhaczaniu, nie przy cofaniu). */
export async function markAbsenceMadeUp(
  absence: Pick<Absence, 'id'>,
  subject: Pick<Subject, 'name'> & { absences: Pick<Absence, 'id' | 'madeUp'>[] },
  madeUp: boolean,
): Promise<void> {
  await setAbsenceMadeUp(absence.id, madeUp);
  if (!madeUp || !kostekOn()) return;
  const left = subject.absences.filter((a) => a.id !== absence.id && !a.madeUp).length;
  showReaction(reactionForMadeUp({ subjectName: subject.name, left, voice: voice() }));
}

/** Dodanie nieobecności + krótka informacja od Kostka, ile zostało do limitu. Zwraca id nowej nieobecności. */
export async function recordAbsence(subject: Pick<Subject, 'id' | 'name' | 'absenceLimit'>, date: string): Promise<number> {
  const id = await addAbsence(subject.id, date);
  if (kostekOn()) {
    const count = getData().absences.filter((x) => x.subjectId === subject.id).length;
    showReaction(reactionForAbsence({ subjectName: subject.name, count, limit: subject.absenceLimit }));
  }
  return id;
}
