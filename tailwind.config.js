/* As cores do Nivo: fundo grafite, texto claro e o verde-limão do "nível" (o progresso). Use só estes nomes. */
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        fundo: '#0B0D10',
        cartao: '#15181D',
        borda: '#262A31',
        texto: '#F2F4F7',
        apagado: '#9AA3AF',
        nivel: '#C6F432',
        'nivel-escuro': '#1C2406',
        alerta: '#F5B544',
        perigo: '#F27373',
      },
      minHeight: { toque: '44px' },
      minWidth: { toque: '44px' },
    },
  },
  plugins: [],
};
