// Ekran „Dziś”: powitanie wg pory dnia, lista spraw do załatwienia i zdanie Kostka.

import { effectiveScore, formatNumber, retakePending, type SubjectSummary } from './calc';
import { formatDateWithWeekday } from './dates';
import { eventPhrase, isTest, subjectGenitive, zPreposition, type CalendarEvent } from './events';
import {
  QUIET_WEEK,
  g,
  joinPl,
  jokeTime,
  neededGradeLabel,
  pick,
  sleepJoke,
  studyJoke,
  type KostekLine,
  type Voice,
} from './messages';
import { countPl } from './plural';
import type { Assessment, Level } from './types';

export function greeting(hour: number, name?: string | null, v?: Voice): string {
  const n = name?.trim();
  const night = !(hour >= 5 && hour < 23);
  if (night && jokeTime(v)) return n ? `Hej, ${n}, nocna zmiana?` : 'Hej, nocna zmiana?';
  const hello = hour >= 5 && hour < 12 ? 'Dzień dobry' : hour >= 12 && hour < 18 ? 'Cześć' : hour >= 18 && hour < 23 ? 'Dobry wieczór' : 'Hej';
  return n ? `${hello}, ${n}.` : `${hello}.`;
}

/**
 * Co Kostek mówi o zbliżającym się sprawdzianie [4], [5], [8], [9] – na ekranie Dziś i w szczegółach wpisu.
 * `retakeOf` – nazwa pozycji, jeśli to termin poprawki.
 */
export function testLine(input: {
  event: CalendarEvent;
  subjectName: string | null;
  days: number;
  hour: number;
  voice?: Voice;
  retakeOf?: string | null;
}): KostekLine {
  const { event, subjectName, days, hour, voice: v } = input;
  const what = eventPhrase(event, subjectName);
  if (days === 0) {
    return { mood: 'study', text: `Dziś ${what}. ${jokeTime(v) ? 'Trzymam kciuki. Wszystkimi paliczkami.' : 'Powodzenia.'}` };
  }
  if (days === 1) {
    if (hour >= 23 || hour < 5) {
      const lines = [
        `Jutro ${what}. Ja nie mam mózgu, więc nie muszę spać. Ty masz – idź spać.`,
        `Jutro ${what}. Sen też jest częścią powtórki. To w nocy mózg zapisuje to, czego się ${g(v, 'nauczyłaś', 'nauczyłeś')}.`,
      ];
      return { mood: 'sleep', text: pick(v, lines) };
    }
    return { mood: 'study', text: `Jutro ${what}. ${jokeTime(v) ? 'Powtórka wieczorem, sen w nocy. W tej kolejności.' : 'Powtórka dziś wieczorem?'}` };
  }
  const when = days === 2 ? 'Pojutrze' : days === 7 ? 'Za tydzień' : `Za ${countPl(days, 'dzień', 'dni', 'dni')}`;
  if (input.retakeOf) {
    const gen = subjectName ? subjectGenitive(subjectName) : null;
    const from = gen ? ` ${zPreposition(gen)} ${gen}` : '';
    return { mood: 'study', text: `${when} poprawka: ${input.retakeOf}${from}. To ważne podejście – zacznij powtórkę już dziś.` };
  }
  return { mood: 'study', text: `${when} ${what}. ${jokeTime(v) ? studyJoke(v, subjectName) : 'Dobry moment, żeby zacząć.'}` };
}

export type TodoItem = { key: string; subjectId: number; text: string; level: Level };

