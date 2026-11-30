/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--paper) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        raised: 'rgb(var(--raised) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        faint: 'rgb(var(--faint) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        strong: 'rgb(var(--line-strong) / <alpha-value>)',
        danger: 'rgb(var(--danger) / <alpha-value>)'
      },
      fontFamily: {
        app: ['var(--font-en)', 'var(--font-ar)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        en: ['var(--font-en)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        ar: ['var(--font-ar)', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' }
        },
        'panel-in': {
          from: { opacity: '0', transform: 'translateY(4px) scale(0.995)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' }
        },
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' }
        },
        'soft-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.35' }
        }
      },
      animation: {
        'fade-in': 'fade-in 140ms ease-out',
        'panel-in': 'panel-in 160ms ease-out',
        'toast-in': 'toast-in 180ms ease-out',
        'soft-pulse': 'soft-pulse 2s ease-in-out infinite'
      }
    }
  },
  plugins: []
}
