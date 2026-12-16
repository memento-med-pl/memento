import { createEvent, getEvent, listEvents } from '../calendar';
import { emptyData } from '../model';
import { loadSampleData } from '../sample';
import { getData, initStore, normalize, replaceData } from '../store';
import {
  addAbsence,
  addAssessment,
  clearAllData,
  createSubject,
  deleteAssessment,
  deleteSubject,
  listSubjectsWithData,
  setAssessmentScore,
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
