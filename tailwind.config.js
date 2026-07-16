/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './main.js'],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: '1.25rem', lg: '2rem' },
      screens: { '2xl': '1280px' },
    },
    extend: {
      colors: {
        graphite: {
          50: '#f6f7f8',
          100: '#eceef0',
          200: '#d5d9dd',
          300: '#b0b8bf',
          400: '#84909b',
          500: '#657280',
          600: '#505b68',
          700: '#414a54',
          800: '#383f47',
          900: '#22272c',
          950: '#141719',
        },
        accent: {
          // Kontrast wzgledem bieli (WCAG AA):
          //   DEFAULT 2.80 — tylko ciemne tla i elementy dekoracyjne
          //   deep    3.56 — tekst duzy (naglowki) na jasnym tle  [>=3.0]
          //   ink     5.18 — tekst maly na jasnym tle             [>=4.5]
          DEFAULT: '#f97316',
          soft: '#fb923c',
          deep: '#ea580c',
          ink: '#c2410c',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        tightest: '-0.045em',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.75rem',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(20,23,25,.04), 0 8px 24px -8px rgba(20,23,25,.10)',
        lift: '0 24px 60px -18px rgba(20,23,25,.30)',
        glow: '0 18px 45px -12px rgba(249,115,22,.45)',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(.22,1,.36,1)',
      },
      backgroundImage: {
        'grid-light':
          'linear-gradient(to right, rgba(20,23,25,.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,23,25,.05) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
