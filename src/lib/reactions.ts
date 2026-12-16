// Jak Kostek reaguje na właśnie wpisany wynik: krótko, po koledze.
// Sukces – cieszy się; niezaliczone – konkret i plan, bez bagatelizowania.

import { formatNumber } from './calc';
import { g, jokeTime, type KostekMood, type Voice } from './messages';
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
  voice?: Voice;
  /** Czy to wynik poprawki. */
  retake?: boolean;
};

function gradeWord(n: number): string {
  if (n === 5) return 'Piątka';
  if (n === 4) return 'Czwórka';
  if (n === 3) return 'Trójka';
  if (n === 2) return 'Dwójka';
  return `Ocena ${formatNumber(n)}`;
}

/** Reakcja na wpisany wynik. */
export function reactionForScore(e: ScoreEvent): KostekReaction {
  const v = e.voice;
  const grades = e.mode === 'grades';
  const passed = grades ? e.score >= PASS_GRADE : e.score >= (e.maxPoints * e.passPercent) / 100 - 1e-9;
  const great = grades ? e.score >= 4 : e.maxPoints > 0 && e.score / e.maxPoints >= 0.8;
  const result = grades ? gradeWord(e.score) : `${formatNumber(e.score)}/${formatNumber(e.maxPoints)} pkt`;
  const what = `${result} – ${e.itemName}, ${e.subjectName}`;

  if (!passed) {
    const next = e.required
      ? 'To musi być zaliczone, więc zaplanuj poprawkę.'
      : 'Tym razem nie wyszło. Liczy się całość, a ta jest jeszcze w grze.';
    return { mood: 'warning', text: `${what}. ${next}`, durationMs: 6000 };
  }
  if (e.retake) {
    return { mood: 'success', text: `Poprawka zaliczona: ${what}. Odhaczam.`, durationMs: 5000 };
  }
  if (great) {
    const tail = jokeTime(v) ? 'Twardo jak kość udowa.' : `${g(v, 'Zrobiłaś', 'Zrobiłeś')} to porządnie.`;
    return { mood: 'success', text: `${what}. ${tail}`, durationMs: 5000 };
  }
  return { mood: 'success', text: `Zaliczone: ${what}. Odhaczam.`, durationMs: 3500 };
}
