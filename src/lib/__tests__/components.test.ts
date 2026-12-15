import { componentTotal, expandComponents } from '../components';

describe('expandComponents', () => {
  it('rozwija „10 × 5 pkt” na 10 pozycji z numerami', () => {
    const items = expandComponents([
      { category: 'Wejściówki', itemName: 'Wejściówka', count: 10, pointsEach: 5 },
      { category: 'Egzamin', itemName: 'Egzamin', count: 1, pointsEach: 50, required: true },
    ]);
    expect(items).toHaveLength(11);
    expect(items[0]).toEqual({ category: 'Wejściówki', name: 'Wejściówka 1', maxPoints: 5, required: false, position: 0 });
    expect(items[9].name).toBe('Wejściówka 10');
    expect(items[10]).toEqual({ category: 'Egzamin', name: 'Egzamin', maxPoints: 50, required: true, position: 10 });
  });

  it('liczy sumę punktów', () => {
    expect(
      componentTotal([
        { category: 'W', itemName: 'W', count: 10, pointsEach: 5 },
        { category: 'K', itemName: 'K', count: 3, pointsEach: 20 },
      ]),
    ).toBe(110);
  });
});
