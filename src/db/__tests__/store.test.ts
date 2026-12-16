import { createEvent, getEvent, listEvents } from '../calendar';
import { emptyData } from '../model';
import { loadSampleData } from '../sample';
import { getData, initStore, normalize, replaceData, storeLoadFailed } from '../store';
import {
  addAbsence,
  addAssessment,
  clearAllData,
  createSubject,
  deleteAssessment,
  deleteSubject,
  listSubjectsWithData,
  addRetake,
  setAssessmentScore,
  setGradingMode,
} from '../subjects';

function memory() {
  let saved: string | null = null;
  return {
    load: async () => saved,
    save: async (json: string) => {
      saved = json;
    },
    get saved() {
      return saved;
    },
  };
}

const event = (over: object = {}) => ({
  title: 'Kolokwium',
  type: 'colloquium' as const,
  date: '2026-12-20',
  time: null,
  subjectId: null,
  assessmentId: null,
  note: '',
  remind: false,
  countdown: true,
  ...over,
});

describe('magazyn danych', () => {
  let mem: ReturnType<typeof memory>;
  beforeEach(async () => {
    mem = memory();
    await initStore(mem);
  });

  it('tworzy przedmiot z punktami i zapisuje JSON', async () => {
    const id = await createSubject({
      name: ' Anatomia ',
      absenceLimit: 2,
      passPercent: 60,
      assessments: [{ category: 'Kolokwia', name: 'Kolokwium 1', maxPoints: 20, position: 0 }],
    });
    await addAbsence(id, '2026-12-10');
    const [s] = await listSubjectsWithData();
    expect(s.name).toBe('Anatomia');
    expect(s.assessments).toHaveLength(1);
    expect(s.absences).toHaveLength(1);
    expect(JSON.parse(mem.saved!).subjects).toHaveLength(1);
  });

  it('wczytuje zapisane dane po ponownym starcie', async () => {
    await createSubject({ name: 'Łacina', absenceLimit: 1, passPercent: 50, assessments: [] });
    const again = memory();
    await again.save(mem.saved!);
    await initStore(again);
    expect((await listSubjectsWithData()).map((s) => s.name)).toEqual(['Łacina']);
  });

  it('usunięcie przedmiotu usuwa jego dane, a wpisy w kalendarzu zostają bez powiązań', async () => {
    const sid = await createSubject({ name: 'Histologia', absenceLimit: 3, passPercent: 50, assessments: [] });
    const aid = await addAssessment(sid, { category: 'Kolokwia', name: 'K1', maxPoints: 20 });
    await addAbsence(sid, '2026-12-01');
    const eid = await createEvent(event({ subjectId: sid, assessmentId: aid }));
    await deleteSubject(sid);
    expect(getData().assessments).toHaveLength(0);
    expect(getData().absences).toHaveLength(0);
    expect(await getEvent(eid)).toMatchObject({ subjectId: null, assessmentId: null });
  });

  it('usunięcie pozycji punktowej odpina ją od wpisu', async () => {
    const sid = await createSubject({ name: 'Biochemia', absenceLimit: 2, passPercent: 60, assessments: [] });
    const aid = await addAssessment(sid, { category: 'Kolokwia', name: 'K1', maxPoints: 25 });
    await setAssessmentScore(aid, 12.5);
    const eid = await createEvent(event({ subjectId: sid, assessmentId: aid }));
    await deleteAssessment(aid);
    expect((await getEvent(eid))?.assessmentId).toBeNull();
  });

  it('identyfikatory są unikalne', async () => {
    await loadSampleData();
    await createEvent(event());
    const d = getData();
    const ids = [...d.subjects, ...d.absences, ...d.assessments, ...d.events].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect((await listEvents()).length).toBe(1);
  });

  it('czyszczenie i podmiana danych', async () => {
    await loadSampleData();
    await clearAllData();
    // startedAt to bieżąca chwila – porównujemy resztę
    const { settings, ...rest } = getData();
    const { settings: emptySettings, ...emptyRest } = emptyData();
    expect(rest).toEqual(emptyRest);
    expect({ ...settings, startedAt: '' }).toEqual({ ...emptySettings, startedAt: '' });
    await replaceData({ ...emptyData(), settings: { ...emptyData().settings, userName: 'Ola' } });
    expect(JSON.parse(mem.saved!).settings.userName).toBe('Ola');
  });

  it('uzupełnia brakujące pola starszych danych', () => {
    const n = normalize({ subjects: [], settings: { userName: 'Ola' } as never });
    expect(n.settings).toMatchObject({ userName: 'Ola', onboarded: false, lastBackupAt: null, kostekMode: 'full', addressForm: 'f' });
    expect(n.events).toEqual([]);
  });

  it('stare przedmioty dostają tryb punktowy, a pozycje „nieobowiązkowe” – wyniki zostają', () => {
    const n = normalize({
      subjects: [{ id: 1, name: 'Anatomia', absenceLimit: 2, passPercent: 60, createdAt: 'x' } as never],
      assessments: [{ id: 2, subjectId: 1, category: 'K', name: 'K1', maxPoints: 20, score: 14, position: 0 } as never],
    });
    expect(n.subjects[0]).toMatchObject({ gradingMode: 'points', passGrade: 3, passPercent: 60 });
    expect(n.assessments[0]).toMatchObject({ required: false, score: 14 });
  });
});

test('zmiana punkty → oceny czyści też wcześniejsze podejścia (poprawki)', async () => {
  await initStore(memory());
  await clearAllData();
  const id = await createSubject({
    name: 'Anatomia',
    absenceLimit: 2,
    passPercent: 60,
    assessments: [{ category: 'Kolokwia', name: 'Kolokwium 1', maxPoints: 20, position: 0 }],
  });
  const [a] = getData().assessments;
  await setAssessmentScore(a.id, 12);
  await addRetake(a.id);
  await setGradingMode(id, 'grades');
  const after = getData().assessments[0];
  expect(after.score).toBeNull();
  expect(after.previousScores).toEqual([]);
});

test('gdy odczyt się nie uda, pusty stan nie nadpisuje zapisanych danych', async () => {
  const saved = JSON.stringify({ ...emptyData(), subjects: [{ id: 1, name: 'Anatomia', absenceLimit: 2, passPercent: 60, createdAt: '' }] });
  let writes = 0;
  let loads = 0;
  const flaky = {
    load: async () => {
      loads += 1;
      throw new Error('Connection to Indexed Database server lost');
    },
    save: async () => {
      writes += 1;
    },
  };
  await initStore(flaky, [0, 0]);
  expect(loads).toBe(3);
  expect(storeLoadFailed()).toBe(true);
  await createSubject({ name: 'Histologia', absenceLimit: 1, passPercent: 60, assessments: [] });
  expect(writes).toBe(0);
  // przy kolejnej udanej próbie wszystko wraca
  await initStore({ load: async () => saved, save: async () => {} });
  expect(storeLoadFailed()).toBe(false);
  expect(getData().subjects.map((x) => x.name)).toEqual(['Anatomia']);
});

test('chwilowy błąd odczytu – druga próba się udaje', async () => {
  let loads = 0;
  const saved = JSON.stringify({ ...emptyData(), nextId: 7 });
  await initStore(
    {
      load: async () => {
        loads += 1;
        if (loads === 1) throw new Error('chwilowo');
        return saved;
      },
      save: async () => {},
    },
    [0],
  );
  expect(storeLoadFailed()).toBe(false);
  expect(getData().nextId).toBe(7);
});
