// Logika obliczeń: punkty, nieobecności i status przedmiotu.
// Czyste funkcje bez zależności od React Native – łatwe do testowania.

import { GRADES, MAX_GRADE, MIN_GRADE, PASS_GRADE, type Absence, type Assessment, type GradingMode, type Level } from './types';

const EPS = 1e-9;

/** Zaokrągla do 2 miejsc po przecinku, żeby uniknąć 0.30000000000000004. */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// ---------- Poprawki ----------

type Scored = { score: number | null; previousScores?: number[] };

/** Wynik, który się liczy: najlepszy ze wszystkich podejść (null = jeszcze nie było). */
export function effectiveScore(a: Scored): number | null {
  const all = [a.score, ...(a.previousScores ?? [])].filter((x): x is number => x !== null);
  return all.length ? Math.max(...all) : null;
}

/** Dodano poprawkę, ale jej wyniku jeszcze nie ma. */
export function retakePending(a: Scored): boolean {
  return a.score === null && (a.previousScores?.length ?? 0) > 0;
}

// ---------- Punkty ----------

export type PointsStatus =
  /** Brak pozycji punktowych – nie ma czego liczyć. */
  | 'none'
  /** Próg osiągnięty. */
  | 'passed'
  /** Nawet z maksimum ze wszystkich pozostałych zaliczeń nie da się dojść do progu. */
  | 'impossible'
  | 'danger'
  | 'warning'
  | 'ok';

export type PointsSummary = {
  /** Suma maksymalnych punktów wszystkich zaliczeń. */
  total: number;
  /** Suma wpisanych wyników. */
  earned: number;
  /** Suma maksimów zaliczeń bez wyniku. */
  remaining: number;
  /** Ile punktów trzeba mieć, żeby zaliczyć. */
  threshold: number;
  /** Ile jeszcze brakuje do progu (≥ 0). */
  missing: number;
  /** Jaki średni % z pozostałych zaliczeń jest potrzebny (0–100+), null gdy nic nie zostało. */
  neededPercent: number | null;
  /** Liczba zaliczeń, które się jeszcze nie odbyły. */
  pendingCount: number;
  status: PointsStatus;
};

export function summarizePoints(
  assessments: (Pick<Assessment, 'maxPoints' | 'score'> & { previousScores?: number[] })[],
  passPercent: number,
): PointsSummary {
  let total = 0;
  let earned = 0;
  let remaining = 0;
  let pendingCount = 0;

  for (const a of assessments) {
    total += a.maxPoints;
    const best = effectiveScore(a);
    if (best === null) {
      remaining += a.maxPoints;
      pendingCount += 1;
    } else if (retakePending(a)) {
      // poprawka przed nami: na razie liczy się najlepsze podejście, ale można jeszcze dobić do maksimum
      earned += best;
      remaining += Math.max(0, a.maxPoints - best);
      pendingCount += 1;
    } else {
      earned += best;
    }
  }

  total = round2(total);
  earned = round2(earned);
  remaining = round2(remaining);
  const threshold = round2((total * passPercent) / 100);
  const missing = round2(Math.max(0, threshold - earned));
  const neededPercent = remaining > 0 ? round2((missing / remaining) * 100) : null;

  let status: PointsStatus;
  if (assessments.length === 0 || total <= 0) {
    status = 'none';
  } else if (missing <= EPS) {
    status = 'passed';
  } else if (missing > remaining + EPS) {
    status = 'impossible';
  } else {
    const ratio = missing / remaining;
    if (ratio > 0.85) status = 'danger';
    else if (ratio > 0.6) status = 'warning';
    else status = 'ok';
  }

  return { total, earned, remaining, threshold, missing, neededPercent, pendingCount, status };
}

export function pointsLevel(status: PointsStatus): Level {
  switch (status) {
    case 'impossible':
    case 'danger':
      return 'danger';
    case 'warning':
      return 'warning';
    default:
      return 'ok';
  }
}

// ---------- Oceny (2–5) ----------

export type GradesSummary = {
  /** Wszystkie pozycje z ocenami. */
  count: number;
  /** Ile ocen już wpisano. */
  gradedCount: number;
  pendingCount: number;
  sum: number;
  /** Średnia arytmetyczna wpisanych ocen, null gdy brak ocen. */
  average: number | null;
  /** Minimalna średnia do zaliczenia. */
  target: number;
  /** Jakiej średniej trzeba z pozostałych ocen, null gdy nic nie zostało. */
  neededAverage: number | null;
  status: PointsStatus;
};

