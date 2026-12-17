import { summarizePoints, summarizeSubject } from '../calc';
import { g, jokeTime, neededGradeLabel, pointsSentence, subjectLine, KOSTEK_TEXT } from '../messages';

const a = (maxPoints: number, score: number | null = null) => ({ maxPoints, score });

describe('Kostek – teksty', () => {
  it('mówi konkretnie, ile brakuje', () => {
    const p = summarizePoints([a(60, 38), a(20), a(20)], 50);
    expect(pointsSentence(p)).toBe('Brakuje 12 pkt, a zostały 2 zaliczenia. To średnio 30% z każdego.');
  });

  it('odmienia „zostało 5 zaliczeń”', () => {
    const p = summarizePoints([a(10, 1), a(10), a(10), a(10), a(10), a(10)], 50);
    expect(pointsSentence(p)).toContain('a zostało 5 zaliczeń');
  });

  it('zaokrągla potrzebny procent w górę', () => {
    const p = summarizePoints([a(30), a(0, 0)], 33.4); // brakuje 10,02 z 30 → 33,4%
    expect(pointsSentence(p)).toContain('średnio 34%');
  });

  it('przy ostrzeżeniu: konkret, bez żartu, nastrój „uwaga”', () => {
    const s = summarizeSubject({ absenceLimit: 1, passPercent: 50 }, [{ madeUp: false }, { madeUp: false }], [a(100)]);
    const line = subjectLine('Histologia', s, { seed: 3 });
    expect(line?.mood).toBe('warning');
    expect(line?.text.startsWith('Limit nieobecności przekroczony: 2 z 1, do odrobienia: 2.')).toBe(true);
  });

  it('gdy wszystko idzie zwyczajnie – Kostek jest i jest spokojny', () => {
    const none = summarizeSubject({ absenceLimit: 3, passPercent: 50 }, [], []);
    expect(subjectLine('Anatomia', none)).toEqual({ mood: 'hello', text: 'Nie ma jeszcze wyników. Wpisz pierwszy, a ja policzę resztę.' });
    const ok = summarizeSubject({ absenceLimit: 3, passPercent: 50 }, [], [a(60, 38), a(20), a(20)]);
    expect(subjectLine('Anatomia', ok)).toEqual({
      mood: 'hello',
      text: 'Brakuje 12 pkt, a zostały 2 zaliczenia. To średnio 30% z każdego. Spokojnie, idzie dobrze.',
    });
  });

  it('zaliczone – spokój; żart najwyżej co trzeci raz', () => {
    const s = summarizeSubject({ absenceLimit: 3, passPercent: 50 }, [], [a(10, 9)]);
    expect(subjectLine('Biofizyka', s, { seed: 1 })).toEqual({ mood: 'hello', text: 'Biofizyka: wszystko zaliczone. Możesz odetchnąć.' });
    expect(subjectLine('Biofizyka', s, { seed: 3 })?.text).toContain('Szkielet w pełni złożony.');
    expect([1, 2, 3, 4, 5, 6].filter((seed) => jokeTime({ seed })).length).toBe(2);
  });

  it('forma żeńska domyślnie, męska na życzenie', () => {
    expect(g(undefined, 'musiała', 'musiał')).toBe('musiała');
    expect(g({ form: 'm' }, 'musiała', 'musiał')).toBe('musiał');
    expect(KOSTEK_TEXT.welcome()).toContain('żebyś Ty nie musiała');
    expect(KOSTEK_TEXT.welcome({ form: 'm' })).toContain('żebyś Ty nie musiał');
  });

  it('oceny: zamiast „potrzeba średnio 2,25” – „wystarczą trójki”', () => {
    expect(neededGradeLabel(2.25)).toBe('wystarczą trójki');
    expect(neededGradeLabel(3)).toBe('wystarczą trójki');
    expect(neededGradeLabel(3.75)).toBe('potrzeba śr. 3,75 (np. same czwórki)');
    expect(neededGradeLabel(3.2)).toBe('potrzeba śr. 3,2 (np. same 3,5)');
    expect(neededGradeLabel(4.8, true)).toBe('potrzeba śr. 4,8');
  });

  it('teksty krótkie: najwyżej 2 zdania i bez wykrzykników', () => {
    for (const t of [KOSTEK_TEXT.noSubjects, KOSTEK_TEXT.noAbsences, KOSTEK_TEXT.emptyCalendar, KOSTEK_TEXT.install]) {
      expect(t).not.toContain('!');
      expect(t.split(/[.?]\s/).length).toBeLessThanOrEqual(2);
    }
  });
});

describe('odrobione nieobecności', () => {
  it('po odrobieniu wszystkich Kostek przestaje ostrzegać', () => {
    const before = summarizeSubject({ absenceLimit: 2, passPercent: 50 }, [{ madeUp: true }, { madeUp: false }], [a(100)]);
    expect(subjectLine('Anatomia', before)).toEqual({
      mood: 'warning',
      text: 'Limit nieobecności wykorzystany (2 z 2), do odrobienia: 1. Sprawdź zasady odrabiania.',
    });
    const after = summarizeSubject({ absenceLimit: 2, passPercent: 50 }, [{ madeUp: true }, { madeUp: true }], [a(100)]);
    expect(after.level).toBe('ok');
    expect(subjectLine('Anatomia', after).mood).toBe('hello');
  });
});
