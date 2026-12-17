// Ekran „Dziś”: powitanie wg pory dnia, lista spraw do załatwienia i zdanie Kostka.

import { effectiveScore, formatNumber, retakePending, type SubjectSummary } from './calc';
import { formatDateWithWeekday } from './dates';
import { eventPhrase, isTest, type CalendarEvent } from './events';
import { jokeTime, neededGradeLabel, pick, type KostekLine, type Voice } from './messages';
import { countPl } from './plural';
import type { Assessment, Level } from './types';

export function greeting(hour: number, name?: string | null): string {
  const n = name?.trim();
  const hello = hour >= 5 && hour < 12 ? 'Dzień dobry' : hour >= 12 && hour < 18 ? 'Cześć' : hour >= 18 && hour < 23 ? 'Dobry wieczór' : 'Hej';
  return n ? `${hello}, ${n}.` : `${hello}.`;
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
        text: `${s.name}: poprawka – ${a.name} (wcześniej ${formatNumber(effectiveScore(a) ?? 0)})`,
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

/** Fakty anatomiczne do żartów przy nauce – muszą być prawdziwe. */
const STUDY_FACTS = [
  'Stopa ma 26 kości. Na kolokwium trzeba znać wszystkie.',
  'Dłoń ma 27 kości. Powtórka ma ich mniej.',
  'Najmniejsza kość to strzemiączko. Najmniejsza powtórka też się liczy.',
];

const SLEEP_LINES = [
  'W tym tygodniu żadnych zaliczeń. Odpocznij, kości też potrzebują regeneracji.',
  'Nic na horyzoncie. Ja też idę spać.',
];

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
}): KostekLine {
  const v = input.voice;
  const hi = greeting(input.hour, v?.name);
  const phrase = (e: CalendarEvent) => eventPhrase(e, input.subjectName(e.subjectId));

  const testToday = input.today.find((e) => isTest(e.type));
  if (testToday) return { mood: 'study', text: `Dziś ${phrase(testToday)}. Powodzenia.` };

  const testTomorrow = input.tomorrow.find((e) => isTest(e.type));
  if (testTomorrow) return { mood: 'study', text: `Jutro ${phrase(testTomorrow)}. Powtórka dziś wieczorem?` };

  // Sprawy do załatwienia – liczba zgadza się z listą „Do zrobienia”.
  if (input.todo.length > 0) {
    const top = input.todo[0].text;
    return {
      mood: 'warning',
      text:
        input.todo.length === 1
          ? `${top}. Szczegóły niżej.`
          : `${countPl(input.todo.length, 'sprawa', 'sprawy', 'spraw')} do ogarnięcia. Najpilniejsza – ${top}.`,
    };
  }

  const next = input.next;
  if (next && next.days <= 7) {
    const when = next.days === 7 ? 'Za tydzień' : `Za ${countPl(next.days, 'dzień', 'dni', 'dni')}`;
    const tail = jokeTime(v) ? ` ${pick(v, STUDY_FACTS)}` : ' Dobry moment, żeby zacząć.';
    return { mood: 'study', text: `${when} ${phrase(next.event)}.${tail}` };
  }

  if (input.subjects.count > 0 && input.subjects.allPassed) {
    return { mood: 'hello', text: 'Wszystkie zaliczenia w semestrze odhaczone. Szacunek – teraz spokojnie.' };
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
    return { mood: 'hello', text: `${hi} Dodaj pierwszy przedmiot, a ja zajmę się liczeniem.` };
  }
  return { mood: 'sleep', text: jokeTime(v) ? SLEEP_LINES[1] : `${hi} ${SLEEP_LINES[0]}` };
}
