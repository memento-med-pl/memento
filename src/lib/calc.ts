// Logika obliczeń: punkty, nieobecności i status przedmiotu.
// Czyste funkcje bez zależności od React Native – łatwe do testowania.

import type { Absence, Assessment, Level } from './types';

const EPS = 1e-9;

/** Zaokrągla do 2 miejsc po przecinku, żeby uniknąć 0.30000000000000004. */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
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
  assessments: Pick<Assessment, 'maxPoints' | 'score'>[],
  passPercent: number,
): PointsSummary {
  let total = 0;
  let earned = 0;
  let remaining = 0;
  let pendingCount = 0;

  for (const a of assessments) {
    total += a.maxPoints;
    if (a.score === null) {
      remaining += a.maxPoints;
      pendingCount += 1;
    } else {
      earned += a.score;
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
  else if ((count > 0 && count >= limit) || notMadeUp > 0) level = 'warning';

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
  points: PointsSummary;
  absences: AbsenceSummary;
  level: Level;
};

export function summarizeSubject(
  subject: { absenceLimit: number; passPercent: number },
  absences: Pick<Absence, 'madeUp'>[],
  assessments: Pick<Assessment, 'maxPoints' | 'score'>[],
): SubjectSummary {
  const points = summarizePoints(assessments, subject.passPercent);
  const abs = summarizeAbsences(absences, subject.absenceLimit);
  return { points, absences: abs, level: worstLevel(pointsLevel(points.status), abs.level) };
}

/**
 * Wskaźnik pilności do sortowania przedmiotów: najpierw poziom,
 * potem jak bardzo „ciasno” jest z punktami.
 */
export function urgencyScore(s: SubjectSummary): number {
  const ratio =
    s.points.status === 'impossible'
      ? 2
      : s.points.remaining > 0
        ? s.points.missing / s.points.remaining
        : 0;
  const absencePressure = s.absences.limit > 0 ? s.absences.count / s.absences.limit : 0;
  return LEVEL_RANK[s.level] * 10 + Math.max(ratio, absencePressure);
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
