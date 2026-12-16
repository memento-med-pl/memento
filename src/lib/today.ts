// Ekran „Dziś”: powitanie wg pory dnia, lista spraw do załatwienia i zdanie Kostka.

import { effectiveScore, formatNumber, retakePending, type SubjectSummary } from './calc';
import { EVENT_TYPES, isTest, type CalendarEvent } from './events';
import type { KostekLine } from './messages';
import { countPl } from './plural';
import type { Assessment, Level } from './types';

export function greeting(hour: number, name?: string | null): string {
  const n = name?.trim();
  const hello = hour >= 5 && hour < 12 ? 'Dzień dobry' : hour >= 12 && hour < 18 ? 'Cześć' : hour >= 18 && hour < 23 ? 'Dobry wieczór' : 'Hej';
  return n ? `${hello}, ${n}!` : `${hello}!`;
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
    if (ab.count > ab.limit) {
      out.push({ key: `${s.id}-abs-over`, subjectId: s.id, text: `${s.name}: przekroczony limit nieobecności`, level: 'danger' });
    }
    if (ab.notMadeUp > 0) {
      out.push({
        key: `${s.id}-abs`,
        subjectId: s.id,
        text: `${s.name}: do odrobienia ${countPl(ab.notMadeUp, 'nieobecność', 'nieobecności', 'nieobecności')}`,
        level: 'warning',
      });
    }
    if (sum.scoreStatus === 'impossible' || sum.scoreStatus === 'danger') {
      const text =
        sum.mode === 'grades'
          ? sum.scoreStatus === 'impossible'
            ? `${s.name}: średnia poniżej ${formatNumber(sum.grades.target)}`
            : `${s.name}: potrzeba średnio ${formatNumber(Math.ceil((sum.grades.neededAverage ?? 0) * 100) / 100)}`
          : sum.scoreStatus === 'impossible'
            ? `${s.name}: z samych punktów się nie da`
            : `${s.name}: brakuje ${formatNumber(sum.points.missing)} pkt`;
      out.push({ key: `${s.id}-score`, subjectId: s.id, text, level: 'danger' });
    }
  }
  const rank: Record<Level, number> = { danger: 0, warning: 1, ok: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

/** Co mówi Kostek rano. */
export function todayLine(input: {
  hour: number;
  name?: string | null;
  today: CalendarEvent[];
  tomorrow: CalendarEvent[];
  todo: TodoItem[];
}): KostekLine {
  const hi = greeting(input.hour, input.name);
  const testToday = input.today.find((e) => isTest(e.type));
  const testTomorrow = input.tomorrow.find((e) => isTest(e.type));
  if (testToday) {
    return { mood: 'concerned', text: `${hi} Dziś ${EVENT_TYPES[testToday.type].noun}: ${testToday.title}. Dasz radę – trzymam kciuki!` };
  }
  if (testTomorrow) {
    return { mood: 'concerned', text: `${hi} Jutro ${EVENT_TYPES[testTomorrow.type].noun}: ${testTomorrow.title}. Krótka powtórka dziś?` };
  }
  const dangers = input.todo.filter((t) => t.level === 'danger').length;
  if (dangers > 0) {
    return { mood: 'worried', text: `${hi} Mamy ${countPl(dangers, 'pilną sprawę', 'pilne sprawy', 'pilnych spraw')} – rzuć okiem poniżej.` };
  }
  if (input.today.length > 0) {
    return { mood: 'happy', text: `${hi} Dziś w planie: ${countPl(input.today.length, 'wpis', 'wpisy', 'wpisów')}. Miłego dnia!` };
  }
  return { mood: 'happy', text: `${hi} Dziś nic w kalendarzu. Spokojny dzień!` };
}
