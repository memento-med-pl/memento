// Co mówi Kostek. Kostek to kolega z roku: ciepło, konkretnie, krótko (1–2 zdania),
// czasem z suchym, anatomicznym żartem. Najpierw konkret (liczby, przedmiot, termin),
// potem ewentualnie żart. Przy ostrzeżeniach bez żartów.

import {
  formatNumber,
  levelRank,
  pointsLevel,
  type AbsenceSummary,
  type GradesSummary,
  type PointsSummary,
  type RequiredSummary,
  type SubjectSummary,
} from './calc';
import { countPl, pluralPl } from './plural';
import { PASS_GRADE, type Level } from './types';

/**
 * Nastroje Kostka:
 * hello – powitanie, success – zaliczone, warning – uwaga,
 * study – nauka (zbliża się sprawdzian), sleep – spokój, brak terminów.
 */
export type KostekMood = 'hello' | 'success' | 'warning' | 'study' | 'sleep';

/** `strong` – opcjonalna druga linia, pogrubiona (np. najpilniejsza sprawa). */
export type KostekLine = { mood: KostekMood; text: string; strong?: string };

/** Forma, w jakiej Kostek się zwraca: żeńska albo męska. */
export type AddressForm = 'f' | 'm';

/** Jak Kostek mówi do użytkownika. `seed` decyduje, czy tym razem żartuje. */
export type Voice = { name?: string | null; form?: AddressForm; seed?: number };

/** Forma zależna od płci: g(v, 'zaliczyłaś', 'zaliczyłeś'). Domyślnie żeńska. */
export function g(v: Voice | undefined, feminine: string, masculine: string): string {
  return v?.form === 'm' ? masculine : feminine;
}

/** Żart najwyżej co trzeci raz – żeby się nie przejadł. */
export function jokeTime(v: Voice | undefined, every = 3): boolean {
  return (v?.seed ?? 1) % every === 0;
}

/** Numer dnia – zmienia żarty i warianty raz na dobę. */
export function daySeed(now: Date = new Date()): number {
  return Math.floor(now.getTime() / 86_400_000);
}

/** Wybór wariantu tekstu zależny od `seed`. */
export function pick<T>(v: Voice | undefined, options: T[]): T {
  return options[Math.abs(v?.seed ?? 0) % options.length];
}

export function moodForLevel(level: Level): KostekMood {
  return level === 'ok' ? 'hello' : 'warning';
}

