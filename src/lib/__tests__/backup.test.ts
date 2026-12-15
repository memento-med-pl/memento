import { backupFileName, lastBackupLabel, makeBackup, parseBackup, shouldRemindBackup, snoozeUntil } from '../backup';

const data = { settings: { userName: 'Ola' }, subjects: [{ id: 1 }], absences: [], assessments: [], events: [{ id: 2 }, { id: 3 }] };
const NOW = new Date(2026, 11, 15, 12, 0);

describe('kopia zapasowa', () => {
  it('zapisuje i odczytuje te same dane', () => {
    const text = JSON.stringify(makeBackup(data, NOW));
    const r = parseBackup<typeof data>(text);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.backup.data).toEqual(data);
      expect(r.summary).toEqual({ subjects: 1, events: 2, exportedAt: NOW.toISOString() });
    }
  });

  it('odrzuca obce i uszkodzone pliki', () => {
    expect(parseBackup('nie json')).toEqual({ ok: false, error: expect.stringContaining('nie da się') });
    expect(parseBackup(JSON.stringify({ hello: 1 })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: 'memento', format: 1, data: { settings: {} } }))).toEqual({
      ok: false,
      error: 'Plik kopii jest uszkodzony.',
    });
    expect(parseBackup(JSON.stringify({ ...makeBackup(data), format: 99 }))).toEqual({
      ok: false,
      error: expect.stringContaining('nowszej wersji'),
    });
  });

  it('nazwa pliku z datą', () => {
    expect(backupFileName(NOW)).toBe('memento-kopia-2026-12-15.json');
  });
});

describe('przypomnienie o kopii raz w tygodniu', () => {
  const base = { hasData: true, snoozedUntil: null, now: NOW };
  it('przypomina, gdy kopii nie było', () => {
    expect(shouldRemindBackup({ ...base, lastBackupAt: null })).toBe(true);
  });
  it('nie przypomina bez danych', () => {
    expect(shouldRemindBackup({ ...base, hasData: false, lastBackupAt: null })).toBe(false);
  });
  it('przypomina po 7 dniach, nie wcześniej', () => {
    expect(shouldRemindBackup({ ...base, lastBackupAt: new Date(2026, 11, 9, 20).toISOString() })).toBe(false);
    expect(shouldRemindBackup({ ...base, lastBackupAt: new Date(2026, 11, 8, 9).toISOString() })).toBe(true);
  });
  it('„Przypomnij za tydzień” wycisza na 7 dni', () => {
    const until = snoozeUntil(NOW);
    expect(shouldRemindBackup({ ...base, lastBackupAt: null, snoozedUntil: until })).toBe(false);
    expect(shouldRemindBackup({ ...base, lastBackupAt: null, snoozedUntil: until, now: new Date(2026, 11, 22, 13) })).toBe(true);
  });
  it('opis ostatniej kopii', () => {
    expect(lastBackupLabel(null, NOW)).toBe('jeszcze nigdy');
    expect(lastBackupLabel(new Date(2026, 11, 3, 10).toISOString(), NOW)).toBe('3 grudnia (12 dni temu)');
    expect(lastBackupLabel(new Date(2026, 11, 14, 10).toISOString(), NOW)).toBe('14 grudnia (wczoraj)');
  });
});
