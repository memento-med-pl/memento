// Typy domenowe aplikacji (niezależne od bazy danych i UI).

export type Subject = {
  id: number;
  name: string;
  /** Ile nieobecności wolno mieć. */
  absenceLimit: number;
  /** Jak liczone jest zaliczenie: z punktów albo ze średniej ocen 2–5. */
  gradingMode: GradingMode;
  /** Próg zaliczenia w procentach (np. 60) – tryb punktowy; też próg pojedynczego „musi być zaliczone”. */
  passPercent: number;
  /** Minimalna średnia ocen (np. 3) – tryb ocen. */
  passGrade: number;
  createdAt: string;
};

export type Absence = {
  id: number;
  subjectId: number;
  /** Data w formacie RRRR-MM-DD. */
  date: string;
  madeUp: boolean;
};

export type Assessment = {
  id: number;
  subjectId: number;
  /** Grupa, np. „Wejściówki”. */
  category: string;
  /** Nazwa pozycji, np. „Wejściówka 3”. */
  name: string;
  /** Maksimum punktów (w trybie ocen nieużywane). */
  maxPoints: number;
  /** Wynik w punktach albo ocena 2–5. null = zaliczenie jeszcze się nie odbyło. */
  score: number | null;
  /** Musi być zaliczone, żeby zaliczyć przedmiot. */
  required: boolean;
  /** Wcześniejsze podejścia (przed poprawkami), od najstarszego. Liczy się najlepszy wynik. */
  previousScores: number[];
  position: number;
};

export type GradingMode = 'points' | 'grades';

/** Skala ocen na studiach. */
export const GRADES = [2, 3, 3.5, 4, 4.5, 5] as const;
export const MIN_GRADE = 2;
export const MAX_GRADE = 5;
/** Najniższa ocena pozytywna. */
export const PASS_GRADE = 3;

/** Poziom pilności – wspólny dla nieobecności, punktów i całego przedmiotu. */
export type Level = 'ok' | 'warning' | 'danger';
