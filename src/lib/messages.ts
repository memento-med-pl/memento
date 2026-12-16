// Co mówi Kostek. Krótko, ciepło, konkretnie – i bez form zależnych od płci
// (unikamy „zrobiłeś/zrobiłaś”), żeby pasowało do każdego.

import {
  formatNumber,
  levelRank,
  pointsLevel,
  urgencyScore,
  type AbsenceSummary,
  type GradesSummary,
  type PointsSummary,
  type RequiredSummary,
  type SubjectSummary,
} from './calc';
import { countPl } from './plural';
import type { Level } from './types';

export type KostekMood = 'happy' | 'worried' | 'concerned' | 'celebrating' | 'sad';

export type KostekLine = { mood: KostekMood; text: string };

/** „Hej, Ola!” albo „Hej!” gdy brak imienia. */
export function greet(name?: string | null): string {
  const n = name?.trim();
  return n ? `Hej, ${n}!` : 'Hej!';
}

/** Dokleja imię na końcu zdania: „Tak trzymaj, Ola!” */
function withName(sentence: string, name?: string | null, end = '!'): string {
  const n = name?.trim();
  return n ? `${sentence}, ${n}${end}` : `${sentence}${end}`;
}

export function moodForLevel(level: Level): KostekMood {
  if (level === 'danger') return 'worried';
  if (level === 'warning') return 'concerned';
  return 'happy';
}

/** Zdanie o punktach – np. „Brakuje 12 pkt z 40 możliwych, czyli średnio 30% z każdego kolejnego zaliczenia.” */
export function pointsSentence(p: PointsSummary): string {
  switch (p.status) {
    case 'none':
      return 'Nie ma jeszcze żadnych zaliczeń punktowych.';
    case 'passed':
      return `Punkty zaliczone: ${formatNumber(p.earned)} z ${formatNumber(p.threshold)} potrzebnych.`;
    case 'impossible':
      return `Brakuje ${formatNumber(p.missing)} pkt, a do zdobycia zostało tylko ${formatNumber(
        p.remaining,
      )}. Z samych punktów się nie da – warto zapytać o poprawę.`;
    default:
      return `Brakuje ${formatNumber(p.missing)} pkt z ${formatNumber(
        p.remaining,
      )} możliwych, czyli średnio ${formatNumber(Math.ceil(p.neededPercent ?? 0))}% z każdego kolejnego zaliczenia.`;
  }
}

/** Zdanie o średniej ocen – np. „Średnia 3,5. Żeby mieć 3, potrzeba średnio 2,75 z 2 pozostałych ocen.” */
export function gradesSentence(g: GradesSummary): string {
  const avg = g.average !== null ? `Średnia ${formatNumber(g.average)}` : null;
  const target = formatNumber(g.target);
  switch (g.status) {
    case 'none':
      return 'Nie ma jeszcze żadnych ocen.';
    case 'passed':
      return g.pendingCount === 0
        ? `${avg} – średnia zaliczona!`
        : `${avg} – nawet najgorszy scenariusz nie zejdzie poniżej ${target}.`;
    case 'impossible':
      return g.pendingCount === 0
        ? `${avg}, a do zaliczenia trzeba ${target}. Warto zapytać o poprawę.`
        : `${avg}, a nawet same piątki z pozostałych nie dadzą ${target}. Warto zapytać o poprawę.`;
    default: {
      const left = countPl(g.pendingCount, 'pozostałej oceny', 'pozostałych ocen', 'pozostałych ocen');
      const need = formatNumber(Math.ceil((g.neededAverage ?? 0) * 100) / 100);
      return avg
        ? `${avg}. Żeby mieć ${target}, potrzeba średnio ${need} z ${left}.`
        : `Żeby mieć średnią ${target}, potrzeba średnio ${need} z ${countPl(g.pendingCount, 'oceny', 'ocen', 'ocen')}.`;
    }
  }
}

/** Zdanie o wynikach – punkty albo średnia, zależnie od trybu przedmiotu. */
export function scoreSentence(s: SubjectSummary): string {
  return s.mode === 'grades' ? gradesSentence(s.grades) : pointsSentence(s.points);
}

/** „Kolokwium 2 do poprawy – musi być zaliczone.” albo null. */
export function requiredSentence(r: RequiredSummary): string | null {
  if (r.failed.length === 0) return null;
  const list = joinPl(r.failed);
  return r.failed.length === 1
    ? `${list} – do poprawy, musi być zaliczone.`
    : `Do poprawy: ${list} – muszą być zaliczone.`;
}

