import { summarizeSubject } from '../calc';
import type { CalendarEvent } from '../events';
import { greeting, todayLine, todoItems } from '../today';
import type { Assessment } from '../types';

const ev = (p: Partial<CalendarEvent>): CalendarEvent => ({
  id: 1, title: 'Kolokwium 1', type: 'colloquium', date: '2026-12-16', time: null, subjectId: 1,
  assessmentId: null, note: '', remind: false, countdown: true, notificationId: null, ...p,
});
const item = (p: Partial<Assessment>): Assessment => ({
  id: 1, subjectId: 1, category: 'K', name: 'Kolokwium 1', maxPoints: 20, score: null, required: false, previousScores: [], position: 0, ...p,
});

describe('ekran Dziś', () => {
  it('powitanie wg pory dnia', () => {
    expect(greeting(8, 'Ola')).toBe('Dzień dobry, Ola.');
    expect(greeting(14)).toBe('Cześć.');
    expect(greeting(20, 'Ola')).toBe('Dobry wieczór, Ola.');
    expect(greeting(2, 'Ola')).toBe('Hej, Ola.');
    expect(greeting(2, 'Ola', { seed: 3 })).toBe('Hej, Ola, nocna zmiana?');
    expect(greeting(8, 'Ola', { seed: 3 })).toBe('Dzień dobry, Ola.');
  });

  it('lista do zrobienia: poprawki, nieobecności, zagrożenia – pilne na górze', () => {
    const items = [item({ id: 1, score: 5, required: true, name: 'Kolokwium 2' }), item({ id: 2, score: null, previousScores: [4], name: 'Kolokwium 3' })];
    const summary = summarizeSubject({ absenceLimit: 2, passPercent: 60 }, [{ madeUp: false }], items);
    const todo = todoItems([{ id: 1, name: 'Anatomia', summary, assessments: items }]);
    expect(todo.map((t) => t.text)).toEqual([
      'Anatomia: Kolokwium 2 – do poprawy',
      'Anatomia: brakuje 15 pkt',
      'Anatomia: poprawka – Kolokwium 3 (pierwsze podejście: 4/20 pkt)',
      'Anatomia: do odrobienia 1 nieobecność',
    ]);
  });

  it('przekroczony limit nieobecności to jedna sprawa, nie dwie', () => {
    const summary = summarizeSubject({ absenceLimit: 1, passPercent: 60 }, [{ madeUp: false }, { madeUp: true }, { madeUp: false }], []);
    const todo = todoItems([{ id: 1, name: 'Anatomia', summary, assessments: [] }]);
    expect(todo.map((t) => t.text)).toEqual(['Anatomia: przekroczony limit nieobecności (do odrobienia 2 nieobecności)']);
  });

  const base = {
    hour: 8,
    voice: { name: 'Ola', seed: 1 },
    today: [] as CalendarEvent[],
    tomorrow: [] as CalendarEvent[],
    todo: [],
    next: null,
    subjectName: (id: number | null) => (id === 1 ? 'Anatomia' : null),
    subjects: { count: 2, allPassed: false },
  };

  it('nauka: sprawdzian dziś / jutro / w tym tygodniu', () => {
    expect(todayLine({ ...base, today: [ev({})] })).toEqual({ mood: 'study', text: 'Dziś kolokwium z anatomii. Powodzenia.' });
    expect(todayLine({ ...base, tomorrow: [ev({ type: 'exam', subjectId: null, title: 'Egzamin z angielskiego' })] }).text).toBe(
      'Jutro egzamin: Egzamin z angielskiego. Powtórka dziś wieczorem?',
    );
    const next = { event: ev({ date: '2026-12-20' }), subjectName: 'Anatomia', days: 4 };
    expect(todayLine({ ...base, next }).text).toBe('Za 4 dni kolokwium z anatomii. Dobry moment, żeby zacząć.');
    expect(todayLine({ ...base, next: { ...next, days: 7 }, voice: { seed: 3 } }).text).toMatch(/^Za tydzień kolokwium z anatomii\. \S/);
    expect(todayLine({ ...base, next: { ...next, days: 2 } }).text).toBe('Pojutrze kolokwium z anatomii. Dobry moment, żeby zacząć.');
    expect(todayLine({ ...base, next, retakeOf: () => 'Kolokwium 2' }).text).toBe(
      'Za 4 dni poprawka: Kolokwium 2 z anatomii. To ważne podejście – zacznij powtórkę już dziś.',
    );
    expect(todayLine({ ...base, today: [ev({}), ev({ id: 2, type: 'entry_test', subjectId: 1 })] }).text).toBe(
      'Dziś 2 sprawdziany: kolokwium z anatomii i wejściówka z anatomii. Powodzenia.',
    );
    // późnym wieczorem przed sprawdzianem: idź spać
    const late = todayLine({ ...base, hour: 23, tomorrow: [ev({})] });
    expect(late.mood).toBe('sleep');
    expect(late.text).toMatch(/^Jutro kolokwium z anatomii\. (Ja nie mam mózgu|Sen też)/);
  });

  it('uwaga: liczba spraw zgadza się z listą „Do zrobienia”', () => {
    const todo = [
      { key: 'a', subjectId: 1, text: 'Biochemia: brakuje 35 pkt', level: 'danger' as const },
      { key: 'b', subjectId: 2, text: 'Anatomia: do odrobienia 1 nieobecność', level: 'warning' as const },
    ];
    expect(todayLine({ ...base, todo })).toEqual({
      mood: 'warning',
      text: '2 sprawy do ogarnięcia. Najpilniejsza:',
      strong: 'Biochemia: brakuje 35 pkt',
    });
    expect(todayLine({ ...base, todo: [todo[1]] }).text).toBe('Anatomia: do odrobienia 1 nieobecność. Szczegóły niżej.');
  });

  it('sen: brak terminów w najbliższym czasie', () => {
    expect(todayLine(base)).toEqual({
      mood: 'sleep',
      text: 'Dzień dobry, Ola. Żadnych zaliczeń na horyzoncie. Odpocznij, kości też potrzebują regeneracji.',
    });
    expect(todayLine({ ...base, voice: { seed: 3 } }).text).toMatch(/^(Wolne|Nic na horyzoncie)/);
    const far = { event: ev({ date: '2027-01-12' }), subjectName: 'Anatomia', days: 27 };
    expect(todayLine({ ...base, next: far }).text).toMatch(/^Dzień dobry, Ola\. Spokój w kalendarzu\. Najbliższy termin: kolokwium z anatomii, /);
  });

  it('sukces: wszystko zaliczone', () => {
    const text = 'Wszystkie zaliczenia w semestrze odhaczone. Szacunek. Teraz możesz odpocząć.';
    expect(todayLine({ ...base, subjects: { count: 3, allPassed: true }, celebrate: true })).toEqual({ mood: 'success', text });
    expect(todayLine({ ...base, subjects: { count: 3, allPassed: true } })).toEqual({ mood: 'hello', text });
  });
});
