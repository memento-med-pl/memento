// Typy domenowe aplikacji (niezależne od bazy danych i UI).

export type Subject = {
  id: number;
  name: string;
  /** Ile nieobecności wolno mieć. */
  absenceLimit: number;
  /** Próg zaliczenia w procentach (np. 60). */
  passPercent: number;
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
  maxPoints: number;
  /** null = zaliczenie jeszcze się nie odbyło. */
  score: number | null;
  position: number;
};

/** Poziom pilności – wspólny dla nieobecności, punktów i całego przedmiotu. */
export type Level = 'ok' | 'warning' | 'danger';
