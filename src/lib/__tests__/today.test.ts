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
    expect(greeting(8, 'Ola')).toBe('Dzień dobry, Ola!');
    expect(greeting(14)).toBe('Cześć!');
    expect(greeting(20, 'Ola')).toBe('Dobry wieczór, Ola!');
    expect(greeting(2, 'Ola')).toBe('Hej, Ola!');
  });

  it('lista do zrobienia: poprawki, nieobecności, zagrożenia – pilne na górze', () => {
    const items = [item({ id: 1, score: 5, required: true, name: 'Kolokwium 2' }), item({ id: 2, score: null, previousScores: [4], name: 'Kolokwium 3' })];
    const summary = summarizeSubject({ absenceLimit: 2, passPercent: 60 }, [{ madeUp: false }], items);
    const todo = todoItems([{ id: 1, name: 'Anatomia', summary, assessments: items }]);
    expect(todo.map((t) => t.text)).toEqual([
      'Anatomia: Kolokwium 2 – do poprawy',
      'Anatomia: brakuje 15 pkt',
      'Anatomia: poprawka – Kolokwium 3 (wcześniej 4)',
      'Anatomia: do odrobienia 1 nieobecność',
    ]);
  });

  it('Kostek mówi o sprawdzianie dziś / jutro', () => {
    expect(todayLine({ hour: 8, name: 'Ola', today: [ev({})], tomorrow: [], todo: [] }).text).toBe(
      'Dzień dobry, Ola! Dziś kolokwium: Kolokwium 1. Dasz radę – trzymam kciuki!',
    );
    expect(todayLine({ hour: 8, today: [], tomorrow: [ev({ type: 'exam', title: 'Egzamin z anatomii' })], todo: [] }).text).toBe(
      'Dzień dobry! Jutro egzamin: Egzamin z anatomii. Krótka powtórka dziś?',
    );
    expect(todayLine({ hour: 8, today: [], tomorrow: [], todo: [] }).text).toBe('Dzień dobry! Dziś nic w kalendarzu. Spokojny dzień!');
  });
});
