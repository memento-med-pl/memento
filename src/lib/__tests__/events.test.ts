import {
  countdown,
  countdownEvents,
  endOfWeek,
  groupUpcoming,
  monthGrid,
  nextTest,
  reminderMoment,
  reminderSentence,
  subjectGenitive,
  zPreposition,
  type EventType,
} from '../events';

const TODAY = '2026-12-15'; // wtorek

const ev = (id: number, date: string, type: EventType = 'class', time: string | null = null, countdown = false) => ({
  id,
  date,
  type,
  time,
  countdown,
  title: `Wpis ${id}`,
});

describe('countdown', () => {
  it.each([
    ['2026-12-15', 0, 'dziś', '!', 'dziś'],
    ['2026-12-16', 1, 'jutro', '1', 'dzień'],
    ['2026-12-17', 2, 'pojutrze', '2', 'dni'],
    ['2026-12-27', 12, 'za 12 dni', '12', 'dni'],
    ['2027-01-05', 21, 'za 21 dni', '21', 'dni'],
    ['2026-12-14', -1, 'wczoraj', '1', 'dzień'],
    ['2026-12-10', -5, '5 dni temu', '5', 'dni'],
  ])('%s → %s', (date, days, label, big, unit) => {
    expect(countdown(date, TODAY)).toEqual({ days, label, big, unit });
  });
});

describe('groupUpcoming', () => {
  it('dzieli na dziś / jutro / ten tydzień / później i pomija minione', () => {
    const sections = groupUpcoming(
      [
        ev(1, '2026-12-14'), // wczoraj – pomijamy
        ev(2, '2026-12-15', 'class', '10:00'),
        ev(3, '2026-12-15'), // cały dzień – przed 10:00
        ev(4, '2026-12-16'),
        ev(5, '2026-12-20'), // niedziela – jeszcze ten tydzień
        ev(6, '2026-12-21'), // poniedziałek – później
      ],
      TODAY,
    );
    expect(sections.map((s) => [s.key, s.data.map((e) => e.id)])).toEqual([
      ['today', [3, 2]],
      ['tomorrow', [4]],
      ['week', [5]],
      ['later', [6]],
    ]);
  });

  it('koniec tygodnia to niedziela', () => {
    expect(endOfWeek('2026-12-15')).toBe('2026-12-20');
    expect(endOfWeek('2026-12-20')).toBe('2026-12-20');
    expect(endOfWeek('2026-12-21')).toBe('2026-12-27');
  });
});

describe('Kostek przypomina', () => {
  it('odmienia nazwy przedmiotów', () => {
    expect(subjectGenitive('Anatomia')).toBe('anatomii');
    expect(subjectGenitive('Chemia medyczna')).toBe('chemii medycznej');
    expect(subjectGenitive('Łacina')).toBe('łaciny');
    expect(subjectGenitive('Genetyka')).toBe('genetyki');
    expect(subjectGenitive('Embriologia')).toBe('embriologii');
    expect(subjectGenitive('Anatomia prawidłowa')).toBe('anatomii prawidłowej');
    expect(subjectGenitive('Język angielski')).toBeNull();
  });

  it('z / ze', () => {
    expect(zPreposition('anatomii')).toBe('z');
    expect(zPreposition('statystyki')).toBe('ze');
    expect(zPreposition('fizjologii')).toBe('z');
  });

  it('„Pojutrze kolokwium z anatomii!”', () => {
    expect(reminderSentence({ type: 'colloquium', title: 'K2', date: '2026-12-17' }, 'Anatomia', TODAY)).toBe(
      'Pojutrze kolokwium z anatomii!',
    );
    expect(reminderSentence({ type: 'entry_test', title: 'W', date: '2026-12-15' }, 'Histologia', TODAY)).toBe(
      'Dziś wejściówka z histologii – powodzenia!',
    );
    expect(reminderSentence({ type: 'exam', title: 'E', date: '2026-12-22' }, 'Biochemia', TODAY)).toBe(
      'Za 7 dni egzamin z biochemii.',
    );
    expect(reminderSentence({ type: 'exam', title: 'Egzamin z angielskiego', date: '2026-12-16' }, 'Język angielski', TODAY)).toBe(
      'Jutro egzamin: Egzamin z angielskiego!',
    );
  });

  it('wybiera najbliższy sprawdzian w ciągu tygodnia', () => {
    const list = [ev(1, '2026-12-16', 'class'), ev(2, '2026-12-19', 'exam'), ev(3, '2026-12-18', 'colloquium'), ev(4, '2026-12-14', 'exam')];
    expect(nextTest(list, TODAY)?.id).toBe(3);
    expect(nextTest([ev(5, '2027-01-30', 'exam')], TODAY)).toBeNull();
  });

  it('odliczanie: tylko przyszłe z włączoną flagą, posortowane', () => {
    const list = [ev(1, '2027-01-20', 'exam', null, true), ev(2, '2026-12-20', 'practice', null, true), ev(3, '2026-12-18', 'class'), ev(4, '2026-12-01', 'exam', null, true)];
    expect(countdownEvents(list, TODAY).map((e) => e.id)).toEqual([2, 1]);
  });
});

describe('reminderMoment / monthGrid', () => {
  it('przypomnienie dzień wcześniej o 18:00', () => {
    const now = new Date(2026, 11, 15, 12, 0);
    expect(reminderMoment('2026-12-17', now)).toEqual(new Date(2026, 11, 16, 18, 0));
    expect(reminderMoment('2026-12-16', now)).toEqual(new Date(2026, 11, 15, 18, 0));
    expect(reminderMoment('2026-12-15', now)).toBeNull();
  });

  it('siatka grudnia 2026 zaczyna się we wtorek', () => {
    const weeks = monthGrid(2026, 11);
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });
});

import { defaultTitle, typeForCategory } from '../events';

describe('typeForCategory / defaultTitle', () => {
  it('rozpoznaje grupy punktów', () => {
    expect(typeForCategory('Wejściówki')).toBe('entry_test');
    expect(typeForCategory('Kolokwia')).toBe('colloquium');
    expect(typeForCategory('Egzamin')).toBe('exam');
    expect(typeForCategory('Sprawozdania')).toBe('other');
  });
  it('domyślny tytuł', () => {
    expect(defaultTitle('colloquium', 'Anatomia')).toBe('Kolokwium – Anatomia');
    expect(defaultTitle('topic', null)).toBe('Temat do nauczenia');
  });
});
