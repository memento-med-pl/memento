import { effectiveScore, itemPassed, parseGrade, retakePending, summarizeGrades, summarizeSubject } from '../calc';
import { gradesSentence, requiredSentence, subjectLine } from '../messages';

const g = (score: number | null = null, extra: { required?: boolean; name?: string } = {}) => ({
  maxPoints: 5,
  score,
  ...extra,
});

describe('summarizeGrades – średnia arytmetyczna ocen 2–5', () => {
  it('liczy średnią i jakiej średniej trzeba z pozostałych', () => {
    // 4 + 3 = 7, zostały 2 oceny; żeby mieć średnio 3 z 4 ocen trzeba 12 → (12 − 7) / 2 = 2,5
    const s = summarizeGrades([g(4), g(3), g(), g()], 3);
    expect(s.average).toBe(3.5);
    expect(s.gradedCount).toBe(2);
    expect(s.pendingCount).toBe(2);
    expect(s.neededAverage).toBe(2.5);
    expect(s.status).toBe('ok');
  });

  it('zaliczone, gdy nawet same dwójki nie zepsują średniej', () => {
    expect(summarizeGrades([g(5), g(5), g()], 3).status).toBe('passed'); // (10 + 2) / 3 = 4
  });

  it('wszystko wpisane: zaliczone albo nie', () => {
    expect(summarizeGrades([g(3), g(3.5)], 3).status).toBe('passed');
    expect(summarizeGrades([g(2), g(3.5)], 3).status).toBe('impossible');
  });

  it('nie da się, gdy potrzeba więcej niż 5', () => {
    const s = summarizeGrades([g(2), g(2), g()], 3.5); // potrzeba 10,5 − 4 = 6,5
    expect(s.status).toBe('impossible');
  });

  it('poziomy pilności jak przy punktach (skala 2–5)', () => {
    expect(summarizeGrades([g(2), g()], 3).status).toBe('warning'); // potrzeba 4 → 67% skali
    expect(summarizeGrades([g(2), g(2), g()], 3).status).toBe('danger'); // potrzeba 5
    expect(summarizeGrades([], 3).status).toBe('none');
  });
});

describe('parseGrade', () => {
  it('przyjmuje tylko oceny ze skali', () => {
    expect(parseGrade('3,5')).toBe(3.5);
    expect(parseGrade('5')).toBe(5);
    expect(parseGrade('')).toBeNull();
    expect(parseGrade('2,5')).toBe('invalid');
    expect(parseGrade('6')).toBe('invalid');
    expect(parseGrade('abc')).toBe('invalid');
  });
});

describe('musi być zaliczone', () => {
  it('pozycja punktowa zaliczona od progu przedmiotu', () => {
    expect(itemPassed({ maxPoints: 20, score: 12 }, 'points', 60)).toBe(true);
    expect(itemPassed({ maxPoints: 20, score: 11.5 }, 'points', 60)).toBe(false);
    expect(itemPassed({ maxPoints: 20, score: null }, 'points', 60)).toBeNull();
  });

  it('ocena zaliczona od 3', () => {
    expect(itemPassed({ maxPoints: 5, score: 3 }, 'grades', 60)).toBe(true);
    expect(itemPassed({ maxPoints: 5, score: 2 }, 'grades', 60)).toBe(false);
  });

  it('niezaliczona obowiązkowa pozycja = zagrożony, nawet gdy punktów dość', () => {
    const s = summarizeSubject({ absenceLimit: 2, passPercent: 50 }, [], [
      { maxPoints: 50, score: 50, name: 'Wejściówki' },
      { maxPoints: 20, score: 5, required: true, name: 'Kolokwium 2' },
    ]);
    expect(s.points.status).toBe('passed');
    expect(s.scoreStatus).toBe('ok');
    expect(s.required.failed).toEqual(['Kolokwium 2']);
    expect(s.level).toBe('danger');
    expect(subjectLine('Anatomia', s)?.text).toContain('Kolokwium 2 do poprawy – musi być zaliczone.');
  });

  it('nie zaliczone do końca, dopóki obowiązkowe się nie odbyło', () => {
    const s = summarizeSubject({ absenceLimit: 2, passPercent: 50, gradingMode: 'grades', passGrade: 3 }, [], [
      g(5),
      g(5),
      g(5),
      g(null, { required: true, name: 'Egzamin' }),
    ]);
    expect(s.grades.status).toBe('passed');
    expect(s.scoreStatus).toBe('ok');
    expect(s.level).toBe('ok');
    // zwyczajny stan – Kostek spokojnie przypomina o obowiązkowym
    expect(subjectLine('Łacina', s)).toEqual({ mood: 'hello', text: 'Próg już masz. Zostało jeszcze obowiązkowe: Egzamin.' });
  });

  it('wszystko zaliczone = spokój', () => {
    const s = summarizeSubject({ absenceLimit: 2, passPercent: 50, gradingMode: 'grades', passGrade: 3 }, [], [
      g(4),
      g(3, { required: true, name: 'Egzamin' }),
    ]);
    expect(s.scoreStatus).toBe('passed');
    expect(subjectLine('Łacina', s, { seed: 1 })).toEqual({ mood: 'hello', text: 'Łacina: wszystko zaliczone. Możesz odetchnąć.' });
  });

  it('kilka do poprawy', () => {
    expect(requiredSentence({ failed: ['Kolokwium 1', 'Kolokwium 2', 'Egzamin'], pending: [] })).toBe(
      'Do poprawy: Kolokwium 1, Kolokwium 2 i Egzamin – muszą być zaliczone.',
    );
    expect(requiredSentence({ failed: [], pending: ['X'] })).toBeNull();
  });
});

