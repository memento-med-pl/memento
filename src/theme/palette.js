// Jedno źródło kolorów: używane i przez Tailwind (className), i przez kod (SVG, ikony).
const palette = {
  accent: { DEFAULT: '#6D5DFC', strong: '#5545E8', soft: '#EEEBFF', 'soft-dark': '#2B2652' },
  canvas: { DEFAULT: '#F7F6FB', dark: '#121019' },
  surface: { DEFAULT: '#FFFFFF', dark: '#1D1A27' },
  line: { DEFAULT: '#ECEAF3', dark: '#2E2A3B' },
  ink: { DEFAULT: '#1F1B2E', dark: '#F3F1FA' },
  muted: { DEFAULT: '#6B6880', dark: '#A9A5BC' },
  ok: { DEFAULT: '#1E9E68', soft: '#E2F6EC', 'soft-dark': '#16352A' },
  warn: { DEFAULT: '#D48A06', soft: '#FFF3D6', 'soft-dark': '#3A2E12' },
  danger: { DEFAULT: '#E5484D', soft: '#FDE7E8', 'soft-dark': '#3D1D21' },
};

module.exports = { palette };
