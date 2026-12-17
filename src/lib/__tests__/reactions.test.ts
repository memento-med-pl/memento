import { reactionForScore } from '../reactions';

const base = { maxPoints: 5, mode: 'grades' as const, passPercent: 60, required: false, itemName: 'Kolokwium 1', subjectName: 'Łacina' };

describe('Kostek reaguje na wynik', () => {
  it('sukces przy dobrej ocenie – czasem z żartem', () => {
    const r = reactionForScore({ ...base, score: 5, voice: { seed: 1 } });
    expect(r.mood).toBe('success');
    expect(r.text).toBe('Piątka – Kolokwium 1, Łacina. Zrobiłaś to porządnie.');
    expect(reactionForScore({ ...base, score: 5, voice: { seed: 1, form: 'm' } }).text).toContain('Zrobiłeś');
    expect(reactionForScore({ ...base, score: 4, voice: { seed: 3 } }).text).toMatch(/Mocny wynik|zagrzechotały/);
  });

  it('zaliczone – odhacza', () => {
    const r = reactionForScore({ ...base, score: 3.5 });
    expect(r.mood).toBe('success');
    expect(r.text).toBe('Zaliczone: Trzy i pół – Kolokwium 1, Łacina. Odhaczam.');
  });

  it('niezaliczone: konkret i plan, bez bagatelizowania', () => {
    const r = reactionForScore({ ...base, score: 2, required: true });
    expect(r.mood).toBe('warning');
    expect(r.text).toBe('Dwójka – Kolokwium 1, Łacina. To musi być zaliczone, więc zaplanuj poprawkę.');
    expect(reactionForScore({ ...base, score: 2 }).text).toContain('Liczy się całość');
  });

  it('punkty: próg i 80%', () => {
    const pts = { ...base, mode: 'points' as const, maxPoints: 20 };
    expect(reactionForScore({ ...pts, score: 11 }).mood).toBe('warning');
    expect(reactionForScore({ ...pts, score: 12 }).mood).toBe('success');
    expect(reactionForScore({ ...pts, score: 16, voice: { seed: 1 } }).text).toBe('16/20 pkt – Kolokwium 1, Łacina. Zrobiłaś to porządnie.');
  });

  it('zaliczona poprawka', () => {
    expect(reactionForScore({ ...base, score: 3, retake: true }).text).toBe('Poprawka zaliczona: Trójka – Kolokwium 1, Łacina. Odhaczam.');
  });
});

describe('reakcja na odrobioną nieobecność', () => {
  const { reactionForMadeUp } = require('../reactions');
  it('mówi „super” i ile jeszcze zostało', () => {
    expect(reactionForMadeUp({ subjectName: 'Anatomia', left: 2, voice: { seed: 1 } }).text).toBe(
      'Super, odrobione! Anatomia: do odrobienia zostały jeszcze 2 nieobecności.',
    );
    const all = reactionForMadeUp({ subjectName: 'Anatomia', left: 0, voice: { seed: 1 } });
    expect(all).toMatchObject({ mood: 'success', text: 'Super! Anatomia: wszystkie nieobecności odrobione. Dobra robota.' });
  });
});

describe('reakcje – nowe sytuacje', () => {
  const { reactionForScore, reactionForAbsence } = require('../reactions');
  const base = { score: 15, maxPoints: 20, mode: 'points', passPercent: 60, required: false, itemName: 'Kolokwium 2', subjectName: 'Anatomia', voice: { seed: 1 } };
  const change = { closes: false, threshold: false, requiredPending: [], impossible: false };

  it('wynik zamyka przedmiot – konfetti', () => {
    expect(reactionForScore({ ...base, change: { ...change, closes: true } })).toMatchObject({ mood: 'success', text: 'Anatomia zaliczona w całości!' });
    expect(reactionForScore({ ...base, subjectName: 'Język angielski', change: { ...change, closes: true } }).text).toBe('Język angielski zaliczony w całości!');
  });

  it('próg osiągnięty, zostało obowiązkowe', () => {
    expect(reactionForScore({ ...base, change: { ...change, threshold: true, requiredPending: ['Kolokwium 3'] } }).text).toBe(
      'Anatomia: próg osiągnięty. Zostało jeszcze obowiązkowe: Kolokwium 3.',
    );
  });

  it('poprawka niezaliczona i „już się nie da”', () => {
    expect(reactionForScore({ ...base, score: 8, retake: true }).text).toBe(
      'Poprawka niezaliczona: 8/20 pkt – Kolokwium 2, Anatomia. Sprawdź u prowadzącego, czy jest kolejny termin.',
    );
    expect(reactionForScore({ ...base, score: 8, change: { ...change, impossible: true } }).text).toContain('progu z samych punktów już się nie osiągnie');
  });

  it('dodana nieobecność: zapas / ostatnia / ponad limit', () => {
    expect(reactionForAbsence({ subjectName: 'Anatomia', count: 1, limit: 2 }).text).toBe('Zapisane. 1 z 2 dopuszczalnych.');
    expect(reactionForAbsence({ subjectName: 'Anatomia', count: 2, limit: 2 }).text).toBe('Zapisane. To była ostatnia dopuszczalna nieobecność z anatomii.');
    expect(reactionForAbsence({ subjectName: 'Anatomia', count: 3, limit: 2 })).toMatchObject({ mood: 'warning', text: 'Limit przekroczony. Ta nieobecność będzie do odrobienia.' });
  });
});
