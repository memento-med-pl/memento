// Jak Kostek reaguje na właśnie wpisany wynik: świętuje dobrą ocenę,
// smuci się, gdy coś nie poszło – i zawsze dodaje otuchy.

import { formatNumber } from './calc';
import type { KostekMood } from './messages';
import { PASS_GRADE, type GradingMode } from './types';

export type KostekReaction = { mood: KostekMood; text: string; durationMs: number };

export type ScoreEvent = {
  score: number;
  maxPoints: number;
  mode: GradingMode;
  passPercent: number;
  required: boolean;
  itemName: string;
  subjectName: string;
  userName?: string | null;
  /** Czy to wynik poprawki. */
  retake?: boolean;
};

const named = (text: string, name?: string | null, end = '!') => {
  const n = name?.trim();
  return n ? `${text}, ${n}${end}` : `${text}${end}`;
};

function gradeWord(g: number): string {
  if (g === 5) return 'Piątka';
  if (g === 4) return 'Czwórka';
  if (g === 3) return 'Trójka';
  if (g === 2) return 'Dwójka';
  return `Ocena ${formatNumber(g)}`;
}

/** Reakcja na wpisany wynik albo null, gdy nie ma czego komentować. */
export function reactionForScore(e: ScoreEvent): KostekReaction {
  const grades = e.mode === 'grades';
  const passed = grades ? e.score >= PASS_GRADE : e.score >= (e.maxPoints * e.passPercent) / 100 - 1e-9;
  const great = grades ? e.score >= 4 : e.maxPoints > 0 && e.score / e.maxPoints >= 0.8;
  const what = grades ? `${gradeWord(e.score)} z: ${e.itemName}` : `${formatNumber(e.score)}/${formatNumber(e.maxPoints)} pkt z: ${e.itemName}`;

  if (!passed) {
    const comfort = e.required
      ? 'To trzeba zaliczyć, ale spokojnie – poprawka i dasz radę. Jestem z Tobą.'
      : 'Zdarza się najlepszym. Następnym razem będzie lepiej, trzymam kciuki!';
    return { mood: 'sad', text: `${grades ? gradeWord(e.score) : `${formatNumber(e.score)}/${formatNumber(e.maxPoints)} pkt`}… ${comfort}`, durationMs: 6000 };
  }
  if (e.retake) {
    return { mood: 'celebrating', text: named(`Poprawka zaliczona! ${what}. Brawo`, e.userName), durationMs: 5000 };
  }
  if (great) {
    return { mood: 'celebrating', text: named(`${what}! Jestem z Ciebie dumny`, e.userName), durationMs: 5000 };
  }
  return { mood: 'happy', text: `Zaliczone – ${what}. Tak trzymaj!`, durationMs: 3500 };
}
