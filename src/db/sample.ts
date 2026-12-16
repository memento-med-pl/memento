// Przykładowe dane dla przycisku „Pokaż przykład”.

import { expandComponents, type PointComponent } from '@/lib/components';
import { addDays, todayISO } from '@/lib/dates';
import { PASS_GRADE, type GradingMode } from '@/lib/types';

import { mutate, nextId } from './store';

type SampleSubject = {
  name: string;
  absenceLimit: number;
  gradingMode?: GradingMode;
  passPercent: number;
  components: PointComponent[];
  /** Wyniki po kolei dla pierwszych pozycji (reszta = jeszcze się nie odbyła). */
  scores: Record<string, (number | null)[]>;
  /** Nieobecności: ile dni temu, czy odrobiona. */
  absences: [number, boolean][];
};

const SAMPLE: SampleSubject[] = [
  {
    name: 'Anatomia',
    absenceLimit: 2,
    passPercent: 60,
    components: [
      { category: 'Wejściówki', itemName: 'Wejściówka', count: 10, pointsEach: 5 },
      { category: 'Kolokwia', itemName: 'Kolokwium', count: 3, pointsEach: 20, required: true },
    ],
    scores: { Wejściówki: [4, 3, 5, 2, 3, 4], Kolokwia: [14] },
    absences: [
      [20, true],
      [6, false],
    ],
  },
  {
    name: 'Biochemia',
    absenceLimit: 2,
    passPercent: 60,
    components: [
      { category: 'Wejściówki', itemName: 'Wejściówka', count: 8, pointsEach: 5 },
      { category: 'Kolokwia', itemName: 'Kolokwium', count: 2, pointsEach: 25 },
    ],
    scores: { Wejściówki: [2, 1, 3, 2, 2], Kolokwia: [9] },
    absences: [],
  },
  {
    name: 'Histologia',
    absenceLimit: 3,
    passPercent: 50,
    components: [
      { category: 'Kolokwia', itemName: 'Kolokwium', count: 3, pointsEach: 20 },
      { category: 'Sprawozdania', itemName: 'Sprawozdanie', count: 5, pointsEach: 2 },
    ],
    scores: { Kolokwia: [14], Sprawozdania: [2, 2] },
    absences: [[13, true]],
  },
  {
    name: 'Łacina',
    absenceLimit: 2,
    gradingMode: 'grades',
    passPercent: 60,
    components: [
      { category: 'Kolokwia', itemName: 'Kolokwium', count: 3, pointsEach: 5 },
      { category: 'Test końcowy', itemName: 'Test końcowy', count: 1, pointsEach: 5, required: true },
    ],
    scores: { Kolokwia: [4, 3.5] },
    absences: [],
  },
];

export async function loadSampleData(): Promise<void> {
  const today = todayISO();
  await mutate((d) => {
    for (const [index, s] of SAMPLE.entries()) {
      const subjectId = nextId(d);
      d.subjects.push({
        id: subjectId,
        name: s.name,
        absenceLimit: s.absenceLimit,
        gradingMode: s.gradingMode ?? 'points',
        passPercent: s.passPercent,
        passGrade: PASS_GRADE,
        createdAt: new Date(Date.now() + index).toISOString(),
      });
      const counters: Record<string, number> = {};
      for (const a of expandComponents(s.components)) {
        const i = counters[a.category] ?? 0;
        counters[a.category] = i + 1;
        d.assessments.push({
          id: nextId(d),
          subjectId,
          category: a.category,
          name: a.name,
          maxPoints: a.maxPoints,
          score: s.scores[a.category]?.[i] ?? null,
          required: a.required ?? false,
          // Anatomia, Kolokwium 1: pierwsze podejście 10/20, poprawka 14/20
          previousScores: s.name === 'Anatomia' && a.name === 'Kolokwium 1' ? [10] : [],
          position: a.position,
        });
      }
      for (const [daysAgo, madeUp] of s.absences) {
        d.absences.push({ id: nextId(d), subjectId, date: addDays(today, -daysAgo), madeUp });
      }
    }
  });
}
