// Kalendarz: typy wpisów, odliczanie dni, grupowanie „Najbliższe”
// i przypomnienia Kostka. Czyste funkcje – bez React Native.

import { addDays, diffDays, parseISODate, todayISO } from './dates';

export type EventType = 'class' | 'practice' | 'entry_test' | 'colloquium' | 'exam' | 'topic' | 'other';

export type CalendarEvent = {
  id: number;
  title: string;
  type: EventType;
  /** RRRR-MM-DD */
  date: string;
  /** GG:MM albo null (cały dzień) */
  time: string | null;
  subjectId: number | null;
  /** Powiązana pozycja punktowa (wejściówka/kolokwium/egzamin). */
  assessmentId: number | null;
  note: string;
  /** Przypomnienie dzień wcześniej. */
  remind: boolean;
  /** Pokazuj odliczanie na ekranie głównym. */
  countdown: boolean;
  notificationId: string | null;
};

export type EventTypeInfo = {
  label: string;
  /** Mała litera, do zdań Kostka: „Jutro kolokwium z …” */
  noun: string;
  color: string;
  icon: string;
  /** Sprawdzian – można połączyć z punktami, domyślnie odliczanie. */
  isTest: boolean;
};

export const EVENT_TYPES: Record<EventType, EventTypeInfo> = {
  class: { label: 'Zajęcia', noun: 'zajęcia', color: '#4C8DFF', icon: 'school-outline', isTest: false },
  practice: { label: 'Praktyki', noun: 'praktyki', color: '#14B8A6', icon: 'medkit-outline', isTest: false },
  entry_test: { label: 'Wejściówka', noun: 'wejściówka', color: '#F5A524', icon: 'flash-outline', isTest: true },
  colloquium: { label: 'Kolokwium', noun: 'kolokwium', color: '#F76B15', icon: 'document-text-outline', isTest: true },
  exam: { label: 'Egzamin', noun: 'egzamin', color: '#E5484D', icon: 'trophy-outline', isTest: true },
  topic: { label: 'Temat do nauczenia', noun: 'temat do nauczenia', color: '#D6409F', icon: 'book-outline', isTest: false },
  other: { label: 'Inne', noun: 'wpis', color: '#8B8D98', icon: 'ellipse-outline', isTest: false },
};

export const EVENT_TYPE_ORDER: EventType[] = ['class', 'practice', 'entry_test', 'colloquium', 'exam', 'topic', 'other'];

export function isTest(type: EventType): boolean {
  return EVENT_TYPES[type].isTest;
}

// ---------- Odliczanie ----------

export type Countdown = {
  /** Dni do wpisu (ujemne = minęło). */
  days: number;
  /** „dziś”, „jutro”, „pojutrze”, „za 5 dni”, „wczoraj”, „3 dni temu” */
  label: string;
  /** Duża liczba na plakietce (0 = dziś). */
  big: string;
  /** Podpis pod liczbą: „dni”, „dzień”, „dziś”. */
  unit: string;
};

export function countdown(date: string, today: string = todayISO()): Countdown {
  const days = diffDays(today, date);
  let label: string;
  if (days === 0) label = 'dziś';
  else if (days === 1) label = 'jutro';
  else if (days === 2) label = 'pojutrze';
  else if (days > 2) label = `za ${days} dni`;
  else if (days === -1) label = 'wczoraj';
  else label = `${-days} dni temu`;

  const n = Math.abs(days);
  return {
    days,
    label,
    big: days === 0 ? '!' : String(n),
    unit: days === 0 ? 'dziś' : n === 1 ? 'dzień' : 'dni',
  };
}

// ---------- „Najbliższe” ----------

export type EventSection<T> = { key: string; title: string; data: T[] };

/** Koniec bieżącego tygodnia (niedziela) – tydzień od poniedziałku. */
export function endOfWeek(today: string): string {
  const dow = parseISODate(today).getDay(); // 0 = niedziela
  return addDays(today, dow === 0 ? 0 : 7 - dow);
}

export function compareEvents(a: Pick<CalendarEvent, 'date' | 'time' | 'id'>, b: Pick<CalendarEvent, 'date' | 'time' | 'id'>) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  // wpisy całodniowe przed godzinowymi
  const ta = a.time ?? '';
  const tb = b.time ?? '';
  if (ta !== tb) return ta < tb ? -1 : 1;
  return a.id - b.id;
}

/** Dziś / Jutro / Ten tydzień / Później – tylko przyszłe (od dziś). */
export function groupUpcoming<T extends Pick<CalendarEvent, 'date' | 'time' | 'id'>>(
  events: T[],
  today: string = todayISO(),
): EventSection<T>[] {
  const tomorrow = addDays(today, 1);
  const weekEnd = endOfWeek(today);
  const sections: EventSection<T>[] = [
    { key: 'today', title: 'Dziś', data: [] },
    { key: 'tomorrow', title: 'Jutro', data: [] },
    { key: 'week', title: 'Ten tydzień', data: [] },
    { key: 'later', title: 'Później', data: [] },
  ];
  for (const e of [...events].sort(compareEvents)) {
    if (e.date < today) continue;
    if (e.date === today) sections[0].data.push(e);
    else if (e.date === tomorrow) sections[1].data.push(e);
    else if (e.date <= weekEnd) sections[2].data.push(e);
    else sections[3].data.push(e);
  }
  return sections.filter((s) => s.data.length > 0);
}

