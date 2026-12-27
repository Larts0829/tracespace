/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Graphite, non-photo blue and red pencil: the drafting desk.
        ink: { DEFAULT: '#17212b', soft: '#4a5966', raised: '#25323e' },
        sky: { DEFAULT: '#a5dcf3', pale: '#dff3fb', line: '#2b8fc4' },
        red: { DEFAULT: '#d8311d', dark: '#b92513' },
      },
      fontFamily: {
        sans: ['Barlow', 'system-ui', 'sans-serif'],
        display: ['"Barlow Condensed"', 'Barlow', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
