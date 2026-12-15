import { addDays, diffDays, formatDateLong, relativeDay } from '../dates';
import { pluralPl } from '../plural';

describe('pluralPl', () => {
  const f = (n: number) => pluralPl(n, 'zaliczenie', 'zaliczenia', 'zaliczeń');
  it.each([
    [0, 'zaliczeń'],
    [1, 'zaliczenie'],
    [2, 'zaliczenia'],
    [4, 'zaliczenia'],
    [5, 'zaliczeń'],
    [12, 'zaliczeń'],
    [14, 'zaliczeń'],
    [22, 'zaliczenia'],
    [25, 'zaliczeń'],
    [112, 'zaliczeń'],
    [122, 'zaliczenia'],
  ])('%i → %s', (n, expected) => expect(f(n)).toBe(expected));
});

describe('dates', () => {
  const now = new Date(2026, 11, 15); // 15 grudnia 2026
  it('dodaje dni przez granicę miesiąca i roku', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('liczy różnicę dni (także przez zmianę czasu)', () => {
    expect(diffDays('2026-03-28', '2026-03-30')).toBe(2);
    expect(diffDays('2026-10-24', '2026-10-26')).toBe(2);
  });
  it('formatuje po polsku', () => {
    expect(formatDateLong('2026-12-15', now)).toBe('15 grudnia');
    expect(formatDateLong('2027-01-03', now)).toBe('3 stycznia 2027');
    expect(relativeDay('2026-12-15', now)).toBe('dziś');
    expect(relativeDay('2026-12-17', now)).toBe('pojutrze');
    expect(relativeDay('2026-12-14', now)).toBe('wczoraj');
  });
});