describe('Kostek o ocenach', () => {
  it('mówi, jakiej średniej trzeba', () => {
    expect(gradesSentence(summarizeGrades([g(4), g(3), g(), g()], 3))).toBe(
      'Średnia 3,5. Z 2 pozostałych ocen wystarczą trójki.',
    );
    expect(gradesSentence(summarizeGrades([g(3), g(3), g()], 3.5))).toBe(
      'Średnia 3. Z ostatniej oceny potrzeba co najmniej 4,5.',
    );
    expect(gradesSentence(summarizeGrades([g(), g()], 3))).toBe(
      'Z 2 pozostałych ocen wystarczą trójki.',
    );
    expect(gradesSentence(summarizeGrades([g(3), g(3), g(), g()], 4))).toBe(
      'Średnia 3. Z 2 pozostałych ocen potrzeba śr. 5 (np. same piątki).',
    );
  });

  it('gdy się nie da', () => {
    expect(gradesSentence(summarizeGrades([g(2), g(3)], 3))).toBe(
      'Średnia 2,5, a potrzeba 3. Trzeba zapytać o poprawę.',
    );
  });
});

describe('poprawki – liczy się lepsze podejście', () => {
  it('najlepszy wynik ze wszystkich podejść', () => {
    expect(effectiveScore({ score: 4, previousScores: [2] })).toBe(4);
    expect(effectiveScore({ score: 2, previousScores: [3] })).toBe(3);
    expect(effectiveScore({ score: null, previousScores: [2] })).toBe(2);
    expect(effectiveScore({ score: null })).toBeNull();
  });

  it('poprawka czeka na wynik – pozycja nie jest jeszcze „do poprawy”', () => {
    expect(retakePending({ score: null, previousScores: [2] })).toBe(true);
    expect(itemPassed({ maxPoints: 5, score: null, previousScores: [2] }, 'grades', 60)).toBeNull();
    expect(itemPassed({ maxPoints: 5, score: 3, previousScores: [2] }, 'grades', 60)).toBe(true);
  });

  it('punkty: zaliczona poprawka zmienia stan przedmiotu', () => {
    const before = summarizeSubject({ absenceLimit: 2, passPercent: 60 }, [], [
      { maxPoints: 20, score: 8, required: true, name: 'Kolokwium 1', previousScores: [] },
    ]);
    expect(before.level).toBe('danger');
    const waiting = summarizeSubject({ absenceLimit: 2, passPercent: 60 }, [], [
      { maxPoints: 20, score: null, required: true, name: 'Kolokwium 1', previousScores: [8] },
    ]);
    expect(waiting.required.failed).toEqual([]);
    expect(waiting.required.pending).toEqual(['Kolokwium 1']);
    expect(waiting.points.earned).toBe(8);
    expect(waiting.points.remaining).toBe(12);
    const after = summarizeSubject({ absenceLimit: 2, passPercent: 60 }, [], [
      { maxPoints: 20, score: 15, required: true, name: 'Kolokwium 1', previousScores: [8] },
    ]);
    expect(after.scoreStatus).toBe('passed');
    expect(after.points.earned).toBe(15);
  });

  it('oceny: do średniej idzie lepsza ocena', () => {
    expect(summarizeGrades([{ score: 4, previousScores: [2] }, { score: 3 }], 3).average).toBe(3.5);
  });
});
