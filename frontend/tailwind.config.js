/** Colours are design tokens defined in src/index.css. */
const token = (name) => `var(--${name})`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      paper: { DEFAULT: token('paper'), deep: token('paper-deep') },
      line: { DEFAULT: token('line'), strong: token('line-strong') },
      ink: { DEFAULT: token('ink'), 2: token('ink-2'), 3: token('ink-3') },
      coal: { DEFAULT: token('coal'), 2: token('coal-2'), 3: token('coal-3') },
      'on-coal': { DEFAULT: token('on-coal'), 2: token('on-coal-2') },
      orange: { DEFAULT: token('orange'), ink: token('orange-ink'), soft: token('orange-soft') },
      ice: { DEFAULT: token('ice'), ink: token('ice-ink'), soft: token('ice-soft') },
      red: token('red'),
      bar: token('bar'),
    },
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
        display: ['"League Spartan Variable"', '"Arial Black"', 'sans-serif'],
      },
      keyframes: {
        rise: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'none' } },
        roll: { from: { opacity: '0', transform: 'translateY(0.18em)' }, to: { opacity: '1', transform: 'none' } },
        grow: { from: { transform: 'scaleY(0)' }, to: { transform: 'none' } },
        talk: { '0%, 100%': { transform: 'scaleY(0.35)' }, '50%': { transform: 'scaleY(1)' } },
      },
      animation: {
        rise: 'rise 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        roll: 'roll 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        grow: 'grow 320ms cubic-bezier(0.22, 1, 0.36, 1)',
        talk: 'talk 900ms ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