// ---------- Kostek przypomina ----------

const GENITIVE: Record<string, string> = {
  anatomia: 'anatomii',
  histologia: 'histologii',
  biochemia: 'biochemii',
  'chemia medyczna': 'chemii medycznej',
  biofizyka: 'biofizyki',
  'biologia molekularna': 'biologii molekularnej',
  fizjologia: 'fizjologii',
  łacina: 'łaciny',
};

/**
 * Dopełniacz nazwy przedmiotu: „Anatomia” → „anatomii”, „Chemia medyczna” → „chemii medycznej”.
 * Zwraca null, gdy reguły nie są pewne (wtedy Kostek mówi inaczej).
 */
export function subjectGenitive(name: string): string | null {
  const lower = name.trim().toLowerCase();
  if (!lower) return null;
  if (GENITIVE[lower]) return GENITIVE[lower];

  const words = lower.split(/\s+/);
  const out: string[] = [];
  for (const [i, w] of words.entries()) {
    if (i === 0) {
      if (w.endsWith('ia')) out.push(w.slice(0, -1) + 'i');
      else if (w.endsWith('ja')) out.push(w.slice(0, -1) + 'i');
      else if (w.endsWith('ka') || w.endsWith('ga')) out.push(w.slice(0, -1) + 'i');
      else if (w.endsWith('a')) out.push(w.slice(0, -1) + 'y');
      else return null;
    } else {
      // przymiotnik żeński: medyczna → medycznej, kliniczna → klinicznej, polska → polskiej
      if (w.endsWith('ka') || w.endsWith('ga')) out.push(w.slice(0, -1) + 'iej');
      else if (w.endsWith('a')) out.push(w.slice(0, -1) + 'ej');
      else return null;
    }
  }
  return out.join(' ');
}

/** „z” albo „ze” (ze statystyki, ze zdrowia publicznego). */
export function zPreposition(word: string): 'z' | 'ze' {
  return /^[szśźżwf][^aąeęioóuy]/i.test(word) ? 'ze' : 'z';
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** „kolokwium z anatomii” albo „kolokwium: Kolokwium 2”, gdy nazwy przedmiotu nie umiemy odmienić. */
export function eventPhrase(event: Pick<CalendarEvent, 'type' | 'title'>, subjectName: string | null): string {
  const noun = EVENT_TYPES[event.type].noun;
  const gen = subjectName ? subjectGenitive(subjectName) : null;
  return gen && event.type !== 'other' ? `${noun} ${zPreposition(gen)} ${gen}` : `${noun}: ${event.title}`;
}

/**
 * Zdanie przypominające o wpisie, np. „Pojutrze kolokwium z anatomii.”
 */
export function reminderSentence(
  event: Pick<CalendarEvent, 'type' | 'title' | 'date'>,
  subjectName: string | null,
  today: string = todayISO(),
): string {
  const cd = countdown(event.date, today);
  const what = eventPhrase(event, subjectName);
  if (cd.days === 0) return `Dziś ${what}. Powodzenia.`;
  if (cd.days < 0) return `${capitalize(what)} – ${cd.label}.`;
  return `${capitalize(cd.label)} ${what}.`;
}

/** Najbliższy sprawdzian (od dziś) w ciągu `withinDays` dni. */
export function nextTest<T extends Pick<CalendarEvent, 'type' | 'date' | 'time' | 'id'>>(
  events: T[],
  today: string = todayISO(),
  withinDays = 7,
): T | null {
  const limit = addDays(today, withinDays);
  const tests = events.filter((e) => isTest(e.type) && e.date >= today && e.date <= limit).sort(compareEvents);
  return tests[0] ?? null;
}

/** Wpisy do odliczania na ekranie głównym: przyszłe, z włączonym odliczaniem. */
export function countdownEvents<T extends Pick<CalendarEvent, 'countdown' | 'date' | 'time' | 'id'>>(
  events: T[],
  today: string = todayISO(),
  max = 4,
): T[] {
  return events.filter((e) => e.countdown && e.date >= today).sort(compareEvents).slice(0, max);
}

// ---------- Powiadomienia ----------

/** Kiedy przypomnieć: dzień przed wpisem o 18:00. null, jeśli ten moment już minął. */
export function reminderMoment(date: string, now: Date = new Date()): Date | null {
  const d = parseISODate(addDays(date, -1));
  d.setHours(18, 0, 0, 0);
  return d.getTime() > now.getTime() ? d : null;
}

// ---------- Kalendarz miesięczny ----------

/** Siatka miesiąca od poniedziałku: tablica tygodni, null = puste pole. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7; // pon = 0
  const cells: (string | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** Typ wpisu na podstawie grupy punktów („Wejściówki” → wejściówka). */
export function typeForCategory(category: string): EventType {
  const c = category.toLowerCase();
  if (c.includes('wejściów') || c.includes('wejsciow')) return 'entry_test';
  if (c.includes('kolok')) return 'colloquium';
  if (c.includes('egzamin')) return 'exam';
  return 'other';
}

/** Domyślny tytuł, gdy pole zostawiono puste: „Kolokwium – Anatomia”. */
export function defaultTitle(type: EventType, subjectName: string | null): string {
  const label = EVENT_TYPES[type].label;
  return subjectName ? `${label} – ${subjectName}` : label;
}
