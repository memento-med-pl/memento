import { neededFor } from '../need';
import type { Assessment } from '../types';

let nextId = 1;
const item = (maxPoints: number, score: number | null = null, extra: Partial<Assessment> = {}): Assessment => ({
  id: nextId++,
  subjectId: 1,
  category: 'Kolokwia',
  name: 'Kolokwium',
  maxPoints,
  score,
  required: false,
  previousScores: [],
  position: 0,
  ...extra,
});

const pts = { absenceLimit: 2, passPercent: 60 };
const grd = { absenceLimit: 2, passPercent: 60, gradingMode: 'grades' as const };

describe('neededFor – punkty', () => {
  it('proporcjonalnie do tego, ile brakuje z pozostałych', () => {
    // 100 pkt, próg 60; zdobyte 30 z 50 → brakuje 30 z 50 pozostałych (60%) → z 20-punktowego min. 12
    const target = item(20);
    const all = [item(50, 30), target, item(30)];
    expect(neededFor(pts, all, target)).toMatchObject({ kind: 'need', value: 12, text: 'Na zaliczenie potrzebujesz min. 12/20 pkt' });
  });

  it('zaokrągla w górę do połówki', () => {
    const target = item(20);
    const all = [item(30, 10), target, item(50)]; // próg 60, brakuje 50 z 70 → 14,29 → 14,5
    expect(neededFor(pts, all, target)?.value).toBe(14.5);
  });

  it('obowiązkowe: nie mniej niż własny próg pozycji', () => {
    const target = item(20, null, { required: true });
    const all = [item(80, 70), target]; // przedmiot zaliczony, ale to trzeba zaliczyć: 12/20
    expect(neededFor(pts, all, target)).toMatchObject({ kind: 'need', value: 12 });
  });

  it('próg już jest → spokojnie', () => {
    const target = item(20);
    expect(neededFor(pts, [item(80, 70), target], target)?.kind).toBe('passed');
  });

  it('nie da się → impossible', () => {
    const target = item(20);
    expect(neededFor(pts, [item(80, 10), target], target)?.kind).toBe('impossible');
  });

  it('pozycja z wynikiem → null', () => {
    const target = item(20, 15);
    expect(neededFor(pts, [target], target)).toBeNull();
  });

  it('poprawka w toku: liczy od dotychczasowego wyniku', () => {
    const target = item(20, null, { previousScores: [8], required: true });
    const all = [item(80, 60), target]; // brakuje 0 z przedmiotu, ale obowiązkowe: min. 12
    expect(neededFor(pts, all, target)?.value).toBe(12);
  });
});

describe('neededFor – oceny', () => {
  it('najniższa ocena, która dociąga średnią do 3', () => {
    const target = item(0);
    const all = [item(0, 2), target]; // (2 + x)/2 ≥ 3 → x = 4
    expect(neededFor(grd, all, target)).toMatchObject({ kind: 'need', value: 4, text: 'Na zaliczenie potrzebujesz min. 4' });
  });

  it('średnia już jest → spokojnie, chyba że obowiązkowe', () => {
    const target = item(0);
    expect(neededFor(grd, [item(0, 5), item(0, 5), target], target)?.kind).toBe('passed');
    const req = item(0, null, { required: true });
    expect(neededFor(grd, [item(0, 5), item(0, 5), req], req)?.value).toBe(3);
  });

  it('nie da się → impossible', () => {
    const target = item(0);
    expect(neededFor(grd, [item(0, 2), item(0, 2), item(0, 2), target], target)?.kind).toBe('impossible');
  });
});
