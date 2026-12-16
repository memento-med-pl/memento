// Magazyn danych: stan w pamięci + zapis po każdej zmianie (IndexedDB / telefon).

import { PASS_GRADE } from '@/lib/types';

import { emptyData, SCHEMA_VERSION, type AppData } from './model';
import { notifyChange } from './events';
import type { Persistence } from './persistence';

let data: AppData = emptyData();
let persistence: Persistence | null = null;
let saving: Promise<void> = Promise.resolve();

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Uzupełnia brakujące pola (np. po aktualizacji aplikacji). */
export function normalize(raw: Partial<AppData>): AppData {
  const base = emptyData();
  return {
    ...base,
    ...raw,
    schemaVersion: SCHEMA_VERSION,
    settings: {
      ...base.settings,
      ...(raw.settings ?? {}),
      // biret został usunięty z dodatków Kostka
      kostekAccessory: raw.settings?.kostekAccessory === 'grad-cap' ? null : (raw.settings?.kostekAccessory ?? null),
    },
    // Starsze dane nie mają trybu ocen ani „musi być zaliczone” – uzupełniamy domyślne.
    subjects: (raw.subjects ?? []).map((s) => ({ ...s, gradingMode: s.gradingMode ?? 'points', passGrade: s.passGrade ?? PASS_GRADE })),
    absences: raw.absences ?? [],
    assessments: (raw.assessments ?? []).map((a) => ({
      ...a,
      required: a.required ?? false,
      previousScores: a.previousScores ?? [],
    })),
    events: raw.events ?? [],
    nextId: raw.nextId ?? base.nextId,
  };
}

/** Wczytuje dane przy starcie aplikacji. */
export async function initStore(p: Persistence): Promise<void> {
  persistence = p;
  try {
    const json = await p.load();
    data = json ? normalize(JSON.parse(json)) : emptyData();
  } catch (e) {
    console.warn('Nie udało się wczytać danych', e);
    data = emptyData();
  }
  notifyChange();
}

/** Bieżący stan (tylko do odczytu – zmiany wyłącznie przez mutate). */
export function getData(): Readonly<AppData> {
  return data;
}

/** Zmienia dane i zapisuje je. `recipe` dostaje kopię, którą może modyfikować. */
export async function mutate<R = void>(recipe: (draft: AppData) => R): Promise<R> {
  const draft = clone(data);
  const result = recipe(draft);
  data = draft;
  notifyChange();
  await persist();
  return result;
}

/** Podmienia całe dane (przywracanie kopii, czyszczenie). */
export async function replaceData(next: AppData): Promise<void> {
  data = normalize(clone(next));
  notifyChange();
  await persist();
}

/** Kolejny identyfikator (wspólny licznik dla wszystkich rekordów). */
export function nextId(draft: AppData): number {
  const id = draft.nextId;
  draft.nextId += 1;
  return id;
}

function persist(): Promise<void> {
  const json = JSON.stringify(data);
  // zapisy po kolei, żeby starszy nie nadpisał nowszego
  saving = saving.then(() => persistence?.save(json)).catch((e) => console.warn('Nie udało się zapisać danych', e));
  return saving;
}
