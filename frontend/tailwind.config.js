/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // "Paper, ink and highlighter": the app is about a document, so it looks like one.
      colors: {
        paper: '#FAF8F4',
        ink: { DEFAULT: '#17211D', soft: '#4C5A54' },
        line: '#E5DFD3',
        brand: { DEFAULT: '#0F6B4F', dark: '#0B5540', tint: '#E6F2EC' },
        marker: '#FFE58F',
        good: { DEFAULT: '#12704B', tint: '#E5F3EC' },
        warn: { DEFAULT: '#855400', tint: '#FDF1D6' },
        bad: { DEFAULT: '#AE2A22', tint: '#FCEAE8' },
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
        display: ['"Fraunces Variable"', 'Georgia', 'serif'],
      },
      boxShadow: {
        sheet: '0 1px 2px rgba(23,33,29,0.06), 0 12px 32px -16px rgba(23,33,29,0.18)',
      },
    },
  },
  plugins: [],
}