/** „A, B i C” */
function joinPl(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} i ${items[items.length - 1]}`;
}

/** Zdanie o nieobecnościach albo null, gdy nie ma o czym mówić. */
export function absenceSentence(a: AbsenceSummary): string | null {
  if (a.count > a.limit) {
    return `Limit nieobecności przekroczony: ${a.count} z ${a.limit}. Najlepiej porozmawiać z prowadzącym.`;
  }
  if (a.count > 0 && a.count >= a.limit) {
    const extra = a.notMadeUp > 0 ? ` Do odrobienia: ${a.notMadeUp}.` : '';
    return `Cały limit nieobecności wykorzystany (${a.count} z ${a.limit}).${extra}`;
  }
  if (a.notMadeUp > 0) {
    return `Do odrobienia: ${countPl(a.notMadeUp, 'nieobecność', 'nieobecności', 'nieobecności')}.`;
  }
  return null;
}

/** Komentarz Kostka do jednego przedmiotu (ekran szczegółów). */
export function subjectLine(
  subjectName: string,
  s: SubjectSummary,
  name?: string | null,
): KostekLine {
  const abs = absenceSentence(s.absences);
  const pts = scoreSentence(s);
  const req = requiredSentence(s.required);
  const what = s.mode === 'grades' ? 'średnia zaliczona' : 'punkty zaliczone';

  if (s.level === 'ok') {
    if (s.scoreStatus === 'passed') {
      return { mood: 'celebrating', text: withName(`${subjectName}: ${what}! Brawo`, name) };
    }
    const base = s.mode === 'grades' ? s.grades.status : s.points.status;
    if (base === 'passed' && s.required.pending.length > 0) {
      const left = joinPl(s.required.pending);
      return {
        mood: 'happy',
        text: `${withName('Wyniki są dobre', name)} Zostało jeszcze do zaliczenia: ${left}.`,
      };
    }
    const tail = base === 'none' ? '' : ` ${pts}`;
    return { mood: 'happy', text: `${withName('Spokojnie, idzie dobrze', name)}${tail}` };
  }

  // Najpierw mówimy o tym, co jest gorsze.
  const ptsLevel = pointsLevel(s.scoreStatus);
  const ptsPart = ptsLevel !== 'ok' ? pts : null;
  const absPart = s.absences.level !== 'ok' ? abs : null;
  const parts =
    levelRank(s.absences.level) > levelRank(ptsLevel) ? [absPart, ptsPart] : [ptsPart, absPart];
  return { mood: moodForLevel(s.level), text: [req, ...parts].filter(Boolean).join(' ') };
}

/** Komentarz Kostka na ekranie głównym – o najpilniejszej sprawie. */
export function homeLine(
  subjects: { name: string; summary: SubjectSummary }[],
  name?: string | null,
): KostekLine {
  if (subjects.length === 0) {
    return {
      mood: 'happy',
      text: `${greet(name)} Dodajmy pierwszy przedmiot – przeprowadzę Cię krok po kroku.`,
    };
  }

  const sorted = [...subjects].sort((a, b) => urgencyScore(b.summary) - urgencyScore(a.summary));
  const top = sorted[0];

  if (top.summary.level === 'ok') {
    const allPassed = subjects.every((s) => s.summary.scoreStatus === 'passed');
    if (allPassed) {
      return { mood: 'celebrating', text: withName('Wszystko zaliczone! Jestem z Ciebie dumny', name) };
    }
    return { mood: 'happy', text: `${greet(name)} Wszystko pod kontrolą. Tak trzymaj!` };
  }

  const detail = subjectLine(top.name, top.summary, name).text;
  const others = sorted.filter((s) => s !== top && s.summary.level !== 'ok').length;
  const more =
    others > 0 ? ` (I jeszcze ${countPl(others, 'przedmiot', 'przedmioty', 'przedmiotów')} do pilnowania.)` : '';
  return {
    mood: moodForLevel(top.summary.level),
    text: `${greet(name)} ${top.name} wymaga uwagi. ${detail}${more}`,
  };
}

export const LEVEL_LABEL: Record<Level, string> = {
  ok: 'spokojnie',
  warning: 'uwaga',
  danger: 'zagrożony',
};

/**
 * Ekran główny z przypomnieniem o najbliższym sprawdzianie
 * (np. „Pojutrze kolokwium z anatomii!”). Przypomnienie na 0–2 dni idzie na początek,
 * dalsze – na koniec.
 */
export function homeLineWithReminder(
  subjects: { name: string; summary: SubjectSummary }[],
  name: string | null | undefined,
  reminder: { text: string; days: number } | null,
): KostekLine {
  const base = homeLine(subjects, name);
  if (!reminder) return base;
  const hello = greet(name);
  const rest = base.text.startsWith(hello) ? base.text.slice(hello.length).trim() : base.text;
  const calm = subjects.length > 0 && rest === 'Wszystko pod kontrolą. Tak trzymaj!';
  if (reminder.days <= 2) {
    return { mood: base.mood, text: calm || subjects.length === 0 ? `${hello} ${reminder.text}` : `${hello} ${reminder.text} ${rest}` };
  }
  return { mood: base.mood, text: `${hello} ${rest} ${reminder.text}`.replace(/\s+/g, ' ') };
}
