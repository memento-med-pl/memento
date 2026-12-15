/** @type {import('tailwindcss').Config} */
const { palette } = require('./src/theme/palette.js');

module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: palette,
      fontFamily: {
        sans: ['Nunito_400Regular'],
      },
      borderRadius: {
        card: '22px',
      },
    },
  },
  plugins: [],
};
