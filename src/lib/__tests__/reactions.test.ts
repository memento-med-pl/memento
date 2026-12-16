import { reactionForScore } from '../reactions';

const base = { maxPoints: 5, mode: 'grades' as const, passPercent: 60, required: false, itemName: 'Kolokwium 1', subjectName: 'Łacina' };

describe('Kostek reaguje na wynik', () => {
  it('świętuje dobrą ocenę', () => {
    const r = reactionForScore({ ...base, score: 5, userName: 'Ola' });
    expect(r.mood).toBe('celebrating');
    expect(r.text).toBe('Piątka z: Kolokwium 1! Jestem z Ciebie dumny, Ola!');
    expect(reactionForScore({ ...base, score: 4 }).mood).toBe('celebrating');
  });

  it('cieszy się po cichu z trójki', () => {
    const r = reactionForScore({ ...base, score: 3.5 });
    expect(r.mood).toBe('happy');
    expect(r.text).toBe('Zaliczone – Ocena 3,5 z: Kolokwium 1. Tak trzymaj!');
  });

  it('smuci się przy dwójce i pociesza', () => {
    const r = reactionForScore({ ...base, score: 2, required: true });
    expect(r.mood).toBe('sad');
    expect(r.text).toContain('poprawka i dasz radę');
    expect(reactionForScore({ ...base, score: 2 }).text).toContain('Następnym razem');
  });

  it('punkty: próg i 80%', () => {
    const pts = { ...base, mode: 'points' as const, maxPoints: 20 };
    expect(reactionForScore({ ...pts, score: 11 }).mood).toBe('sad');
    expect(reactionForScore({ ...pts, score: 12 }).mood).toBe('happy');
    expect(reactionForScore({ ...pts, score: 16 }).text).toBe('16/20 pkt z: Kolokwium 1! Jestem z Ciebie dumny!');
  });

  it('zaliczona poprawka', () => {
    expect(reactionForScore({ ...base, score: 3, retake: true }).text).toBe('Poprawka zaliczona! Trójka z: Kolokwium 1. Brawo!');
  });
});
