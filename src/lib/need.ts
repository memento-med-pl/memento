// „Ile potrzebuję z tego sprawdzianu?” – minimum z jednej, jeszcze niezaliczonej pozycji,
// żeby przedmiot dalej był do zaliczenia. Czyste funkcje, bez React Native.

import { effectiveScore, formatNumber, itemThreshold, retakePending, round2, summarizeGrades, summarizePoints, type SubjectRules } from './calc';
import { GRADES, MAX_GRADE, MIN_GRADE, PASS_GRADE, type Assessment } from './types';

const EPS = 1e-9;

export type Need = {
  /** passed – próg już jest; impossible – z samych wyników się nie da; need – konkretne minimum. */
  kind: 'need' | 'passed' | 'impossible';
  /** Minimum: punkty albo ocena (tylko dla kind = 'need'). */
  value: number | null;
  /** Krótki tekst do pokazania pod terminem. */
  text: string;
};

/** Czy na tę pozycję jeszcze czekamy (nie było wyniku albo czeka poprawka). */
export function isPendingItem(a: Pick<Assessment, 'score' | 'previousScores'>): boolean {
  return effectiveScore(a) === null || retakePending(a);
}

/** W górę do połówki punktu: 12,1 → 12,5; 12,5 → 12,5. */
function ceilHalf(n: number): number {
  return Math.ceil(round2(n * 2) - EPS) / 2;
}

/**
 * Minimum z pozycji `target`, licząc tak, jakby z pozostałych niezaliczonych pozycji szło
 * proporcjonalnie tak samo. Gdy pozycja „musi być zaliczona”, minimum nie jest niższe niż jej własny próg.
 * null – pozycja ma już wynik (nie ma czego liczyć).
 */
export function neededFor(subject: SubjectRules, assessments: Assessment[], target: Assessment): Need | null {
  if (!isPendingItem(target)) return null;
  const mode = subject.gradingMode ?? 'points';

  if (mode === 'grades') {
    const s = summarizeGrades(assessments, subject.passGrade ?? PASS_GRADE);
    // poprawka w toku: ta pozycja liczy się jako „do wpisania”, a nie z dotychczasową oceną
    const retake = retakePending(target);
    const best = retake ? (effectiveScore(target) ?? 0) : 0;
    const pending = s.pendingCount + (retake ? 1 : 0);
    const needed = (s.target * s.count - (s.sum - best)) / pending;
    let grade: number | null = needed <= MIN_GRADE + EPS ? null : (GRADES.find((g) => g >= needed - EPS) ?? null);
    if (needed > MAX_GRADE + EPS) {
      return target.required
        ? { kind: 'impossible', value: null, text: 'Średniej już się nie da dociągnąć, ale to i tak trzeba zaliczyć (min. 3)' }
        : { kind: 'impossible', value: null, text: 'Średniej z samych ocen już się nie da dociągnąć' };
    }
    if (target.required) grade = Math.max(grade ?? 0, PASS_GRADE);
    if (grade === null) return { kind: 'passed', value: null, text: 'Średnią już masz – spokojnie' };
    return { kind: 'need', value: grade, text: `Na zaliczenie potrzebujesz min. ${formatNumber(grade)}` };
  }

  const s = summarizePoints(assessments, subject.passPercent);
  const own = target.required ? itemThreshold(target.maxPoints, subject.passPercent) : 0;
  const ofMax = `/${formatNumber(target.maxPoints)} pkt`;

  if (s.status === 'impossible') {
    return target.required
      ? { kind: 'impossible', value: null, text: `Progu z punktów już się nie da, a to i tak trzeba zaliczyć (min. ${formatNumber(own)}${ofMax})` }
      : { kind: 'impossible', value: null, text: 'Progu z samych punktów już się nie da osiągnąć' };
  }
  let value = own;
  if (s.status !== 'passed' && s.remaining > 0) {
    const best = effectiveScore(target) ?? 0;
    const open = Math.max(0, target.maxPoints - best);
    value = Math.max(value, best + (open * s.missing) / s.remaining);
  }
  value = Math.min(target.maxPoints, ceilHalf(value));
  if (value <= EPS) return { kind: 'passed', value: null, text: 'Próg z przedmiotu już masz – spokojnie' };
  return { kind: 'need', value, text: `Na zaliczenie potrzebujesz min. ${formatNumber(value)}${ofMax}` };
}
