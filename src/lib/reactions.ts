// Jak Kostek reaguje na właśnie wpisany wynik: krótko, po koledze.
// Sukces – cieszy się; niezaliczone – konkret i plan, bez bagatelizowania.

import { formatNumber } from './calc';
import { subjectGenitive, zPreposition } from './events';
import {
  g,
  isAnatomy,
  jokeTime,
  passedAdjective,
  requiredPendingSentence,
  subjectPassedJoke,
  type KostekMood,
  type Voice,
} from './messages';
import { countPl, pluralPl } from './plural';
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
  if (n === 4.5) return 'Cztery i pół';
  if (n === 4) return 'Czwórka';
  if (n === 3.5) return 'Trzy i pół';
  if (n === 3) return 'Trójka';
  if (n === 2) return 'Dwójka';
  return `Ocena ${formatNumber(n)}`;
}

/** Co wynik zmienił w całym przedmiocie (liczone przed i po zapisie). */
export type SubjectChange = {
  /** Przedmiot właśnie zaliczony w całości. */
  closes: boolean;
  /** Właśnie osiągnięty próg (punkty / średnia), ale zostały obowiązkowe. */
  threshold: boolean;
  /** Obowiązkowe, które jeszcze się nie odbyły. */
  requiredPending: string[];
  /** Po tym wyniku progu już się nie da osiągnąć (a wcześniej się dało). */
  impossible: boolean;
};

/** Reakcja na wpisany wynik. */
export function reactionForScore(e: ScoreEvent & { change?: SubjectChange }): KostekReaction {
  const v = e.voice;
  const ch = e.change;
  const grades = e.mode === 'grades';
  const passed = grades ? e.score >= PASS_GRADE : e.score >= (e.maxPoints * e.passPercent) / 100 - 1e-9;
  const great = grades ? e.score >= 4 : e.maxPoints > 0 && e.score / e.maxPoints >= 0.8;
  const result = grades ? gradeWord(e.score) : `${formatNumber(e.score)}/${formatNumber(e.maxPoints)} pkt`;
  const what = `${result} – ${e.itemName}, ${e.subjectName}`;

  if (!passed) {
    if (e.retake) {
      return { mood: 'warning', text: `Poprawka niezaliczona: ${what}. Sprawdź u prowadzącego, czy jest kolejny termin.`, durationMs: 6500 };
    }
    if (e.required) return { mood: 'warning', text: `${what}. To musi być zaliczone, więc zaplanuj poprawkę.`, durationMs: 6000 };
    if (ch?.impossible) {
      const tail = grades
        ? 'Po tym wyniku średniej z samych ocen już się nie dociągnie. Trzeba zapytać o poprawę.'
        : 'Po tym wyniku progu z samych punktów już się nie osiągnie. Trzeba zapytać o poprawę.';
      return { mood: 'warning', text: `${what}. ${tail}`, durationMs: 6500 };
    }
    const comfort = jokeTime(v)
      ? pickJoke(v, [
          'Ja też miałem kiedyś złamanie. Zrosło się.',
          `${g(v, 'Uderzyłaś', 'Uderzyłeś')} się kiedyś w łokieć i ${g(v, 'poczułaś', 'poczułeś')} prąd? To nerw łokciowy, nie kość. Ja mam spokój – nerwów nie mam.`,
          'Trzymam się bez ani jednego mięśnia. Ty też dasz radę.',
        ])
      : 'Liczy się całość, a ta jest jeszcze w grze.';
    return { mood: 'warning', text: `${what}. Tym razem nie wyszło. ${comfort}`, durationMs: 6000 };
  }
  if (ch?.closes) {
    const joke = jokeTime(v) ? ` ${subjectPassedJoke(v, e.subjectName)}` : '';
    return { mood: 'success', text: `${e.subjectName} ${passedAdjective(e.subjectName)} w całości!${joke}`, durationMs: 6000 };
  }
  if (ch?.threshold) {
    const rest = ch.requiredPending.length ? ` ${requiredPendingSentence(ch.requiredPending)}` : '';
    return { mood: 'success', text: `${e.subjectName}: próg osiągnięty.${rest}`, durationMs: 5500 };
  }
  if (e.retake) {
    return { mood: 'success', text: `Poprawka zaliczona: ${what}. Odhaczam.`, durationMs: 5000 };
  }
  if (great) {
    const tail = jokeTime(v)
      ? pickJoke(v, ['Mocny wynik. Mocniejszy niż kość udowa.', 'Aż mi kości zagrzechotały.'])
      : `${g(v, 'Zrobiłaś', 'Zrobiłeś')} to porządnie.`;
    return { mood: 'success', text: `${what}. ${tail}`, durationMs: 5000 };
  }
  const joke =
    jokeTime(v) && isAnatomy(e.subjectName) ? ' Rzepka to największa kość trzeszczkowa. Trzeszczy, ale działa. Jak Ty w sesji.' : '';
  return { mood: 'success', text: `Zaliczone: ${what}. Odhaczam.${joke}`, durationMs: joke ? 5500 : 3500 };
}

/** Reakcja na odhaczenie odrobionej nieobecności [40]/[41]. `left` – ile jeszcze zostało do odrobienia. */
export function reactionForMadeUp(e: { subjectName: string; left: number; voice?: Voice }): KostekReaction {
  if (e.left > 0) {
    const verb = pluralPl(e.left, 'została', 'zostały', 'zostało');
    const n = countPl(e.left, 'nieobecność', 'nieobecności', 'nieobecności');
    return { mood: 'success', text: `Super, odrobione! ${e.subjectName}: do odrobienia ${verb} jeszcze ${n}.`, durationMs: 4000 };
  }
  const tail = jokeTime(e.voice)
    ? pickJoke(e.voice, ['Wszystkie kości na swoim miejscu.', 'Lista obecności czysta jak nowy fartuch.'])
    : 'Dobra robota.';
  return { mood: 'success', text: `Super! ${e.subjectName}: wszystkie nieobecności odrobione. ${tail}`, durationMs: 4500 };
}

/** Reakcja na dodaną nieobecność [41a]–[41c]. `count` – ile jest teraz (z tą nową). */
export function reactionForAbsence(e: { subjectName: string; count: number; limit: number }): KostekReaction {
  if (e.count > e.limit) {
    return { mood: 'warning', text: 'Limit przekroczony. Ta nieobecność będzie do odrobienia.', durationMs: 5000 };
  }
  if (e.count === e.limit) {
    const gen = subjectGenitive(e.subjectName);
    const from = gen ? `${zPreposition(gen)} ${gen}` : `z przedmiotu ${e.subjectName}`;
    return { mood: 'warning', text: `Zapisane. To była ostatnia dopuszczalna nieobecność ${from}.`, durationMs: 5000 };
  }
  return { mood: 'hello', text: `Zapisane. ${e.count} z ${e.limit} dopuszczalnych.`, durationMs: 3500 };
}

function pickJoke<T>(v: Voice | undefined, pool: T[]): T {
  return pool[Math.floor(Math.abs(v?.seed ?? 0) / 3) % pool.length];
}
