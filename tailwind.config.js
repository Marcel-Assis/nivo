/* As cores vêm de src/tema/cores.js (Cromo, escuro). Use só estes nomes. */
const { COR } = require('./src/tema/cores');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: COR,
      minHeight: { toque: '44px' },
      minWidth: { toque: '44px' },
    },
  },
  plugins: [],
};