/** Ułamek skali 2–5 (2 → 0, 5 → 1) – do pasków i poziomów pilności. */
export function gradeFraction(grade: number): number {
  return Math.max(0, Math.min(1, (grade - MIN_GRADE) / (MAX_GRADE - MIN_GRADE)));
}

export function summarizeGrades(
  assessments: (Pick<Assessment, 'score'> & { previousScores?: number[] })[],
  target: number,
): GradesSummary {
  const count = assessments.length;
  const graded = assessments.map(effectiveScore).filter((g): g is number => g !== null);
  const gradedCount = graded.length;
  const pendingCount = count - gradedCount;
  const sum = round2(graded.reduce((s, g) => s + g, 0));
  const average = gradedCount > 0 ? round2(sum / gradedCount) : null;

  let neededAverage: number | null = null;
  let status: PointsStatus;
  if (count === 0) {
    status = 'none';
  } else if (pendingCount === 0) {
    status = sum / count >= target - EPS ? 'passed' : 'impossible';
  } else {
    // Ile trzeba mieć średnio z pozostałych, żeby średnia z całości wyniosła `target`.
    const needed = (target * count - sum) / pendingCount;
    neededAverage = round2(Math.max(MIN_GRADE, needed));
    if (needed <= MIN_GRADE + EPS) status = 'passed';
    else if (needed > MAX_GRADE + EPS) status = 'impossible';
    else {
      const ratio = gradeFraction(needed);
      if (ratio > 0.85) status = 'danger';
      else if (ratio > 0.6) status = 'warning';
      else status = 'ok';
    }
  }
  return { count, gradedCount, pendingCount, sum, average, target, neededAverage, status };
}

/** Parsuje ocenę („3,5”, „4”, „”) – null gdy puste, 'invalid' gdy spoza skali 2–5. */
export function parseGrade(input: string): number | null | 'invalid' {
  const v = parseScore(input);
  if (v === null || v === 'invalid') return v;
  return (GRADES as readonly number[]).includes(v) ? v : 'invalid';
}

// ---------- „Musi być zaliczone” ----------

type RequiredItem = Pick<Assessment, 'maxPoints' | 'score'> & {
  required?: boolean;
  name?: string;
  previousScores?: number[];
};

/** Czy pojedyncza pozycja jest zaliczona (null = jeszcze nie było). */
export function itemPassed(
  a: Pick<Assessment, 'maxPoints' | 'score'> & { previousScores?: number[] },
  mode: GradingMode,
  passPercent: number,
): boolean | null {
  const best = effectiveScore(a);
  if (best === null) return null;
  const ok = mode === 'grades' ? best >= PASS_GRADE - EPS : best >= (a.maxPoints * passPercent) / 100 - EPS;
  // niezaliczone, ale poprawka już dodana – czekamy na jej wynik
  if (!ok && retakePending(a)) return null;
  return ok;
}

/** Próg pojedynczej pozycji w punktach (tryb punktowy). */
export function itemThreshold(maxPoints: number, passPercent: number): number {
  return round2((maxPoints * passPercent) / 100);
}

export type RequiredSummary = {
  /** Obowiązkowe pozycje z wynikiem poniżej progu – do poprawy. */
  failed: string[];
  /** Obowiązkowe pozycje, które jeszcze się nie odbyły. */
  pending: string[];
};

export function summarizeRequired(items: RequiredItem[], mode: GradingMode, passPercent: number): RequiredSummary {
  const failed: string[] = [];
  const pending: string[] = [];
  for (const a of items) {
    if (!a.required) continue;
    const ok = itemPassed(a, mode, passPercent);
    if (ok === null) pending.push(a.name ?? '');
    else if (!ok) failed.push(a.name ?? '');
  }
  return { failed, pending };
}

// ---------- Nieobecności ----------

export type AbsenceSummary = {
  /** Wszystkie nieobecności (także odrobione). */
  count: number;
  limit: number;
  /** Nieobecności jeszcze nieodrobione. */
  notMadeUp: number;
  /** Ile jeszcze można opuścić (≥ 0). */
  left: number;
  level: Level;
};

