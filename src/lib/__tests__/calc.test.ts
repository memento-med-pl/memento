import {
  formatNumber,
  parseScore,
  summarizeAbsences,
  summarizePoints,
  summarizeSubject,
  urgencyScore,
  worstLevel,
} from '../calc';

const a = (maxPoints: number, score: number | null = null) => ({ maxPoints, score });

describe('summarizePoints', () => {
  it('liczy sumę, zdobyte, zostało, próg i brakuje', () => {
    // 10 wejściówek × 5 pkt + 3 kolokwia × 20 pkt = 110 pkt
    const items = [
      ...Array.from({ length: 10 }, (_, i) => a(5, i < 4 ? 4 : null)), // 4 odbyte po 4 pkt = 16
      a(20, 15), // kolokwium 1
      a(20), // kolokwium 2
      a(20), // kolokwium 3
    ];
    const s = summarizePoints(items, 60);
    expect(s.total).toBe(110);
    expect(s.earned).toBe(31);
    expect(s.remaining).toBe(70); // 6×5 + 2×20
    expect(s.threshold).toBe(66);
    expect(s.missing).toBe(35);
    expect(s.pendingCount).toBe(8);
    expect(s.neededPercent).toBe(50);
    expect(s.status).toBe('ok'); // 35/70 = 50% ≤ 60%
  });

  it('przykład z opisu: brakuje 12 z 40 → 30%', () => {
    const s = summarizePoints([a(40, 18), a(20, 10), a(20), a(20)], 50);
    // suma 100, próg 50, zdobyte 28 → brakuje 22, zostało 40 → 55%
    expect(s.missing).toBe(22);
    expect(s.remaining).toBe(40);
    expect(s.neededPercent).toBe(55);

    const t = summarizePoints([a(60, 38), a(20), a(20)], 50);
    expect(t.missing).toBe(12);
    expect(t.remaining).toBe(40);
    expect(t.neededPercent).toBe(30);
    expect(t.status).toBe('ok');
  });

  it('brakuje = 0 → zaliczone (także gdy zdobyte > próg)', () => {
    expect(summarizePoints([a(10, 6), a(10)], 30).status).toBe('passed');
    const s = summarizePoints([a(10, 10), a(10, 10)], 60);
    expect(s.missing).toBe(0);
    expect(s.status).toBe('passed');
  });

  it('brakuje > zostało → nie da się z samych punktów', () => {
    const s = summarizePoints([a(10, 1), a(10, 1), a(10)], 60); // próg 18, zdobyte 2, brakuje 16 > 10
    expect(s.status).toBe('impossible');
  });

  it('wszystko się odbyło i za mało → impossible', () => {
    const s = summarizePoints([a(10, 3), a(10, 3)], 50);
    expect(s.remaining).toBe(0);
    expect(s.neededPercent).toBeNull();
    expect(s.status).toBe('impossible');
  });

  it('progi statusu: > 85% zagrożony, > 60% uwaga, inaczej spokojnie', () => {
    // próg 50 z 100; zostało 100 → brakuje 50 → 50% → ok
    expect(summarizePoints([a(100)], 50).status).toBe('ok');
    // brakuje 61 z 100 → 61% → uwaga
    expect(summarizePoints([a(100)], 61).status).toBe('warning');
    // dokładnie 60% → jeszcze spokojnie (warunek jest „> 60%”)
    expect(summarizePoints([a(100)], 60).status).toBe('ok');
    // dokładnie 85% → uwaga, 86% → zagrożony
    expect(summarizePoints([a(100)], 85).status).toBe('warning');
    expect(summarizePoints([a(100)], 86).status).toBe('danger');
    // 100% z pozostałych → zagrożony, ale jeszcze możliwe
    expect(summarizePoints([a(100)], 100).status).toBe('danger');
  });

  it('brak zaliczeń → none', () => {
    const s = summarizePoints([], 60);
    expect(s.status).toBe('none');
    expect(s.total).toBe(0);
  });

  it('nie gubi się na ułamkach', () => {
    const s = summarizePoints([a(0.1, 0.1), a(0.2, 0.2), a(0.3)], 50);
    expect(s.total).toBe(0.6);
    expect(s.threshold).toBe(0.3);
    expect(s.earned).toBe(0.3);
    expect(s.status).toBe('passed');
  });
});