/** Sprawy do załatwienia ze wszystkich przedmiotów – najpilniejsze na górze. */
export function todoItems(
  subjects: { id: number; name: string; summary: SubjectSummary; assessments: Assessment[] }[],
): TodoItem[] {
  const out: TodoItem[] = [];
  for (const s of subjects) {
    const { summary: sum } = s;
    for (const name of sum.required.failed) {
      out.push({ key: `${s.id}-fail-${name}`, subjectId: s.id, text: `${s.name}: ${name} – do poprawy`, level: 'danger' });
    }
    for (const a of s.assessments.filter(retakePending)) {
      out.push({
        key: `${s.id}-retake-${a.id}`,
        subjectId: s.id,
        text: `${s.name}: poprawka – ${a.name} (${retakeEarlier(a, sum.mode)})`,
        level: 'warning',
      });
    }
    const ab = sum.absences;
    const toMakeUp = countPl(ab.notMadeUp, 'nieobecność', 'nieobecności', 'nieobecności');
    if (ab.count > ab.limit && ab.notMadeUp > 0) {
      // jedna sprawa zamiast dwóch: przekroczony limit + ile zostało do odrobienia (wszystko odrobione = brak sprawy)
      out.push({
        key: `${s.id}-abs-over`,
        subjectId: s.id,
        text: `${s.name}: przekroczony limit nieobecności (do odrobienia ${toMakeUp})`,
        level: 'danger',
      });
    } else if (ab.notMadeUp > 0) {
      out.push({
        key: `${s.id}-abs`,
        subjectId: s.id,
        text: `${s.name}: do odrobienia ${toMakeUp}`,
        level: 'warning',
      });
    }
    if (sum.scoreStatus === 'impossible' || sum.scoreStatus === 'danger') {
      const text =
        sum.mode === 'grades'
          ? sum.scoreStatus === 'impossible'
            ? `${s.name}: średnia poniżej ${formatNumber(sum.grades.target)}`
            : `${s.name}: ${neededGradeLabel(sum.grades.neededAverage ?? 0)}`
          : sum.scoreStatus === 'impossible'
            ? `${s.name}: z samych punktów się nie da`
            : `${s.name}: brakuje ${formatNumber(sum.points.missing)} pkt`;
      out.push({ key: `${s.id}-score`, subjectId: s.id, text, level: 'danger' });
    }
  }
  const rank: Record<Level, number> = { danger: 0, warning: 1, ok: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

/** „pierwsze podejście: 8/20 pkt” albo „najlepsze podejście: …”, gdy było ich kilka. */
function retakeEarlier(a: Assessment, mode: SubjectSummary['mode']): string {
  const one = a.previousScores.length === 1;
  const v = one ? a.previousScores[0] : (effectiveScore(a) ?? 0);
  const shown = mode === 'grades' ? formatNumber(v) : `${formatNumber(v)}/${formatNumber(a.maxPoints)} pkt`;
  return `${one ? 'pierwsze' : 'najlepsze'} podejście: ${shown}`;
}

export type NextTest = { event: CalendarEvent; subjectName: string | null; days: number };

/** Co mówi Kostek na ekranie „Dziś”. Najpierw konkret, żart najwyżej co trzeci raz. */
export function todayLine(input: {
  hour: number;
  voice?: Voice;
  today: CalendarEvent[];
  tomorrow: CalendarEvent[];
  todo: TodoItem[];
  /** Najbliższy sprawdzian (dowolnie daleko) albo null. */
  next: NextTest | null;
  subjectName: (id: number | null) => string | null;
  /** Ile jest przedmiotów i czy wszystkie są już zaliczone. */
  subjects: { count: number; allPassed: boolean };
  /** Pierwszy raz widać „wszystko zaliczone” – wtedy Kostek świętuje. */
  celebrate?: boolean;
  /** Nazwa pozycji, jeśli wpis to termin poprawki. */
  retakeOf?: (e: CalendarEvent) => string | null;
}): KostekLine {
  const v = input.voice;
  const hi = greeting(input.hour, v?.name, v);
  const phrase = (e: CalendarEvent) => eventPhrase(e, input.subjectName(e.subjectId));
  const test = (e: CalendarEvent, days: number) =>
    testLine({ event: e, subjectName: input.subjectName(e.subjectId), days, hour: input.hour, voice: v, retakeOf: input.retakeOf?.(e) });

  const testsToday = input.today.filter((e) => isTest(e.type));
  if (testsToday.length > 1) {
    const n = countPl(testsToday.length, 'sprawdzian', 'sprawdziany', 'sprawdzianów');
    return { mood: 'study', text: `Dziś ${n}: ${joinPl(testsToday.map(phrase))}. Powodzenia.` };
  }
  if (testsToday.length === 1) return test(testsToday[0], 0);

  const testTomorrow = input.tomorrow.find((e) => isTest(e.type));
  if (testTomorrow) return test(testTomorrow, 1);

  // Sprawy do załatwienia – liczba zgadza się z listą „Do zrobienia”.
  if (input.todo.length > 0) {
    const top = input.todo[0].text;
    return input.todo.length === 1
      ? { mood: 'warning', text: `${top}. Szczegóły niżej.` }
      : { mood: 'warning', text: `${countPl(input.todo.length, 'sprawa', 'sprawy', 'spraw')} do ogarnięcia. Najpilniejsza:`, strong: top };
  }

  const next = input.next;
  if (next && next.days <= 7) return test(next.event, next.days);

  if (input.subjects.count > 0 && input.subjects.allPassed) {
    return {
      mood: input.celebrate ? 'success' : 'hello',
      text: 'Wszystkie zaliczenia w semestrze odhaczone. Szacunek. Teraz możesz odpocząć.',
    };
  }

  if (input.today.length > 0) {
    return { mood: 'hello', text: `${hi} Dziś w kalendarzu: ${countPl(input.today.length, 'wpis', 'wpisy', 'wpisów')}.` };
  }

  if (next) {
    return {
      mood: 'sleep',
      text: `${hi} Spokój w kalendarzu. Najbliższy termin: ${phrase(next.event)}, ${formatDateWithWeekday(next.event.date)}.`,
    };
  }
  if (input.subjects.count === 0) {
    return {
      mood: 'hello',
      text: jokeTime(v)
        ? `${hi} Nie mam mózgu, a i tak ogarnę cały Twój semestr. Dodaj pierwszy przedmiot.`
        : `${hi} Dodaj pierwszy przedmiot, a ja zajmę się liczeniem.`,
    };
  }
  return { mood: 'sleep', text: jokeTime(v) ? sleepJoke(v) : `${hi} Żadnych zaliczeń na horyzoncie. Odpocznij, kości też potrzebują regeneracji.` };
}

/** Pusty tydzień w kalendarzu [43]. */
export function quietWeekText(v?: Voice): string {
  return jokeTime(v) ? sleepJoke(v) : QUIET_WEEK;
}
