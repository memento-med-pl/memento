// Zapis wyniku + krótka reakcja Kostka (sukces albo ostrzeżenie).

import { getData } from '@/db/store';
import { setAbsenceMadeUp, setAssessmentScore } from '@/db/subjects';
import { reactionForMadeUp, reactionForScore } from '@/lib/reactions';
import type { Absence, Assessment, Subject } from '@/lib/types';

import { showReaction } from './kostekReaction';

export async function recordScore(
  a: Pick<Assessment, 'id' | 'name' | 'maxPoints' | 'required' | 'previousScores'>,
  subject: Pick<Subject, 'name' | 'gradingMode' | 'passPercent'>,
  score: number | null,
): Promise<void> {
  await setAssessmentScore(a.id, score);
  if (score === null) return;
  const settings = getData().settings;
  // Dymki z reakcjami tylko w pełnym trybie Kostka.
  if (settings.kostekMode !== 'full') return;
  showReaction(
    reactionForScore({
      score,
      maxPoints: a.maxPoints,
      mode: subject.gradingMode,
      passPercent: subject.passPercent,
      required: a.required,
      itemName: a.name,
      subjectName: subject.name,
      voice: { name: settings.userName, form: settings.addressForm, seed: Math.floor(Date.now() / 1000) },
      retake: (a.previousScores?.length ?? 0) > 0,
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
  if (!madeUp) return;
  const settings = getData().settings;
  if (settings.kostekMode !== 'full') return;
  const left = subject.absences.filter((a) => a.id !== absence.id && !a.madeUp).length;
  showReaction(
    reactionForMadeUp({
      subjectName: subject.name,
      left,
      voice: { name: settings.userName, form: settings.addressForm, seed: Math.floor(Date.now() / 1000) },
    }),
  );
}
