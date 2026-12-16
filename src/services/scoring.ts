// Zapis wyniku + reakcja Kostka (świętuje dobrą ocenę, smuci się przy niezaliczonej).

import { getData } from '@/db/store';
import { setAssessmentScore } from '@/db/subjects';
import { reactionForScore } from '@/lib/reactions';
import type { Assessment, Subject } from '@/lib/types';

import { showReaction } from './kostekReaction';

export async function recordScore(
  a: Pick<Assessment, 'id' | 'name' | 'maxPoints' | 'required' | 'previousScores'>,
  subject: Pick<Subject, 'name' | 'gradingMode' | 'passPercent'>,
  score: number | null,
): Promise<void> {
  await setAssessmentScore(a.id, score);
  if (score === null) return;
  showReaction(
    reactionForScore({
      score,
      maxPoints: a.maxPoints,
      mode: subject.gradingMode,
      passPercent: subject.passPercent,
      required: a.required,
      itemName: a.name,
      subjectName: subject.name,
      userName: getData().settings.userName,
      retake: (a.previousScores?.length ?? 0) > 0,
    }),
  );
}
