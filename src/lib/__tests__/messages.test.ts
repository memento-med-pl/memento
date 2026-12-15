import { summarizeSubject } from '../calc';
import { homeLine, pointsSentence, subjectLine } from '../messages';
import { summarizePoints } from '../calc';

const a = (maxPoints: number, score: number | null = null) => ({ maxPoints, score });

describe('Kostek – teksty', () => {
  it('mówi konkretnie, ile brakuje', () => {
    const p = summarizePoints([a(60, 38), a(20), a(20)], 50);
    expect(pointsSentence(p)).toBe(
      'Brakuje 12 pkt z 40 możliwych, czyli średnio 30% z każdego kolejnego zaliczenia.',
    );
  });

  it('zaokrągla potrzebny procent w górę', () => {
    const p = summarizePoints([a(30), a(0, 0)], 33.4); // brakuje 10,02 z 30 → 33,4%
    expect(pointsSentence(p)).toContain('średnio 34%');
  });

  it('zwraca się po imieniu', () => {
    expect(homeLine([], 'Ola').text).toMatch(/^Hej, Ola!/);
    expect(homeLine([], '').text).toMatch(/^Hej!/);
  });

  it('na ekranie głównym mówi o najpilniejszym przedmiocie', () => {
    const calm = summarizeSubject({ absenceLimit: 3, passPercent: 50 }, [], [a(100)]);
    const risky = summarizeSubject({ absenceLimit: 3, passPercent: 90 }, [], [a(10, 2), a(10)]);
    const line = homeLine(
      [
        { name: 'Łacina', summary: calm },
        { name: 'Anatomia', summary: risky },
      ],
      'Ola',
    );
    expect(line.mood).toBe('worried');
    expect(line.text).toContain('Anatomia wymaga uwagi');
  });

  it('świętuje, gdy wszystko zaliczone', () => {
    const passed = summarizeSubject({ absenceLimit: 3, passPercent: 50 }, [], [a(10, 9)]);
    expect(homeLine([{ name: 'Biofizyka', summary: passed }], 'Ola').mood).toBe('celebrating');
  });

  it('przy nieobecnościach mówi o nich najpierw', () => {
    const s = summarizeSubject(
      { absenceLimit: 1, passPercent: 50 },
      [{ madeUp: false }, { madeUp: false }],
      [a(100)],
    );
    const line = subjectLine('Histologia', s);
    expect(line.mood).toBe('worried');
    expect(line.text.startsWith('Limit nieobecności przekroczony: 2 z 1.')).toBe(true);
  });
});

import { homeLineWithReminder } from '../messages';

describe('Kostek przypomina o sprawdzianie na ekranie głównym', () => {
  it('bliski sprawdzian idzie na początek', () => {
    const ok = summarizeSubject({ absenceLimit: 3, passPercent: 50 }, [], [a(100)]);
    const line = homeLineWithReminder([{ name: 'Anatomia', summary: ok }], 'Ola', {
      text: 'Pojutrze kolokwium z anatomii!',
      days: 2,
    });
    expect(line.text).toBe('Hej, Ola! Pojutrze kolokwium z anatomii!');
  });
  it('dalszy sprawdzian na końcu', () => {
    const ok = summarizeSubject({ absenceLimit: 3, passPercent: 50 }, [], [a(100)]);
    const line = homeLineWithReminder([{ name: 'Anatomia', summary: ok }], 'Ola', {
      text: 'Za 6 dni egzamin z biochemii.',
      days: 6,
    });
    expect(line.text).toBe('Hej, Ola! Wszystko pod kontrolą. Tak trzymaj! Za 6 dni egzamin z biochemii.');
  });
});
