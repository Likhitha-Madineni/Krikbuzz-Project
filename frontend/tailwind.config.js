/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#040812',
          900: '#070e1c',
          850: '#0b1426',
          800: '#101b30',
          750: '#15223b',
          700: '#1c2d4d',
        },
        navy: {
          950: '#040812',
          900: '#070e1c',
          850: '#0b1426',
          800: '#101b30',
          700: '#1c2d4d',
        },
        emerald: {
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
        gold: {
          400: '#fbbf24',
          500: '#f59e0b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 8px 32px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.04)',
        emerald: '0 0 28px rgba(16, 185, 129, 0.22)',
      },
      animation: {
        'pulse-live': 'pulseLive 1.8s ease-in-out infinite',
        'slide-in': 'slideIn 0.26s cubic-bezier(0.22, 1, 0.36, 1)',
        'pop-in': 'popIn 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'typing-dot': 'typingDot 1.2s ease-in-out infinite',
      },
      keyframes: {
        pulseLive: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.4', transform: 'scale(1.22)' },
        },
        slideIn: {
          '0%': { opacity: '0', transform: 'translateY(-8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        popIn: {
          '0%': { opacity: '0', transform: 'scale(0.92)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        typingDot: {
          '0%, 80%, 100%': { opacity: '0.25', transform: 'translateY(0)' },
          '40%': { opacity: '1', transform: 'translateY(-3px)' },
        },
      },
    },
  },
  plugins: [],
};
