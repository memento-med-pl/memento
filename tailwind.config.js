/** @type {import('tailwindcss').Config} */
const { palette } = require('./src/theme/palette.js');

module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  // 'class': w przeglądarce klasę .dark ustawiamy sami wg ustawień systemu (patrz _layout.tsx)
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: palette,
      fontFamily: {
        sans: ['Inter_400Regular'],
      },
      borderRadius: {
        card: '26px',
        item: '20px',
      },
    },
  },
  plugins: [],
};