export function summarizeAbsences(
  absences: Pick<Absence, 'madeUp'>[],
  limit: number,
): AbsenceSummary {
  const count = absences.length;
  const notMadeUp = absences.filter((a) => !a.madeUp).length;
  const left = Math.max(0, limit - count);

  let level: Level = 'ok';
  if (count > limit) level = 'danger';
  // Wykorzystany limit to ostrzeżenie tylko wtedy, gdy coś zostało do odrobienia.
  // Wszystko odrobione = spokój.
  else if (notMadeUp > 0) level = 'warning';

  return { count, limit, notMadeUp, left, level };
}

// ---------- Przedmiot ----------

const LEVEL_RANK: Record<Level, number> = { ok: 0, warning: 1, danger: 2 };

export function worstLevel(...levels: Level[]): Level {
  return levels.reduce<Level>((worst, l) => (LEVEL_RANK[l] > LEVEL_RANK[worst] ? l : worst), 'ok');
}

export function levelRank(level: Level): number {
  return LEVEL_RANK[level];
}

export type SubjectSummary = {
  mode: GradingMode;
  points: PointsSummary;
  grades: GradesSummary;
  required: RequiredSummary;
  /**
   * Stan zaliczenia z wyników (punkty albo średnia), z uwzględnieniem pozycji obowiązkowych:
   * „passed” tylko wtedy, gdy wszystkie obowiązkowe są już zaliczone.
   */
  scoreStatus: PointsStatus;
  absences: AbsenceSummary;
  level: Level;
};

export type SubjectRules = {
  absenceLimit: number;
  passPercent: number;
  gradingMode?: GradingMode;
  passGrade?: number;
};

export function summarizeSubject(
  subject: SubjectRules,
  absences: Pick<Absence, 'madeUp'>[],
  assessments: RequiredItem[],
): SubjectSummary {
  const mode = subject.gradingMode ?? 'points';
  const points = summarizePoints(assessments, subject.passPercent);
  const grades = summarizeGrades(assessments, subject.passGrade ?? PASS_GRADE);
  const required = summarizeRequired(assessments, mode, subject.passPercent);
  const abs = summarizeAbsences(absences, subject.absenceLimit);

  const base = mode === 'grades' ? grades.status : points.status;
  let scoreStatus = base;
  if (base === 'passed' && (required.failed.length > 0 || required.pending.length > 0)) scoreStatus = 'ok';

  const requiredLevel: Level = required.failed.length > 0 ? 'danger' : 'ok';
  return {
    mode,
    points,
    grades,
    required,
    scoreStatus,
    absences: abs,
    level: worstLevel(pointsLevel(scoreStatus), requiredLevel, abs.level),
  };
}

/** Jak bardzo „ciasno” jest z wynikami: 0 = luźno, 1 = trzeba maksimum, 2 = nie da się. */
function scorePressure(s: SubjectSummary): number {
  if (s.scoreStatus === 'impossible') return 2;
  if (s.mode === 'grades') {
    return s.grades.neededAverage !== null ? gradeFraction(s.grades.neededAverage) : 0;
  }
  return s.points.remaining > 0 ? s.points.missing / s.points.remaining : 0;
}

/**
 * Wskaźnik pilności do sortowania przedmiotów: najpierw poziom,
 * potem jak bardzo „ciasno” jest z wynikami.
 */
export function urgencyScore(s: SubjectSummary): number {
  const absencePressure = s.absences.limit > 0 ? s.absences.count / s.absences.limit : 0;
  const failed = s.required.failed.length > 0 ? 2 : 0;
  return LEVEL_RANK[s.level] * 10 + Math.max(scorePressure(s), absencePressure, failed);
}

/** Parsuje wynik wpisany przez użytkownika („4,5”, „4.5”, „”) – null gdy puste. */
export function parseScore(input: string): number | null | 'invalid' {
  const t = input.trim().replace(',', '.');
  if (t === '') return null;
  if (!/^\d+(\.\d+)?$/.test(t)) return 'invalid';
  return Number(t);
}

/** Formatuje liczbę po polsku: 4.5 → „4,5”, 12 → „12”. */
export function formatNumber(n: number): string {
  return String(round2(n)).replace('.', ',');
}
