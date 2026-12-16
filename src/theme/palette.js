// Jedno źródło kolorów: używane i przez Tailwind (className), i przez kod (SVG, ikony).
// Turkus to kolor marki – używany oszczędnie, jako akcent. Statusy (zielony / pomarańczowy /
// czerwony) są od niego wyraźnie różne. Kolory Kostka są w KostekSvg.tsx i się nie zmieniają.
const palette = {
  // #17A398 – ikony, paski, obramowania; strong – tło pod drobnym białym tekstem; ink – linki i tekst
  accent: {
    DEFAULT: '#17A398',
    strong: '#0E7A72',
    ink: '#0B6B62',
    'ink-dark': '#5FD8CB',
    soft: '#E2F4F2',
    'soft-dark': '#12312E',
  },
  canvas: { DEFAULT: '#F2F4F6', dark: '#0B1015' },
  surface: { DEFAULT: '#FFFFFF', dark: '#151C22' },
  line: { DEFAULT: '#E6EAEE', dark: '#26303A' },
  // obramowania pól i przycisków drugorzędnych, tło przełączników
  field: { DEFAULT: '#E3E7EB', dark: '#2C3641' },
  ink: { DEFAULT: '#0F1720', dark: '#EEF2F5' },
  muted: { DEFAULT: '#5B6672', dark: '#9AA6B2' },
  // statusy: DEFAULT = tekst, bar = pasek/kropka, soft = tło
  ok: { DEFAULT: '#13703D', dark: '#6FD69A', bar: '#22A45D', soft: '#DEF5E6', 'soft-dark': '#14301F' },
  warn: { DEFAULT: '#8A420A', dark: '#F2A766', bar: '#E8833A', soft: '#FDEBD9', 'soft-dark': '#3A2614' },
  danger: { DEFAULT: '#9B231B', dark: '#F2958E', bar: '#D9473F', soft: '#FBE1DF', 'soft-dark': '#3D1B19' },
  // panel, w którym mówi Kostek – jedyny ciemny blok na ekranie
  kostek: { DEFAULT: '#0E2B29', tile: '#17473F', label: '#8FE3DA' },
  // pływający pasek nawigacji
  nav: { DEFAULT: '#0F1720', inactive: '#C3CCD5', active: '#5FD8CB' },
};

module.exports = { palette };
