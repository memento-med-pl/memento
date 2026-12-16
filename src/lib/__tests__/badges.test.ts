import { badgeMessage, earnedBadges, newBadges, type BadgeData } from '../badges';
import type { Assessment, Subject } from '../types';

const subj = (id: number, gradingMode: 'points' | 'grades' = 'grades'): Subject => ({
  id,
  name: 'S' + id,
  absenceLimit: 2,
  gradingMode,
  passPercent: 60,
  passGrade: 3,
  createdAt: 'x',
});
let nid = 100;
const item = (subjectId: number, score: number | null, extra: Partial<Assessment> = {}): Assessment => ({
  id: nid++,
  subjectId,
  category: 'K',
  name: 'K',
  maxPoints: 5,
  score,
  required: false,
  previousScores: [],
  position: 0,
  ...extra,
});
const base = (p: Partial<BadgeData> = {}): BadgeData => ({
  subjects: [],
  absences: [],
  assessments: [],
  eventsCount: 0,
  lastBackupAt: null,
  startedAt: '2026-12-15T10:00:00.000Z',
  ...p,
});

describe('odznaki', () => {
  it('nic na start', () => {
    expect(earnedBadges(base(), '2026-12-15')).toEqual([]);
  });

  it('pierwszy przedmiot, kopia, planistka', () => {
    expect(earnedBadges(base({ subjects: [subj(1)], lastBackupAt: 'x', eventsCount: 5 }), '2026-12-15')).toEqual([
      'first-subject',
      'backup',
      'planner',
    ]);
  });

  it('piątka, trzy razy świetnie i zaliczony przedmiot', () => {
    const got = earnedBadges(
      base({ subjects: [subj(1)], assessments: [item(1, 5), item(1, 4), item(1, 4.5)] }),
      '2026-12-15',
    );
    expect(got).toEqual(expect.arrayContaining(['first-five', 'great-three', 'passed-subject']));
  });

  it('punkty: 90% = „piątka”', () => {
    const got = earnedBadges(base({ subjects: [subj(1, 'points')], assessments: [item(1, 18, { maxPoints: 20 }), item(1, null, { maxPoints: 20 })] }), '2026-12-15');
    expect(got).toContain('first-five');
    expect(got).not.toContain('passed-subject');
  });

  it('zaliczona poprawka', () => {
    const got = earnedBadges(base({ subjects: [subj(1)], assessments: [item(1, 3, { previousScores: [2] })] }), '2026-12-15');
    expect(got).toContain('retake-hero');
    const waiting = earnedBadges(base({ subjects: [subj(1)], assessments: [item(1, null, { previousScores: [2] })] }), '2026-12-15');
    expect(waiting).not.toContain('retake-hero');
  });

  it('tydzień obecności – dopiero po 7 dniach i bez nieobecności', () => {
    const d = base({ subjects: [subj(1)], startedAt: '2026-12-01T08:00:00.000Z' });
    expect(earnedBadges(d, '2026-12-15')).toContain('no-absence-week');
    expect(earnedBadges({ ...d, absences: [{ id: 1, subjectId: 1, date: '2026-12-12', madeUp: false }] }, '2026-12-15')).not.toContain(
      'no-absence-week',
    );
    expect(earnedBadges(base({ subjects: [subj(1)] }), '2026-12-15')).not.toContain('no-absence-week');
  });

  it('nowe względem zapisanych i tekst Kostka', () => {
    expect(newBadges(['first-subject', 'backup'], { 'first-subject': 'x' })).toEqual(['backup']);
    expect(badgeMessage(['first-five'], 'Ola')).toBe('Ola, nowa odznaka: ⭐ Pierwsza piątka! Mogę teraz nosić muszkę – załóż mi w Odznakach!');
    expect(badgeMessage(['backup'])).toBe('Nowa odznaka: 💾 Bezpieczna kopia!');
    expect(badgeMessage(['backup', 'planner'])).toBe('Masz 2 nowe odznaki! Zajrzyj do Odznak.');
    expect(badgeMessage(['backup', 'planner', 'first-five', 'great-three', 'first-subject'])).toBe('Masz 5 nowych odznak! Zajrzyj do Odznak.');
  });
});
