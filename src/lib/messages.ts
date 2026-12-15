// Co mówi Kostek. Krótko, ciepło, konkretnie – i bez form zależnych od płci
// (unikamy „zrobiłeś/zrobiłaś”), żeby pasowało do każdego.

import {
  formatNumber,
  levelRank,
  pointsLevel,
  urgencyScore,
  type AbsenceSummary,
  type PointsSummary,
  type SubjectSummary,
} from './calc';
import { countPl } from './plural';
import type { Level } from './types';

export type KostekMood = 'happy' | 'worried' | 'concerned' | 'celebrating';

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
  const pts = pointsSentence(s.points);

  if (s.level === 'ok') {
    if (s.points.status === 'passed') {
      return { mood: 'celebrating', text: withName(`${subjectName}: punkty zaliczone! Brawo`, name) };
    }
    const tail = s.points.status === 'none' ? '' : ` ${pts}`;
    return { mood: 'happy', text: `${withName('Spokojnie, idzie dobrze', name)}${tail}` };
  }

  // Najpierw mówimy o tym, co jest gorsze.
  const ptsLevel = pointsLevel(s.points.status);
  const ptsPart = ptsLevel !== 'ok' ? pts : null;
  const absPart = s.absences.level !== 'ok' ? abs : null;
  const parts =
    levelRank(s.absences.level) > levelRank(ptsLevel) ? [absPart, ptsPart] : [ptsPart, absPart];
  return { mood: moodForLevel(s.level), text: parts.filter(Boolean).join(' ') };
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
    const allPassed = subjects.every((s) => s.summary.points.status === 'passed');
    if (allPassed) {
      return { mood: 'celebrating', text: withName('Wszystkie punkty zaliczone! Jestem z Ciebie dumny', name) };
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
