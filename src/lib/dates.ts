// Proste operacje na datach w formacie RRRR-MM-DD (czas lokalny, bez stref).

const MONTHS_GEN = [
  'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
  'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia',
];
export const MONTHS_NOM = [
  'styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec',
  'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień',
];
const WEEKDAYS_SHORT = ['niedz.', 'pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.'];
/** Od poniedziałku – do nagłówków kalendarza. */
export const WEEKDAYS_MIN = ['pn', 'wt', 'śr', 'cz', 'pt', 'so', 'nd'];

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Różnica w dniach: b − a (np. jutro − dziś = 1). */
export function diffDays(a: string, b: string): number {
  const ms = parseISODate(b).getTime() - parseISODate(a).getTime();
  return Math.round(ms / 86_400_000);
}

/** „15 grudnia 2026” (rok pomijany, gdy bieżący). */
export function formatDateLong(iso: string, now: Date = new Date()): string {
  const d = parseISODate(iso);
  const base = `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
  return d.getFullYear() === now.getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

/** „wt., 15 grudnia” */
export function formatDateWithWeekday(iso: string, now: Date = new Date()): string {
  const d = parseISODate(iso);
  return `${WEEKDAYS_SHORT[d.getDay()]} ${formatDateLong(iso, now)}`;
}

/** „dziś”, „wczoraj”, „jutro”, „pojutrze” albo data. */
export function relativeDay(iso: string, now: Date = new Date()): string {
  const diff = diffDays(todayISO(now), iso);
  if (diff === 0) return 'dziś';
  if (diff === -1) return 'wczoraj';
  if (diff === 1) return 'jutro';
  if (diff === 2) return 'pojutrze';
  return formatDateWithWeekday(iso, now);
}