/** „A, B i C” */
export function joinPl(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} i ${items[items.length - 1]}`;
}

// ---------- Oceny 2–5 ----------

const SAME: Record<string, string> = { '3': 'trójki', '3.5': '3,5', '4': 'czwórki', '4.5': '4,5', '5': 'piątki' };

/**
 * Czego trzeba z pozostałych ocen – po ludzku. 2 to niezaliczenie, więc nie mówimy
 * „potrzeba średnio 2,25”, tylko „wystarczą trójki”.
 */
export function neededGradeLabel(neededAverage: number, short = false): string {
  if (neededAverage <= PASS_GRADE) return 'wystarczą trójki';
  const need = formatNumber(Math.ceil(neededAverage * 100) / 100);
  if (short) return `potrzeba śr. ${need}`;
  const step = [3.5, 4, 4.5, 5].find((x) => neededAverage <= x + 1e-9);
  return step ? `potrzeba śr. ${need} (np. same ${SAME[String(step)]})` : `potrzeba śr. ${need}`;
}

// ---------- Zdania o wynikach ----------

/** Zdanie o punktach – np. „Masz 35 z 66 potrzebnych pkt. Brakuje 31, w grze jeszcze 60.” */
export function pointsSentence(p: PointsSummary): string {
  const e = formatNumber(p.earned);
  const t = formatNumber(p.threshold);
  switch (p.status) {
    case 'none':
      return 'Nie ma jeszcze żadnych wyników.';
    case 'passed':
      return `Punkty zaliczone: ${e} z ${t} potrzebnych.`;
    case 'impossible':
      return p.remaining > 0
        ? `Brakuje ${formatNumber(p.missing)} pkt, a w grze zostało tylko ${formatNumber(p.remaining)}. Trzeba zapytać o poprawę.`
        : `Brakuje ${formatNumber(p.missing)} pkt, a wszystkie zaliczenia już się odbyły. Trzeba zapytać o poprawę.`;
    default: {
      if (p.pendingCount === 1) {
        return `Brakuje ${formatNumber(p.missing)} pkt, a zostało jedno zaliczenie. Potrzeba z niego ${formatNumber(Math.ceil(p.neededPercent ?? 0))}%.`;
      }
      const left = countPl(p.pendingCount, 'zaliczenie', 'zaliczenia', 'zaliczeń');
      return `Brakuje ${formatNumber(p.missing)} pkt, a ${pluralPl(p.pendingCount, 'zostało', 'zostały', 'zostało')} ${left}. To średnio ${formatNumber(
        Math.ceil(p.neededPercent ?? 0),
      )}% z każdego.`;
    }
  }
}

/** Zdanie o średniej ocen – np. „Średnia 3,75. Z 2 pozostałych ocen wystarczą trójki.” */
export function gradesSentence(gs: GradesSummary): string {
  const avg = gs.average !== null ? `Średnia ${formatNumber(gs.average)}` : null;
  const target = formatNumber(gs.target);
  switch (gs.status) {
    case 'none':
      return 'Nie ma jeszcze żadnych ocen.';
    case 'passed':
      return gs.pendingCount === 0
        ? `${avg} – średnia zaliczona.`
        : `${avg}. Nawet przy najgorszych ocenach nie spadnie poniżej ${target}.`;
    case 'impossible':
      return gs.pendingCount === 0
        ? `${avg}, a potrzeba ${target}. Trzeba zapytać o poprawę.`
        : `${avg}, a nawet same piątki nie dadzą ${target}. Trzeba zapytać o poprawę.`;
    default: {
      const head = avg ? `${avg}. ` : '';
      const needed = gs.neededAverage ?? 0;
      if (gs.pendingCount === 1) {
        // jedna ocena – mówimy wprost, jaka
        const min = [3, 3.5, 4, 4.5, 5].find((x) => needed <= x + 1e-9) ?? 5;
        return min === PASS_GRADE
          ? `${head}Z ostatniej oceny wystarczy trójka.`
          : `${head}Z ostatniej oceny potrzeba co najmniej ${formatNumber(min)}.`;
      }
      const left = countPl(gs.pendingCount, 'pozostałej oceny', 'pozostałych ocen', 'pozostałych ocen');
      return `${head}Z ${left} ${neededGradeLabel(needed)}.`;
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
    ? `${list} do poprawy – musi być zaliczone.`
    : `Do poprawy: ${list} – muszą być zaliczone.`;
}

/** Zdanie o nieobecnościach albo null, gdy nie ma o czym mówić. */
export function absenceSentence(a: AbsenceSummary): string | null {
  if (a.notMadeUp === 0) return null;
  if (a.count > a.limit) {
    return `Limit nieobecności przekroczony: ${a.count} przy limicie ${a.limit}, do odrobienia: ${a.notMadeUp}. Trzeba porozmawiać z prowadzącym.`;
  }
  if (a.count > 0 && a.count >= a.limit && a.notMadeUp > 0) {
    return `Limit nieobecności wykorzystany (${a.count} z ${a.limit}), do odrobienia: ${a.notMadeUp}. Sprawdź zasady odrabiania.`;
  }
  if (a.notMadeUp > 0) {
    return `Do odrobienia: ${countPl(a.notMadeUp, 'nieobecność', 'nieobecności', 'nieobecności')}.`;
  }
  return null;
}

/**
 * Komentarz Kostka na ekranie przedmiotu. Kostek jest zawsze na górze:
 * gdy coś wymaga uwagi – konkret; gdy wszystko w porządku – spokojnie, bez fanfar
 * (świętuje tylko w chwili wpisania wyniku albo odrobienia nieobecności).
 */
export function subjectLine(subjectName: string, s: SubjectSummary, v?: Voice): KostekLine {
  if (s.level === 'ok') return { mood: 'hello', text: calmSentence(subjectName, s, v) };

  // Najpierw to, co poważniejsze. Przy ostrzeżeniach – same konkrety.
  const ptsLevel = pointsLevel(s.scoreStatus);
  const ptsPart = ptsLevel !== 'ok' ? scoreSentence(s) : null;
  const absPart = s.absences.level !== 'ok' ? absenceSentence(s.absences) : null;
  const parts = levelRank(s.absences.level) > levelRank(ptsLevel) ? [absPart, ptsPart] : [ptsPart, absPart];
  // Tylko najważniejsza sprawa – reszta jest w podsumowaniu pod spodem (max 2 zdania).
  const text = [requiredSentence(s.required), ...parts].find(Boolean) ?? '';
  return { mood: 'warning', text };
}

/** Spokojne zdanie, gdy w przedmiocie wszystko w porządku. */
function calmSentence(subjectName: string, s: SubjectSummary, v?: Voice): string {
  const base = s.mode === 'grades' ? s.grades.status : s.points.status;
  if (s.scoreStatus === 'passed') {
    const joke = jokeTime(v) ? ` ${subjectPassedJoke(v, subjectName)}` : '';
    return `${subjectName}: wszystko zaliczone. Możesz odetchnąć.${joke}`;
  }
  if (base === 'passed' && s.required.pending.length > 0) return `Próg już masz. ${requiredPendingSentence(s.required.pending)}`;
  if (base === 'none') return 'Nie ma jeszcze wyników. Wpisz pierwszy, a ja policzę resztę.';
  const calm = 'Spokojnie, idzie dobrze.';
  if (s.mode === 'grades') {
    const gs = s.grades;
    if (gs.pendingCount <= 1) return `${gradesSentence(gs)} ${calm}`;
    const head = gs.average !== null ? `Średnia ${formatNumber(gs.average)}. Z` : 'Z';
    const left = countPl(gs.pendingCount, 'pozostałej oceny', 'pozostałych ocen', 'pozostałych ocen');
    return `${head} ${left} ${neededGradeLabel(gs.neededAverage ?? 0, true)}. ${calm}`;
  }
  const p = s.points;
  const pct = formatNumber(Math.ceil(p.neededPercent ?? 0));
  return p.pendingCount === 1
    ? `Do progu zostało ${formatNumber(p.missing)} pkt, czyli ${pct}% z ostatniego zaliczenia. ${calm}`
    : `Do progu zostało ${formatNumber(p.missing)} pkt, czyli średnio ${pct}% z każdego zaliczenia. ${calm}`;
}

/** „Zostało jeszcze obowiązkowe: Kolokwium 3.” / „Zostały jeszcze obowiązkowe: Kolokwium 3 i Egzamin.” */
export function requiredPendingSentence(names: string[]): string {
  return `${names.length === 1 ? 'Zostało' : 'Zostały'} jeszcze obowiązkowe: ${joinPl(names)}.`;
}

/** Czy przedmiot to anatomia – wtedy Kostek ma też żarty anatomiczne. */
export function isAnatomy(subjectName: string | null | undefined): boolean {
  return /anatom/i.test(subjectName ?? '');
}

/** Wybór żartu: inna kolejka niż jokeTime, żeby nie wypadał wciąż ten sam. */
function pickJoke<T>(v: Voice | undefined, pool: T[]): T {
  return pool[Math.floor(Math.abs(v?.seed ?? 0) / 3) % pool.length];
}

/** Dopisek przy zaliczonym przedmiocie [33]. */
export function subjectPassedJoke(v: Voice | undefined, subjectName: string): string {
  const anat = ['Szkielet w pełni złożony.', 'Rzepka to największa kość trzeszczkowa. Trzeszczy, ale działa. Jak Ty w sesji.'];
  const general = ['Możesz już zapomnieć. A nie, czekaj – to medycyna. Do LEK-u.', 'Odłożone na półkę. Na razie.'];
  return pickJoke(v, isAnatomy(subjectName) ? [...anat, ...general] : general);
}

/** Żarty przy nauce do sprawdzianu [9]. Anatomiczne tylko przy anatomii. */
export function studyJoke(v: Voice | undefined, subjectName: string | null): string {
  const anat = [
    'Ja na kolokwium z kości mam łatwiej – ściągę noszę na sobie.',
    'Żyrafa ma tyle samo kręgów szyjnych co Ty. Ale nie musi znać ich nazw.',
    'Ponad połowa kości siedzi w rękach i stopach. Na kolokwium pytają też o resztę.',
    'Kość gnykowa nie łączy się z żadną inną kością. Ty się połącz z atlasem.',
    'Rodzisz się z prawie 300 kośćmi, a kończysz z 206. Z materiałem na kolokwium jest dokładnie odwrotnie.',
    'Czaszka noworodka ma ciemiączka. Twoja wiedza też ma jeszcze luki, ale zdążą zarosnąć.',
    `Rano jesteś o około centymetr ${g(v, 'wyższa', 'wyższy')} niż wieczorem, bo krążki międzykręgowe się rozprężają. Na kolokwium idź rano.`,
    'Mam kość ogonową. Ogona brak. Ewolucja też czasem nie dowozi.',
  ];
  const general = [
    'Powtórka w kawałkach wchodzi lepiej niż w całości. Coś o tym wiem – też jestem z kawałków.',
    'Im wcześniej zaczniesz, tym mniej nocy zarwiesz. Mówię jako ktoś, kto nie ma powiek.',
    'Atlas sam się nie przeczyta. Sprawdzałem.',
  ];
  return pickJoke(v, isAnatomy(subjectName) ? [...anat, ...general] : general);
}

/** Żarty przy wolnym tygodniu [14]/[43]. */
export const SLEEP_JOKES = [
  'Wolne od zaliczeń. Na medycynie to rzadki okaz – wykorzystaj.',
  'Wolne. Szpik pracuje dalej, Ty nie musisz.',
  'Nic na horyzoncie. Ja też idę spać.',
  'Wolne. Ja poleżę jak w prosektorium.',
];
export const QUIET_WEEK = 'W tym tygodniu żadnych zaliczeń. Odpocznij, kości też potrzebują regeneracji.';

export function sleepJoke(v: Voice | undefined): string {
  return pickJoke(v, SLEEP_JOKES);
}

/** „zaliczona” / „zaliczony” / „zaliczone” – zgodnie z pierwszym słowem nazwy przedmiotu. */
export function passedAdjective(subjectName: string): string {
  const first = subjectName.trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  if (first.endsWith('a')) return 'zaliczona';
  if (/[eoiy]$/.test(first)) return 'zaliczone';
  return 'zaliczony';
}

/** Zakładka „Nieobecności” [34]–[34c]. */
export function absencesTabLine(a: AbsenceSummary): KostekLine {
  if (a.count === 0) return { mood: 'success', text: 'Brak nieobecności. Tak trzymaj.' };
  if (a.count > a.limit) {
    return a.notMadeUp > 0
      ? { mood: 'warning', text: absenceSentence(a) ?? '' }
      : { mood: 'hello', text: `${a.count} przy limicie ${a.limit} – wszystko odrobione.` };
  }
  if (a.count === a.limit) {
    return { mood: a.notMadeUp > 0 ? 'warning' : 'hello', text: 'Limit wykorzystany. Każda kolejna nieobecność będzie do odrobienia.' };
  }
  return { mood: 'hello', text: `${a.count} z ${a.limit} dopuszczalnych. Jest jeszcze zapas.` };
}

export const LEVEL_LABEL: Record<Level, string> = {
  ok: 'spokojnie',
  warning: 'uwaga',
  danger: 'zagrożony',
};

// ---------- Teksty stałe ----------

export const KOSTEK_TEXT = {
  welcome: (v?: Voice) =>
    `Cześć, jestem Kostek. Pilnuję punktów, nieobecności i terminów, żebyś Ty nie ${g(v, 'musiała', 'musiał')}.`,
  welcomeNamed: (name: string) => `Miło Cię poznać, ${name}. Sprawdźmy, jak stoisz z zaliczeniami.`,
  install: 'Cześć. Dodaj mnie do ekranu początkowego – wtedy działam jak zwykła aplikacja, także bez internetu.',
  noSubjects: 'Nie ma jeszcze żadnych przedmiotów. Dodaj pierwszy, a ja zajmę się liczeniem.',
  noAbsences: 'Brak nieobecności. Tak trzymaj.',
  emptyCalendar: 'Kalendarz pusty. Dodaj pierwsze kolokwium albo egzamin, a będę ich pilnował.',
};