describe('summarizeAbsences', () => {
  const abs = (madeUp: boolean) => ({ madeUp });

  it('brak nieobecności → spokojnie', () => {
    expect(summarizeAbsences([], 2).level).toBe('ok');
  });

  it('limit 0 i zero nieobecności → spokojnie', () => {
    expect(summarizeAbsences([], 0).level).toBe('ok');
  });

  it('nieodrobiona nieobecność → uwaga', () => {
    const s = summarizeAbsences([abs(false)], 3);
    expect(s.level).toBe('warning');
    expect(s.notMadeUp).toBe(1);
    expect(s.left).toBe(2);
  });

  it('odrobiona i w limicie → spokojnie', () => {
    expect(summarizeAbsences([abs(true)], 3).level).toBe('ok');
  });

  it('limit wykorzystany: uwaga, dopóki coś jest do odrobienia; wszystko odrobione → spokój', () => {
    expect(summarizeAbsences([abs(true), abs(false)], 2).level).toBe('warning');
    expect(summarizeAbsences([abs(true), abs(true)], 2).level).toBe('ok');
  });

  it('więcej niż limit i coś do odrobienia → zagrożony', () => {
    const s = summarizeAbsences([abs(true), abs(true), abs(false)], 2);
    expect(s.level).toBe('danger');
    expect(s.left).toBe(0);
  });

  it('więcej niż limit, ale wszystko odrobione → spokojnie', () => {
    expect(summarizeAbsences([abs(true), abs(true), abs(true)], 2).level).toBe('ok');
  });
});

describe('summarizeSubject / worstLevel / urgencyScore', () => {
  it('bierze gorszy z dwóch statusów', () => {
    const s = summarizeSubject({ absenceLimit: 1, passPercent: 50 }, [{ madeUp: true }, { madeUp: false }], [
      a(10, 10),
    ]);
    expect(s.points.status).toBe('passed');
    expect(s.absences.level).toBe('danger');
    expect(s.level).toBe('danger');
  });

  it('impossible liczy się jako zagrożony', () => {
    const s = summarizeSubject({ absenceLimit: 3, passPercent: 90 }, [], [a(10, 0)]);
    expect(s.level).toBe('danger');
  });

  it('worstLevel', () => {
    expect(worstLevel('ok', 'warning')).toBe('warning');
    expect(worstLevel('danger', 'warning')).toBe('danger');
    expect(worstLevel()).toBe('ok');
  });

  it('zagrożony jest pilniejszy niż uwaga', () => {
    const danger = summarizeSubject({ absenceLimit: 0, passPercent: 50 }, [{ madeUp: false }], []);
    const warn = summarizeSubject({ absenceLimit: 3, passPercent: 70 }, [], [a(100)]);
    expect(urgencyScore(danger)).toBeGreaterThan(urgencyScore(warn));
  });
});

describe('parseScore / formatNumber', () => {
  it('akceptuje przecinek i kropkę, puste = null', () => {
    expect(parseScore('4,5')).toBe(4.5);
    expect(parseScore(' 7 ')).toBe(7);
    expect(parseScore('')).toBeNull();
    expect(parseScore('abc')).toBe('invalid');
    expect(parseScore('-2')).toBe('invalid');
  });

  it('formatuje po polsku', () => {
    expect(formatNumber(4.5)).toBe('4,5');
    expect(formatNumber(12)).toBe('12');
    expect(formatNumber(0.1 + 0.2)).toBe('0,3');
  });
});
