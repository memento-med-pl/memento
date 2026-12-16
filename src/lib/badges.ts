// Odznaki: zdobywa się je za dobre nawyki i wyniki. Niektóre odblokowują dodatki dla Kostka.
// Czyste funkcje – liczone z danych aplikacji, łatwe do testowania.

import { effectiveScore, itemPassed, summarizeSubject } from './calc';
import { addDays, todayISO } from './dates';
import { pluralPl } from './plural';
import type { Absence, Assessment, Subject } from './types';

export type Accessory = 'bowtie' | 'glasses' | 'surgical-cap' | 'grad-cap' | 'crown';

export type BadgeId =
  | 'first-subject'
  | 'backup'
  | 'planner'
  | 'first-five'
  | 'great-three'
  | 'retake-hero'
  | 'passed-subject'
  | 'no-absence-week';

export type Badge = {
  id: BadgeId;
  emoji: string;
  title: string;
  /** Jak zdobyć. */
  how: string;
  accessory?: Accessory;
};

export const ACCESSORY_NAME: Record<Accessory, string> = {
  bowtie: 'muszka',
  glasses: 'okulary',
  'surgical-cap': 'czepek chirurgiczny',
  'grad-cap': 'biret absolwenta',
  crown: 'korona',
};

/** Biernik do zdań typu „Mogę teraz nosić muszkę”. */
export const ACCESSORY_ACC: Record<Accessory, string> = {
  bowtie: 'muszkę',
  glasses: 'okulary',
  'surgical-cap': 'czepek chirurgiczny',
  'grad-cap': 'biret',
  crown: 'koronę',
};

export const BADGES: Badge[] = [
  { id: 'first-subject', emoji: '📚', title: 'Pierwszy krok', how: 'Dodaj pierwszy przedmiot.' },
  { id: 'backup', emoji: '💾', title: 'Bezpieczna kopia', how: 'Zapisz kopię danych.' },
  { id: 'planner', emoji: '🗓️', title: 'Planistka', how: 'Wpisz 5 terminów do kalendarza.', accessory: 'glasses' },
  { id: 'first-five', emoji: '⭐', title: 'Pierwsza piątka', how: 'Dostań 5 (albo co najmniej 90% punktów).', accessory: 'bowtie' },
  { id: 'great-three', emoji: '🔥', title: 'Trzy razy świetnie', how: 'Zdobądź trzy wyniki co najmniej 4 (albo 80% punktów).', accessory: 'crown' },
  { id: 'retake-hero', emoji: '💪', title: 'Nie poddaję się', how: 'Zalicz coś na poprawce.', accessory: 'surgical-cap' },
  { id: 'passed-subject', emoji: '🎓', title: 'Zaliczone!', how: 'Zalicz cały przedmiot.', accessory: 'grad-cap' },
  { id: 'no-absence-week', emoji: '🌞', title: 'Tydzień obecności', how: 'Przez 7 dni bez żadnej nieobecności.' },
];

export function badgeById(id: string): Badge | undefined {
  return BADGES.find((b) => b.id === id);
}

export type BadgeData = {
  subjects: Subject[];
  absences: Absence[];
  assessments: Assessment[];
  eventsCount: number;
  lastBackupAt: string | null;
  /** ISO – od kiedy używa aplikacji. */
  startedAt: string;
};

/** Które odznaki są teraz spełnione. */
export function earnedBadges(d: BadgeData, today: string = todayISO()): BadgeId[] {
  const out: BadgeId[] = [];
  const subjectById = new Map(d.subjects.map((s) => [s.id, s]));
  let five = false;
  let great = 0;
  let retake = false;
  for (const a of d.assessments) {
    const s = subjectById.get(a.subjectId);
    const best = effectiveScore(a);
    if (!s || best === null) continue;
    const grades = s.gradingMode === 'grades';
    const ratio = a.maxPoints > 0 ? best / a.maxPoints : 0;
    if (grades ? best >= 5 : ratio >= 0.9) five = true;
    if (grades ? best >= 4 : ratio >= 0.8) great += 1;
    if (a.previousScores.length > 0 && itemPassed(a, s.gradingMode, s.passPercent) === true) retake = true;
  }
  const passedSubject = d.subjects.some((s) => {
    const items = d.assessments.filter((a) => a.subjectId === s.id);
    return summarizeSubject(s, [], items).scoreStatus === 'passed';
  });
  const started = d.startedAt.slice(0, 10);
  const weekAgo = addDays(today, -7);
  const noAbsenceWeek =
    d.subjects.length > 0 && started <= weekAgo && !d.absences.some((a) => a.date > weekAgo && a.date <= today);

  if (d.subjects.length > 0) out.push('first-subject');
  if (d.lastBackupAt) out.push('backup');
  if (d.eventsCount >= 5) out.push('planner');
  if (five) out.push('first-five');
  if (great >= 3) out.push('great-three');
  if (retake) out.push('retake-hero');
  if (passedSubject) out.push('passed-subject');
  if (noAbsenceWeek) out.push('no-absence-week');
  return out;
}

/** Odznaki zdobyte teraz, których jeszcze nie było w zapisanych. */
export function newBadges(earned: BadgeId[], saved: Record<string, string>): BadgeId[] {
  return earned.filter((id) => !saved[id]);
}

/** Tekst Kostka o nowych odznakach. */
export function badgeMessage(ids: BadgeId[], name?: string | null): string {
  const n = name?.trim();
  const hey = n ? `${n}, ` : '';
  if (ids.length === 1) {
    const b = badgeById(ids[0])!;
    const acc = b.accessory ? ` Mogę teraz nosić ${ACCESSORY_ACC[b.accessory]} – załóż mi w Odznakach!` : '';
    return `${hey}nowa odznaka: ${b.emoji} ${b.title}!${acc}`.replace(/^./, (c) => c.toUpperCase());
  }
  return `${hey}masz ${ids.length} ${pluralPl(ids.length, 'nową odznakę', 'nowe odznaki', 'nowych odznak')}! Zajrzyj do Odznak.`.replace(/^./, (c) => c.toUpperCase());
}
