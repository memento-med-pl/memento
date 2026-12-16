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

/**
 * true, gdy zapisanych danych nie udało się odczytać. Wtedy NIC nie zapisujemy –
 * pusty stan nie może nadpisać prawdziwych danych, które wciąż leżą w pamięci przeglądarki.
 */
let loadFailed = false;

export function storeLoadFailed(): boolean {
  return loadFailed;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Wczytuje dane przy starcie aplikacji (z ponowieniem – Safari potrafi chwilowo odmówić). */
export async function initStore(p: Persistence, retryDelays: number[] = [300, 1000]): Promise<void> {
  persistence = p;
  loadFailed = false;
  for (let attempt = 0; ; attempt++) {
    try {
      const json = await p.load();
      data = json ? normalize(JSON.parse(json)) : emptyData();
      break;
    } catch (e) {
      console.warn('Nie udało się wczytać danych', e);
      if (attempt >= retryDelays.length) {
        data = emptyData();
        loadFailed = true;
        break;
      }
      await wait(retryDelays[attempt]);
    }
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
  if (loadFailed) return saving;
  const json = JSON.stringify(data);
  // zapisy po kolei, żeby starszy nie nadpisał nowszego
  saving = saving.then(() => persistence?.save(json)).catch((e) => console.warn('Nie udało się zapisać danych', e));
  return saving;
}
