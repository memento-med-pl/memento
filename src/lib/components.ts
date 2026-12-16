// Składniki punktacji w kreatorze, np. „Wejściówki: 10 × 5 pkt”,
// i zamiana ich na pojedyncze pozycje punktowe.

export type PointComponent = {
  /** Nazwa grupy w liczbie mnogiej, np. „Wejściówki”. */
  category: string;
  /** Nazwa pojedynczej pozycji, np. „Wejściówka”. */
  itemName: string;
  count: number;
  pointsEach: number;
  /** Każda pozycja musi być zaliczona. */
  required?: boolean;
};

export const COMPONENT_PRESETS: PointComponent[] = [
  { category: 'Wejściówki', itemName: 'Wejściówka', count: 10, pointsEach: 5 },
  { category: 'Kolokwia', itemName: 'Kolokwium', count: 3, pointsEach: 20 },
  { category: 'Sprawozdania', itemName: 'Sprawozdanie', count: 5, pointsEach: 2 },
  { category: 'Aktywność', itemName: 'Aktywność', count: 1, pointsEach: 5 },
  { category: 'Egzamin', itemName: 'Egzamin', count: 1, pointsEach: 50 },
];

/** Podpowiedzi przedmiotów (kierunek lekarski), pogrupowane według lat. Można też wpisać własny. */
export const SUBJECT_GROUPS: { label: string; subjects: string[] }[] = [
  {
    label: '1. rok',
    subjects: [
      'Anatomia',
      'Histologia',
      'Biochemia',
      'Chemia medyczna',
      'Biofizyka',
      'Biologia molekularna',
      'Fizjologia',
      'Łacina',
      'Genetyka',
      'Biostatystyka',
      'Pierwsza pomoc',
      'Psychologia lekarska',
      'Socjologia medycyny',
      'Historia medycyny',
      'Etyka lekarska',
      'Język angielski',
      'Wychowanie fizyczne',
    ],
  },
  {
    label: '2.–3. rok',
    subjects: [
      'Mikrobiologia',
      'Immunologia',
      'Patomorfologia',
      'Patofizjologia',
      'Farmakologia',
      'Parazytologia',
      'Diagnostyka laboratoryjna',
      'Higiena i epidemiologia',
      'Propedeutyka interny',
      'Propedeutyka pediatrii',
      'Radiologia',
      'Komunikacja z pacjentem',
    ],
  },
  {
    label: 'Kliniczne',
    subjects: [
      'Choroby wewnętrzne',
      'Chirurgia',
      'Pediatria',
      'Ginekologia i położnictwo',
      'Neurologia',
      'Psychiatria',
      'Dermatologia',
      'Okulistyka',
      'Otolaryngologia',
      'Kardiologia',
      'Anestezjologia',
      'Ortopedia',
      'Medycyna ratunkowa',
      'Medycyna rodzinna',
      'Medycyna sądowa',
      'Onkologia',
      'Zdrowie publiczne',
    ],
  },
];

export const SUBJECT_SUGGESTIONS = SUBJECT_GROUPS.flatMap((g) => g.subjects);

export type AssessmentDraft = {
  category: string;
  name: string;
  maxPoints: number;
  required?: boolean;
  position: number;
};

/** „Kolokwia: 3 × 20 pkt” → Kolokwium 1, Kolokwium 2, Kolokwium 3 (po 20 pkt). */
export function expandComponents(components: PointComponent[]): AssessmentDraft[] {
  const out: AssessmentDraft[] = [];
  for (const c of components) {
    const count = Math.max(0, Math.floor(c.count));
    for (let i = 1; i <= count; i++) {
      out.push({
        category: c.category,
        name: count === 1 ? c.itemName : `${c.itemName} ${i}`,
        maxPoints: c.pointsEach,
        required: c.required ?? false,
        position: out.length,
      });
    }
  }
  return out;
}

export function componentTotal(components: PointComponent[]): number {
  return components.reduce((sum, c) => sum + c.count * c.pointsEach, 0);
}

export type ScoreKind = { category: string; itemName: string; defaultMax: number };

/**
 * Rodzaje zaliczeń do szybkiego dodania wyniku: najpierw te, które przedmiot już ma,
 * potem typowe (wejściówki, kolokwia…), na końcu „Inne”.
 */
export function scoreKinds(assessments: { category: string; maxPoints: number }[]): ScoreKind[] {
  const out: ScoreKind[] = [];
  const seen = new Set<string>();
  const add = (k: ScoreKind) => {
    const key = k.category.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(k);
  };
  for (const a of assessments) {
    if (a.category === 'Oceny' || a.category === 'Inne') continue;
    const preset = COMPONENT_PRESETS.find((p) => p.category.toLowerCase() === a.category.toLowerCase());
    add({ category: a.category, itemName: preset?.itemName ?? a.category, defaultMax: a.maxPoints });
  }
  for (const p of COMPONENT_PRESETS) add({ category: p.category, itemName: p.itemName, defaultMax: p.pointsEach });
  add({ category: 'Inne', itemName: 'Wynik', defaultMax: 10 });
  return out;
}
