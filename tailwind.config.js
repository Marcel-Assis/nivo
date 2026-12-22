/* As cores vêm de src/tema/cores.js (papel, tinta e lima; variáveis CSS em src/global.css). Use só estes nomes. */
const { COR } = require('./src/tema/cores');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: COR,
      fontFamily: { titulo: ['Bricolage Grotesque', 'system-ui', 'sans-serif'] },
      minHeight: { toque: '44px' },
      minWidth: { toque: '44px' },
    },
  },
  plugins: [],
};
