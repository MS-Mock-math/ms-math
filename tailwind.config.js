/** Ranglar CSS o‘zgaruvchilaridan olinadi (src/index.css): bitta sinf ikkala rejimda ham to‘g‘ri rang beradi. */
const v = n => `rgb(var(--${n}) / <alpha-value>)`;
/** ustki qatlam: tungi rejimda oq, yorug‘ rejimda to‘q ko‘k-kulrang */
const fg = v('fg');
/** chuqurcha: yorug‘ rejimda ancha och */
const sink = ({ opacityValue }) => `rgb(var(--sink) / calc(${opacityValue ?? 1} * var(--sink-a)))`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: { DEFAULT: v('night'), 2: v('menu') },
        ink: v('ink'), body: v('body'), dim: v('dim'), paper: '#FFFFFF', brand: '#3730A3',
        cyan: { 100: v('cyan-100'), 200: v('cyan-200'), 300: v('cyan-300') },
        emerald: { 200: v('emerald-200'), 300: v('emerald-300'), 500: v('emerald-500') },
        rose: { 200: v('rose-200'), 300: v('rose-300') },
        amber: { 100: v('amber-100'), 200: v('amber-200'), 300: v('amber-300'), 950: v('amber-950') },
        indigo: { 300: v('indigo-300') },
      },
      backgroundColor: { white: fg, black: sink },
      borderColor: { white: fg },
      divideColor: { white: fg },
      ringColor: { white: fg },
      fontFamily: { sans: ['"Plus Jakarta Sans Variable"', 'Inter', 'system-ui', 'sans-serif'] },
      boxShadow: { glass: 'var(--shadow-glass)', cta: 'var(--shadow-cta)' },
      transitionTimingFunction: { out: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      keyframes: {
        drift: { '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' }, '50%': { transform: 'translate3d(var(--dx),var(--dy),0) scale(1.12)' } },
      },
      animation: { drift: 'drift var(--dur) ease-in-out infinite' },
    },
  },
  plugins: [],
};
