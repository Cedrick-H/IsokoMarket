/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#168447', dark: '#105C35', lime: '#A5D65A', yellow: '#F5C542' },
        surface: '#F7FAF5',
        ink: '#202820',
      },
      fontFamily: { sans: ['Montserrat', 'system-ui', 'sans-serif'] },
      boxShadow: {
        card: '0 1px 2px rgba(16,92,53,.06), 0 6px 20px rgba(16,92,53,.07)',
        lift: '0 10px 30px rgba(16,92,53,.15)',
      },
      keyframes: {
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(10px)' }, '100%': { opacity: 1, transform: 'none' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: { fadeUp: 'fadeUp .4s ease both' },
    },
  },
  plugins: [],
}
